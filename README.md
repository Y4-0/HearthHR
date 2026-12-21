# HearthHR — Human Resource Management System

A full-stack Human Resource Management System built with **Next.js 16 (App Router)**, **Prisma 5**, **NextAuth.js v4**, and **PostgreSQL**. HearthHR streamlines employee onboarding, daily attendance tracking, leave approvals, payroll generation, and workforce reporting inside a calm, warm-dark interface with a toggleable alabaster light mode.

---

## Features

### Authentication & Access Control
- **Credentials Login:** NextAuth.js v4 with bcrypt password hashing and JWT sessions.
- **Role-Based Access Control:** Separate `ADMIN` and `EMPLOYEE` portals protected by middleware and server-side session checks.
- **1-Click Portfolio Demo Access:** Sign in instantly as a demo Admin or demo Employee from `/auth/signin` (email and password edits are locked on demo accounts).
- **Safe Public Sign-Up:** New registrations are always assigned the `EMPLOYEE` role with full server-side validation.

### Live Dashboards & Analytics
- **Admin Overview (`/dashboard/admin`):** Real-time Prisma metrics (headcount, pending leaves, today's UTC attendance, queued payroll) plus pure CSS bar charts for 7-day attendance trends and department headcount.
- **Employee Portal (`/dashboard/employee`):** Personal quick-access cards showing today's check-in status, pending leaves, and latest payslip.
- **Reports & CSV Export (`/dashboard/admin/reports`):** Attendance, department, leave, and payroll summary charts with RFC-4180 CSV downloads.

### Core HR Modules
- **Employee Directory (`/dashboard/admin/employees`):** Admin-only search and department filtering with inline modal editing for job title, department, and employment notes.
- **Profile Management (`/dashboard/profile`):** Employees view their role details and edit personal contact information.
- **Attendance Tracking (`/dashboard/attendance`):** One-click check-in/check-out normalized to UTC midnight to enforce the `@@unique([userId, date])` constraint consistently across timezones.
- **Leave Management (`/dashboard/leave`):** Employees apply for Paid, Sick, or Unpaid time off; admins approve or reject requests via a comment modal.
- **Payroll Management (`/dashboard/payroll`):** Admins generate monthly salary slips with strict numeric/range validation and mark pending entries as paid; employees view read-only payslips.

### Design & UX
- **Warm Dark & Light Theme:** Warm espresso charcoal default theme and crisp alabaster light theme with muted slate blue accents, persisted in `localStorage` with a no-flash bootstrap script.
- **Responsive Layout:** Sticky sidebar on desktop with a collapsible drawer on mobile and horizontally scrollable data tables.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19)
- **Database:** PostgreSQL
- **ORM:** Prisma 5
- **Authentication:** NextAuth.js v4
- **Icons:** Lucide React
- **Email:** Nodemailer (falls back gracefully to console logging when `SMTP_HOST` is omitted)
- **Styling:** CSS Modules with semantic CSS custom properties

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- A PostgreSQL database (e.g., [Neon](https://neon.tech/), [Supabase](https://supabase.com/), or local PostgreSQL)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your `DATABASE_URL`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL`:
   ```bash
   cp .env.example .env
   ```
   Generate a secret with:
   ```bash
   openssl rand -base64 32
   ```

3. **Generate the Prisma client, create the initial PostgreSQL migration, and seed sample data:**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   node prisma/seed.js
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Open the app:**
   Visit [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts (Seeded by `prisma/seed.js`)

The seed script populates 8 realistic employees across multiple departments along with attendance logs, leave requests, and two months of payroll history.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hrms.com` | `admin123` |
| **Employee** | `employee@hrms.com` | `emp123` |

> **Note:** When deploying publicly as a portfolio demo, remember to configure `SMTP_*` only if you want real emails sent; otherwise email notifications are safely logged to stdout without interrupting database updates.

---

## Verification Scripts

```bash
npm run lint
npm run build
```

---

## License
MIT
