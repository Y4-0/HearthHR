"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react"
import styles from "../auth.module.css"
import ThemeToggle from "@/components/ThemeToggle"

export default function SignUp() {
  const [formData, setFormData] = useState({
    employeeId: "",
    name: "",
    email: "",
    password: "",
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.message || "Could not create account. Please try again.")
      } else {
        setSuccess("Account created successfully! Redirecting to sign in...")
        setTimeout(() => {
          router.push("/auth/signin")
        }, 1600)
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.authContainer}>
      <ThemeToggle className={styles.themeCorner} />

      <div className={styles.authCard}>
        <div className={styles.brandHeader}>
          <span className={styles.brandMark}>HR</span>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.subtitle}>Register for the employee self-service portal.</p>
        </div>

        <div className={styles.demoBanner}>
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>
            Public registrations are assigned the <strong>Employee</strong> role. Admin access is
            available via the demo button on Sign In.
          </span>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className={styles.success} role="status">
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="employeeId">
              Employee ID
            </label>
            <input
              id="employeeId"
              type="text"
              placeholder="e.g. EMP-108"
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="name">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="Jordan Rivera"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">
              Work Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading || !!success}>
            {loading && <Loader2 size={16} className="spin" />}
            <span>{loading ? "Creating account..." : "Create Account"}</span>
          </button>
        </form>

        <p className={styles.linkText}>
          Already have an account? <Link href="/auth/signin">Sign In</Link>
        </p>
      </div>
    </div>
  )
}
