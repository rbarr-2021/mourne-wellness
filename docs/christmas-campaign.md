# Christmas 2026 — The Gift of Time

The campaign is released through the repository's normal Git/Vercel deployment process. The verification script does not publish anything.

## Controls and dates

Edit `src/lib/seasonalCampaign.js`. Set `christmasCampaign.enabled` to `false` to disable the entire campaign. Restore it to `true` to use its scheduled dates.

The campaign starts at 00:00 on 1 December 2026 and ends at 00:00 on 27 December 2026, so all of 26 December is included. These are Europe/London boundaries; London is on GMT in December, explicitly represented by `+00:00`. The visitor's device timezone does not change the boundaries. An already-open page updates at the boundary, and rechecks when the tab becomes visible or the window regains focus. As with other client-side dates, this relies on the visitor's device clock.

After expiry, the announcement, botanical details, footer gift message and seasonal voucher accent disappear. The homepage's ordinary gift feature returns. The four voucher options, descriptions, suggested values and Square checkout destinations remain unchanged throughout.

## Photography

The homepage feature uses the supplied genuine gift voucher / warm socks / handmade soap photograph. No additional image downloads or generated photography are used.

When genuine winter Mournes photography arrives:

1. Save the optimised photograph under `src/assets/retreat/` (use `.jpeg` or the existing `web/` asset folder; loose `.jpg` files in this directory are currently gitignored).
2. In `src/lib/seasonalCampaign.js`, import the new local asset and assign it to `christmasCampaign.image`.
3. Update `imageAlt` to describe the new photograph accurately. Use a portrait-friendly composition; the existing feature has a 3:4 image area.
4. Run the checks and review the desktop/mobile feature. The main homepage hero and logo need no changes.

Set `image: null` for a complete typography-only feature. It renders without an empty image container or broken image URL.

## Verification

Run `node scripts/check-christmas.mjs` for date boundaries, the manual switch, exact standard-site restoration, typography-only fallback, four voucher options and unchanged Square URLs. The script uses the project's existing Vite/React dependencies and starts a temporary loopback test server, which it closes on completion.

For headless desktop, tablet and mobile checks, point `CAMPAIGN_PLAYWRIGHT` at an existing Playwright module and optionally `CAMPAIGN_CHROME` at an installed Chromium executable, then run the same script. No dependency installation or changes to personal browser profiles are needed. It checks 320px, 390px, 768px and 1440px layouts, enabled/expired states, navigation, booking selection and the outgoing WhatsApp message. External booking requests are intercepted; no messages or payments are submitted. The Square destinations are verified without opening checkout.

Screenshots are saved locally in `artifacts/christmas-2026/` and are excluded from the campaign commit. Run the optional browser checks to regenerate them. Header screenshots show the actual viewport; feature/grid detail screenshots temporarily hide fixed navigation and the floating WhatsApp widget only for capture, so they do not cover the photographed section.

Also run `npm run lint` and `npm run build`.

### Results, 1 December 2026

- `npm run lint`: passed.
- `npm run build`: passed.
- Campaign date, manual-disable, standard-state restoration and image-fallback checks: passed.
- Headless Chrome at 320px, 390px, 768px and 1440px: passed in active and expired states, with no horizontal overflow or JavaScript errors.
- Header/menu navigation, four voucher options, two/one-column voucher grids and all six Square purchase destinations: passed.
- Mobile/desktop Head-to-Toe selection, header clearance and the intercepted WhatsApp message with 100 minutes / £100: passed.
- Open-page midnight expiry: passed; the standard gift feature returned without reloading.
- New forest text on ivory and the standard page background: exceeds 4.5:1 contrast. Botanical champagne/stone lines are decorative.
- Desktop/mobile homepage feature, header and voucher-grid screenshots were visually reviewed. Six PNGs are in `artifacts/christmas-2026/`.

No outstanding implementation issues were found. Live checkout and real message sending were intentionally not performed. No dependencies or migrations were added.

## Changed files

Created: `src/lib/seasonalCampaign.js`, `src/hooks/useChristmasCampaign.js`, `src/components/ChristmasCampaign.jsx`, `src/styles/christmas-campaign.css`, `scripts/check-christmas.mjs`, this guide and the screenshot artifacts.

Modified: `src/components/PublicLayout.jsx`, `src/components/Navbar.jsx`, `src/components/Footer.jsx`, `src/pages/Home.jsx`, `src/pages/GiftVouchers.jsx`, and `src/pages/Treatments.jsx` (category-scroll header clearance only).

The pre-existing, uncommitted Head-to-Toe voucher addition and its two-column CSS in `src/styles/gift-vouchers.css` are preserved.
