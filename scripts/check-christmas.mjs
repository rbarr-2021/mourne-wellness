import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mkdir } from "node:fs/promises"
import { createServer } from "vite"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter, Routes, Route } from "react-router-dom"

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } })
const RealDate = Date
let browser
try {
  await server.listen()
  const { christmasCampaign, isChristmasCampaignActive } = await server.ssrLoadModule("/src/lib/seasonalCampaign.js")
  for (const [date, expected] of [
    ["2026-11-30T23:59:59.999Z", false],
    ["2026-12-01T00:00:00Z", true],
    ["2026-12-26T23:59:59.999Z", true],
    ["2026-12-27T00:00:00Z", false],
  ]) assert.equal(isChristmasCampaignActive(new Date(date)), expected, date)
  assert.equal(isChristmasCampaignActive(new Date("2026-12-10T12:00:00Z"), { ...christmasCampaign, enabled: false }), false)
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: christmasCampaign.timeZone, dateStyle: "short", timeStyle: "short" })
  assert.equal(formatter.format(new Date(christmasCampaign.startsAt)), "01/12/2026, 00:00")
  assert.equal(formatter.format(new Date(christmasCampaign.endsAt)), "27/12/2026, 00:00")
  const luminance = (hex) => {
    const channels = hex.match(/[a-f\d]{2}/gi).map((channel) => parseInt(channel, 16) / 255)
      .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  }
  const forest = luminance("344638")
  for (const background of ["f2ede3", "faf9f7"]) assert.ok((luminance(background) + 0.05) / (forest + 0.05) >= 4.5)

  const { default: Layout } = await server.ssrLoadModule("/src/components/PublicLayout.jsx")
  const { default: Home } = await server.ssrLoadModule("/src/pages/Home.jsx")
  const { default: Gifts } = await server.ssrLoadModule("/src/pages/GiftVouchers.jsx")
  const render = (Page, date) => {
    globalThis.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [date])) }
      static now() { return new RealDate(date).getTime() }
    }
    try {
      return renderToStaticMarkup(React.createElement(MemoryRouter, null,
        React.createElement(Routes, null,
          React.createElement(Route, { element: React.createElement(Layout) },
            React.createElement(Route, { path: "/", element: React.createElement(Page) })))))
    } finally { globalThis.Date = RealDate }
  }
  const standard = render(Home, "2026-11-30T12:00:00Z")
  const active = render(Home, "2026-12-01T12:00:00Z")
  assert.ok(active.includes("christmas-announcement"))
  assert.ok(active.includes("Explore Christmas Gift Vouchers"))
  assert.ok(active.includes("mourne-head-to-toe-retreat.jpeg"))
  assert.ok(!standard.includes("christmas-announcement"))
  assert.equal(render(Home, "2026-12-27T12:00:00Z"), standard)
  christmasCampaign.enabled = false
  assert.equal(render(Home, "2026-12-10T12:00:00Z"), standard)
  christmasCampaign.enabled = true
  christmasCampaign.image = null
  assert.ok(render(Home, "2026-12-10T12:00:00Z").includes("christmas-feature--text"))
  christmasCampaign.image = (await server.ssrLoadModule("/src/assets/retreat/mourne-head-to-toe-retreat.jpeg")).default
  const giftHtml = render(Gifts, "2026-12-10T12:00:00Z")
  assert.equal((giftHtml.match(/<article/g) ?? []).length, 4)
  assert.ok(giftHtml.includes("Suggested gift value £100"))
  assert.ok(giftHtml.includes("gift-option--christmas"))
  assert.equal((giftHtml.match(/href="https:\/\/app.squareup.com\/gift\/ML9XZVCSYJC1Y\/order"/g) ?? []).length, 6)
  console.log("PASS: London date boundaries, manual off switch, automatic restoration, photo fallback, four vouchers and unchanged Square links.")

  // Optional: use an existing Playwright installation; no project dependency is added.
  if (process.env.CAMPAIGN_PLAYWRIGHT) {
    const { chromium } = createRequire(import.meta.url)(process.env.CAMPAIGN_PLAYWRIGHT)
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`
    browser = await chromium.launch({ headless: true, executablePath: process.env.CAMPAIGN_CHROME })
    await mkdir("artifacts/christmas-2026", { recursive: true })
    for (const width of [320, 390, 768, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } })
      await context.route("**/*.supabase.co/**", (route) => route.fulfill({ contentType: "application/json", body: "[]" }))
      const page = await context.newPage()
      const pageErrors = []
      page.on("pageerror", (error) => pageErrors.push(error.message))
      await page.clock.install({ time: new Date("2026-12-10T12:00:00Z") })
      await page.goto(origin)
      await page.locator(".christmas-feature").waitFor()
      await page.getByRole("button", { name: "Reject analytics", exact: true }).click()
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.locator(".christmas-announcement").count(), 1)
      assert.equal(await page.locator(".hero-bg").getAttribute("src").then((src) => src.includes("mournes-winter-hero")), true)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      await page.getByRole("button", { name: "Open navigation menu" }).click()
      await page.getByRole("menu").getByRole("link", { name: "Gift Vouchers", exact: true }).click()
      await page.waitForURL("**/gift-vouchers")
      await page.locator(".gift-option--christmas").waitFor()
      assert.equal(await page.locator(".gift-option").count(), 4)
      const columns = await page.locator(".gift-options").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length)
      assert.equal(columns, width <= 760 ? 1 : 2)
      assert.equal(await page.locator(".gift-option--christmas h2").textContent(), "Mourne Head-to-Toe Retreat")
      for (const link of await page.locator(".gift-option__link").all()) assert.equal(await link.getAttribute("href"), "https://app.squareup.com/gift/ML9XZVCSYJC1Y/order")
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      if ([390, 1440].includes(width)) {
        const label = width === 390 ? "mobile" : "desktop"
        const sectionScreenshotStyle = ".navbar, .whatsapp-button { display: none !important; }"
        await page.locator(".gift-options").screenshot({ path: `artifacts/christmas-2026/vouchers-${label}.png`, style: sectionScreenshotStyle })
        await page.goto(origin)
        await page.locator(".christmas-feature img").waitFor()
        await page.locator(".christmas-feature img").scrollIntoViewIfNeeded()
        await page.locator(".christmas-feature img").evaluate((img) => img.decode())
        await page.locator(".christmas-feature").screenshot({ path: `artifacts/christmas-2026/home-${label}.png`, style: sectionScreenshotStyle })
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
        await page.screenshot({ path: `artifacts/christmas-2026/header-${label}.png` })
        await page.goto(`${origin}/treatments`)
        await page.getByText("Mourne Head-to-Toe Retreat", { exact: true }).click()
        await page.waitForFunction(() => {
          const panel = document.querySelector(".treatments-booking-panel")
          const header = document.querySelector(".navbar")
          const top = panel?.getBoundingClientRect().top
          const headerBottom = header?.getBoundingClientRect().bottom
          return panel?.querySelector("h3")?.textContent === "Mourne Head-to-Toe Retreat" && top >= headerBottom && top <= headerBottom + 20
        })
        assert.ok(await page.locator(".treatments-booking-panel").textContent().then((text) => text.includes("£100")))
        // Intercept window.open locally: verify the outgoing message without contacting WhatsApp.
        await page.evaluate(() => { window.open = (url) => { window.__bookingTestUrl = url } })
        await page.getByRole("button", { name: "Request via WhatsApp" }).click()
        const bookingUrl = await page.evaluate(() => window.__bookingTestUrl)
        assert.ok(decodeURIComponent(bookingUrl).includes("100 minutes - £100"))
      }
      await page.clock.setSystemTime(new Date("2026-12-27T12:00:00Z"))
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
      await page.waitForFunction(() => !document.querySelector(".christmas-announcement"))
      await page.goto(`${origin}/gift-vouchers`)
      await page.locator(".gift-options").waitFor()
      assert.equal(await page.locator(".gift-option").count(), 4)
      assert.equal(await page.locator(".gift-option--christmas").count(), 0)
      assert.equal(await page.locator(".app-main").evaluate((el) => getComputedStyle(el).paddingTop), "0px")
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      assert.deepEqual(pageErrors, [])
      await context.close()
      console.log(`PASS: ${width}px enabled/disabled layouts, navigation, voucher values, checkout destinations and no JavaScript errors.`)
    }
    const page = await browser.newPage()
    await page.clock.install({ time: new Date("2026-12-26T23:59:50Z") })
    await page.goto(origin)
    await page.locator(".christmas-feature").waitFor()
    await page.clock.fastForward(11000)
    await page.waitForFunction(() => !document.querySelector(".christmas-announcement"))
    assert.equal(await page.locator(".gift-feature").count(), 1)
    assert.equal(await page.locator(".christmas-feature").count(), 0)
    console.log("PASS: a page left open over midnight automatically restores the standard campaign-free site.")
  }
} finally {
  globalThis.Date = RealDate
  await browser?.close()
  await server.close()
}
