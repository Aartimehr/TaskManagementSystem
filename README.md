# TaskMaster

A full-stack task manager: sign up, then plan tasks with priorities and due dates.

**Stack:** React 19, Vite, React Router, Axios · Node.js, Express 5, Sequelize · MySQL · JWT, bcrypt

## Features

- Accounts with hashed passwords and token-based sessions
- Create, edit, complete and delete tasks
- Priorities, due dates and overdue warnings
- Search, status filters, sorting and a progress summary
- Responsive layout that follows the system's light or dark setting

## Engineering highlights

- Each task query is scoped to the logged-in user, and tests check that users cannot reach each other's tasks
- Server-side input validation, rate-limited login and registration, security headers (Helmet)
- API tests run against a real MySQL server
- GitHub Actions workflow for tests, lint and build

## Try it (no database install needed)

Needs Node.js 22. Run each block in its own terminal.

```bash
cd Backend
npm install
npm run demo      # temporary MySQL, erased on exit; the first run downloads it
```

```bash
cd frontend
npm install
npm run dev       # open http://localhost:5173
```

## Run with your own MySQL

Create the database (`CREATE DATABASE task_manager_db;`), copy `Backend/.env.example` to `Backend/.env`, fill it in, then use `npm start` instead of `npm run demo`. Tables and newly added columns are created automatically.

## Tests

```bash
cd Backend
npm test
```

## Project layout

| Path | Contents |
| --- | --- |
| `Backend/index.js` | Express app and middleware |
| `Backend/routes`, `controllers` | Endpoints, validation and logic |
| `Backend/models`, `config` | Tables and database setup |
| `Backend/test` | API tests |
| `frontend/src/pages`, `components` | Screens and UI pieces |
| `frontend/src/AuthProvider.jsx` | Login state |

## API

| Method | Path | Does |
| --- | --- | --- |
| GET | `/api/health` | Status check |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Get a login token |
| GET | `/api/tasks` | List your tasks |
| POST | `/api/tasks` | Add a task |
| PUT | `/api/tasks/:id` | Change any task field |
| DELETE | `/api/tasks/:id` | Delete a task |

## Deploy on Vercel

1. Create a hosted MySQL database.
2. Backend project, root `Backend`: set `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `CLIENT_ORIGIN`.
3. Frontend project, root `frontend`: set `VITE_API_URL` to the backend address (no trailing slash), then redeploy.

## Known limits

- The login token is kept in `localStorage`; an httpOnly cookie would be safer against cross-site scripting.
- The task list is not paginated.
- There is no password reset.
