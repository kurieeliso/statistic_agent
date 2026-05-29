export type ProjectStatus = "active" | "paused" | "archived" | string;

export interface Project {
  id?: string;
  project_id?: string;
  name?: string;
  description?: string;
  status?: ProjectStatus;
  tasks_total?: number;
  tasks_completed?: number;
  tasks_failed?: number;
  tasks_queued?: number;
  tasks_processing?: number;
  tokens?: number;
  spent?: number;
  last_activity?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface ProjectsResponse {
  projects?: Project[];
  total?: number;
}
