"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, X, Check, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import styles from "../dashboard.module.css"
import { formatCurrency, getInitials } from "@/lib/constants"

export default function PayrollClient({ payrollRecords, isAdmin, employees }) {
  const now = new Date()
  const [isCreating, setIsCreating] = useState(false)
  const [formData, setFormData] = useState({
    userId: "",
    month: String(now.getUTCMonth() + 1),
    year: String(now.getUTCFullYear()),
    baseSalary: "",
    deductions: "0",
  })
  const [loading, setLoading] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const router = useRouter()

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    const base = Number(formData.baseSalary)
    const ded = formData.deductions === "" ? 0 : Number(formData.deductions)

    if (!Number.isFinite(base) || base < 0) {
      setError("Base salary must be a valid non-negative number.")
      return
    }
    if (!Number.isFinite(ded) || ded < 0) {
      setError("Deductions must be a valid non-negative number.")
      return
    }
    if (ded > base) {
      setError("Deductions cannot exceed base salary.")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: formData.userId,
          month: Number(formData.month),
          year: Number(formData.year),
          baseSalary: base,
          deductions: ded,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || "Unable to generate payroll record.")
        return
      }

      setSuccess("Payroll record generated.")
      setIsCreating(false)
      setFormData({
        userId: "",
        month: String(now.getUTCMonth() + 1),
        year: String(now.getUTCFullYear()),
        baseSalary: "",
        deductions: "0",
      })
      router.refresh()
    } catch {
      setError("Network error while generating payroll.")
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id, status) => {
    setError("")
    setSuccess("")
    setUpdatingId(id)

    try {
      const res = await fetch("/api/payroll", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || "Unable to update payroll status.")
        return
      }

      setSuccess(`Payroll marked as ${status}.`)
      router.refresh()
    } catch {
      setError("Network error while updating payroll.")
    } finally {
      setUpdatingId(null)
    }
  }

  const previewNet =
    formData.baseSalary !== "" &&
    Number.isFinite(Number(formData.baseSalary)) &&
    Number.isFinite(Number(formData.deductions || 0))
      ? Number(formData.baseSalary) - Number(formData.deductions || 0)
      : null

  return (
    <div>
      {error && (
        <div className={`${styles.alert} ${styles.alertError}`} role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {isAdmin && (
        <div style={{ marginBottom: "1.5rem" }}>
          <button
            type="button"
            className={isCreating ? styles.btnSecondary : styles.btnPrimary}
            onClick={() => {
              setError("")
              setSuccess("")
              setIsCreating(!isCreating)
            }}
          >
            {isCreating ? <X size={16} /> : <Plus size={16} />}
            <span>{isCreating ? "Cancel" : "Generate Payroll"}</span>
          </button>

          {isCreating && (
            <div className={styles.card} style={{ marginTop: "1rem", maxWidth: "620px" }}>
              <h3 className={styles.cardTitle} style={{ marginBottom: "1rem" }}>
                New Payroll Entry
              </h3>
              <form onSubmit={handleCreate}>
                <div className={styles.formGrid}>
                  <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                    <label className={styles.label} htmlFor="payroll-employee">
                      Employee
                    </label>
                    <select
                      id="payroll-employee"
                      required
                      value={formData.userId}
                      onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                    >
                      <option value="">Select Employee</option>
                      {employees?.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.employeeId})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="payroll-month">
                      Month (1–12)
                    </label>
                    <input
                      id="payroll-month"
                      type="number"
                      min="1"
                      max="12"
                      required
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="payroll-year">
                      Year
                    </label>
                    <input
                      id="payroll-year"
                      type="number"
                      min="2000"
                      max="2100"
                      required
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="payroll-base">
                      Base Salary (USD)
                    </label>
                    <input
                      id="payroll-base"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      placeholder="7500"
                      value={formData.baseSalary}
                      onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="payroll-deductions">
                      Deductions (USD)
                    </label>
                    <input
                      id="payroll-deductions"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.deductions}
                      onChange={(e) => setFormData({ ...formData, deductions: e.target.value })}
                    />
                  </div>
                </div>

                {previewNet !== null && (
                  <p className={styles.helperText} style={{ marginBottom: "1rem" }}>
                    Estimated Net Pay:{" "}
                    <strong className="mono">{formatCurrency(Math.max(0, previewNet))}</strong>
                  </p>
                )}

                <div className={styles.formActions}>
                  <button type="submit" className={styles.btnPrimary} disabled={loading}>
                    {loading && <Loader2 size={15} className="spin" />}
                    <span>{loading ? "Generating..." : "Generate Payslip"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      <section className={styles.tableCard}>
        <div className={styles.tableCardHeader}>
          <h3 className={styles.cardTitle}>
            {isAdmin ? "All Payroll Records" : "My Salary Slips"}
          </h3>
          <span className={`${styles.badge} ${styles.badgeNeutral}`}>
            {payrollRecords.length} {payrollRecords.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                {isAdmin && <th>Employee</th>}
                <th>Period</th>
                <th>Base Salary</th>
                <th>Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
                {isAdmin && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {payrollRecords.map((record) => (
                <tr key={record.id}>
                  {isAdmin && (
                    <td>
                      <div className={styles.employeeCell}>
                        <span className={styles.avatar}>{getInitials(record.user?.name)}</span>
                        <div>
                          <div className={styles.employeeName}>{record.user?.name || "Unknown"}</div>
                          <div className={styles.employeeMeta}>
                            {record.user?.employeeId}
                            {record.user?.department ? ` · ${record.user.department}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                  )}
                  <td className="mono">
                    {String(record.month).padStart(2, "0")}/{record.year}
                  </td>
                  <td className="mono">{formatCurrency(record.baseSalary)}</td>
                  <td className="mono">{formatCurrency(record.deductions)}</td>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    {formatCurrency(record.netSalary)}
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        record.status === "Paid" ? styles.badgeSuccess : styles.badgeWarning
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      {record.status === "Pending" ? (
                        <button
                          type="button"
                          className={`${styles.btnSuccess} ${styles.btnSm}`}
                          disabled={updatingId === record.id}
                          onClick={() => handleStatusChange(record.id, "Paid")}
                        >
                          {updatingId === record.id ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          <span>Mark Paid</span>
                        </button>
                      ) : (
                        <span className={styles.helperText}>Disbursed</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {payrollRecords.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className={styles.emptyState}>
                    No payroll records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
