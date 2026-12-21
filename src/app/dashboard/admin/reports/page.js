import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import ReportsClient from "./ReportsClient"
import styles from "../../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function ReportsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")
  if (session.user.role !== "ADMIN") redirect("/dashboard/employee")

  const [users, attendances, leaves, payrolls] = await Promise.all([
    prisma.user.findMany({
      select: {
        employeeId: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        department: true,
        jobDetails: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.attendance.findMany({
      include: { user: { select: { name: true, employeeId: true, department: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.leaveRequest.findMany({
      include: { user: { select: { name: true, employeeId: true, department: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payroll.findMany({
      include: { user: { select: { name: true, employeeId: true, department: true } } },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    }),
  ])

  const serializedAttendances = attendances.map((a) => ({
    ...a,
    date: a.date.toISOString(),
    checkIn: a.checkIn ? a.checkIn.toISOString() : null,
    checkOut: a.checkOut ? a.checkOut.toISOString() : null,
  }))

  const serializedLeaves = leaves.map((l) => ({
    ...l,
    startDate: l.startDate.toISOString(),
    endDate: l.endDate.toISOString(),
  }))

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Reports &amp; Analytics</h2>
          <p className={styles.pageSubtitle}>
            Visual workforce summaries and one-click CSV exports across every HR module.
          </p>
        </div>
      </div>

      <ReportsClient
        users={users}
        attendances={serializedAttendances}
        leaves={serializedLeaves}
        payrolls={payrolls}
      />
    </div>
  )
}
