import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import PayrollClient from "./PayrollClient"
import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function PayrollPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")

  const isAdmin = session.user.role === "ADMIN"

  const [payrollRecords, employees] = await Promise.all([
    isAdmin
      ? prisma.payroll.findMany({
          include: { user: { select: { name: true, employeeId: true, department: true } } },
          orderBy: [{ year: "desc" }, { month: "desc" }],
        })
      : prisma.payroll.findMany({
          where: { userId: session.user.id },
          orderBy: [{ year: "desc" }, { month: "desc" }],
        }),
    isAdmin
      ? prisma.user.findMany({
          select: { id: true, name: true, employeeId: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ])

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Payroll &amp; Salary Management</h2>
          <p className={styles.pageSubtitle}>
            {isAdmin
              ? "Generate monthly payslips and track disbursement status."
              : "Review your monthly salary breakdowns and payment history."}
          </p>
        </div>
      </div>

      <PayrollClient payrollRecords={payrollRecords} isAdmin={isAdmin} employees={employees} />
    </div>
  )
}
