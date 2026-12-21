"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, X, Check, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import styles from "../dashboard.module.css"
import { formatDateUtc, getInitials } from "@/lib/constants"

function getLeaveBadgeClass(status) {
  if (status === "Approved") return styles.badgeSuccess
  if (status === "Rejected") return styles.badgeDanger
  return styles.badgeWarning
}

export default function LeaveClient({ leaveRequests, isAdmin }) {
  const [formData, setFormData] = useState({
    type: "Paid",
    startDate: "",
    endDate: "",
    remarks: "",
  })
  const [isApplying, setIsApplying] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // Review modal state (Admin)
  const [reviewModal, setReviewModal] = useState(null) // { request, status }
  const [adminComments, setAdminComments] = useState("")
  const [reviewError, setReviewError] = useState("")
  const [reviewLoading, setReviewLoading] = useState(false)

  const router = useRouter()

  const handleApply = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (formData.endDate < formData.startDate) {
      setError("End date must be on or after the start date.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || "Could not submit leave request.")
        return
      }

      setSuccess("Leave request submitted for review.")
      setIsApplying(false)
      setFormData({ type: "Paid", startDate: "", endDate: "", remarks: "" })
      router.refresh()
    } catch {
      setError("Network error while submitting request.")
    } finally {
      setSubmitting(false)
    }
  }

  const openReviewModal = (request, status) => {
    setReviewError("")
    setAdminComments("")
    setReviewModal({ request, status })
  }

  const closeReviewModal = () => {
    if (reviewLoading) return
    setReviewModal(null)
    setAdminComments("")
    setReviewError("")
  }

  const handleConfirmReview = async (e) => {
    e.preventDefault()
    if (!reviewModal) return
    setReviewError("")
    setReviewLoading(true)

    try {
      const res = await fetch("/api/leave", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reviewModal.request.id,
          status: reviewModal.status,
          adminComments: adminComments.trim() || null,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setReviewError(data.error || "Failed to update leave request.")
        return
      }

      setSuccess(`Leave request marked as ${reviewModal.status}.`)
      setReviewModal(null)
      setAdminComments("")
      router.refresh()
    } catch {
      setReviewError("Network error while updating leave request.")
    } finally {
      setReviewLoading(false)
    }
  }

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

      {!isAdmin && (
        <div style={{ marginBottom: "1.5rem" }}>
          <button
            type="button"
            className={isApplying ? styles.btnSecondary : styles.btnPrimary}
            onClick={() => {
              setError("")
              setSuccess("")
              setIsApplying(!isApplying)
            }}
          >
            {isApplying ? <X size={16} /> : <Plus size={16} />}
            <span>{isApplying ? "Cancel Application" : "Apply for Leave"}</span>
          </button>

          {isApplying && (
            <div className={styles.card} style={{ marginTop: "1rem", maxWidth: "620px" }}>
              <h3 className={styles.cardTitle} style={{ marginBottom: "1rem" }}>
                New Leave Request
              </h3>
              <form onSubmit={handleApply}>
                <div className={styles.formGrid}>
                  <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                    <label className={styles.label} htmlFor="leave-type">
                      Leave Type
                    </label>
                    <select
                      id="leave-type"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      <option value="Paid">Paid</option>
                      <option value="Sick">Sick</option>
                      <option value="Unpaid">Unpaid</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="leave-start">
                      Start Date
                    </label>
                    <input
                      id="leave-start"
                      type="date"
                      required
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="leave-end">
                      End Date
                    </label>
                    <input
                      id="leave-end"
                      type="date"
                      required
                      min={formData.startDate || undefined}
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    />
                  </div>

                  <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                    <label className={styles.label} htmlFor="leave-remarks">
                      Remarks (Optional)
                    </label>
                    <textarea
                      id="leave-remarks"
                      rows={3}
                      maxLength={500}
                      placeholder="Add context or handoff notes..."
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    />
                  </div>
                </div>

                <div className={styles.formActions}>
                  <button type="submit" className={styles.btnPrimary} disabled={submitting}>
                    {submitting && <Loader2 size={15} className="spin" />}
                    <span>{submitting ? "Submitting..." : "Submit Request"}</span>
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
            {isAdmin ? "All Leave Requests" : "My Leave History"}
          </h3>
          <span className={`${styles.badge} ${styles.badgeNeutral}`}>
            {leaveRequests.length} {leaveRequests.length === 1 ? "request" : "requests"}
          </span>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                {isAdmin && <th>Employee</th>}
                <th>Type</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Remarks & Comments</th>
                {isAdmin && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {leaveRequests.map((req) => (
                <tr key={req.id}>
                  {isAdmin && (
                    <td>
                      <div className={styles.employeeCell}>
                        <span className={styles.avatar}>{getInitials(req.user?.name)}</span>
                        <div>
                          <div className={styles.employeeName}>{req.user?.name || "Unknown"}</div>
                          <div className={styles.employeeMeta}>
                            {req.user?.employeeId}
                            {req.user?.department ? ` · ${req.user.department}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                  )}
                  <td>
                    <span className={`${styles.badge} ${styles.badgeAccent}`}>{req.type}</span>
                  </td>
                  <td className="mono">
                    {formatDateUtc(req.startDate)} → {formatDateUtc(req.endDate)}
                  </td>
                  <td>
                    <span className={`${styles.badge} ${getLeaveBadgeClass(req.status)}`}>
                      {req.status}
                    </span>
                  </td>
                  <td style={{ maxWidth: "280px" }}>
                    <div>{req.remarks || "—"}</div>
                    {req.adminComments && (
                      <div className={styles.helperText} style={{ marginTop: "0.25rem" }}>
                        <strong>Admin:</strong> {req.adminComments}
                      </div>
                    )}
                  </td>
                  {isAdmin && (
                    <td>
                      {req.status === "Pending" ? (
                        <div className={styles.actionRow}>
                          <button
                            type="button"
                            className={`${styles.btnSuccess} ${styles.btnSm}`}
                            onClick={() => openReviewModal(req, "Approved")}
                          >
                            <Check size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            className={`${styles.btnDanger} ${styles.btnSm}`}
                            onClick={() => openReviewModal(req, "Rejected")}
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className={styles.helperText}>Reviewed</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {leaveRequests.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 4} className={styles.emptyState}>
                    No leave requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {reviewModal && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-review-title"
          onClick={closeReviewModal}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 id="leave-review-title" className={styles.modalTitle}>
                {reviewModal.status === "Approved" ? "Approve Leave Request" : "Reject Leave Request"}
              </h3>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={closeReviewModal}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmReview}>
              <div className={styles.modalBody}>
                {reviewError && (
                  <div className={`${styles.alert} ${styles.alertError}`} role="alert">
                    <AlertCircle size={16} />
                    <span>{reviewError}</span>
                  </div>
                )}

                <p className={styles.cardDescription} style={{ marginBottom: "1rem" }}>
                  You are about to mark{" "}
                  <strong>{reviewModal.request.user?.name || "this employee"}</strong>&apos;s{" "}
                  {reviewModal.request.type.toLowerCase()} leave (
                  {formatDateUtc(reviewModal.request.startDate)} →{" "}
                  {formatDateUtc(reviewModal.request.endDate)}) as{" "}
                  <strong>{reviewModal.status}</strong>.
                </p>

                <div className={styles.formGroup} style={{ marginBottom: 0 }}>
                  <label className={styles.label} htmlFor="admin-comments">
                    Admin Comments (Optional)
                  </label>
                  <textarea
                    id="admin-comments"
                    rows={3}
                    maxLength={500}
                    placeholder={
                      reviewModal.status === "Approved"
                        ? "e.g., Coverage confirmed with the team."
                        : "e.g., Overlapping release deadline — please suggest alternate dates."
                    }
                    value={adminComments}
                    onChange={(e) => setAdminComments(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={closeReviewModal}
                  disabled={reviewLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={
                    reviewModal.status === "Approved" ? styles.btnSuccess : styles.btnDanger
                  }
                  disabled={reviewLoading}
                >
                  {reviewLoading && <Loader2 size={14} className="spin" />}
                  <span>
                    {reviewLoading
                      ? "Saving..."
                      : `Confirm ${reviewModal.status === "Approved" ? "Approval" : "Rejection"}`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
