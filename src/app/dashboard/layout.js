"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import {
  LayoutDashboard,
  User,
  Clock as ClockIcon,
  CalendarDays,
  Wallet,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  Info,
} from "lucide-react"
import styles from "./dashboard.module.css"
import Clock from "./Clock"
import ThemeToggle from "@/components/ThemeToggle"
import { getInitials, isDemoEmail } from "@/lib/constants"

export default function DashboardLayout({ children }) {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/auth/signin" })
  }

  const role = session?.user?.role
  const isAdmin = role === "ADMIN"
  const isDemo = isDemoEmail(session?.user?.email)
  const overviewHref = isAdmin ? "/dashboard/admin" : "/dashboard/employee"

  const navItems = [
    {
      href: overviewHref,
      label: "Overview",
      icon: LayoutDashboard,
      match: (p) => p === "/dashboard/admin" || p === "/dashboard/employee",
    },
    {
      href: "/dashboard/profile",
      label: "My Profile",
      icon: User,
      match: (p) => p.startsWith("/dashboard/profile"),
    },
    {
      href: "/dashboard/attendance",
      label: "Attendance",
      icon: ClockIcon,
      match: (p) => p.startsWith("/dashboard/attendance"),
    },
    {
      href: "/dashboard/leave",
      label: "Leave Requests",
      icon: CalendarDays,
      match: (p) => p.startsWith("/dashboard/leave"),
    },
    {
      href: "/dashboard/payroll",
      label: "Payroll",
      icon: Wallet,
      match: (p) => p.startsWith("/dashboard/payroll"),
    },
  ]

  const adminItems = [
    {
      href: "/dashboard/admin/employees",
      label: "Employee Directory",
      icon: Users,
      match: (p) => p.startsWith("/dashboard/admin/employees"),
    },
    {
      href: "/dashboard/admin/reports",
      label: "Reports & Analytics",
      icon: BarChart3,
      match: (p) => p.startsWith("/dashboard/admin/reports"),
    },
  ]

  const closeMobile = () => setMobileOpen(false)

  return (
    <div className={styles.layout}>
      <div
        className={`${styles.mobileBackdrop} ${mobileOpen ? styles.mobileBackdropOpen : ""}`}
        onClick={closeMobile}
      />

      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.sidebarHeader}>
          <Link href={overviewHref} className={styles.brand} onClick={closeMobile}>
            <span className={styles.brandMark}>HR</span>
            <span className={styles.brandText}>
              <span className={styles.sidebarTitle}>HearthHR</span>
              <span className={styles.sidebarTagline}>People Operations</span>
            </span>
          </Link>
          <button
            type="button"
            className={styles.mobileCloseBtn}
            onClick={closeMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Primary Navigation">
          <div className={styles.navSectionLabel}>Workspace</div>
          {navItems.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname)
            return (
              <Link
                key={href}
                href={href}
                onClick={closeMobile}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </Link>
            )
          })}

          {isAdmin && (
            <>
              <div className={styles.navSectionLabel}>Administration</div>
              {adminItems.map(({ href, label, icon: Icon, match }) => {
                const active = match(pathname)
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMobile}
                    className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </Link>
                )
              })}
            </>
          )}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.avatar}>{getInitials(session?.user?.name || "U")}</div>
          <div className={styles.sidebarUserMeta}>
            <span className={styles.sidebarUserName}>
              {session?.user?.name || (status === "loading" ? "Loading..." : "User")}
            </span>
            <span className={styles.sidebarUserEmail}>{session?.user?.email || ""}</span>
          </div>
        </div>
      </aside>

      <main className={styles.mainContent}>
        <div className={styles.demoBanner}>
          <Info size={14} />
          <span>
            <strong>Portfolio Demo</strong> —{" "}
            {isDemo
              ? "Signed in with a protected preview account (email & password edits are disabled)."
              : "Sample HR environment powered by Next.js, Prisma, and PostgreSQL."}
          </span>
        </div>

        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <h1 className={styles.greeting}>
              Welcome back, {session?.user?.name || (status === "loading" ? "..." : "User")}
            </h1>
          </div>

          <div className={styles.topbarRight}>
            <Clock />
            {status !== "loading" && role && (
              <span className={styles.roleBadge}>{isAdmin ? "Admin / HR" : "Employee"}</span>
            )}
            <ThemeToggle className={styles.iconBtn} />
            <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
              <LogOut size={15} />
              <span className={styles.logoutLabel}>Logout</span>
            </button>
          </div>
        </header>

        <div className={styles.pageContainer}>{children}</div>
      </main>
    </div>
  )
}
