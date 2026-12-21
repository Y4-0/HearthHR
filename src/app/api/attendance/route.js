import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getUtcMidnight } from "@/lib/constants"
import { readJsonBody } from "@/lib/validation"

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await readJsonBody(req)
    const action = body?.action
    const userId = session.user.id
    const todayUtc = getUtcMidnight()
    const now = new Date()

    const todayRecord = await prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: todayUtc,
        },
      },
    })

    if (action === "checkIn") {
      if (todayRecord) {
        return NextResponse.json(
          { error: "You have already checked in for today" },
          { status: 400 }
        )
      }

      const newRecord = await prisma.attendance.create({
        data: {
          userId,
          date: todayUtc,
          status: "Present",
          checkIn: now,
        },
      })
      return NextResponse.json(newRecord, { status: 201 })
    }

    if (action === "checkOut") {
      if (!todayRecord) {
        return NextResponse.json(
          { error: "Please check in before checking out" },
          { status: 400 }
        )
      }
      if (todayRecord.checkOut) {
        return NextResponse.json(
          { error: "You have already checked out for today" },
          { status: 400 }
        )
      }

      const updatedRecord = await prisma.attendance.update({
        where: { id: todayRecord.id },
        data: { checkOut: now },
      })
      return NextResponse.json(updatedRecord)
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Attendance for today has already been recorded" },
        { status: 409 }
      )
    }
    console.error("Attendance POST error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
