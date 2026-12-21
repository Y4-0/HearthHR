"use client"
import { useSyncExternalStore } from "react"
import styles from "./dashboard.module.css"

function subscribeClock(callback) {
  const interval = setInterval(callback, 1000)
  return () => clearInterval(interval)
}

function getClockSnapshot() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

function getServerClockSnapshot() {
  return "--:--:--"
}

export default function Clock() {
  const time = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot)
  return <div className={styles.clock}>{time}</div>
}
