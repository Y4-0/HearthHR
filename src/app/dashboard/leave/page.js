import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import LeaveClient from "./LeaveClient"
import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function LeavePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")

  const isAdmin = session.user.role === "ADMIN"

  const leaveRequests = isAdmin
    ? await prisma.leaveRequest.findMany({
        include: { user: { select: { name: true, employeeId: true, department: true } } },
        orderBy: { createdAt: "desc" },
      })
    : await prisma.leaveRequest.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      })

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Leave Management</h2>
          <p className={styles.pageSubtitle}>
            {isAdmin
              ? "Review pending time-off requests and leave feedback for employees."
              : "Apply for Paid, Sick, or Unpaid leave and track approval status."}
          </p>
        </div>
      </div>

      <LeaveClient leaveRequests={leaveRequests} isAdmin={isAdmin} />
    </div>
  )
}
