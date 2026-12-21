import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { isDemoEmail } from "@/lib/constants"
import { isNonEmptyString, optionalString, readJsonBody } from "@/lib/validation"

const SAFE_PROFILE_SELECT = {
  id: true,
  employeeId: true,
  name: true,
  email: true,
  role: true,
  jobTitle: true,
  department: true,
  jobDetails: true,
  address: true,
  phone: true,
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: SAFE_PROFILE_SELECT,
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ ...user, isDemo: isDemoEmail(user.email) })
  } catch (error) {
    console.error("Profile GET error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await readJsonBody(req)
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    // Protect demo accounts from email/password tampering
    if (
      isDemoEmail(session.user.email) &&
      (body.email !== undefined || body.password !== undefined)
    ) {
      const normalizedIncomingEmail =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined
      const emailChanged =
        normalizedIncomingEmail !== undefined &&
        normalizedIncomingEmail !== session.user.email.toLowerCase()

      if (emailChanged || body.password !== undefined) {
        return NextResponse.json(
          { error: "Email and password cannot be changed on demo accounts" },
          { status: 403 }
        )
      }
    }

    const name = typeof body.name === "string" ? body.name.trim() : ""
    if (!isNonEmptyString(name, 120)) {
      return NextResponse.json(
        { error: "Name is required and must be under 120 characters" },
        { status: 400 }
      )
    }

    const address = optionalString(body.address, 250)
    const phone = optionalString(body.phone, 40)

    if (address === undefined) {
      return NextResponse.json({ error: "Invalid address value" }, { status: 400 })
    }
    if (phone === undefined) {
      return NextResponse.json({ error: "Invalid phone value" }, { status: 400 })
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: { name, address, phone },
      select: SAFE_PROFILE_SELECT,
    })

    return NextResponse.json({ ...updatedUser, isDemo: isDemoEmail(updatedUser.email) })
  } catch (error) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    console.error("Profile PUT error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
