import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { isDemoEmail } from "@/lib/constants"
import { isNonEmptyString, optionalString, readJsonBody } from "@/lib/validation"

const SAFE_EMPLOYEE_SELECT = {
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
}

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const query = (searchParams.get("q") || "").trim()

    const where = query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { employeeId: { contains: query, mode: "insensitive" } },
            { department: { contains: query, mode: "insensitive" } },
            { jobTitle: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined

    const employees = await prisma.user.findMany({
      where,
      select: SAFE_EMPLOYEE_SELECT,
      orderBy: [{ department: "asc" }, { name: "asc" }],
    })

    return NextResponse.json(
      employees.map((emp) => ({ ...emp, isDemo: isDemoEmail(emp.email) }))
    )
  } catch (error) {
    console.error("Employees GET error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await readJsonBody(req)
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    const id = typeof body.id === "string" ? body.id.trim() : ""
    if (!isNonEmptyString(id, 100)) {
      return NextResponse.json({ error: "Valid employee ID is required" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true },
    })

    if (!existing) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 })
    }

    // Disallow changing email or password on demo accounts (and in general via this endpoint)
    if (
      isDemoEmail(existing.email) &&
      (body.password !== undefined ||
        (body.email !== undefined &&
          String(body.email).trim().toLowerCase() !== existing.email.toLowerCase()))
    ) {
      return NextResponse.json(
        { error: "Email and password cannot be changed on demo accounts" },
        { status: 403 }
      )
    }

    const jobTitle = optionalString(body.jobTitle, 120)
    const department = optionalString(body.department, 100)
    const jobDetails = optionalString(body.jobDetails, 240)

    if (jobTitle === undefined || department === undefined || jobDetails === undefined) {
      return NextResponse.json({ error: "Invalid field values" }, { status: 400 })
    }

    const data = { jobTitle, department, jobDetails }

    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : ""
      if (!isNonEmptyString(name, 120)) {
        return NextResponse.json({ error: "Name must be non-empty" }, { status: 400 })
      }
      data.name = name
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: SAFE_EMPLOYEE_SELECT,
    })

    return NextResponse.json({ ...updated, isDemo: isDemoEmail(updated.email) })
  } catch (error) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 })
    }
    console.error("Employees PUT error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
