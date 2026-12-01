import voucherImage from "../assets/retreat/mourne-head-to-toe-retreat.jpeg"

export const christmasCampaign = {
  enabled: true,
  timeZone: "Europe/London",
  // London is on GMT in December. The end boundary is exclusive.
  startsAt: "2026-12-01T00:00:00+00:00",
  endsAt: "2026-12-27T00:00:00+00:00",
  image: voucherImage,
  imageAlt: "A Retreat by the Mournes gift voucher with cosy socks, hot stones and handmade soap",
}

export function isChristmasCampaignActive(now = new Date(), campaign = christmasCampaign) {
  const timestamp = now.getTime()
  return campaign.enabled && timestamp >= Date.parse(campaign.startsAt) && timestamp < Date.parse(campaign.endsAt)
}
