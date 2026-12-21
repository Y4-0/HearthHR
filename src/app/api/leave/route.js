import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/mailer"
import { LEAVE_TYPES, LEAVE_STATUSES, getUtcMidnight, formatDateUtc } from "@/lib/constants"
import { isNonEmptyString, optionalString, parseValidDate, readJsonBody } from "@/lib/validation"

const SAFE_USER_SELECT = {
  name: true,
  email: true,
  employeeId: true,
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await readJsonBody(req)
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    const type = typeof body.type === "string" ? body.type.trim() : ""
    if (!LEAVE_TYPES.includes(type)) {
      return NextResponse.json(
        { error: `Leave type must be one of: ${LEAVE_TYPES.join(", ")}` },
        { status: 400 }
      )
    }

    const startRaw = parseValidDate(body.startDate)
    const endRaw = parseValidDate(body.endDate)

    if (!startRaw || !endRaw) {
      return NextResponse.json(
        { error: "Valid start and end dates are required" },
        { status: 400 }
      )
    }

    const startDate = getUtcMidnight(startRaw)
    const endDate = getUtcMidnight(endRaw)

    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date must be on or after the start date" },
        { status: 400 }
      )
    }

    const remarks = optionalString(body.remarks, 500)
    if (remarks === undefined) {
      return NextResponse.json({ error: "Remarks must be under 500 characters" }, { status: 400 })
    }

    const newRequest = await prisma.leaveRequest.create({
      data: {
        type,
        startDate,
        endDate,
        remarks,
        userId: session.user.id,
      },
    })

    return NextResponse.json(newRequest, { status: 201 })
  } catch (error) {
    console.error("Leave POST error:", error)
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
      return NextResponse.json({ error: "Valid leave request ID is required" }, { status: 400 })
    }

    if (!LEAVE_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Status must be one of: ${LEAVE_STATUSES.join(", ")}` },
        { status: 400 }
      )
    }

    const adminComments = optionalString(body.adminComments, 500)
    if (adminComments === undefined) {
      return NextResponse.json(
        { error: "Admin comments must be under 500 characters" },
        { status: 400 }
      )
    }

    const updatedRequest = await prisma.leaveRequest.update({
      where: { id },
      data: { status, adminComments },
      include: { user: { select: SAFE_USER_SELECT } },
    })

    await sendEmail({
      to: updatedRequest.user.email,
      subject: `Leave Request ${status}`,
      text: `Hello ${updatedRequest.user.name},\n\nYour leave request from ${formatDateUtc(
        updatedRequest.startDate
      )} to ${formatDateUtc(updatedRequest.endDate)} has been marked as ${status}.\n\nComments: ${
        adminComments || "None"
      }\n\nLog in to your dashboard to view more details.`,
    })

    return NextResponse.json(updatedRequest)
  } catch (error) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 })
    }
    console.error("Leave PUT error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
