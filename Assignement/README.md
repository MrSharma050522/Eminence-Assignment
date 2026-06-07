# Task Management Application (MEAN Stack)

A full-stack task management application built with **MongoDB**, **Express**, **Angular**, and **Node.js**. It includes JWT authentication, role-based authorization (Manager, Team Lead, Employee), task CRUD, form validation, status filtering, and real-time updates via WebSockets.

## Features

- **Authentication**: Register and login with JWT
- **Roles**:
  - **Manager**: View all users, team leads, and tasks; create, edit, delete, and reassign tasks
  - **Team Lead**: View and manage tasks for their team members and themselves
  - **Employee**: Create and edit only their own tasks (auto-assigned to self)
- **Task CRUD**: Create, read, update, delete tasks
- **Filtering**: Filter tasks by pending/completed status
- **Validation**: Server and client-side form validation
- **Real-time updates**: Socket.io broadcasts task changes to all connected clients (bonus)

## Project Structure

```
Assignement/
├── backend/          # Express + MongoDB API
├── frontend/         # Angular SPA
└── README.md
```

## Prerequisites

- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)

## Setup Instructions

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # edit if needed
npm run seed           # optional: load demo data
npm run dev
```

API runs at: `http://localhost:3000`

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

App runs at: `http://localhost:4200`

## Demo Accounts (after seeding)

Password for all accounts: `password123`

| Role       | Email               |
|------------|---------------------|
| Manager    | manager@example.com |
| Team Lead  | lead1@example.com   |
| Team Lead  | lead2@example.com   |
| Employee   | emp1@example.com    |
| Employee   | emp2@example.com    |
| Employee   | emp3@example.com    |

## API Endpoints

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login and receive JWT
- `GET /api/auth/me` - Get current user (protected)

### Tasks (protected)
- `GET /api/tasks?status=pending|completed|all` - List tasks
- `GET /api/tasks/:id` - Get single task
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Users (protected)
- `GET /api/users` - List users (manager/team lead)
- `GET /api/users/team-leads` - Manager view of team leads + tasks
- `GET /api/users/assignable` - Users available for task assignment

## Role Behavior

- **Employee** tasks are always assigned to themselves on create
- **Team Lead** can assign tasks to team members linked via `teamLead` field
- **Manager** can assign tasks to any user and sees team lead overview on dashboard

## Real-Time Updates

The backend emits `task:update` events via Socket.io when tasks are created, updated, or deleted. The Angular dashboard listens and refreshes the task list live.

## Deployment (Optional Bonus)

1. Host MongoDB on [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Deploy backend to Heroku/AWS/DigitalOcean
3. Set environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`
4. Build frontend: `npm run build`
5. Serve `frontend/dist` via static hosting or reverse proxy

## Tech Stack

- **Backend**: Express, Mongoose, JWT, bcryptjs, Socket.io, express-validator
- **Frontend**: Angular 18 (standalone components), Reactive Forms, Socket.io client
- **Database**: MongoDB
