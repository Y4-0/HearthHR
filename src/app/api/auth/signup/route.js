import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcrypt"
import { isValidEmail, isNonEmptyString, readJsonBody } from "@/lib/validation"

export async function POST(req) {
  try {
    const body = await readJsonBody(req)
    if (!body) {
      return NextResponse.json({ message: "Invalid JSON payload" }, { status: 400 })
    }

    const employeeId = typeof body.employeeId === "string" ? body.employeeId.trim().toUpperCase() : ""
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    const password = typeof body.password === "string" ? body.password : ""

    if (!isNonEmptyString(employeeId, 40) || !isNonEmptyString(name, 120) || !email || !password) {
      return NextResponse.json({ message: "All fields are required" }, { status: 400 })
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ message: "Please enter a valid email address" }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters long" },
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { employeeId }],
      },
      select: { id: true, email: true, employeeId: true },
    })

    if (existingUser) {
      const conflictField = existingUser.email === email ? "email" : "employee ID"
      return NextResponse.json(
        { message: `An account with this ${conflictField} already exists` },
        { status: 409 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    await prisma.user.create({
      data: {
        employeeId,
        name,
        email,
        password: hashedPassword,
        role: "EMPLOYEE",
      },
      select: { id: true },
    })

    return NextResponse.json({ message: "Account created successfully" }, { status: 201 })
  } catch (error) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { message: "An account with this email or employee ID already exists" },
        { status: 409 }
      )
    }
    console.error("Signup error:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}
