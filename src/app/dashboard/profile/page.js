"use client"
import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import {
  User,
  Mail,
  Briefcase,
  Building2,
  MapPin,
  Phone,
  BadgeCheck,
  Edit3,
  AlertCircle,
  CheckCircle2,
  Shield,
  Loader2,
} from "lucide-react"
import styles from "../dashboard.module.css"

export default function ProfilePage() {
  const { update: updateSession } = useSession()
  const [profile, setProfile] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({ name: "", address: "", phone: "" })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/profile")
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          if (active) setError(data.error || "Unable to load profile.")
          return
        }
        if (active) {
          setProfile(data)
          setFormData({
            name: data.name || "",
            address: data.address || "",
            phone: data.phone || "",
          })
        }
      } catch {
        if (active) setError("Network error while loading profile.")
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProfile()
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setSaving(true)

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || "Failed to update profile.")
        return
      }

      setProfile(data)
      setFormData({
        name: data.name || "",
        address: data.address || "",
        phone: data.phone || "",
      })
      setIsEditing(false)
      setSuccess("Profile updated successfully.")
      await updateSession?.({ name: data.name })
    } catch {
      setError("Network error while saving profile.")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.card}>
        <p className={styles.cardDescription}>Loading your profile...</p>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className={`${styles.alert} ${styles.alertError}`}>
        <AlertCircle size={16} />
        <span>{error || "Profile unavailable."}</span>
      </div>
    )
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>My Profile</h2>
          <p className={styles.pageSubtitle}>
            Manage your personal contact information and review your employment record.
          </p>
        </div>
        {!isEditing && (
          <button
            type="button"
            className={`${styles.btnPrimary} ${styles.btnSm}`}
            onClick={() => {
              setError("")
              setSuccess("")
              setIsEditing(true)
            }}
          >
            <Edit3 size={15} />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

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

      {profile.isDemo && (
        <div className={`${styles.alert} ${styles.alertInfo}`}>
          <Shield size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>
            This is a protected portfolio demo account. Your email and password cannot be changed.
          </span>
        </div>
      )}

      <div className={styles.card} style={{ maxWidth: "780px" }}>
        {isEditing ? (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="profile-name">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  maxLength={120}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="profile-phone">
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  maxLength={40}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                <label className={styles.label} htmlFor="profile-address">
                  Mailing Address
                </label>
                <input
                  id="profile-address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, City, State"
                  maxLength={250}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                <span className={styles.helperText}>
                  Job title, department, email, and employee ID are managed by HR administrators.
                </span>
              </div>
            </div>

            <div className={styles.formActions}>
              <button type="submit" className={styles.btnPrimary} disabled={saving}>
                {saving && <Loader2 size={15} className="spin" />}
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={saving}
                onClick={() => {
                  setIsEditing(false)
                  setFormData({
                    name: profile.name || "",
                    address: profile.address || "",
                    phone: profile.phone || "",
                  })
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className={styles.profileGrid}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <BadgeCheck size={13} /> Employee ID
              </span>
              <span className={`${styles.detailValue} mono`}>{profile.employeeId}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <User size={13} /> Full Name
              </span>
              <span className={styles.detailValue}>{profile.name}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <Mail size={13} /> Work Email
              </span>
              <span className={styles.detailValue}>{profile.email}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <Building2 size={13} /> Department
              </span>
              <span className={styles.detailValue}>{profile.department || "Unassigned"}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <Briefcase size={13} /> Job Title
              </span>
              <span className={styles.detailValue}>{profile.jobTitle || "Not assigned"}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <Briefcase size={13} /> Employment Notes
              </span>
              <span className={styles.detailValue}>{profile.jobDetails || "—"}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <Phone size={13} /> Phone
              </span>
              <span className={styles.detailValue}>{profile.phone || "Not provided"}</span>
            </div>

            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>
                <MapPin size={13} /> Address
              </span>
              <span className={styles.detailValue}>{profile.address || "Not provided"}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
