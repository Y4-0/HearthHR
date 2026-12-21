import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const url = req.nextUrl.pathname
    const userRole = req.nextauth.token?.role

    if (url.startsWith("/dashboard/admin") && userRole !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard/employee", req.url))
    }

    if (url === "/dashboard") {
      const target = userRole === "ADMIN" ? "/dashboard/admin" : "/dashboard/employee"
      return NextResponse.redirect(new URL(target, req.url))
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/auth/signin",
    },
  }
)

export const config = {
  matcher: ["/dashboard/:path*"],
}
