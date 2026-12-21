"use client"
import { useState, useMemo } from "react"
import { Download, Users, Clock, CalendarDays, Wallet, AlertCircle } from "lucide-react"
import styles from "../../dashboard.module.css"
import { formatDateUtc, formatTime, formatCurrency } from "@/lib/constants"

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export default function ReportsClient({ users, attendances, leaves, payrolls }) {
  const [notice, setNotice] = useState("")

  const downloadCSV = (rows, filename) => {
    setNotice("")
    if (!rows || rows.length === 0) {
      setNotice(`No data available to export for ${filename}.`)
      return
    }
    const headers = Object.keys(rows[0])
    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) =>
        headers.map((field) => escapeCsvCell(row[field] ?? "")).join(",")
      ),
    ]

    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const exportEmployees = () =>
    downloadCSV(
      users.map((u) => ({
        EmployeeID: u.employeeId,
        Name: u.name,
        Email: u.email,
        Role: u.role,
        JobTitle: u.jobTitle ?? "",
        Department: u.department ?? "",
        JobDetails: u.jobDetails ?? "",
      })),
      "employees.csv"
    )

  const exportAttendance = () =>
    downloadCSV(
      attendances.map((a) => ({
        EmployeeID: a.user?.employeeId ?? "",
        Employee: a.user?.name ?? "",
        Department: a.user?.department ?? "",
        Date: formatDateUtc(a.date),
        Status: a.status,
        CheckIn: a.checkIn ? formatTime(a.checkIn) : "",
        CheckOut: a.checkOut ? formatTime(a.checkOut) : "",
      })),
      "attendance.csv"
    )

  const exportLeaves = () =>
    downloadCSV(
      leaves.map((l) => ({
        EmployeeID: l.user?.employeeId ?? "",
        Employee: l.user?.name ?? "",
        Department: l.user?.department ?? "",
        Type: l.type,
        StartDate: formatDateUtc(l.startDate),
        EndDate: formatDateUtc(l.endDate),
        Status: l.status,
        Remarks: l.remarks ?? "",
        AdminComments: l.adminComments ?? "",
      })),
      "leaves.csv"
    )

  const exportPayroll = () =>
    downloadCSV(
      payrolls.map((p) => ({
        EmployeeID: p.user?.employeeId ?? "",
        Employee: p.user?.name ?? "",
        Department: p.user?.department ?? "",
        Period: `${String(p.month).padStart(2, "0")}/${p.year}`,
        BaseSalary: p.baseSalary,
        Deductions: p.deductions,
        NetSalary: p.netSalary,
        Status: p.status,
      })),
      "payroll.csv"
    )

  // Summary analytics for pure CSS bar charts
  const deptBreakdown = useMemo(() => {
    const counts = {}
    users.forEach((u) => {
      const key = u.department || "Unassigned"
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.entries(counts)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }, [users])

  const attendanceBreakdown = useMemo(() => {
    const map = { Present: 0, "Half-day": 0, Leave: 0, Absent: 0 }
    attendances.forEach((a) => {
      map[a.status] = (map[a.status] || 0) + 1
    })
    return [
      { label: "Present", value: map.Present, barClass: styles.barFillSuccess },
      { label: "Half-day", value: map["Half-day"], barClass: styles.barFillWarning },
      { label: "Leave", value: map.Leave, barClass: "" },
      { label: "Absent", value: map.Absent, barClass: styles.barFillDanger },
    ]
  }, [attendances])

  const leaveBreakdown = useMemo(() => {
    const map = { Approved: 0, Pending: 0, Rejected: 0 }
    leaves.forEach((l) => {
      map[l.status] = (map[l.status] || 0) + 1
    })
    return [
      { label: "Approved", value: map.Approved, barClass: styles.barFillSuccess },
      { label: "Pending", value: map.Pending, barClass: styles.barFillWarning },
      { label: "Rejected", value: map.Rejected, barClass: styles.barFillDanger },
    ]
  }, [leaves])

  const payrollSummary = useMemo(() => {
    let paid = 0
    let pending = 0
    payrolls.forEach((p) => {
      if (p.status === "Paid") paid += p.netSalary
      else pending += p.netSalary
    })
    return { paid, pending, total: paid + pending }
  }, [payrolls])

  const maxDept = Math.max(1, ...deptBreakdown.map((d) => d.value))
  const totalAttendance = Math.max(1, attendances.length)
  const totalLeaves = Math.max(1, leaves.length)
  const totalPayroll = Math.max(1, payrollSummary.total)

  return (
    <div>
      {notice && (
        <div className={`${styles.alert} ${styles.alertInfo}`} role="status">
          <AlertCircle size={16} />
          <span>{notice}</span>
        </div>
      )}

      <div className={styles.cardGrid}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Employee Report</span>
            <span className={styles.statIcon}>
              <Users size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{users.length}</p>
          <p className={styles.statMeta}>Includes title, department &amp; notes</p>
          <button
            type="button"
            className={`${styles.btnSecondary} ${styles.btnSm}`}
            style={{ marginTop: "1rem" }}
            onClick={exportEmployees}
          >
            <Download size={14} /> Download CSV
          </button>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Attendance Report</span>
            <span className={`${styles.statIcon} ${styles.statIconSuccess}`}>
              <Clock size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{attendances.length}</p>
          <p className={styles.statMeta}>Includes check-in &amp; check-out times</p>
          <button
            type="button"
            className={`${styles.btnSecondary} ${styles.btnSm}`}
            style={{ marginTop: "1rem" }}
            onClick={exportAttendance}
          >
            <Download size={14} /> Download CSV
          </button>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Leave Report</span>
            <span className={`${styles.statIcon} ${styles.statIconWarning}`}>
              <CalendarDays size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{leaves.length}</p>
          <p className={styles.statMeta}>Includes remarks &amp; admin comments</p>
          <button
            type="button"
            className={`${styles.btnSecondary} ${styles.btnSm}`}
            style={{ marginTop: "1rem" }}
            onClick={exportLeaves}
          >
            <Download size={14} /> Download CSV
          </button>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.statLabel}>Payroll Report</span>
            <span className={`${styles.statIcon} ${styles.statIconWarm}`}>
              <Wallet size={17} />
            </span>
          </div>
          <p className={styles.cardValue}>{payrolls.length}</p>
          <p className={styles.statMeta}>Preserves zero deductions accurately</p>
          <button
            type="button"
            className={`${styles.btnSecondary} ${styles.btnSm}`}
            style={{ marginTop: "1rem" }}
            onClick={exportPayroll}
          >
            <Download size={14} /> Download CSV
          </button>
        </div>
      </div>

      <div className={styles.twoColGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Attendance Status Breakdown</h3>
              <p className={styles.cardDescription}>Share of all logged attendance entries</p>
            </div>
          </div>
          <div className={styles.barList}>
            {attendanceBreakdown.map((item) => {
              const pct = attendances.length > 0 ? Math.round((item.value / totalAttendance) * 100) : 0
              return (
                <div key={item.label} className={styles.barRow}>
                  <div className={styles.barMeta}>
                    <span className={styles.barLabel}>{item.label}</span>
                    <span className={styles.barValue}>
                      {item.value} ({pct}%)
                    </span>
                  </div>
                  <div className={styles.barTrack}>
                    <div
                      className={`${styles.barFill} ${item.barClass}`}
                      style={{ width: `${item.value > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Department Headcount</h3>
              <p className={styles.cardDescription}>Employees grouped by department</p>
            </div>
          </div>
          <div className={styles.barList}>
            {deptBreakdown.map((dept, index) => {
              const pct = Math.round((dept.value / maxDept) * 100)
              return (
                <div key={dept.label} className={styles.barRow}>
                  <div className={styles.barMeta}>
                    <span className={styles.barLabel}>{dept.label}</span>
                    <span className={styles.barValue}>{dept.value}</span>
                  </div>
                  <div className={styles.barTrack}>
                    <div
                      className={`${styles.barFill} ${
                        index % 2 === 1 ? styles.barFillSecondary : ""
                      }`}
                      style={{ width: `${dept.value > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Leave Request Outcomes</h3>
              <p className={styles.cardDescription}>Approved, pending, and rejected volume</p>
            </div>
          </div>
          <div className={styles.barList}>
            {leaveBreakdown.map((item) => {
              const pct = leaves.length > 0 ? Math.round((item.value / totalLeaves) * 100) : 0
              return (
                <div key={item.label} className={styles.barRow}>
                  <div className={styles.barMeta}>
                    <span className={styles.barLabel}>{item.label}</span>
                    <span className={styles.barValue}>
                      {item.value} ({pct}%)
                    </span>
                  </div>
                  <div className={styles.barTrack}>
                    <div
                      className={`${styles.barFill} ${item.barClass}`}
                      style={{ width: `${item.value > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3 className={styles.cardTitle}>Payroll Disbursement Summary</h3>
              <p className={styles.cardDescription}>
                Total net payroll: <span className="mono">{formatCurrency(payrollSummary.total)}</span>
              </p>
            </div>
          </div>
          <div className={styles.barList}>
            <div className={styles.barRow}>
              <div className={styles.barMeta}>
                <span className={styles.barLabel}>Paid</span>
                <span className={styles.barValue}>{formatCurrency(payrollSummary.paid)}</span>
              </div>
              <div className={styles.barTrack}>
                <div
                  className={`${styles.barFill} ${styles.barFillSuccess}`}
                  style={{
                    width: `${
                      payrollSummary.paid > 0
                        ? Math.max(4, Math.round((payrollSummary.paid / totalPayroll) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
            <div className={styles.barRow}>
              <div className={styles.barMeta}>
                <span className={styles.barLabel}>Pending</span>
                <span className={styles.barValue}>{formatCurrency(payrollSummary.pending)}</span>
              </div>
              <div className={styles.barTrack}>
                <div
                  className={`${styles.barFill} ${styles.barFillWarning}`}
                  style={{
                    width: `${
                      payrollSummary.pending > 0
                        ? Math.max(4, Math.round((payrollSummary.pending / totalPayroll) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
