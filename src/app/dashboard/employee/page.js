import Link from "next/link"
import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { User, Clock, CalendarDays, Wallet, ArrowRight } from "lucide-react"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getUtcMidnight, formatCurrency } from "@/lib/constants"
import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function EmployeeDashboard() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")

  const todayUtc = getUtcMidnight()

  const [profile, todayAttendance, pendingLeaveCount, latestPayroll] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { jobTitle: true, department: true, employeeId: true },
    }),
    prisma.attendance.findUnique({
      where: { userId_date: { userId: session.user.id, date: todayUtc } },
      select: { status: true, checkIn: true, checkOut: true },
    }),
    prisma.leaveRequest.count({
      where: { userId: session.user.id, status: "Pending" },
    }),
    prisma.payroll.findFirst({
      where: { userId: session.user.id },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      select: { month: true, year: true, netSalary: true, status: true },
    }),
  ])

  const attendanceStatus = todayAttendance
    ? todayAttendance.checkOut
      ? "Checked Out"
      : todayAttendance.status
    : "Not Checked In"

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Employee Portal</h2>
          <p className={styles.pageSubtitle}>
            {profile?.jobTitle ? `${profile.jobTitle}` : "Team Member"}
            {profile?.department ? ` · ${profile.department}` : ""}
            {profile?.employeeId ? ` · ${profile.employeeId}` : ""}
          </p>
        </div>
      </div>

      <div className={styles.cardGrid}>
        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>My Profile</span>
            <span className={styles.statIcon}>
              <User size={17} />
            </span>
          </div>
          <p className={styles.cardDescription}>
            View your role details and keep your contact information up to date.
          </p>
          <Link href="/dashboard/profile" className={styles.statLink}>
            Go to Profile <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Today&apos;s Attendance</span>
            <span className={`${styles.statIcon} ${styles.statIconSuccess}`}>
              <Clock size={17} />
            </span>
          </div>
          <p className={styles.cardValue} style={{ fontSize: "1.45rem" }}>
            {attendanceStatus}
          </p>
          <p className={styles.statMeta}>Check in, check out, and review recent logs</p>
          <Link href="/dashboard/attendance" className={styles.statLink}>
            Open Attendance <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Leave Requests</span>
            <span className={`${styles.statIcon} ${styles.statIconWarning}`}>
              <CalendarDays size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{pendingLeaveCount}</p>
          <p className={styles.statMeta}>
            Pending {pendingLeaveCount === 1 ? "request" : "requests"} awaiting review
          </p>
          <Link href="/dashboard/leave" className={styles.statLink}>
            Manage Leaves <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Latest Payslip</span>
            <span className={`${styles.statIcon} ${styles.statIconWarm}`}>
              <Wallet size={17} />
            </span>
          </div>
          <p className={styles.cardValue} style={{ fontSize: "1.6rem" }}>
            {latestPayroll ? formatCurrency(latestPayroll.netSalary) : "—"}
          </p>
          <p className={styles.statMeta}>
            {latestPayroll
              ? `${latestPayroll.month}/${latestPayroll.year} · ${latestPayroll.status}`
              : "No payslips generated yet"}
          </p>
          <Link href="/dashboard/payroll" className={styles.statLink}>
            View Payroll <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}
