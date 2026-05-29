import { API_URL, authHeaders } from "./stats";
import type { Project, ProjectsResponse } from "@/types/project";

export async function getProjects(signal?: AbortSignal): Promise<Project[]> {
  const res = await fetch(`${API_URL}/api/projects`, {
    method: "GET",
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load projects: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as ProjectsResponse | Project[];
  if (Array.isArray(data)) return data;
  return data?.projects ?? [];
}

export async function getProject(
  id: string,
  signal?: AbortSignal,
): Promise<Project> {
  const res = await fetch(`${API_URL}/api/projects/${encodeURIComponent(id)}`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load project: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as Project;
}

export async function refreshProjects(): Promise<void> {
  const res = await fetch(`${API_URL}/api/projects/refresh`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to refresh projects: ${res.status}`);
  }
}
