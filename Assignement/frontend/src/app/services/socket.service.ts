import { Injectable, NgZone } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Subject } from 'rxjs';
import { getSocketUrl } from '../config/api.config';
import { Task } from '../models';

export interface TaskSocketEvent {
  event: 'created' | 'updated' | 'deleted';
  task: Task | { _id: string };
}

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket | null = null;
  private taskUpdates = new Subject<TaskSocketEvent>();

  taskUpdates$ = this.taskUpdates.asObservable();

  constructor(private zone: NgZone) {}

  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(getSocketUrl(), {
      transports: ['websocket'],
    });

    this.socket.on('task:update', (payload: TaskSocketEvent) => {
      this.zone.run(() => this.taskUpdates.next(payload));
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }
}
