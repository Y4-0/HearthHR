import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { isDemoEmail } from "@/lib/constants"
import EmployeesClient from "./EmployeesClient"
import styles from "../../dashboard.module.css"

export const dynamic = "force-dynamic"

export default async function EmployeesDirectoryPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/auth/signin")
  if (session.user.role !== "ADMIN") redirect("/dashboard/employee")

  const employees = await prisma.user.findMany({
    select: {
      id: true,
      employeeId: true,
      name: true,
      email: true,
      role: true,
      jobTitle: true,
      department: true,
      jobDetails: true,
      phone: true,
      address: true,
      createdAt: true,
    },
    orderBy: [{ department: "asc" }, { name: "asc" }],
  })

  const serialized = employees.map((emp) => ({
    ...emp,
    createdAt: emp.createdAt.toISOString(),
    isDemo: isDemoEmail(emp.email),
  }))

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Employee Directory</h2>
          <p className={styles.pageSubtitle}>
            Search your team, filter by department, and manage job titles and assignments.
          </p>
        </div>
      </div>

      <EmployeesClient initialEmployees={serialized} />
    </div>
  )
}
