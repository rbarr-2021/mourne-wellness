import { SQUARE_EGIFT_URL } from "./giftCards"

export const GA_MEASUREMENT_ID = "G-JJGXZLE0MP"
export const CONSENT_STORAGE_KEY = "retreat-cookie-consent-v1"
const CONSENT_LIFETIME = 180 * 24 * 60 * 60 * 1000
const DENIED_CONSENT = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
}
const PUBLIC_PAGES = {
  "/": "Retreat by the Mournes",
  "/treatments": "Treatments | Retreat by the Mournes",
  "/about": "About Beata | Retreat by the Mournes",
  "/gift-vouchers": "Gift Vouchers | Retreat by the Mournes",
  "/retreat-journeys": "Retreat Journeys | Retreat by the Mournes",
}
let analyticsAllowed = false
let initialised = false
let lastPage = null

function analyticsPath(pathname) {
  return pathname.replace(/\/+$/, "") || "/"
}

function initialReferrer() {
  try {
    const referrer = new URL(document.referrer)
    const internalPublicPath = referrer.origin === window.location.origin && isPublicAnalyticsPage(referrer.pathname)
    return referrer.origin + (internalPublicPath ? analyticsPath(referrer.pathname) : "/")
  } catch {
    return ""
  }
}

export function isPublicAnalyticsPage(pathname) {
  return Object.hasOwn(PUBLIC_PAGES, analyticsPath(pathname))
}

export function readConsent() {
  try {
    const consent = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY))
    if (consent?.version !== 1 || typeof consent.analytics !== "boolean" ||
      !Number.isFinite(consent.savedAt) || consent.savedAt > Date.now() ||
      Date.now() - consent.savedAt >= CONSENT_LIFETIME) return null
    return consent
  } catch {
    return null
  }
}

export function persistConsent(analytics) {
  const consent = { version: 1, analytics, savedAt: Date.now() }
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent))
  } catch {
    // A blocked storage API must not prevent browsing or choosing consent.
  }
  return consent
}

export function clearAnalyticsCookies() {
  const domains = window.location.hostname.split(".")
  const paths = window.location.pathname.split("/")
  const cookiePaths = new Set(["/"])
  for (let i = 1; i <= paths.length; i++) cookiePaths.add(paths.slice(0, i).join("/") || "/")
  for (const entry of document.cookie.split(";")) {
    const name = entry.trim().split("=")[0]
    if (!/^_ga(?:_|$)/.test(name)) continue
    for (const path of cookiePaths) {
      const expiry = `${name}=; Max-Age=0; Path=${path}; SameSite=Lax`
      document.cookie = expiry
      for (let i = 0; i < domains.length; i++) {
        document.cookie = `${expiry}; Domain=${domains.slice(i).join(".")}`
        document.cookie = `${expiry}; Domain=.${domains.slice(i).join(".")}`
      }
    }
  }
}

export function disableAnalytics() {
  analyticsAllowed = false
  window[`ga-disable-${GA_MEASUREMENT_ID}`] = true
  lastPage = null
}

export function analyticsWasLoaded() {
  return initialised
}

export function enableAnalytics() {
  analyticsAllowed = true
  window[`ga-disable-${GA_MEASUREMENT_ID}`] = false
  if (initialised) return
  initialised = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  // These are local queued commands. No Google script/request exists before consent.
  window.gtag("consent", "default", DENIED_CONSENT)
  // Suppress an initial event from remote Google tag defaults as well as config.
  window.gtag("set", "send_page_view", false)
  window.gtag("set", "ads_data_redaction", true)
  window.gtag("js", new Date())
  window.gtag("consent", "update", { ...DENIED_CONSENT, analytics_storage: "granted" })
  window.gtag("config", GA_MEASUREMENT_ID, {
    send_page_view: false,
    page_location: window.location.origin + analyticsPath(window.location.pathname),
    page_title: PUBLIC_PAGES[analyticsPath(window.location.pathname)],
    page_referrer: initialReferrer(),
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: CONSENT_LIFETIME / 1000,
  })
  const script = document.createElement("script")
  script.id = "retreat-google-analytics"
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  document.head.appendChild(script)
}

export function trackPageView(pathname) {
  pathname = analyticsPath(pathname)
  if (!analyticsAllowed || !isPublicAnalyticsPage(pathname) || lastPage === pathname) return
  // Deliberately omit query strings/fragments: booking and auth data must not enter GA.
  const location = window.location.origin + pathname
  const referrer = lastPage ? window.location.origin + lastPage : initialReferrer()
  lastPage = pathname
  window.gtag("event", "page_view", {
    send_to: GA_MEASUREMENT_ID,
    page_location: location,
    page_title: PUBLIC_PAGES[pathname],
    page_referrer: referrer,
  })
}

export function trackSquareCheckoutClick(event) {
  if (!analyticsAllowed || !isPublicAnalyticsPage(window.location.pathname)) return
  if (event.type === "auxclick" && event.button !== 1) return
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null
  if (!anchor) return
  const destination = new URL(anchor.href)
  const checkout = new URL(SQUARE_EGIFT_URL)
  if (destination.origin !== checkout.origin || destination.pathname !== checkout.pathname) return
  // Observe the click only; never prevent navigation or change Square/payment parameters.
  window.gtag("event", "square_gift_voucher_checkout_click", {
    send_to: GA_MEASUREMENT_ID,
    link_url: SQUARE_EGIFT_URL,
    link_domain: checkout.hostname,
    outbound: true,
    page_location: window.location.origin + analyticsPath(window.location.pathname),
    page_title: PUBLIC_PAGES[analyticsPath(window.location.pathname)],
  })
}
