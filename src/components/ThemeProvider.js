"use client"
import { createContext, useContext, useEffect, useSyncExternalStore, useCallback } from "react"

const STORAGE_KEY = "hrms-theme"
const listeners = new Set()

function getClientTheme() {
  if (typeof document === "undefined") return "dark"
  const attr = document.documentElement.getAttribute("data-theme")
  return attr === "light" ? "light" : "dark"
}

function getServerTheme() {
  return "dark"
}

function subscribeTheme(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}

function applyTheme(nextTheme) {
  const value = nextTheme === "light" ? "light" : "dark"
  document.documentElement.setAttribute("data-theme", value)
  try {
    window.localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // ignore storage errors
  }
  listeners.forEach((listener) => listener())
}

const ThemeContext = createContext({
  theme: "dark",
  toggleTheme: () => {},
  setTheme: () => {},
})

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(subscribeTheme, getClientTheme, getServerTheme)

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY && (event.newValue === "light" || event.newValue === "dark")) {
        document.documentElement.setAttribute("data-theme", event.newValue)
        listeners.forEach((listener) => listener())
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const setTheme = useCallback((nextTheme) => {
    applyTheme(nextTheme)
  }, [])

  const toggleTheme = useCallback(() => {
    applyTheme(getClientTheme() === "dark" ? "light" : "dark")
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
