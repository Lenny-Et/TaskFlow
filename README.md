# TaskFlow

A full-stack Kanban task management app with real-time updates.

## Stack
- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Real-time**: Socket.io
- **Auth**: JWT

## Project Structure
```
TaskFlow/
├── client/   → React frontend
└── server/   → Node.js backend
```

## Getting Started

### 1. Start the backend
```bash
cd server
npm install
cp .env.example .env   # fill in your DB credentials
npm run dev
```

### 2. Start the frontend
```bash
cd client
npm install
npm run dev
```

Frontend: http://localhost:5173  
Backend:  http://localhost:5000
