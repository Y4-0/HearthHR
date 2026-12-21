import Link from "next/link"
import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { Users, CalendarDays, Clock, Wallet, ArrowRight, BarChart3 } from "lucide-react"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getUtcMidnight, formatCurrency } from "@/lib/constants"
import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")
  if (session.user.role !== "ADMIN") redirect("/dashboard/employee")

  const todayUtc = getUtcMidnight()
  const sevenDaysAgo = getUtcMidnight(new Date(todayUtc.getTime() - 6 * 24 * 60 * 60 * 1000))

  const [
    totalEmployees,
    pendingLeaves,
    todayPresentCount,
    pendingPayrollCount,
    usersByDept,
    recentAttendance,
    pendingPayrollSum,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.leaveRequest.count({ where: { status: "Pending" } }),
    prisma.attendance.count({
      where: {
        date: todayUtc,
        status: { in: ["Present", "Half-day"] },
      },
    }),
    prisma.payroll.count({ where: { status: "Pending" } }),
    prisma.user.groupBy({
      by: ["department"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.attendance.findMany({
      where: { date: { gte: sevenDaysAgo } },
      select: { date: true, status: true },
    }),
    prisma.payroll.aggregate({
      where: { status: "Pending" },
      _sum: { netSalary: true },
    }),
  ])

  const maxDeptCount = Math.max(1, ...usersByDept.map((d) => d._count.id))

  // Build last 7 UTC days column chart
  const dailySeries = []
  for (let offset = 6; offset >= 0; offset--) {
    const day = new Date(todayUtc.getTime() - offset * 24 * 60 * 60 * 1000)
    const key = day.toISOString().slice(0, 10)
    const count = recentAttendance.filter(
      (a) =>
        new Date(a.date).toISOString().slice(0, 10) === key &&
        (a.status === "Present" || a.status === "Half-day")
    ).length
    dailySeries.push({
      key,
      label: day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      count,
    })
  }
  const maxDailyCount = Math.max(1, totalEmployees, ...dailySeries.map((d) => d.count))

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Admin Overview</h2>
          <p className={styles.pageSubtitle}>
            Live workforce metrics, pending approvals, and department snapshots.
          </p>
        </div>
        <Link href="/dashboard/admin/reports" className={`${styles.btnSecondary} ${styles.btnSm}`}>
          <BarChart3 size={15} />
          <span>Reports & CSV</span>
        </Link>
      </div>

      <div className={styles.cardGrid}>
        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Total Employees</span>
            <span className={styles.statIcon}>
              <Users size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{totalEmployees}</p>
          <p className={styles.statMeta}>Across {usersByDept.length || 1} departments</p>
          <Link href="/dashboard/admin/employees" className={styles.statLink}>
            Manage Employees <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Pending Leaves</span>
            <span className={`${styles.statIcon} ${styles.statIconWarning}`}>
              <CalendarDays size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{pendingLeaves}</p>
          <p className={styles.statMeta}>Awaiting admin review</p>
          <Link href="/dashboard/leave" className={styles.statLink}>
            Review Requests <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Today&apos;s Attendance</span>
            <span className={`${styles.statIcon} ${styles.statIconSuccess}`}>
              <Clock size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>
            {todayPresentCount} / {totalEmployees}
          </p>
          <p className={styles.statMeta}>
            {totalEmployees > 0
              ? `${Math.round((todayPresentCount / totalEmployees) * 100)}% checked in (UTC)`
              : "No employees yet"}
          </p>
          <Link href="/dashboard/attendance" className={styles.statLink}>
            View Attendance <ArrowRight size={14} />
          </Link>
        </div>

        <div className={`${styles.card} ${styles.cardInteractive}`}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Payroll Pending</span>
            <span className={`${styles.statIcon} ${styles.statIconWarm}`}>
              <Wallet size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{pendingPayrollCount}</p>
          <p className={styles.statMeta}>
            {formatCurrency(pendingPayrollSum._sum.netSalary || 0)} queued
          </p>
          <Link href="/dashboard/payroll" className={styles.statLink}>
            Manage Payroll <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className={styles.twoColGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Attendance — Last 7 Days</h3>
              <p className={styles.cardDescription}>Employees marked Present or Half-day (UTC)</p>
            </div>
          </div>
          <div className={styles.columnChart} aria-label="Attendance last 7 days bar chart">
            {dailySeries.map((item) => {
              const pct = Math.round((item.count / maxDailyCount) * 100)
              return (
                <div key={item.key} className={styles.columnGroup}>
                  <span className={styles.columnValue}>{item.count}</span>
                  <div className={styles.columnTrack}>
                    <div
                      className={styles.columnFill}
                      style={{ height: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                      title={`${item.key}: ${item.count} present`}
                    />
                  </div>
                  <span className={styles.columnLabel}>{item.label}</span>
                </div>
              )
            })}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Headcount by Department</h3>
              <p className={styles.cardDescription}>Active employee distribution</p>
            </div>
          </div>
          {usersByDept.length === 0 ? (
            <p className={styles.emptyState}>No department data yet.</p>
          ) : (
            <div className={styles.barList}>
              {usersByDept.map((dept, index) => {
                const label = dept.department || "Unassigned"
                const count = dept._count.id
                const pct = Math.round((count / maxDeptCount) * 100)
                return (
                  <div key={label} className={styles.barRow}>
                    <div className={styles.barMeta}>
                      <span className={styles.barLabel}>{label}</span>
                      <span className={styles.barValue}>
                        {count} {count === 1 ? "person" : "people"}
                      </span>
                    </div>
                    <div className={styles.barTrack}>
                      <div
                        className={`${styles.barFill} ${
                          index % 2 === 1 ? styles.barFillSecondary : ""
                        }`}
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
