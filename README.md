# Staff Appointment Booking Portal (MERN Stack)

A full-stack academic appointment scheduling and management web application built with **MongoDB, Express.js, React.js, and Node.js (MERN)**. It digitizes student–faculty appointment coordination in higher education institutions with real-time slot availability, atomic conflict prevention, star ratings, role-based dashboards, and an **automated 48-hour escalation monitor**.

---

## Core Features & Workflows

### 1. Student Module (`/student`)
- **Registration & JWT Authentication**: Students register with name, email, password, department, and optional student ID.
- **Faculty Discovery & Search**: Search faculty members by name, department, or designation and inspect their bio, office room, average star rating, and open slot count.
- **Real-Time Slot Booking**: View date-grouped open vs. booked slots and submit an appointment request with a meeting purpose (`Pending` state).
- **Double-Booking Protection**: Atomic MongoDB slot claiming prevents two students from booking the same slot simultaneously and prevents a student from booking overlapping times across different faculty.
- **Tracking, Cancellation & Ratings**: Track appointment status (`Pending`, `Accepted`, `Completed`, `Rejected`, `Cancelled`), view faculty remarks, cancel pending requests (releasing the slot), and submit 1–5 star ratings + feedback on `Completed` sessions.

### 2. Faculty Module (`/faculty`)
- **Availability Slot Management**: Publish single time slots or automatically split a time window (e.g., `10:00–12:00`) into uniform 20, 30, 45, or 60-minute slots. Overlapping slot creation is blocked.
- **Request Handling**: Accept or reject pending student requests with optional remarks. Rejecting an appointment automatically releases the slot (`isBooked: false`) for other students.
- **Completion & Rating Insights**: Mark accepted appointments as `Completed`, view student reviews, and update faculty profile details (`designation`, `officeRoom`, `bio`).

### 3. Administrator Module (`/admin/login` & `/admin`)
- **Dedicated Admin Login**: Administrators sign in through `/admin/login` (public self-registration as admin is disabled).
- **System-Level Dashboard**: Monitor total appointments, status breakdown, overall portal average rating, and faculty-wise appointment volume & average ratings.
- **Automated 48-Hour Escalation Monitor**:
  - An hourly `node-cron` background scheduler (`0 * * * *`) scans for `Pending` appointments older than 48 hours and flags them (`isEscalated: true`).
  - Administrators can trigger an immediate manual scan via the **Check Now (48h Escalations)** button (`POST /api/admin/escalations/check`).
  - Escalations can be reviewed and resolved (`resolve-only` or `force-reject` which also releases the blocked slot) with mandatory administrative resolution notes and an audit trail (`EscalationLog`).

---

## Technologies Used

- **Frontend**: React 18, React Router v7, Vite, Lucide React, CSS3 (custom design system)
- **Backend**: Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `node-cron`, `helmet`, `cors`, `morgan`
- **Database**: MongoDB
- **Testing**: Node.js built-in test runner (`node:test`), `supertest`

---

## Application Architecture

```text
mern/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── api/http.js             # Fetch wrapper with JWT header & error parsing
│   │   ├── components/             # Navbar, ProtectedRoute, StarRating, StatusBadge
│   │   ├── context/AuthContext.jsx # Session persistence & role-aware auth helpers
│   │   ├── pages/                  # Landing, Login, AdminLogin, Register, Dashboards
│   │   └── styles/index.css        # Responsive academic SaaS UI styles
│   └── vite.config.js              # Dev server & /api proxy to Express
├── server/                         # Express + MongoDB backend
│   ├── src/
│   │   ├── config/                 # Environment config & MongoDB connection
│   │   ├── controllers/            # Auth, Faculty, Slot, Appointment, Admin handlers
│   │   ├── middleware/             # JWT protect, RBAC authorize, centralized errorHandler
│   │   ├── models/                 # User, AvailabilitySlot, Appointment, EscalationLog
│   │   ├── routes/                 # REST API route definitions
│   │   ├── seed/                   # Default admin & realistic demo dataset seeder
│   │   ├── services/               # 48h escalation cron service & rating aggregation
│   │   ├── utils/                  # AppError, asyncHandler, date/time validators
│   │   ├── app.js                  # Express app export (shared by server & tests)
│   │   └── server.js               # HTTP listener & hourly escalation scheduler
│   └── tests/api.test.js           # End-to-end API & DB integration test suite
└── package.json                    # Convenience scripts across client & server
```

### Key API Endpoints

| Area | Method & Path | Access | Purpose |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/register` | Public | Register Student or Faculty |
| Auth | `POST /api/auth/login` | Public | Student / Faculty login |
| Auth | `POST /api/auth/admin/login` | Public | Dedicated Admin login |
| Auth | `GET /api/auth/me`, `PATCH /api/auth/me` | Authenticated | View / update profile |
| Faculty | `GET /api/faculty`, `GET /api/faculty/:id` | Public | Search faculty & view reviews |
| Slots | `GET /api/slots/faculty/:facultyId` | Public | View faculty slots |
| Slots | `POST /api/slots`, `GET /api/slots/me`, `DELETE /api/slots/:id` | Faculty | Publish, view, or delete unbooked slots |
| Appointments | `POST /api/appointments`, `GET /api/appointments/my` | Student | Book slot & track requests |
| Appointments | `PATCH /api/appointments/:id/cancel`, `POST /api/appointments/:id/rate` | Student | Cancel pending / rate completed (1–5) |
| Appointments | `GET /api/appointments/faculty`, `PATCH /api/appointments/:id/status` | Faculty | Accept, Reject (releases slot), Complete |
| Admin | `GET /api/admin/overview`, `GET /api/admin/faculty-stats` | Admin | System & faculty analytics |
| Admin | `GET /api/admin/escalations`, `POST /api/admin/escalations/check` | Admin | View 48h escalations & Check Now |
| Admin | `PATCH /api/admin/escalations/:id/resolve` | Admin | Resolve or force-reject escalation |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested with v22.19.0)
- **npm** v9+
- **MongoDB** v6+ running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Create `server/.env` from `server/.env.example`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/staff_appointment_portal
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ESCALATION_HOURS=48
ADMIN_EMAIL=admin@university.edu
ADMIN_PASSWORD=Admin@123
```

*(Optional)* Create `client/.env` from `client/.env.example` if deploying frontend and backend on separate origins:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed Demo Data
Seeds 1 Admin, 4 Faculty members, 3 Students, upcoming slots, completed rated appointments, and an overdue `Pending` request (54 hours old) for testing the 48-hour escalation check:
```bash
npm run seed
```

Demo accounts created by the seeder:
- **Admin** (`/admin/login`): `admin@university.edu` / `Admin@123`
- **Faculty** (`/login`): `ananya.krishnan@university.edu` / `Password@123`
- **Student** (`/login`): `elakkiya@student.edu` / `Password@123`

---

## Running & Testing the Application

### Start Backend API (Terminal 1)
```bash
npm run dev:server
```
API listens on `http://localhost:5000` and activates the hourly 48-hour escalation scheduler.

### Start React Frontend (Terminal 2)
```bash
npm run dev:client
```
Open `http://localhost:5173` in your browser.

### Run Backend Integration Tests
Requires MongoDB running locally (uses an isolated `staff_appointment_portal_test` database and drops it after completion):
```bash
npm run test:server
```

### Build Frontend for Production
```bash
npm run build:client
```

---

## Known Limitations
- **Email / Push Notifications**: Escalations and appointment status updates are surfaced inside the web dashboards and audit logs rather than sent via external SMTP email or SMS.
- **Single-Timezone Date Strings**: Slot dates are stored as `YYYY-MM-DD` strings and times as `HH:mm` (24-hour campus local time) assuming a single campus timezone.
- **No Self-Service Password Reset**: Password reset via email token is not implemented in this version.

---

## Screenshots / Demonstration

### Landing Page
![Landing Page](docs/screenshots/01-landing.png)

### Student Portal – Faculty Search & Booking
![Student Portal](docs/screenshots/02-student-portal.png)

### Faculty Dashboard – Requests, Reviews & Ratings
![Faculty Dashboard](docs/screenshots/03-faculty-dashboard.png)

### Administrator Command Center – Automated 48-Hour Escalations
![Admin Escalations Dashboard](docs/screenshots/04-admin-escalations.png)

---

## AI Development Experience (Code0)

I used the Code0 VS Code extension (`frigga.code0`) during development to explore the repo, review logic, and plan changes. I treated its output as a starting point and checked every change myself before keeping it.

### Activity 1: Slot Conflict & Atomic Booking Review
- **How Code0 Helped**: I asked Code0 to [review my booking controller for race conditions / explain how overlapping slots could be double-booked]. It [suggested using an atomic `findOneAndUpdate` with a status condition / pointed out X].
- **What I Independently Verified**: I [booked the same slot from two browser sessions / sent parallel requests in Postman] to confirm only one booking succeeded, and I checked that the overlap query rejects partially overlapping time ranges.

### Activity 2: 48-Hour Escalation Service & Cron Setup
- **How Code0 Helped**: I asked Code0 to [explain / review] my `runEscalationCheck` function and the cron schedule that flags pending appointments older than 48 hours.
- **What I Independently Verified**: I tested `runEscalationCheck` by [creating appointments with backdated timestamps / lowering the threshold temporarily]. I also checked how Mongoose handles `createdAt` immutability so that backdating wouldn't corrupt real data.

### Activity 3: React Dashboard Component Refactoring / Validation
- **How Code0 Helped**: I asked Code0 to [refactor the dashboard component / suggest form validation for the booking form].
- **What I Independently Verified**: I tested the Student, Staff, and Admin flows in the browser, including [empty inputs, expired slots, wrong-role access].
