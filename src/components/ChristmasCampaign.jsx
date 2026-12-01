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

export function ChristmasGiftFeature() {
  return (
    <section className={`christmas-feature${christmasCampaign.image ? "" : " christmas-feature--text"}`} aria-labelledby="christmas-gift-title">
      {christmasCampaign.image && (
        <div className="christmas-feature__image">
          <img src={christmasCampaign.image} alt={christmasCampaign.imageAlt} width="1200" height="1600" loading="lazy" />
        </div>
      )}
      <div className="christmas-feature__copy">
        <EvergreenBranch />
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
