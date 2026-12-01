import { useEffect, useState } from "react"
import { christmasCampaign, isChristmasCampaignActive } from "../lib/seasonalCampaign"

export default function useChristmasCampaign() {
  const [active, setActive] = useState(isChristmasCampaignActive)

  useEffect(() => {
    let timer
    const update = () => {
      clearTimeout(timer)
      setActive(isChristmasCampaignActive())
      if (!christmasCampaign.enabled) return
      const now = Date.now()
      const nextBoundary = [christmasCampaign.startsAt, christmasCampaign.endsAt]
        .map(Date.parse).find((boundary) => boundary > now)
      if (nextBoundary) timer = setTimeout(update, Math.min(nextBoundary - now, 2147483647))
    }
    update()
    window.addEventListener("focus", update)
    document.addEventListener("visibilitychange", update)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("focus", update)
      document.removeEventListener("visibilitychange", update)
    }
  }, [])

  return active
}
