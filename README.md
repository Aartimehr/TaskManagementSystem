# Task Management System (TaskMaster)

Register, log in and manage your own tasks, with due times and completion tracking.

**Stack:** React, Vite, Axios, React Router · Node.js, Express, Sequelize · MySQL · JWT, bcrypt

## What is in here

| Path | Contents |
| --- | --- |
| `Backend/index.js` | Express app and database setup |
| `Backend/config/db.js` | MySQL connection |
| `Backend/models/` | `User` and `Task` tables |
| `Backend/routes/`, `controllers/` | API endpoints and their logic |
| `Backend/middleware/` | Login token check |
| `frontend/src/pages/` | Home, Register, Login, Dashboard, Contact |
| `frontend/src/api.js` | API address and login token handling |

## API

| Method | Path | Does |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Get a login token |
| GET | `/api/tasks` | List your tasks |
| POST | `/api/tasks` | Add a task |
| PUT | `/api/tasks/:id` | Mark pending or completed |
| DELETE | `/api/tasks/:id` | Delete a task |

## Run locally

Needs Node.js and a MySQL server. Create the database once: `CREATE DATABASE task_manager_db;`

```bash
cd Backend
cp .env.example .env    # set DB_PASSWORD and JWT_SECRET
npm install
npm start

# in a second terminal
cd frontend
npm install
npm run dev
```

If your database already has a `Tasks` table from the old version, add the new column:

```sql
ALTER TABLE Tasks ADD COLUMN scheduledTime DATETIME NULL;
```

## Deploy on Vercel

1. Create a hosted MySQL database.
2. Backend project, root `Backend`: set `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `CLIENT_ORIGIN`.
3. Frontend project, root `frontend`: set `VITE_API_URL` to the backend address (no trailing slash), then redeploy.
