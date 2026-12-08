import { useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import {
  analyticsWasLoaded, clearAnalyticsCookies, CONSENT_STORAGE_KEY, disableAnalytics,
  enableAnalytics, isPublicAnalyticsPage, persistConsent, readConsent,
  trackPageView, trackSquareCheckoutClick,
} from "../lib/analytics"
import "../styles/cookie-consent.css"

export default function AnalyticsConsent({ children }) {
  const { pathname } = useLocation()
  const [consent, setConsent] = useState(readConsent)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const preferenceButtonRef = useRef(null)
  const rejectButtonRef = useRef(null)
  const publicPage = isPublicAnalyticsPage(pathname)
  const bannerVisible = publicPage && (!consent || preferencesOpen)

  const chooseConsent = (analytics) => {
    const saved = persistConsent(analytics)
    if (!analytics) {
      disableAnalytics()
      clearAnalyticsCookies()
      // Removing a script cannot remove Google's timers/listeners. A reload can.
      // The persisted refusal keeps the next document entirely tag-free.
      if (analyticsWasLoaded()) {
        window.location.reload()
        return
      }
    }
    setConsent(saved)
    setPreferencesOpen(false)
    preferenceButtonRef.current?.focus()
  }

  useEffect(() => {
    if (consent?.analytics && publicPage) {
      enableAnalytics()
      trackPageView(pathname)
    } else {
      disableAnalytics()
    }
  }, [consent, pathname, publicPage])

  useEffect(() => {
    document.addEventListener("click", trackSquareCheckoutClick, true)
    document.addEventListener("auxclick", trackSquareCheckoutClick, true)
    return () => {
      document.removeEventListener("click", trackSquareCheckoutClick, true)
      document.removeEventListener("auxclick", trackSquareCheckoutClick, true)
    }
  }, [])

  useEffect(() => {
    const synchronise = () => {
      const saved = readConsent()
      if (!saved?.analytics) {
        disableAnalytics()
        clearAnalyticsCookies()
        if (analyticsWasLoaded()) {
          window.location.reload()
          return
        }
      }
      setConsent(saved)
    }
    const storageChanged = (event) => {
      if (event.key === CONSENT_STORAGE_KEY || event.key === null) synchronise()
    }
    const visible = () => { if (document.visibilityState === "visible") synchronise() }
    window.addEventListener("storage", storageChanged)
    window.addEventListener("focus", synchronise)
    document.addEventListener("visibilitychange", visible)
    return () => {
      window.removeEventListener("storage", storageChanged)
      window.removeEventListener("focus", synchronise)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [])

  useEffect(() => {
    if (preferencesOpen) rejectButtonRef.current?.focus()
  }, [preferencesOpen])

  return (
    <>
      {children}
      {publicPage && (
        <button ref={preferenceButtonRef} type="button" className="cookie-preferences"
          onClick={() => setPreferencesOpen(true)} aria-expanded={bannerVisible} aria-controls={bannerVisible ? "cookie-consent" : undefined}>
          Cookie preferences
        </button>
      )}
      {bannerVisible && (
        <section id="cookie-consent" className="cookie-consent" aria-labelledby="cookie-consent-title">
          <span className="cookie-consent__eyebrow">Your privacy, your choice</span>
          <h2 id="cookie-consent-title">A little clarity about cookies.</h2>
          <p>With your permission, we use Google Analytics cookies to understand visits and clicks to our Square gift voucher checkout. Google receives website usage information. These cookies last up to six months. No advertising cookies are enabled. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy information</a>.</p>
          <p>You can accept or reject analytics and change your choice at any time using Cookie preferences. Booking and buying vouchers work either way.</p>
          <div className="cookie-consent__actions">
            <button ref={rejectButtonRef} type="button" onClick={() => chooseConsent(false)}>Reject analytics</button>
            <button type="button" onClick={() => chooseConsent(true)}>Accept analytics</button>
          </div>
          {preferencesOpen && consent && (
            <button type="button" className="cookie-consent__close" onClick={() => { setPreferencesOpen(false); preferenceButtonRef.current?.focus() }}>Keep current choice</button>
          )}
        </section>
      )}
    </>
  )
}
