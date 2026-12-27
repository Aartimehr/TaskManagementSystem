# TaskMaster

A full-stack team task manager: invite your team, assign tasks, track time and meeting attendance.

**Stack:** React 19, Vite, React Router, Axios · Node.js, Express 5, Sequelize · MySQL · JWT, bcrypt

## Features

- Accounts with hashed passwords and token-based sessions
- Create, edit, complete and delete tasks
- Priorities, due dates and overdue warnings
- Home overview with a month calendar, reminders, pending tasks and optional desktop notifications
- Search, status filters, sorting and a progress summary
- Team invites by single-use link (7 days), emailed if SMTP is configured
- Task assignment: members can complete and time their tasks, but not edit or delete them
- Start/stop time tracking, one running timer per person
- Meetings with your Meet, Zoom or Teams link; attendance is recorded on **Join** and the host can correct it
- Per-member report: tasks done, time per task, meetings attended
- Voice-only huddles in the browser (WebRTC): start one instantly or schedule it, with mute and a live participant list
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
| POST | `/api/tasks/:id/timer` | Start or stop the timer |
| GET, POST | `/api/team` | Team report; invite a member |
| POST | `/api/team/accept` | Accept an invite |
| POST, DELETE | `/api/team/:id/invite`, `/api/team/:id` | New invite link; remove a member |
| GET, POST | `/api/meetings` | List or schedule meetings |
| POST | `/api/meetings/:id/join` | Record attendance and get the link |
| PUT | `/api/meetings/:id/attendance/:userId` | Host corrects attendance |
| DELETE | `/api/meetings/:id` | Delete a meeting |

## Deploy on Vercel

One project serves both the frontend and the API (`vercel.json`, `api/index.js`). Keep the root directory at the repository root.

1. Create a hosted MySQL database.
2. Set `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET` and `CLIENT_ORIGIN` (the site address, used in invite links). Add the `SMTP_*` values from `.env.example` to email invites.
3. Redeploy.

## Known limits

- The login token is kept in `localStorage`; an httpOnly cookie would be safer against cross-site scripting.
- The task list is not paginated.
- There is no password reset.
- Huddles connect browsers directly, which suits small groups. Some networks need a TURN server (`VITE_ICE_SERVERS`).
- Sign-up does not verify email addresses.
- Attendance shows who clicked Join, not how long they stayed.
- Time tracking relies on people starting and stopping the timer.
