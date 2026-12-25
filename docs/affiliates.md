# LatAmities Affiliate Setup

Phase 1 monetization is Stay22 (accommodation) + Airalo (eSIM). Both are
config-gated: until the env vars below are set, the site works exactly as
before — no script is injected, and affiliate links fall back to the
providers' plain websites. Nothing earns until you complete the steps below.

Code: `data/affiliates.ts` (central config), `app/plugins/stay22.client.ts`
(script loader), `data/resource-directory.ts` (Airalo provider), and the
Airalo CTA + disclosure in `app/components/CityExplorer.vue`.

## 1. Stay22 — accommodation bookings

Stay22's Let Me Allez script converts the site's existing accommodation
links (e.g. the Airbnb search links in the city drawer) into tracked
affiliate links in the background. You keep a split starting at 30% of the
commission Stay22 receives; payouts are monthly once you reach the $100
minimum. It is free — no upfront fees.

David's account/script were created Dec 24, 2026. His generated snippet sets
`window.Stay22.params = { lmaID: '…' }` and then async-loads
`https://lma.stay22.com/letmeallez.js`. The loader in
`app/plugins/stay22.client.ts` reproduces that exactly, config-gated on both
env vars — the params must be set before the script loads or bookings are
not attributed. Stay22 partners are Agoda, Booking, Expedia, GetYourGuide,
Hotels, Kayak, Trip.com and Vrbo — no Airbnb.

In Vercel → Settings → Environment Variables, set both:
   - `NUXT_PUBLIC_STAY22_SCRIPT_URL` = `https://lma.stay22.com/letmeallez.js`
   - `NUXT_PUBLIC_STAY22_ID` = the lmaID from David's snippet
Then redeploy (env vars take effect on the next deployment).

Verify: open latamities.com, check the page source/network for
`letmeallez.js` and `window.Stay22.params.lmaID`. Bookings appear in the
Stay22 Hub (payout-eligible after the guest completes the stay).

## 2. Airalo — eSIMs

Airalo sells eSIM data plans in 200+ countries — a natural fit next to the
city internet speeds ("Get an eSIM for {city}"). Rates:

- **Travelpayouts: 12%** of each eSIM sale, 30-day cookie — preferred.
- **Impact: 10%** of each eSIM sale, 30-day cookie.

1. Join Travelpayouts (preferred) or Impact, and join the Airalo program
   inside it.
2. Copy your Airalo affiliate link (a full `https://…` tracking link).
3. In Vercel → Settings → Environment Variables, set:
   - `NUXT_PUBLIC_AIRALO_AFFILIATE_URL` = your full Airalo affiliate link
4. Redeploy.

Verify: open any city page — the Resources block should show a
"Stay connected" card pointing at Airalo, and the "Working Here" section
should show "Get an eSIM for {city}". Clicking either should land on
Airalo through your tracking link. Until this env var is set, both point
at https://www.airalo.com/ with no tracking, and the Resources card
reports `isAffiliateReady: false`.

## What is NOT implemented here

- **Airbnb referral link (`airbnb.com/rp/…`)**: this is a personal referral
  link that pays Airbnb travel credit, not cash commission. It is not used
  anywhere in the app. The open Airbnb Associates affiliate program closed
  on March 31, 2021.
- **Airbnb Creators / Demand Program**: Airbnb's current invite/application
  route for creators (via Impact) and bloggers/publishers. Rates are set
  per campaign, not published. This is a separate application David can
  pursue — it is not wired into this change. Stay22 does NOT cover Airbnb
  bookings (no Airbnb association); it earns via its other partners.

## Disclosure

The Resources block in the city drawer states: "Some links are affiliate
links — we may earn a commission at no extra cost to you." Keep that line
wherever affiliate links appear.
