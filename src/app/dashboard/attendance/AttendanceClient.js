"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogIn, LogOut, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import styles from "../dashboard.module.css"
import { formatDateUtc, formatTime, getInitials } from "@/lib/constants"

function getStatusBadgeClass(status) {
  if (status === "Present") return styles.badgeSuccess
  if (status === "Half-day" || status === "Leave") return styles.badgeWarning
  if (status === "Absent") return styles.badgeDanger
  return styles.badgeNeutral
}

export default function AttendanceClient({ history, allHistory, isAdmin, todayRecord }) {
  const [loadingAction, setLoadingAction] = useState(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const router = useRouter()

  const handleAttendance = async (action) => {
    setError("")
    setSuccess("")
    setLoadingAction(action)

    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || "Unable to update attendance.")
        return
      }

      setSuccess(action === "checkIn" ? "Checked in for today." : "Checked out successfully.")
      router.refresh()
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoadingAction(null)
    }
  }

  const rows = isAdmin ? allHistory : history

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

      <section className={styles.card} style={{ marginBottom: "1.5rem" }}>
        <div className={styles.attendanceHero}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <h3 className={styles.cardTitle}>Today&apos;s Status</h3>
              <span
                className={`${styles.badge} ${
                  todayRecord ? getStatusBadgeClass(todayRecord.status) : styles.badgeNeutral
                }`}
              >
                {todayRecord ? todayRecord.status : "Not Checked In"}
              </span>
            </div>
            <div className={styles.attendanceTimes}>
              <span>
                Check In: <strong>{todayRecord?.checkIn ? formatTime(todayRecord.checkIn) : "—"}</strong>
              </span>
              <span>
                Check Out:{" "}
                <strong>{todayRecord?.checkOut ? formatTime(todayRecord.checkOut) : "—"}</strong>
              </span>
            </div>
          </div>

          <div className={styles.actionRow}>
            {!todayRecord && (
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={loadingAction !== null}
                onClick={() => handleAttendance("checkIn")}
              >
                {loadingAction === "checkIn" ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <LogIn size={16} />
                )}
                <span>Check In</span>
              </button>
            )}

            {todayRecord && !todayRecord.checkOut && (
              <button
                type="button"
                className={styles.btnDanger}
                disabled={loadingAction !== null}
                onClick={() => handleAttendance("checkOut")}
              >
                {loadingAction === "checkOut" ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <LogOut size={16} />
                )}
                <span>Check Out</span>
              </button>
            )}

            {todayRecord && todayRecord.checkOut && (
              <span className={`${styles.badge} ${styles.badgeSuccess}`}>Shift complete</span>
            )}
          </div>
        </div>
      </section>

      <section className={styles.tableCard}>
        <div className={styles.tableCardHeader}>
          <h3 className={styles.cardTitle}>
            {isAdmin ? "Organization Attendance Logs" : "My Recent Attendance"}
          </h3>
          <span className={`${styles.badge} ${styles.badgeNeutral}`}>{rows.length} records</span>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                {isAdmin && <th>Employee</th>}
                <th>Date</th>
                <th>Status</th>
                <th>Check In</th>
                <th>Check Out</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((record) => (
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
                  <td className="mono">{formatDateUtc(record.date)}</td>
                  <td>
                    <span className={`${styles.badge} ${getStatusBadgeClass(record.status)}`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="mono">{record.checkIn ? formatTime(record.checkIn) : "—"}</td>
                  <td className="mono">{record.checkOut ? formatTime(record.checkOut) : "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className={styles.emptyState}>
                    No attendance records found yet.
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
