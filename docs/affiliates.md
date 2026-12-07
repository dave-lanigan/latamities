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

1. Create an account at https://stay22.com/ and add latamities.com as your site.
2. In the Stay22 Hub, open **Script Builder**, create a script for
   latamities.com, and copy the generated script code. Note your AID too.
   Stay22 generates this script per account — there is no public fixed
   script URL, so copy the full script URL from the generated code exactly
   as Stay22 gives it. Do not guess a URL.
3. In Vercel → your project → Settings → Environment Variables, set:
   - `NUXT_PUBLIC_STAY22_SCRIPT_URL` = the full script URL from step 2
   - `NUXT_PUBLIC_STAY22_ID` = your AID (recorded for reference; the loader
     does not build a script URL from it)
4. Redeploy.

Verify: open any city page, hover a "Search stays" Airbnb link — the
status-bar URL should show Stay22 tracking. Bookings appear in the Stay22
Hub (a booking becomes payout-eligible after the guest completes the stay).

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
  pursue — it is not wired into this change, and Stay22 already covers
  Airbnb bookings in the meantime.

## Disclosure

The Resources block in the city drawer states: "Some links are affiliate
links — we may earn a commission at no extra cost to you." Keep that line
wherever affiliate links appear.
