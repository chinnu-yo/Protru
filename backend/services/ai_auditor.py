"""
Protru — AI Deliverable Auditor, Protected Preview & Dispute Co-Judge Service.

Strict real-AI auditing:
- Explicit dotenv loading for GEMINI_API_KEY
- Pre-AI hard file-type gate supporting CSV, JSON, PDF, TXT, MD, DOCX, DOC, UI_IMAGE, CODE_ZIP
- Resolves format contradictions by honoring explicit extensions in milestone title/criteria
- Zero fake/offline heuristic auto-passing (raises GeminiAuditUnavailableError -> HTTP 503)
- Passes real PDF/Image bytes (Part.from_bytes) and UTF-8 CSV/JSON/TXT/DOCX/ZIP text to Gemini 2.5 Flash
- Builds redacted Anti-Theft previews for buyers prior to RELEASED
"""

import asyncio
import csv
import io
import json
import logging
import os
import re
import zipfile
from typing import Optional
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from pydantic import BaseModel, Field

_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
if os.path.exists(_env_path):
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)

from services.ai_contract import get_gemini_client

logger = logging.getLogger("protru.ai.auditor")


class DeliverableExtractionError(Exception):
    """Raised when a submitted URL or file cannot be fetched or parsed."""


class GeminiAuditUnavailableError(Exception):
    """Raised when Gemini AI auditing cannot complete (returns HTTP 503)."""


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------
class AuditCheckedItem(BaseModel):
    criterion: str = Field(..., description="Exact acceptance criterion checked")
    met: bool = Field(..., description="True if concrete evidence satisfies the criterion")
    evidence: str = Field(..., description="Specific evidence or shortfall observed")


class AuditReport(BaseModel):
    score: int = Field(..., description="Overall quality & compliance score from 0 to 100")
    passed: bool = Field(..., description="True ONLY if score >= 80 and critical criteria are met")
    checked_items: list[AuditCheckedItem] = Field(
        ..., description="Per-criterion pass/fail breakdown"
    )
    missing_items: list[str] = Field(
        ..., description="List of missing or failing requirements"
    )
    verdict_summary: str = Field(
        ..., description="Concise 2-sentence audit summary citing actual observed contents"
    )


class ArbitrationSuggestion(BaseModel):
    suggested_freelancer_pct: int = Field(
        ..., description="Recommended payout % to freelancer (0 to 100)"
    )
    suggested_buyer_pct: int = Field(
        ..., description="Recommended refund % to buyer (100 - suggested_freelancer_pct)"
    )
    reasoning: str = Field(
        ..., description="Impartial 2-4 sentence rationale balancing deliverable evidence & complaint"
    )
    key_facts: list[str] = Field(
        ..., description="3-5 factual bullet points observed from the audit & statements"
    )


# ---------------------------------------------------------------------------
# Pre-AI Gate: Hard File-Type / Deliverable Validation
# ---------------------------------------------------------------------------
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
CSV_EXTENSIONS = {".csv"}
JSON_EXTENSIONS = {".json"}
PDF_EXTENSIONS = {".pdf"}
TXT_EXTENSIONS = {".txt", ".md"}
DOCX_EXTENSIONS = {".docx", ".doc"}
ZIP_EXTENSIONS = {".zip"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm"}
BRANDING_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".docx"}
COPYWRITING_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt", ".md"}
GENERAL_ALLOWED_EXTENSIONS = (
    IMAGE_EXTENSIONS
    | CSV_EXTENSIONS
    | JSON_EXTENSIONS
    | PDF_EXTENSIONS
    | TXT_EXTENSIONS
    | DOCX_EXTENSIONS
    | ZIP_EXTENSIONS
    | {".html", ".htm"}
)

TYPE_MAP: list[tuple[tuple[str, ...], set[str], str]] = [
    (("csv",), CSV_EXTENSIONS, "a CSV file (.csv)"),
    (("json",), JSON_EXTENSIONS, "a JSON file (.json)"),
    (("ui_image", "ui image", "image", "logo", "banner", "screenshot", "figma"), IMAGE_EXTENSIONS, "an image (.png/.jpg/.webp)"),
    (("code_zip", "zip", "archive"), ZIP_EXTENSIONS, "a ZIP archive (.zip)"),
    (("docx", "word"), DOCX_EXTENSIONS, "a Word document (.docx/.doc)"),
    (("txt", "markdown", "md"), TXT_EXTENSIONS, "a text/markdown file (.txt/.md)"),
    (("pdf",), PDF_EXTENSIONS, "a PDF document (.pdf)"),
    (("branding", "deck"), BRANDING_EXTENSIONS, "a branding deck (.pdf/.docx/.png/.jpg/.webp)"),
    (("copywriting", "copy"), COPYWRITING_EXTENSIONS, "a copywriting document (.pdf/.docx/.txt/.md)"),
    (("video",), VIDEO_EXTENSIONS, "a video file (.mp4/.mov/.webm)"),
]


def _resolve_expected_extensions(
    deliverable_type: str,
    milestone_title: str = "",
    deliverable_description: str = "",
    acceptance_criteria: Optional[list[str]] = None,
) -> tuple[set[str], str]:
    """
    Determine expected file extensions from deliverable_type, while resolving
    any contradiction if the milestone title/description/criteria explicitly
    requests a specific format (e.g., '.csv' when deliverable_type was mislabeled 'PDF').
    """
    context_text = " ".join(
        [milestone_title or "", deliverable_description or "", *(acceptance_criteria or [])]
    ).lower()

    explicit_format_checks: list[tuple[str, set[str], str]] = [
        (r"(\.csv\b|\bcsv\s+(file|dataset|export|sheet|leads?)\b)", CSV_EXTENSIONS, "a CSV file (.csv)"),
        (r"(\.json\b|\bjson\s+(file|dataset|schema|export)\b)", JSON_EXTENSIONS, "a JSON file (.json)"),
        (r"(\.docx?\b|\bword\s+doc)", DOCX_EXTENSIONS, "a Word document (.docx/.doc)"),
        (r"(\.zip\b|\bzip\s+(file|archive|codebase)\b)", ZIP_EXTENSIONS, "a ZIP archive (.zip)"),
        (r"(\.txt\b|\.md\b|\bmarkdown\s+file\b)", TXT_EXTENSIONS, "a text/markdown file (.txt/.md)"),
        (r"(\.png\b|\.jpe?g\b|\.webp\b)", IMAGE_EXTENSIONS, "an image (.png/.jpg/.webp)"),
    ]

    dt = (deliverable_type or "").strip().lower()

    # If the milestone text explicitly asks for a specific format that contradicts a generic/mislabeled type
    for pattern, exts, label in explicit_format_checks:
        if re.search(pattern, context_text, re.IGNORECASE):
            # If declared type already matches, use it; if declared type contradicts (e.g., PDF vs explicit .csv), honor the explicit format!
            return exts, label

    for keys, exts, label in TYPE_MAP:
        if any(k in dt for k in keys):
            return exts, label

    return GENERAL_ALLOWED_EXTENSIONS, "a supported deliverable (.pdf/.csv/.json/.docx/.txt/.md/.zip/.png/.jpg)"


def validate_deliverable_file_type(
    deliverable_type: str,
    filename: str,
    acceptance_criteria: list[str],
    milestone_title: str = "",
    deliverable_description: str = "",
) -> Optional[AuditReport]:
    """
    Pre-AI hard gate comparing expected format vs uploaded file extension.
    Returns an immediate failed AuditReport (score=0, passed=False) on mismatch,
    or None if the file extension is valid.
    """
    ext = os.path.splitext((filename or "").lower())[1]
    allowed, expected_label = _resolve_expected_extensions(
        deliverable_type,
        milestone_title=milestone_title,
        deliverable_description=deliverable_description,
        acceptance_criteria=acceptance_criteria,
    )

    if not ext or ext not in allowed:
        msg = f"Wrong file type: expected {expected_label}, received {ext or 'no extension'}"
        logger.warning("Pre-AI Gate rejected '%s' for deliverable_type='%s': %s", filename, deliverable_type, msg)
        print(f"[PRE-AI GATE REJECT] {filename} ({deliverable_type}) -> score=0, passed=False | {msg}", flush=True)
        return AuditReport(
            score=0,
            passed=False,
            checked_items=[
                AuditCheckedItem(criterion=c, met=False, evidence=msg)
                for c in (acceptance_criteria or ["Valid deliverable file type"])
            ],
            missing_items=[msg],
            verdict_summary=msg,
        )

    return None


# ---------------------------------------------------------------------------
# Content Extractors (URL & File Upload)
# ---------------------------------------------------------------------------
async def fetch_url_text(url: str) -> str:
    """Fetch a public URL via httpx + BeautifulSoup and extract readable text."""
    clean_url = url.strip()
    if not clean_url.startswith(("http://", "https://")):
        raise DeliverableExtractionError(
            "Submitted URL must start with http:// or https://"
        )

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/json,text/plain;q=0.9,*/*;q=0.8",
    }

    try:
        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
            resp = await client.get(clean_url, headers=headers)
    except httpx.TimeoutException as exc:
        raise DeliverableExtractionError(
            f"Timed out fetching URL ({clean_url}). Ensure the site is reachable or upload a file instead."
        ) from exc
    except httpx.HTTPError as exc:
        raise DeliverableExtractionError(
            f"Could not connect to URL ({clean_url}): {exc}"
        ) from exc

    if resp.status_code >= 400:
        raise DeliverableExtractionError(
            f"URL returned HTTP {resp.status_code}. Please submit a publicly accessible URL or upload a file."
        )

    content_type = resp.headers.get("content-type", "").lower()
    raw_text = resp.text or ""

    if "application/json" in content_type or "text/plain" in content_type or "text/markdown" in content_type:
        extracted = raw_text.strip()
    else:
        soup = BeautifulSoup(raw_text, "html.parser")
        for tag in soup(["script", "style", "noscript", "svg", "iframe"]):
            tag.decompose()

        title = soup.title.string.strip() if soup.title and soup.title.string else ""
        meta_desc_tag = soup.find("meta", attrs={"name": "description"})
        meta_desc = (
            meta_desc_tag.get("content", "").strip()
            if meta_desc_tag and meta_desc_tag.get("content")
            else ""
        )

        headings = [
            f"[{h.name.upper()}] {h.get_text(' ', strip=True)}"
            for h in soup.find_all(["h1", "h2", "h3"])[:25]
            if h.get_text(strip=True)
        ]
        body_text = soup.get_text(separator="\n", strip=True)
        lines = [line.strip() for line in body_text.splitlines() if line.strip()]
        compact_body = "\n".join(lines[:300])

        parts = [f"URL: {clean_url}"]
        if title:
            parts.append(f"Page Title: {title}")
        if meta_desc:
            parts.append(f"Meta Description: {meta_desc}")
        if headings:
            parts.append("Headings:\n" + "\n".join(headings))
        parts.append("Extracted Page Content:\n" + compact_body)
        extracted = "\n\n".join(parts)

    if not extracted or len(extracted.strip()) < 20:
        raise DeliverableExtractionError(
            "Fetched URL returned almost no readable text (it may block scrapers or require login). Please upload a screenshot/PDF/file alongside or instead."
        )

    return extracted[:12000]


IMAGE_MIME_MAP = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}

UTF8_TEXT_EXTENSIONS = {".csv", ".json", ".txt", ".md", ".html", ".htm"}


def extract_file_evidence(
    file_bytes: bytes, filename: str
) -> tuple[str, Optional[tuple[bytes, str]]]:
    """
    Extract readable text from CSV, JSON, TXT, MD, DOCX/DOC, ZIP, PDF,
    and prepare raw bytes + MIME type for Images and PDFs so Gemini 2.5 Flash
    can inspect the actual artifact directly.
    """
    if not file_bytes:
        raise DeliverableExtractionError("Uploaded file is empty.")

    ext = os.path.splitext(filename.lower())[1]

    if ext in IMAGE_MIME_MAP:
        return (
            f"[Image Deliverable Uploaded: {filename} ({len(file_bytes):,} bytes)]",
            (file_bytes, IMAGE_MIME_MAP[ext]),
        )

    if ext == ".pdf":
        extracted = ""
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(file_bytes))
            pages = []
            for idx, page in enumerate(reader.pages[:25]):
                txt = page.extract_text() or ""
                if txt.strip():
                    pages.append(f"--- Page {idx + 1} ---\n{txt.strip()}")
            extracted = "\n\n".join(pages)[:12000]
        except Exception as exc:
            logger.warning("pypdf extraction warning for %s: %s", filename, exc)

        summary_text = (
            extracted
            if extracted.strip()
            else f"[Visual/Scanned PDF Deliverable Uploaded: {filename} ({len(file_bytes):,} bytes)]"
        )
        return summary_text, (file_bytes, "application/pdf")

    if ext == ".docx":
        try:
            from docx import Document

            doc = Document(io.BytesIO(file_bytes))
            paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    row_vals = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_vals:
                        paragraphs.append(" | ".join(row_vals))
            extracted = "\n".join(paragraphs)
            if not extracted.strip():
                raise DeliverableExtractionError("DOCX document contains no readable text.")
            return extracted[:12000], None
        except DeliverableExtractionError:
            raise
        except Exception as exc:
            raise DeliverableExtractionError(f"Could not read DOCX file: {exc}") from exc

    if ext == ".doc":
        text = file_bytes.decode("utf-8", errors="ignore")
        cleaned = " ".join(re.findall(r"[A-Za-z0-9.,:;!?@#%&()/_+\-\s]{4,}", text)).strip()
        if not cleaned:
            raise DeliverableExtractionError("Could not extract readable text from .doc file. Please save as .docx or .pdf.")
        return cleaned[:12000], None

    if ext == ".zip":
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
                names = [n for n in zf.namelist() if not n.endswith("/")]
                if not names:
                    raise DeliverableExtractionError("Uploaded ZIP archive is empty.")
                snippets = [f"ZIP File Tree ({len(names)} files):\n" + "\n".join(f"- {n}" for n in names[:60])]
                budget_chars = 10000
                for name in names[:20]:
                    inner_ext = os.path.splitext(name.lower())[1]
                    if inner_ext in {".py", ".ts", ".tsx", ".js", ".jsx", ".json", ".csv", ".md", ".txt", ".html", ".css", ".sql"}:
                        try:
                            raw_inner = zf.read(name)[:4000].decode("utf-8", errors="replace").strip()
                            if raw_inner and budget_chars > 0:
                                chunk = f"--- {name} ---\n{raw_inner[:2000]}"
                                snippets.append(chunk)
                                budget_chars -= len(chunk)
                        except Exception:
                            continue
                return "\n\n".join(snippets)[:12000], None
        except DeliverableExtractionError:
            raise
        except Exception as exc:
            raise DeliverableExtractionError(f"Could not read ZIP archive: {exc}") from exc

    if ext in UTF8_TEXT_EXTENSIONS:
        try:
            text = file_bytes.decode("utf-8", errors="replace").strip()
            if ext in {".html", ".htm"}:
                soup = BeautifulSoup(text, "html.parser")
                for tag in soup(["script", "style", "noscript"]):
                    tag.decompose()
                text = soup.get_text(separator="\n", strip=True)
            if not text:
                raise DeliverableExtractionError(f"Uploaded file {filename} has no readable text.")
            return text[:12000], None
        except DeliverableExtractionError:
            raise
        except Exception as exc:
            raise DeliverableExtractionError(f"Could not decode text file: {exc}") from exc

    raise DeliverableExtractionError(
        f"Unsupported file format '{ext}'. Supported: CSV, JSON, PDF, DOCX, TXT, MD, ZIP, HTML, PNG, JPG, WEBP."
    )


# ---------------------------------------------------------------------------
# Anti-Theft Redacted Preview Builder (For Buyers Before RELEASED)
# ---------------------------------------------------------------------------
def _mask_token(val: str) -> str:
    s = (val or "").strip()
    if len(s) <= 2:
        return "**"
    if len(s) <= 5:
        return s[0] + "***" + s[-1]
    return s[:3] + "****" + s[-2:]


def build_protected_preview(milestone) -> Optional[dict]:
    """
    Build a safe, non-downloadable metadata & redacted preview for buyers
    while the milestone is NOT yet RELEASED. Never returns raw file paths
    or full unredacted file contents.
    """
    has_sub = bool(
        milestone.submission_url
        or milestone.submission_file_name
        or milestone.submission_content_preview
        or milestone.submission_notes
    )
    if not has_sub:
        return None

    fname = milestone.submission_file_name or ""
    ext = os.path.splitext(fname.lower())[1]
    fsize = milestone.submission_file_size
    fpath = milestone.submission_file_path
    verdict = (
        milestone.ai_audit_report.get("verdict_summary")
        if isinstance(milestone.ai_audit_report, dict)
        else None
    )

    base = {
        "locked_until_release": True,
        "file_name": fname or None,
        "file_size_bytes": fsize,
        "deliverable_type": milestone.deliverable_type,
        "submitted_at": milestone.submitted_at.isoformat() if milestone.submitted_at else None,
        "ai_summary": verdict,
    }

    # 1. Image -> low-res watermarked preview URL
    if ext in IMAGE_EXTENSIONS and fpath and os.path.exists(fpath):
        return {
            **base,
            "kind": "image",
            "preview_image_url": f"/api/milestones/{milestone.id}/preview-image",
        }

    # 2. CSV -> row count, column headers, and masked sample rows
    if ext == ".csv":
        raw_text = ""
        if fpath and os.path.exists(fpath):
            with open(fpath, "rb") as f:
                raw_text = f.read(65536).decode("utf-8", errors="replace")
        elif milestone.submission_content_preview:
            raw_text = milestone.submission_content_preview

        columns: list[str] = []
        masked_rows: list[list[str]] = []
        row_count = 0
        try:
            reader = list(csv.reader(io.StringIO(raw_text)))
            if reader:
                columns = [c[:40] for c in reader[0][:12]]
                data_rows = reader[1:]
                row_count = len(data_rows)
                for row in data_rows[:4]:
                    masked_rows.append([_mask_token(cell) for cell in row[: len(columns)]])
        except Exception:
            pass

        return {
            **base,
            "kind": "tabular",
            "row_count": row_count,
            "columns": columns,
            "masked_rows": masked_rows,
        }

    # 3. JSON -> keys, record count & redacted sample
    if ext == ".json":
        raw_text = ""
        if fpath and os.path.exists(fpath):
            with open(fpath, "rb") as f:
                raw_text = f.read(65536).decode("utf-8", errors="replace")
        keys: list[str] = []
        record_count = 0
        try:
            parsed = json.loads(raw_text)
            if isinstance(parsed, list):
                record_count = len(parsed)
                if parsed and isinstance(parsed[0], dict):
                    keys = list(parsed[0].keys())[:12]
            elif isinstance(parsed, dict):
                record_count = 1
                keys = list(parsed.keys())[:12]
        except Exception:
            pass
        return {
            **base,
            "kind": "tabular",
            "row_count": record_count,
            "columns": keys,
            "masked_rows": [[_mask_token(k) for k in keys[:5]]] if keys else [],
        }

    # 4. TXT / MD -> line count & redacted summary
    if ext in TXT_EXTENSIONS:
        raw_text = ""
        if fpath and os.path.exists(fpath):
            with open(fpath, "rb") as f:
                raw_text = f.read(32768).decode("utf-8", errors="replace")
        lines = [ln for ln in raw_text.splitlines() if ln.strip()]
        words = raw_text.split()
        masked_words = [_mask_token(w) if idx % 2 == 1 else w for idx, w in enumerate(words[:24])]
        return {
            **base,
            "kind": "document",
            "line_count": len(lines),
            "redacted_excerpt": " ".join(masked_words) + (" ..." if len(words) > 24 else ""),
        }

    # 5. PDF / DOCX / ZIP -> count metadata only
    if ext == ".pdf":
        page_count = None
        if fpath and os.path.exists(fpath):
            try:
                from pypdf import PdfReader
                page_count = len(PdfReader(fpath).pages)
            except Exception:
                pass
        return {**base, "kind": "document", "page_count": page_count}

    if ext == ".zip":
        file_count = None
        if fpath and os.path.exists(fpath):
            try:
                with zipfile.ZipFile(fpath) as zf:
                    file_count = len([n for n in zf.namelist() if not n.endswith("/")])
            except Exception:
                pass
        return {**base, "kind": "archive", "file_count": file_count}

    # 6. URL -> masked domain only (full URL hidden until RELEASED)
    if milestone.submission_url:
        parsed_url = urlparse(milestone.submission_url)
        return {
            **base,
            "kind": "url",
            "masked_domain": parsed_url.netloc or "submitted-url",
        }

    return {**base, "kind": "document"}


# ---------------------------------------------------------------------------
# Strict, Skeptical Milestone Auditor (Gemini 2.5 Flash ONLY — zero fake fallback)
# ---------------------------------------------------------------------------
AUDIT_SYSTEM_PROMPT = """\
You are the strict, skeptical Automated Escrow Auditor for ProTru × Paytm SafePay.
Your job is to verify whether a freelancer's submitted file or fetched URL genuinely satisfies EVERY acceptance criterion for the milestone.

STRICT AUDITING RULES:
1. If the uploaded file or URL is unrelated to the milestone title and acceptance criteria (e.g., a different project's runbook, random notes, unrelated document, or dummy file), score it 0–15/100, mark EVERY criterion met: false, and explain explicitly what the file actually contains vs. what was required.
2. Do NOT give partial credit for generic freelancer notes like "it has all the things" or "completed everything"—ONLY count verifiable evidence inside the actual uploaded file or fetched URL content.
3. Evaluate each acceptance criterion independently, citing exact observed evidence or stating why it is missing.
4. Set passed: true ONLY if score >= 80 AND every critical requirement has direct, verifiable evidence in the submitted artifact.
5. Never rubber-stamp incomplete or off-topic submissions."""


async def audit_milestone_deliverable(
    *,
    milestone_id: int,
    contract_title: str,
    scope_summary: str,
    milestone_title: str,
    deliverable_type: str,
    deliverable_description: str,
    acceptance_criteria: list[str],
    submission_url: Optional[str],
    url_text: Optional[str],
    file_name: Optional[str],
    file_text: Optional[str],
    media_payload: Optional[tuple[bytes, str]],
    submission_notes: Optional[str],
) -> AuditReport:
    """
    Run live Gemini 2.5 Flash audit on submitted URL/file/notes against acceptance_criteria.
    Raises GeminiAuditUnavailableError (HTTP 503) if GEMINI_API_KEY is missing or Gemini fails.
    """
    client = get_gemini_client()
    if not client:
        msg = "Gemini AI Audit unavailable: GEMINI_API_KEY is missing or invalid in backend/.env."
        logger.error(msg)
        raise GeminiAuditUnavailableError(msg)

    criteria_block = "\n".join(
        f"{idx + 1}. {c}" for idx, c in enumerate(acceptance_criteria)
    )

    evidence_sections = []
    if submission_url:
        evidence_sections.append(f"Submitted URL: {submission_url}")
    if url_text:
        evidence_sections.append(f"=== EXTRACTED URL CONTENT ===\n{url_text}")
    if file_name:
        evidence_sections.append(f"Uploaded File Name: {file_name}")
    if file_text:
        evidence_sections.append(f"=== ACTUAL FILE CONTENT ===\n{file_text}")
    if submission_notes:
        evidence_sections.append(
            f"=== FREELANCER NOTES (UNVERIFIED CLAIM — DO NOT CREDIT WITHOUT ARTIFACT EVIDENCE) ===\n{submission_notes}"
        )

    combined_text = "\n\n".join(evidence_sections)

    prompt = (
        f"Contract: {contract_title}\n"
        f"Scope Summary: {scope_summary}\n\n"
        f"Milestone: {milestone_title} (Expected Deliverable Type: {deliverable_type})\n"
        f"Deliverable Description: {deliverable_description}\n\n"
        f"ACCEPTANCE CRITERIA TO VERIFY:\n{criteria_block}\n\n"
        f"SUBMITTED ARTIFACT EVIDENCE:\n{combined_text}"
    )

    try:
        from google import genai
        from google.genai.errors import ServerError

        contents: list = [prompt]
        if media_payload:
            raw_bytes, mime_type = media_payload
            contents.append(
                genai.types.Part.from_bytes(data=raw_bytes, mime_type=mime_type)
            )

        logger.info(
            "Calling Gemini 2.5 Flash audit for milestone #%d (%s | file=%s | url=%s)...",
            milestone_id,
            milestone_title,
            file_name,
            submission_url,
        )
        print(
            f"[GEMINI AUDIT] Milestone #{milestone_id} ({milestone_title}) | file={file_name} | url={submission_url}",
            flush=True,
        )

        response = None
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=contents,
                    config=genai.types.GenerateContentConfig(
                        system_instruction=AUDIT_SYSTEM_PROMPT,
                        response_mime_type="application/json",
                        response_schema=AuditReport,
                        temperature=0.1,
                    ),
                )
                break
            except ServerError as srv_exc:
                if attempt < 2:
                    logger.warning(
                        "Gemini 503 transient error (attempt %d/3) for milestone #%d, retrying...",
                        attempt + 1,
                        milestone_id,
                    )
                    await asyncio.sleep(1.5)
                    continue
                raise srv_exc

        raw = response.text if response else None
        if not raw:
            raise GeminiAuditUnavailableError(
                "Gemini AI Audit unavailable: Gemini returned an empty response."
            )

        report = AuditReport.model_validate(json.loads(raw))
        report.score = max(0, min(100, int(report.score)))
        all_criteria_met = bool(report.checked_items) and all(
            item.met for item in report.checked_items
        )
        report.passed = report.score >= 80 and all_criteria_met

        if not report.passed and not report.missing_items:
            report.missing_items = [
                item.criterion for item in report.checked_items if not item.met
            ] or [
                "Deliverable did not meet the strict 80/100 score and critical evidence requirements."
            ]

        logger.info(
            "Gemini Audit JSON for milestone #%d: %s",
            milestone_id,
            report.model_dump_json(),
        )
        print(
            f"[GEMINI AUDIT RESULT] Milestone #{milestone_id}: {report.model_dump_json()}",
            flush=True,
        )
        return report

    except GeminiAuditUnavailableError:
        raise
    except Exception as exc:
        logger.exception("Gemini AI Audit failed for milestone #%d", milestone_id)
        raise GeminiAuditUnavailableError(
            f"Gemini AI Audit unavailable: {type(exc).__name__}: {exc}"
        ) from exc


# ---------------------------------------------------------------------------
# AI Arbitration Co-Judge (Dispute Desk)
# ---------------------------------------------------------------------------
CO_JUDGE_SYSTEM_PROMPT = """\
You are an impartial AI Arbitration Co-Judge for Paytm SafePay × ProTru Escrow.
A buyer has disputed a milestone. Review the original agreement, milestone acceptance criteria, submitted deliverable evidence, earlier AI audit report, buyer's complaint, and freelancer's response (if any).

Recommend a fair, evidence-based percentage split (0-100%) between Freelancer and Buyer:
- suggested_freelancer_pct + suggested_buyer_pct MUST equal exactly 100.
- If the deliverable met most criteria and complaint is minor/subjective, lean toward 70-100% freelancer.
- If work is partially completed or missing key items, suggest a proportional split (e.g., 40/60 or 50/50).
- If deliverable is unsubmitted, broken, or completely misses the brief, lean toward 0-20% freelancer.
Provide clear reasoning and 3-5 factual key_facts."""


def _fallback_arbitration(
    ai_score: Optional[int],
    buyer_complaint: str,
    freelancer_response: Optional[str],
) -> ArbitrationSuggestion:
    if ai_score is not None and ai_score >= 80:
        f_pct = 75
    elif ai_score is not None and ai_score >= 50:
        f_pct = 45
    else:
        f_pct = 25
    b_pct = 100 - f_pct
    return ArbitrationSuggestion(
        suggested_freelancer_pct=f_pct,
        suggested_buyer_pct=b_pct,
        reasoning=(
            f"Based on the prior AI audit score ({ai_score if ai_score is not None else 'N/A'}/100) "
            f"and the buyer's dispute claim, an equitable split of {f_pct}% to the freelancer and "
            f"{b_pct}% refund to the buyer reflects partial/completed milestone value."
        ),
        key_facts=[
            f"Prior AI verification score: {ai_score if ai_score is not None else 'Not yet audited'}/100",
            f"Buyer complaint recorded: {buyer_complaint[:120]}",
            (
                f"Freelancer response submitted: {freelancer_response[:120]}"
                if freelancer_response
                else "No formal counter-statement submitted by freelancer yet"
            ),
        ],
    )


async def arbitrate_milestone_dispute(
    *,
    contract_title: str,
    scope_summary: str,
    milestone_title: str,
    deliverable_description: str,
    acceptance_criteria: list[str],
    amount_inr: float,
    submission_url: Optional[str],
    submission_file_name: Optional[str],
    submission_content_preview: Optional[str],
    submission_notes: Optional[str],
    ai_audit_report: Optional[dict],
    buyer_complaint: str,
    freelancer_response: Optional[str],
) -> ArbitrationSuggestion:
    """Call Gemini 2.5 Flash to act as AI Co-Judge and recommend a 0-100% split."""
    ai_score = ai_audit_report.get("score") if isinstance(ai_audit_report, dict) else None
    client = get_gemini_client()
    if not client:
        return _fallback_arbitration(ai_score, buyer_complaint, freelancer_response)

    criteria_str = "\n".join(f"- {c}" for c in acceptance_criteria)
    audit_str = json.dumps(ai_audit_report, indent=2) if ai_audit_report else "No prior AI audit recorded."

    prompt = (
        f"Contract: {contract_title} (Milestone Value: ₹{amount_inr:,.2f})\n"
        f"Scope Summary: {scope_summary}\n"
        f"Disputed Milestone: {milestone_title}\n"
        f"Expected Deliverable: {deliverable_description}\n"
        f"Acceptance Criteria:\n{criteria_str}\n\n"
        f"Submitted URL: {submission_url or 'None'}\n"
        f"Uploaded File: {submission_file_name or 'None'}\n"
        f"Freelancer Notes: {submission_notes or 'None'}\n"
        f"Deliverable Extract Preview:\n{(submission_content_preview or 'None')[:4000]}\n\n"
        f"Earlier AI Audit Report:\n{audit_str}\n\n"
        f"BUYER COMPLAINT:\n{buyer_complaint}\n\n"
        f"FREELANCER RESPONSE:\n{freelancer_response or 'No response provided yet.'}"
    )

    try:
        from google import genai

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=genai.types.GenerateContentConfig(
                system_instruction=CO_JUDGE_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=ArbitrationSuggestion,
                temperature=0.2,
            ),
        )

        raw = response.text
        if not raw:
            return _fallback_arbitration(ai_score, buyer_complaint, freelancer_response)

        suggestion = ArbitrationSuggestion.model_validate(json.loads(raw))
        f_pct = max(0, min(100, int(suggestion.suggested_freelancer_pct)))
        suggestion.suggested_freelancer_pct = f_pct
        suggestion.suggested_buyer_pct = 100 - f_pct
        return suggestion

    except Exception as exc:
        logger.warning("Gemini arbitration failed (%s: %s) — using fallback.", type(exc).__name__, exc)
        return _fallback_arbitration(ai_score, buyer_complaint, freelancer_response)
