import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { SocketService } from '../../services/socket.service';
import { Task, TaskStatus, TeamLeadOverview, User } from '../../models';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  assignableUsers: User[] = [];
  teamLeadsOverview: TeamLeadOverview[] = [];
  statusFilter: TaskStatus | 'all' = 'all';
  loading = true;
  saving = false;
  error = '';
  editingTaskId: string | null = null;
  showForm = false;
  liveUpdates = true;

  private socketSub?: Subscription;

  taskForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['pending' as TaskStatus, Validators.required],
    assignedTo: [''],
  });

  constructor(
    public auth: AuthService,
    private taskService: TaskService,
    private userService: UserService,
    private socketService: SocketService,
    private fb: FormBuilder
  ) {}

  get user() {
    return this.auth.currentUser();
  }

  ngOnInit(): void {
    this.socketService.connect();
    this.socketSub = this.socketService.taskUpdates$.subscribe((event) => {
      if (!this.liveUpdates) {
        return;
      }
      this.handleSocketEvent(event);
    });

    this.loadData();
  }

  ngOnDestroy(): void {
    this.socketSub?.unsubscribe();
    this.socketService.disconnect();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    const requests: Promise<void>[] = [
      new Promise((resolve, reject) => {
        this.taskService.getTasks(this.statusFilter).subscribe({
          next: (res) => {
            this.tasks = res.tasks;
            resolve();
          },
          error: (err) => reject(err),
        });
      }),
      new Promise((resolve, reject) => {
        this.userService.getAssignableUsers().subscribe({
          next: (res) => {
            this.assignableUsers = res.users;
            resolve();
          },
          error: (err) => reject(err),
        });
      }),
    ];

    if (this.user?.role === 'manager') {
      requests.push(
        new Promise((resolve, reject) => {
          this.userService.getTeamLeadsOverview().subscribe({
            next: (res) => {
              this.teamLeadsOverview = res.teamLeads;
              resolve();
            },
            error: (err) => reject(err),
          });
        })
      );
    }

    Promise.all(requests)
      .then(() => {
        this.loading = false;
      })
      .catch((err) => {
        this.loading = false;
        this.error = err.error?.message || 'Failed to load dashboard';
      });
  }

  onFilterChange(value: string): void {
    this.statusFilter = value as TaskStatus | 'all';
    this.loadData();
  }

  openCreateForm(): void {
    this.editingTaskId = null;
    this.showForm = true;
    this.taskForm.reset({
      title: '',
      description: '',
      status: 'pending',
      assignedTo: this.user?._id || '',
    });
  }

  openEditForm(task: Task): void {
    this.editingTaskId = task._id;
    this.showForm = true;
    const assignedId =
      typeof task.assignedTo === 'string' ? task.assignedTo : task.assignedTo._id;

    this.taskForm.reset({
      title: task.title,
      description: task.description,
      status: task.status,
      assignedTo: assignedId,
    });
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingTaskId = null;
    this.taskForm.reset();
  }

  saveTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    const value = this.taskForm.getRawValue();
    const payload = {
      title: value.title!,
      description: value.description || '',
      status: value.status as TaskStatus,
      assignedTo: value.assignedTo || undefined,
    };

    const request = this.editingTaskId
      ? this.taskService.updateTask(this.editingTaskId, payload)
      : this.taskService.createTask(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.cancelForm();
        this.loadData();
      },
      error: (err) => {
        this.saving = false;
        this.error = err.error?.message || 'Failed to save task';
      },
    });
  }

  toggleComplete(task: Task): void {
    const newStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    this.taskService.updateTask(task._id, { status: newStatus }).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        this.error = err.error?.message || 'Failed to update status';
      },
    });
  }

  deleteTask(task: Task): void {
    if (!confirm(`Delete task "${task.title}"?`)) {
      return;
    }

    this.taskService.deleteTask(task._id).subscribe({
      next: () => this.loadData(),
      error: (err) => {
        this.error = err.error?.message || 'Failed to delete task';
      },
    });
  }

  logout(): void {
    this.auth.logout();
  }

  displayUser(user: User | string): string {
    if (typeof user === 'string') {
      return user;
    }
    return `${user.username} (${user.role.replace('_', ' ')})`;
  }

  roleLabel(role: string): string {
    return role.replace('_', ' ');
  }

  canReassign(): boolean {
    return this.user?.role === 'manager' || this.user?.role === 'team_lead';
  }

  private handleSocketEvent(event: {
    event: 'created' | 'updated' | 'deleted';
    task: Task | { _id: string };
  }): void {
    if (event.event === 'deleted') {
      this.tasks = this.tasks.filter((t) => t._id !== event.task._id);
      if (this.user?.role === 'manager') {
        this.teamLeadsOverview = this.teamLeadsOverview.map((overview) => ({
          ...overview,
          tasks: overview.tasks.filter((t) => t._id !== event.task._id),
        }));
      }
      return;
    }

    const task = event.task as Task;
    const index = this.tasks.findIndex((t) => t._id === task._id);

    if (index >= 0) {
      this.tasks[index] = task;
    } else if (this.statusFilter === 'all' || this.statusFilter === task.status) {
      this.tasks = [task, ...this.tasks];
    }

    if (this.user?.role === 'manager') {
      this.userService.getTeamLeadsOverview().subscribe({
        next: (res) => {
          this.teamLeadsOverview = res.teamLeads;
        },
      });
    }
  }
}
