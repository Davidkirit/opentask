// Shared data contract between the realm's JSON getters and the website.
// Field names match the JSON the realm emits (see gno/r/opentask/json.gno).

export type TaskStatus = "open" | "claimed" | "submitted" | "accepted" | "rejected";

export interface Project {
  id: number;
  name: string;
  description: string;
  repoURL: string;
  maintainer: string;
  createdAt: number; // unix seconds
}

export interface Task {
  id: number;
  projectId: number;
  title: string;
  description: string;
  skills: string[];
  reward: string;
  deadline: number; // unix seconds, 0 = none
  overdue: boolean;
  status: TaskStatus;
  contributor: string; // "" when unclaimed
  workURL: string;
  feedback: string;
  endorsed: boolean;
  createdAt: number;
  claimedAt: number;
  submittedAt: number;
  reviewedAt: number;
}

export interface Endorsement {
  taskId: number;
  from: string;
  note: string;
  createdAt: number;
}

export interface Profile {
  address: string;
  accepted: number;
  submissions: number; // total submissions made (accepted + rejected + pending)
  rejected: number;
  activeClaims: number;
  projects: number[];
  skills: Record<string, number>;
  acceptedTasks: number[]; // task IDs, oldest first
  endorsements: Endorsement[];
}
