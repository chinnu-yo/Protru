export type ContractStatus =
  | "PENDING_ACCEPTANCE"
  | "IN_PROGRESS"
  | "RELEASE_REQUESTED"
  | "COMPLETED"
  | "REJECTED"
  | "DISPUTED"
  | "RESOLVED_FREELANCER"
  | "RESOLVED_BUYER";

export interface Contract {
  id: number;
  title: string;
  scope_summary: string;
  deliverables: string[];
  deadline: string;
  amount_inr: number;
  status: ContractStatus;
  buyer_id: number;
  buyer_username: string;
  freelancer_id: number;
  freelancer_username: string;
  dispute_reason?: string;
  created_at?: string;
}

export interface GeneratedContract {
  title: string;
  scope_summary: string;
  deliverables: string[];
  deadline: string;
  amount_inr: number;
}

export interface WalletOrder {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
}

export interface Dispute {
  id: number;
  title: string;
  buyer_username: string;
  freelancer_username: string;
  amount_inr: number;
  dispute_reason: string;
  status: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  available_balance: number;
  escrow_locked: number;
  total_earned?: number;
}
