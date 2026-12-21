"use client"
import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { AlertCircle, ShieldCheck, User, Info, Loader2 } from "lucide-react"
import styles from "../auth.module.css"
import ThemeToggle from "@/components/ThemeToggle"
import { DEMO_ADMIN_EMAIL, DEMO_EMPLOYEE_EMAIL } from "@/lib/constants"

export default function SignIn() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState(null)
  const router = useRouter()

  const performSignIn = async (targetEmail, targetPassword, mode = "form") => {
    setError("")
    if (mode === "form") setLoading(true)
    else setDemoLoading(mode)

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: targetEmail.trim().toLowerCase(),
        password: targetPassword,
      })

      if (res?.error) {
        setError("Invalid email or password. Please try again.")
      } else {
        router.push("/dashboard")
        router.refresh()
      }
    } catch {
      setError("Something went wrong while signing in. Please try again.")
    } finally {
      setLoading(false)
      setDemoLoading(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await performSignIn(email, password, "form")
  }

  return (
    <div className={styles.authContainer}>
      <ThemeToggle className={styles.themeCorner} />

      <div className={styles.authCard}>
        <div className={styles.brandHeader}>
          <span className={styles.brandMark}>HR</span>
          <h1 className={styles.title}>Sign in to HearthHR</h1>
          <p className={styles.subtitle}>Manage attendance, leaves, payroll, and people ops.</p>
        </div>

        <div className={styles.demoBanner}>
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>Portfolio Demo</strong> — Use the 1-click demo buttons below to explore Admin
            and Employee views instantly.
          </span>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">
              Work Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={loading || demoLoading !== null}
          >
            {loading && <Loader2 size={16} className="spin" />}
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className={styles.divider}>Quick Demo Access</div>

        <div className={styles.demoGrid}>
          <button
            type="button"
            className={styles.demoBtn}
            disabled={loading || demoLoading !== null}
            onClick={() => performSignIn(DEMO_ADMIN_EMAIL, "admin123", "admin")}
          >
            <span className={styles.demoBtnTitle}>
              {demoLoading === "admin" ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <ShieldCheck size={15} />
              )}
              Demo Admin
            </span>
            <span className={styles.demoBtnHint}>Full HR & reports</span>
          </button>

          <button
            type="button"
            className={styles.demoBtn}
            disabled={loading || demoLoading !== null}
            onClick={() => performSignIn(DEMO_EMPLOYEE_EMAIL, "emp123", "employee")}
          >
            <span className={styles.demoBtnTitle}>
              {demoLoading === "employee" ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <User size={15} />
              )}
              Demo Employee
            </span>
            <span className={styles.demoBtnHint}>Self-service portal</span>
          </button>
        </div>

        <p className={styles.linkText}>
          New to HearthHR? <Link href="/auth/signup">Create an employee account</Link>
        </p>
      </div>
    </div>
  )
}
