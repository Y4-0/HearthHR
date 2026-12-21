"use client"
import { useState, useMemo } from "react"
import { Search, Edit3, X, Shield, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import styles from "../../dashboard.module.css"
import { getInitials } from "@/lib/constants"

export default function EmployeesClient({ initialEmployees }) {
  const [employees, setEmployees] = useState(initialEmployees)
  const [search, setSearch] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("ALL")

  // Edit modal state
  const [editing, setEditing] = useState(null)
  const [formData, setFormData] = useState({
    name: "",
    jobTitle: "",
    department: "",
    jobDetails: "",
  })
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState("")
  const [feedback, setFeedback] = useState("")

  const departments = useMemo(() => {
    const set = new Set()
    employees.forEach((emp) => {
      if (emp.department) set.add(emp.department)
    })
    return Array.from(set).sort()
  }, [employees])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return employees.filter((emp) => {
      const matchesDept =
        departmentFilter === "ALL" ||
        (departmentFilter === "UNASSIGNED" ? !emp.department : emp.department === departmentFilter)
      if (!matchesDept) return false
      if (!q) return true
      return (
        emp.name?.toLowerCase().includes(q) ||
        emp.email?.toLowerCase().includes(q) ||
        emp.employeeId?.toLowerCase().includes(q) ||
        emp.jobTitle?.toLowerCase().includes(q) ||
        emp.department?.toLowerCase().includes(q)
      )
    })
  }, [employees, search, departmentFilter])

  const openEditModal = (emp) => {
    setModalError("")
    setFeedback("")
    setEditing(emp)
    setFormData({
      name: emp.name || "",
      jobTitle: emp.jobTitle || "",
      department: emp.department || "",
      jobDetails: emp.jobDetails || "",
    })
  }

  const closeModal = () => {
    if (saving) return
    setEditing(null)
    setModalError("")
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editing) return
    setModalError("")
    setSaving(true)

    try {
      const res = await fetch("/api/employees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          name: formData.name,
          jobTitle: formData.jobTitle,
          department: formData.department,
          jobDetails: formData.jobDetails,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setModalError(data.error || "Unable to update employee record.")
        return
      }

      setEmployees((prev) =>
        prev.map((emp) => (emp.id === data.id ? { ...emp, ...data } : emp))
      )
      setFeedback(`Updated ${data.name}'s job details.`)
      setEditing(null)
    } catch {
      setModalError("Network error while updating employee.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {feedback && (
        <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
          <CheckCircle2 size={16} />
          <span>{feedback}</span>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by name, ID, title, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search employees"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          style={{ width: "auto", minWidth: "190px" }}
          aria-label="Filter by department"
        >
          <option value="ALL">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
          <option value="UNASSIGNED">Unassigned</option>
        </select>
      </div>

      <section className={styles.tableCard}>
        <div className={styles.tableCardHeader}>
          <h3 className={styles.cardTitle}>Team Members</h3>
          <span className={`${styles.badge} ${styles.badgeNeutral}`}>
            {filtered.length} of {employees.length} shown
          </span>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>ID</th>
                <th>Job Title</th>
                <th>Department</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp) => (
                <tr key={emp.id}>
                  <td>
                    <div className={styles.employeeCell}>
                      <span className={styles.avatar}>{getInitials(emp.name)}</span>
                      <div>
                        <div className={styles.employeeName}>
                          {emp.name}{" "}
                          {emp.isDemo && (
                            <span
                              className={`${styles.badge} ${styles.badgeAccent}`}
                              style={{ marginLeft: "0.35rem", fontSize: "0.68rem" }}
                            >
                              Demo
                            </span>
                          )}
                        </div>
                        <div className={styles.employeeMeta}>{emp.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="mono">{emp.employeeId}</td>
                  <td>{emp.jobTitle || <span className={styles.helperText}>Unassigned</span>}</td>
                  <td>
                    {emp.department ? (
                      <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                        {emp.department}
                      </span>
                    ) : (
                      <span className={styles.helperText}>—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        emp.role === "ADMIN" ? styles.badgeAccent : styles.badgeNeutral
                      }`}
                    >
                      {emp.role}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`${styles.btnSecondary} ${styles.btnSm}`}
                      onClick={() => openEditModal(emp)}
                    >
                      <Edit3 size={14} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className={styles.emptyState}>
                    No employees match your current search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-employee-title"
          onClick={closeModal}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 id="edit-employee-title" className={styles.modalTitle}>
                Edit Employee Details
              </h3>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className={styles.modalBody}>
                {modalError && (
                  <div className={`${styles.alert} ${styles.alertError}`} role="alert">
                    <AlertCircle size={16} />
                    <span>{modalError}</span>
                  </div>
                )}

                {editing.isDemo && (
                  <div className={`${styles.alert} ${styles.alertInfo}`}>
                    <Shield size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span>Demo account credentials (email &amp; password) are locked.</span>
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="emp-name">
                    Full Name
                  </label>
                  <input
                    id="emp-name"
                    required
                    maxLength={120}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className={styles.formGrid}>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="emp-title">
                      Job Title
                    </label>
                    <input
                      id="emp-title"
                      maxLength={120}
                      placeholder="e.g. Senior Engineer"
                      value={formData.jobTitle}
                      onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="emp-dept">
                      Department
                    </label>
                    <input
                      id="emp-dept"
                      maxLength={100}
                      placeholder="e.g. Engineering"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    />
                  </div>
                </div>

                <div className={styles.formGroup} style={{ marginBottom: 0 }}>
                  <label className={styles.label} htmlFor="emp-details">
                    Employment Notes
                  </label>
                  <input
                    id="emp-details"
                    maxLength={240}
                    placeholder="e.g. Full-time · Hybrid (NYC)"
                    value={formData.jobDetails}
                    onChange={(e) => setFormData({ ...formData, jobDetails: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving && <Loader2 size={14} className="spin" />}
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
