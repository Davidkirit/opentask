// Shared data contract between the realm's JSON getters (gno/r/opentask/json.gno)
// and the website.

export type TaskStatus = "open" | "assigned" | "submitted" | "revision" | "approved";
export type Mode = "claim" | "apply";
export type Decision = "" | "approve" | "revise" | "reject";
export type EvidenceKind = "pr" | "repo" | "design" | "doc" | "report" | "other";

// The realm accepts all six; the MVP shows the first three.
export const ALL_CATEGORIES = ["development", "design", "writing", "research", "marketing", "community"] as const;
export const MVP_CATEGORIES = ["development", "design", "writing"] as const;
export type Category = (typeof ALL_CATEGORIES)[number];

export interface Project {
  id: number;
  name: string;
  description: string;
  logoURL: string;
  links: string[];
  owner: string;
  admins: string[];
  createdAt: number; // unix seconds
}

export interface Evidence {
  kind: EvidenceKind;
  url: string;
}

export interface Application {
  applicant: string;
  note: string;
  status: "pending" | "assigned" | "declined";
  createdAt: number;
}

export interface Submission {
  contributor: string;
  evidence: Evidence[];
  note: string;
  createdAt: number;
  decision: Decision;
  reviewer: string;
  feedback: string;
  reviewedAt: number;
}

export interface Task {
  id: number;
  projectId: number;
  title: string;
  category: Category;
  skills: string[];
  reward: string;
  deadline: number; // 0 = none
  overdue: boolean;
  mode: Mode;
  status: TaskStatus;
  contributor: string; // "" when unassigned
  contribution: number; // verified record id, -1 if none
  applicants: number; // pending applications
  createdAt: number;
  assignedAt: number;
  submittedAt: number;
  // detail fields (GetTask); the demo backend always fills them
  description: string;
  requirements: string;
  instructions: string;
  applications: Application[];
  submissions: Submission[];
}

// A verified record: created only when an admin approves a submission.
export interface Contribution {
  id: number;
  taskId: number;
  projectId: number;
  contributor: string;
  title: string;
  category: Category;
  skills: string[];
  evidence: Evidence[];
  approvedBy: string;
  feedback: string;
  createdAt: number;
}

export interface Profile {
  address: string;
  // self-declared
  handle: string;
  headline: string;
  skills: string[];
  interests: string[];
  joinedAt: number;
  // derived from verified work
  contributions: number[];
  projects: number[];
  provenSkills: Record<string, number>;
  categories: Record<string, number>;
  submissions: number;
  revisions: number;
  rejections: number;
  activeTasks: number;
  applications: number;
}
