import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/mailer"
import { PAYROLL_STATUSES, formatCurrency } from "@/lib/constants"
import { isNonEmptyString, parseFiniteNumber, readJsonBody } from "@/lib/validation"

const SAFE_USER_SELECT = {
  name: true,
  email: true,
  employeeId: true,
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await readJsonBody(req)
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    const userId = typeof body.userId === "string" ? body.userId.trim() : ""
    const month = parseFiniteNumber(body.month)
    const year = parseFiniteNumber(body.year)
    const baseSalary = parseFiniteNumber(body.baseSalary)
    const deductions = body.deductions === "" || body.deductions === undefined || body.deductions === null
      ? 0
      : parseFiniteNumber(body.deductions)

    if (!isNonEmptyString(userId, 100)) {
      return NextResponse.json({ error: "Please select a valid employee" }, { status: 400 })
    }
    if (month === null || !Number.isInteger(month) || month < 1 || month > 12) {
      return NextResponse.json({ error: "Month must be an integer between 1 and 12" }, { status: 400 })
    }
    if (year === null || !Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: "Year must be between 2000 and 2100" }, { status: 400 })
    }
    if (baseSalary === null || baseSalary < 0) {
      return NextResponse.json({ error: "Base salary must be a non-negative number" }, { status: 400 })
    }
    if (deductions === null || deductions < 0) {
      return NextResponse.json({ error: "Deductions must be a non-negative number" }, { status: 400 })
    }
    if (deductions > baseSalary) {
      return NextResponse.json(
        { error: "Deductions cannot exceed base salary" },
        { status: 400 }
      )
    }

    const netSalary = Math.round((baseSalary - deductions) * 100) / 100

    const newPayroll = await prisma.payroll.create({
      data: {
        userId,
        month,
        year,
        baseSalary,
        deductions,
        netSalary,
        status: "Pending",
      },
      include: { user: { select: SAFE_USER_SELECT } },
    })

    await sendEmail({
      to: newPayroll.user.email,
      subject: `Payroll Generated for ${month}/${year}`,
      text: `Hello ${newPayroll.user.name},\n\nYour payroll for ${month}/${year} has been generated.\nBase Salary: ${formatCurrency(
        baseSalary
      )}\nDeductions: ${formatCurrency(deductions)}\nNet Salary: ${formatCurrency(
        netSalary
      )}\n\nLog in to the dashboard to view details.`,
    })

    return NextResponse.json(newPayroll, { status: 201 })
  } catch (error) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Payroll for this employee and period already exists" },
        { status: 409 }
      )
    }
    if (error?.code === "P2003") {
      return NextResponse.json({ error: "Selected employee does not exist" }, { status: 404 })
    }
    console.error("Payroll POST error:", error)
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
    const status = typeof body.status === "string" ? body.status.trim() : ""

    if (!isNonEmptyString(id, 100)) {
      return NextResponse.json({ error: "Valid payroll ID is required" }, { status: 400 })
    }
    if (!PAYROLL_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Status must be one of: ${PAYROLL_STATUSES.join(", ")}` },
        { status: 400 }
      )
    }

    const updatedPayroll = await prisma.payroll.update({
      where: { id },
      data: { status },
      include: { user: { select: SAFE_USER_SELECT } },
    })

    return NextResponse.json(updatedPayroll)
  } catch (error) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Payroll record not found" }, { status: 404 })
    }
    console.error("Payroll PUT error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
