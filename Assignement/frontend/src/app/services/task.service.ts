import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl } from '../config/api.config';
import { Task, TaskStatus } from '../models';

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient) {}

  getTasks(status?: TaskStatus | 'all') {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<{ tasks: Task[] }>(`${getApiBaseUrl()}/tasks`, { params });
  }

  createTask(payload: {
    title: string;
    description?: string;
    status?: TaskStatus;
    assignedTo?: string;
  }) {
    return this.http.post<{ task: Task }>(`${getApiBaseUrl()}/tasks`, payload);
  }

  updateTask(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      status: TaskStatus;
      assignedTo: string;
    }>
  ) {
    return this.http.put<{ task: Task }>(`${getApiBaseUrl()}/tasks/${id}`, payload);
  }

  deleteTask(id: string) {
    return this.http.delete<{ message: string }>(`${getApiBaseUrl()}/tasks/${id}`);
  }
}
