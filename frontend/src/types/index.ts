export type ContractStatus =
  | "PENDING_ACCEPTANCE"
  | "ACTIVE"
  | "IN_PROGRESS"
  | "RELEASE_REQUESTED"
  | "COMPLETED"
  | "DECLINED"
  | "REJECTED"
  | "DISPUTED"
  | "RESOLVED"
  | "RESOLVED_FREELANCER"
  | "RESOLVED_BUYER";

export type MilestoneStatus =
  | "LOCKED"
  | "AI_AUDITING"
  | "AI_FLAGGED"
  | "AWAITING_BUYER"
  | "OVERDUE"
  | "RELEASED"
  | "DISPUTED"
  | "RESOLVED"
  | "REFUNDED";

export interface AuditCheckedItem {
  criterion: string;
  met: boolean;
  evidence: string;
}

export interface AuditReport {
  score: number;
  passed: boolean;
  checked_items: AuditCheckedItem[];
  missing_items: string[];
  verdict_summary: string;
}

export interface ArbitrationSuggestion {
  suggested_freelancer_pct: number;
  suggested_buyer_pct: number;
  reasoning: string;
  key_facts: string[];
}

export interface ProtectedPreview {
  locked_until_release: boolean;
  kind: "image" | "tabular" | "document" | "archive" | "url";
  file_name?: string | null;
  file_size_bytes?: number | null;
  deliverable_type?: string;
  submitted_at?: string | null;
  ai_summary?: string | null;
  preview_image_url?: string;
  row_count?: number;
  columns?: string[];
  masked_rows?: string[][];
  line_count?: number;
  redacted_excerpt?: string;
  page_count?: number | null;
  file_count?: number | null;
  masked_domain?: string;
}

export interface Milestone {
  id: number;
  contract_id: number;
  order_index: number;
  title: string;
  deliverable_type: string;
  deliverable_description: string;
  acceptance_criteria: string[];
  amount_percent: number;
  amount_inr: number;
  deadline_days: number;
  due_at?: string | null;
  review_window_hours: number;
  status: MilestoneStatus;
  submission_url?: string | null;
  submission_file_name?: string | null;
  deliverable_filename?: string | null;
  submission_file_size?: number | null;
  submission_content_preview?: string | null;
  submission_notes?: string | null;
  submitted_at?: string | null;
  ai_audit_report?: AuditReport | null;
  audit_json?: AuditReport | null;
  ai_score?: number | null;
  auto_release_at?: string | null;
  released_at?: string | null;
  buyer_complaint?: string | null;
  freelancer_response?: string | null;
  ai_arbitration?: ArbitrationSuggestion | null;
  final_freelancer_pct?: number | null;
  final_buyer_pct?: number | null;
  resolved_at?: string | null;
  can_download?: boolean;
  download_url?: string | null;
  protected_preview?: ProtectedPreview | null;
}

export interface Contract {
  id: number;
  title: string;
  scope_summary: string;
  revision_limit: number;
  deliverables: string[];
  deadline: string;
  amount_inr: number;
  paytm_ref_id?: string | null;
  status: ContractStatus;
  buyer_id: number;
  buyer_username: string;
  freelancer_id: number;
  freelancer_username: string;
  dispute_reason?: string | null;
  milestones: Milestone[];
  created_at?: string;
}

export interface GeneratedMilestone {
  title: string;
  deliverable_type: string;
  deliverable_description: string;
  acceptance_criteria: string[];
  amount_percent: number;
  amount_inr: number;
  deadline_days?: number;
  review_window_hours: number;
}

export interface GeneratedContract {
  project_title: string;
  title: string;
  scope_summary: string;
  revision_limit: number;
  deliverables: string[];
  deadline: string;
  amount_inr: number;
  milestones: GeneratedMilestone[];
}

export interface PaytmTopupResponse {
  status: string;
  new_balance: number;
  paytm_ref_id: string;
  channel: string;
}

export interface DisputeItem {
  id: number;
  milestone_id: number;
  contract_id: number;
  contract_title: string;
  scope_summary: string;
  paytm_ref_id?: string | null;
  milestone_title: string;
  order_index: number;
  deliverable_type: string;
  deliverable_description: string;
  acceptance_criteria: string[];
  amount_inr: number;
  buyer_username: string;
  freelancer_username: string;
  submission_url?: string | null;
  submission_file_name?: string | null;
  submission_content_preview?: string | null;
  submission_notes?: string | null;
  ai_audit_report?: AuditReport | null;
  ai_score?: number | null;
  buyer_complaint?: string | null;
  freelancer_response?: string | null;
  ai_arbitration?: ArbitrationSuggestion | null;
  status: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role?: "user" | "admin" | string;
  available_balance: number;
  escrow_locked: number;
  total_earned?: number;
}
