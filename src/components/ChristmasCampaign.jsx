import { Link } from "react-router-dom"
import { christmasCampaign } from "../lib/seasonalCampaign"

export function EvergreenBranch({ className = "" }) {
  return (
    <svg className={`christmas-botanical ${className}`} viewBox="0 0 160 64" fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M8 54C46 44 98 34 150 9" />
        <path d="M32 48l-14-17m14 17l-2-23m2 23l-1 12M51 43L34 23m17 20l-4-26m4 26l4 15M72 37L54 17m18 20l-4-25m4 25l7 16M94 29L76 10m18 19l-2-23m2 23l9 15M115 21L101 6m14 15l2-18m-2 18l12 12M135 14l-6-11m6 11l12 7" />
      </g>
    </svg>
  )
}

export function ChristmasAnnouncement() {
  return (
    <div className="christmas-announcement">
      <span>Give the Gift of Time this Christmas</span>
      <Link to="/gift-vouchers">Explore Gift Vouchers <span aria-hidden="true">{"\u2192"}</span></Link>
    </div>
  )
}

function BotanicalChristmasTree() {
  return (
    <svg className="christmas-tree" viewBox="0 0 96 132" fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M48 28c-1 25 2 55 0 92" />
        <path d="M48 34c-4 6-8 9-14 12m14-12c4 5 9 9 14 11M48 46c-7 9-14 14-23 18m23-18c7 8 15 13 24 17M48 61c-9 10-19 17-30 21m30-21c9 10 20 16 31 20M48 77c-12 12-25 20-39 24m39-24c12 11 26 19 39 22M48 94c-11 10-21 16-32 20m32-20c10 9 21 15 33 18" />
        <path d="M39 42l-1-8m1 8l-8 1M57 41l1-8m-1 8l8 1M36 57l-1-10m1 10l-11 2M62 56l2-10m-2 10l11 1M31 74l-2-11m2 11l-12 2M67 73l3-11m-3 11l12 1M25 94l-1-12m1 12l-13 2M72 92l3-11m-3 11l12 2M32 107l-2-9m2 9l-11 2M65 106l2-9m-2 9l11 2" />
      </g>
      <g stroke="var(--christmas-champagne)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M48 8l2.5 7.5H58l-6 4.5 2 7-6-4.5L42 27l2-7-6-4.5h7.5L48 8Z" />
        <path d="M40 121c5 1 11 1 16 0" />
      </g>
    </svg>
  )
}

export function ChristmasGiftFeature() {
  return (
    <section className={`christmas-feature${christmasCampaign.image ? "" : " christmas-feature--text"}`} aria-labelledby="christmas-gift-title">
      {christmasCampaign.image && (
        <div className="christmas-feature__image">
          <img src={christmasCampaign.image} alt={christmasCampaign.imageAlt} width="1200" height="1600" loading="lazy" />
        </div>
      )}
      <div className="christmas-feature__copy">
        <BotanicalChristmasTree />
        <p className="christmas-eyebrow">Christmas at Retreat by the Mournes</p>
        <h2 id="christmas-gift-title">Give the Gift of Time</h2>
        <p className="christmas-feature__intro">A thoughtful gift of rest, restoration and wellbeing.</p>
        <div className="christmas-feature__treatment">
          <h3>Mourne Head-to-Toe Retreat</h3>
          <p>100 minutes of relaxation, complemented by cosy socks and handmade soap.</p>
          <p className="christmas-feature__value">Suggested gift value: {"\u00A3100"}.</p>
        </div>
        <Link className="christmas-gift-link" to="/gift-vouchers">Explore Christmas Gift Vouchers <span aria-hidden="true">{"\u2192"}</span></Link>
      </div>
    </section>
  )
}

export function ChristmasFooter() {
  return (
    <div className="christmas-footer">
      <EvergreenBranch />
      <p>Give the Gift of Time this Christmas</p>
      <Link to="/gift-vouchers">Explore Gift Vouchers <span aria-hidden="true">{"\u2192"}</span></Link>
    </div>
  )
}
