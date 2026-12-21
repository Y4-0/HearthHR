import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getUtcMidnight } from "@/lib/constants"
import AttendanceClient from "./AttendanceClient"
import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function AttendancePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")

  const isAdmin = session.user.role === "ADMIN"
  const todayUtc = getUtcMidnight()

  const [history, allHistory, todayRecord] = await Promise.all([
    prisma.attendance.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      take: 14,
    }),
    isAdmin
      ? prisma.attendance.findMany({
          include: { user: { select: { name: true, employeeId: true, department: true } } },
          orderBy: { date: "desc" },
          take: 30,
        })
      : Promise.resolve([]),
    prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: todayUtc,
        },
      },
    }),
  ])

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Attendance Tracking</h2>
          <p className={styles.pageSubtitle}>
            Daily clock-in and clock-out logs normalized to UTC midnight.
          </p>
        </div>
      </div>

      <AttendanceClient
        history={history}
        allHistory={allHistory}
        isAdmin={isAdmin}
        todayRecord={todayRecord}
      />
    </div>
  )
}
