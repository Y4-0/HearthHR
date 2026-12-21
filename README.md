<div align="center">

# ✦ HearthHR

**A modern, full-stack Human Resource Management System built with Next.js, Prisma, and PostgreSQL.**  
*Live dashboards, attendance tracking, leave workflows, payroll slips, and CSV analytics—wrapped in a calm espresso-dark & alabaster-light interface.*

`Next.js 16` · `React 19` · `Prisma 5` · `PostgreSQL (Neon)` · `NextAuth.js v4` · `Lucide Icons`

### **[ ✦ Live Preview → ](https://i0a93pwbviz5atltekktevqa.sin.prisma.build)**

</div>

## ⚡ Try the Live Demo

Use the **1-click Demo Admin / Demo Employee** buttons on `/auth/signin`, or log in directly:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin / HR** | `admin@hrms.com` | `admin123` |
| **Employee** | `employee@hrms.com` | `emp123` |

*(Seeded with 8 realistic employees, 7 days of attendance logs, leave requests across all statuses, and 2 months of payroll history. Demo credentials are protected from edits.)*

## ✨ What's Inside

- **Role-Based Portals & Auth:** NextAuth.js v4 JWT sessions + bcrypt hashing, middleware route protection, safe public sign-up (always `EMPLOYEE`), and separate **Admin** & **Employee** dashboards.
- **Live Metrics & Visual Reports:** Real-time Prisma KPIs, pure CSS 7-day attendance & department headcount charts, and RFC-4180 **CSV exports** for employees, attendance, leaves, and payroll.
- **Core HR Modules:**
  - **Employee Directory (`/dashboard/admin/employees`):** Search, department filter, and inline modal editing for titles, departments, and notes.
  - **Attendance (`/dashboard/attendance`):** One-click daily check-in/check-out normalized to UTC midnight.
  - **Leave Management (`/dashboard/leave`):** Paid, Sick, and Unpaid leave applications with an Admin approval/rejection comment modal.
  - **Payroll (`/dashboard/payroll`):** Monthly salary slip generation with deductions, payment status tracking, and read-only employee payslips.
- **Thoughtful UI:** Warm espresso dark mode & alabaster light mode (persisted with zero flash), responsive mobile drawer, and clean CSS Modules.

## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router) & React 19 |
| **Database & ORM** | PostgreSQL (Neon) + Prisma 5 |
| **Authentication** | NextAuth.js v4 + bcrypt |
| **Styling & Icons** | CSS Modules + Lucide React |
| **Notifications** | Nodemailer (logs safely to console if `SMTP_HOST` isn't set) |

## 🚀 Run Locally

```bash
# 1. Clone and install
git clone https://github.com/Y4-0/HRMS.git
cd HRMS
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill in DATABASE_URL, NEXTAUTH_SECRET (openssl rand -base64 32), and NEXTAUTH_URL

# 3. Generate Prisma client, migrate & seed demo data
npx prisma generate
npx prisma migrate dev --name init
node prisma/seed.js

# 4. Start dev server
npm run dev
```

Open **`http://localhost:3000`** in your browser.

## 📄 License

MIT
