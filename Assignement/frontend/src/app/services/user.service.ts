import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { getApiBaseUrl } from '../config/api.config';
import { TeamLeadOverview, User } from '../models';

@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(private http: HttpClient) {}

  getUsers() {
    return this.http.get<{ users: User[] }>(`${getApiBaseUrl()}/users`);
  }

  getTeamLeadsOverview() {
    return this.http.get<{ teamLeads: TeamLeadOverview[] }>(
      `${getApiBaseUrl()}/users/team-leads`
    );
  }

  getAssignableUsers() {
    return this.http.get<{ users: User[] }>(`${getApiBaseUrl()}/users/assignable`);
  }
}
