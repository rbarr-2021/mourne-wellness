import { Outlet } from "react-router-dom"
import Navbar from "./Navbar"
import Footer from "./Footer"
import useChristmasCampaign from "../hooks/useChristmasCampaign"
import "../styles/christmas-campaign.css"

function PublicLayout() {
  const christmasActive = useChristmasCampaign()
  return (
    <div className={`app-shell${christmasActive ? " christmas-campaign" : ""}`}>
      <Navbar christmasActive={christmasActive} />
      <main className="app-main">
        <Outlet context={{ christmasActive }} />
      </main>
      <Footer christmasActive={christmasActive} />
    </div>
  )
}

export default PublicLayout
