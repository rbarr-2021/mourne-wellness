import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mkdir } from "node:fs/promises"
import { createServer } from "vite"

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.CAMPAIGN_PLAYWRIGHT || "playwright")
const KEY = "retreat-cookie-consent-v1"
const ID = "G-JJGXZLE0MP"
function decodeCollection(url, body) {
  const lines = body ? body.split(/\r?\n/).filter(Boolean) : [""]
  return lines.map((line) => {
    const payload = new URLSearchParams(url.search)
    for (const [key, value] of new URLSearchParams(line)) payload.set(key, value)
    return Object.fromEntries(payload)
  })
}
// Google batches events using CRLF; blank lines and preflights are not events.
assert.deepEqual(decodeCollection(new URL(`https://example.test/g/collect?tid=${ID}`),
  "en=page_view&dl=https%3A%2F%2Fexample.test%2Fa\r\nen=page_view&dl=https%3A%2F%2Fexample.test%2Fb\r\n")
  .map((event) => event.dl), ["https://example.test/a", "https://example.test/b"])
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } })
let browser
try {
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: process.env.CAMPAIGN_CHROME })
  await mkdir("artifacts/analytics-consent", { recursive: true })
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: "block" })
    const googleRequests = []
    const collected = []
    await context.route("**/*", (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (/googletagmanager|google-analytics|doubleclick|googleadservices/.test(url.hostname)) googleRequests.push(url.href)
      if (/google-analytics|doubleclick|googleadservices/.test(url.hostname)) {
        if (request.method() !== "OPTIONS") collected.push(...decodeCollection(url, request.postData()))
        // Exercise the real Google loader, but never send test events to the property.
        return route.fulfill({ status: 204 })
      }
      if (/supabase.co$/.test(url.hostname)) return route.fulfill({ contentType: "application/json", body: "[]" })
      if (url.hostname === "app.squareup.com") return route.fulfill({ contentType: "text/html", body: "<h1>Checkout destination preserved</h1>" })
      return route.continue()
    })
    const page = await context.newPage()
    const devtools = await context.newCDPSession(page)
    await devtools.send("Network.enable")
    await devtools.send("Network.setCacheDisabled", { cacheDisabled: true })
    await devtools.send("Network.setBypassServiceWorker", { bypass: true })
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.goto(origin, { waitUntil: "networkidle" })
    const accept = page.getByRole("button", { name: "Accept analytics", exact: true })
    const reject = page.getByRole("button", { name: "Reject analytics", exact: true })
    await reject.waitFor()
    assert.equal(googleRequests.length, 0)
    assert.equal(await page.locator("#retreat-google-analytics").count(), 0)
    assert.equal((await context.cookies()).filter((cookie) => cookie.name.startsWith("_ga")).length, 0)
    const a = await accept.boundingBox(), r = await reject.boundingBox()
    assert.ok(Math.abs(a.width - r.width) < 1 && a.height === r.height)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    if (width !== 768) await page.screenshot({ path: `artifacts/analytics-consent/banner-${width}.png` })
    await reject.click()
    assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).analytics, KEY), false)
    await page.reload({ waitUntil: "networkidle" })
    assert.equal(await page.locator("#cookie-consent").count(), 0)
    assert.equal(googleRequests.length, 0)

    if ([390, 1440].includes(width)) {
      await page.getByRole("button", { name: "Open navigation menu" }).click()
      await page.getByRole("menu").getByRole("link", { name: "Gift Vouchers", exact: true }).click()
      await page.locator(".gift-options").waitFor()
      assert.equal(googleRequests.length, 0)
      await page.getByRole("button", { name: "Cookie preferences", exact: true }).click()
      await page.getByRole("button", { name: "Accept analytics", exact: true }).click()
      await page.waitForFunction(() => window.google_tag_manager !== undefined)
      const waitForCollected = async (predicate) => {
        const deadline = Date.now() + 20000
        while (!predicate(collected) && Date.now() < deadline) await page.waitForTimeout(100)
        assert.ok(predicate(collected), JSON.stringify(collected))
      }
      await waitForCollected((events) => events.some((event) => event.en === "page_view"))
      const commands = () => page.evaluate(() => window.dataLayer.filter((entry) => entry?.[0] === "event").map((entry) => Array.from(entry)))
      assert.equal((await commands()).filter((event) => event[1] === "page_view").length, 1)
      assert.equal(collected.filter((event) => event.en === "page_view").length, 1)
      const configuration = await page.evaluate(() => window.dataLayer.find((entry) => entry?.[0] === "config"))
      assert.equal(configuration[1], ID)
      assert.equal(configuration[2].send_page_view, false)
      const initialisation = await page.evaluate(() => window.dataLayer.map((entry) => Array.from(entry)))
      const globalSuppression = initialisation.findIndex((entry) => entry[0] === "set" && entry[1] === "send_page_view" && entry[2] === false)
      assert.ok(globalSuppression >= 0 && globalSuppression < initialisation.findIndex((entry) => entry[0] === "js"))
      const consentCommands = await page.evaluate(() => window.dataLayer.filter((entry) => entry?.[0] === "consent").map((entry) => Array.from(entry)))
      assert.equal(consentCommands[0][1], "default")
      assert.ok(Object.values(consentCommands[0][2]).every((value) => value === "denied"))
      assert.equal(consentCommands[1][2].analytics_storage, "granted")
      for (const field of ["ad_storage", "ad_user_data", "ad_personalization"]) assert.equal(consentCommands[1][2][field], "denied")

      await page.getByRole("button", { name: "Open navigation menu" }).click()
      await page.getByRole("menu").getByRole("link", { name: "About", exact: true }).click()
      await page.locator(".about-portrait").waitFor()
      await page.goBack()
      await page.locator(".gift-options").waitFor()
      await waitForCollected((events) => events.filter((event) => event.en === "page_view").length >= 3)
      assert.equal(collected.filter((event) => event.en === "page_view").length, 3)
      assert.ok(collected.filter((event) => event.en === "page_view").every((event) => event.gcs === "G101"))
      assert.deepEqual((await commands()).filter((event) => event[1] === "page_view").map((event) => new URL(event[2].page_location).pathname), ["/gift-vouchers", "/about", "/gift-vouchers"])

      // A test-only bubble listener prevents leaving the test document. Production
      // click tracking is capture-only and does not cancel or delay navigation.
      await page.evaluate(() => document.addEventListener("click", (event) => {
        if (event.target.closest('a[href^="https://app.squareup.com/gift/"]')) event.preventDefault()
      }))
      await page.getByRole("link", { name: "Choose this gift" }).first().click()
      await waitForCollected((events) => events.some((event) => event.en === "square_gift_voucher_checkout_click"))
      const checkoutEvents = (await commands()).filter((event) => event[1] === "square_gift_voucher_checkout_click")
      assert.equal(checkoutEvents.length, 1)
      assert.equal(checkoutEvents[0][2].link_url, "https://app.squareup.com/gift/ML9XZVCSYJC1Y/order")
      for (const field of ["value", "currency", "transaction_id"]) assert.equal(checkoutEvents[0][2][field], undefined)
      assert.ok(!(await commands()).some((event) => event[1] === "purchase"))

      const beforeReload = collected.filter((event) => event.en === "page_view").length
      await page.reload({ waitUntil: "networkidle" })
      await waitForCollected((events) => events.filter((event) => event.en === "page_view").length > beforeReload)
      assert.equal((await commands()).filter((event) => event[1] === "page_view").length, 1)
      assert.equal(collected.filter((event) => event.en === "page_view").length, beforeReload + 1)
      const beforePrivateQuery = collected.filter((event) => event.en === "page_view").length
      await page.goto(`${origin}/gift-vouchers/?email=private_fixture%40example.test#private_fixture`, { waitUntil: "networkidle" })
      await waitForCollected((events) => events.filter((event) => event.en === "page_view").length > beforePrivateQuery)
      assert.equal((await commands()).find((event) => event[1] === "page_view")[2].page_location, `${origin}/gift-vouchers`)
      assert.ok(!JSON.stringify(collected).includes("private_fixture"))
      await page.evaluate(() => {
        document.cookie = "_ga=consent_test; Path=/"
        document.cookie = "_ga_JJGXZLE0MP=consent_test; Path=/"
        document.cookie = "retreat_essential_test=keep; Path=/"
        localStorage.setItem("supabase_test_fixture", "keep")
      })
      const beforeReject = googleRequests.length
      await page.getByRole("button", { name: "Cookie preferences", exact: true }).click()
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: "Reject analytics", exact: true }).click(),
      ])
      await page.locator(".gift-options").waitFor()
      assert.equal(await page.locator("#retreat-google-analytics").count(), 0)
      assert.equal(googleRequests.length, beforeReject)
      assert.equal((await context.cookies()).filter((cookie) => /^_ga(?:_|$)/.test(cookie.name)).length, 0)
      assert.ok((await context.cookies()).some((cookie) => cookie.name === "retreat_essential_test"))
      assert.equal(await page.evaluate(() => localStorage.getItem("supabase_test_fixture")), "keep")
      assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).analytics, KEY), false)
      assert.deepEqual(errors, [])
      const measurementRequests = googleRequests.filter((url) => new URL(url).searchParams.get("id")?.startsWith("G-"))
      assert.ok(measurementRequests.length > 0)
      assert.ok(measurementRequests.every((url) => new URL(url).searchParams.get("id") === ID))
      assert.ok(collected.every((event) => !event.tid || event.tid === ID))
      assert.ok(collected.some((event) => event.tid === ID))
      for (const event of collected) {
        assert.ok(!/email|phone|medical|treatment_name|payment_id|transaction_id/i.test(Object.keys(event).join(" ")))
      }
      console.log(`PASS ${width}px: real tag blocked by default/refusal, consent v2, one page view per route/refresh, checkout-click only, URL sanitisation, persistence and immediate withdrawal.`)
    }
    await context.close()
    console.log(`PASS ${width}px: equal Accept/Reject controls, mobile fit and persisted rejection without Google requests.`)
  }
  const context = await browser.newContext()
  await context.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, analytics: true, savedAt: 0 }))
  }, KEY)
  const page = await context.newPage()
  await page.goto(origin)
  await page.getByRole("button", { name: "Reject analytics", exact: true }).waitFor()
  assert.equal(await page.locator("#retreat-google-analytics").count(), 0)
  await context.close()
  const privateContext = await browser.newContext()
  await privateContext.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ version: 1, analytics: true, savedAt: Date.now() })), KEY)
  const privatePage = await privateContext.newPage()
  await privatePage.goto(`${origin}/admin/login`)
  await privatePage.locator('input[type="password"]').waitFor()
  assert.equal(await privatePage.locator("#retreat-google-analytics").count(), 0)
  assert.equal(await privatePage.locator("#cookie-consent").count(), 0)
  await privateContext.close()
  console.log(`PASS: expired consent reprompts; private/admin routes never load ${ID}. All collection requests were intercepted, not delivered to Google.`)
} finally {
  await browser?.close()
  await server.close()
}
