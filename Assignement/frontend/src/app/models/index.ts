export type UserRole = 'manager' | 'team_lead' | 'employee';
export type TaskStatus = 'pending' | 'completed';

export interface User {
  _id: string;
  username: string;
  email: string;
  role: UserRole;
  teamLead?: string | User | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  createdBy: User | string;
  assignedTo: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamLeadOverview {
  teamLead: User;
  members: User[];
  tasks: Task[];
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ValidationError {
  field: string;
  message: string;
}
