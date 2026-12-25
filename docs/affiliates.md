# LatAmities Affiliate Setup

This app needs to be monetized. Partner links are config-gated: a card
only renders when its real affiliate URL is set in Vercel env vars. With
nothing configured, the Partner links section is hidden entirely — users
never see placeholders.

Code: `data/affiliates.ts` (central config + `resolvePartnerLinks`),
`nuxt.config.ts` (env slots), Partner links section in
`app/components/CityExplorer.vue`.

Relation to PR #8 (`feature/monetization-affiliates`): that PR wires
Stay22 (accommodation script) + Airalo CTA using the same
`data/affiliates.ts` config shape. This branch extends that shape with
Skyscanner + Wise slots and the Partner links section. Whichever PR
merges second, keep the superset of env vars below.

## Turn each program on (one env var each)

Set these in Vercel → project → Settings → Environment Variables, then
redeploy. Each one independently turns its card on.

### 1. Skyscanner (flights) — via Travelpayouts

1. Join Travelpayouts and join the Skyscanner program inside it.
2. Copy your Skyscanner affiliate link (full `https://…` tracking link).
3. Set `NUXT_PUBLIC_SKYSCANNER_AFFILIATE_URL` = that link. Redeploy.

### 2. Airalo (eSIM) — via Travelpayouts or Impact

Travelpayouts pays 12% per eSIM (30-day cookie); Impact pays 10%.

1. In the same Travelpayouts account (or Impact), join the Airalo program.
2. Copy your Airalo affiliate link.
3. Set `NUXT_PUBLIC_AIRALO_AFFILIATE_URL` = that link. Redeploy.

### 3. Wise (money & cash) — Wise affiliate program

1. Apply to the Wise affiliate program (Wise for Business / affiliate
   partners page on wise.com) and get approved for latamities.com.
2. Copy your Wise affiliate link.
3. Set `NUXT_PUBLIC_WISE_AFFILIATE_URL` = that link. Redeploy.

### 4. Stay22 (accommodation) — from PR #8

1. Create an account at https://stay22.com/, add latamities.com.
2. Hub → Script Builder → create a script, copy the full script URL + AID.
3. Set `NUXT_PUBLIC_STAY22_SCRIPT_URL` and `NUXT_PUBLIC_STAY22_ID`.
   Redeploy. (The script loader itself ships in PR #8.)

## Verify

Open any city page (e.g. /city/recife). With no env vars set there is no
Partner links section at all. After setting one and redeploying, that
program's card appears under "Partner links" with the affiliate
disclosure, and clicking it lands on the provider through your tracking
link.

Ride-sharing and food-delivery apps are never partner links — they are
plain, non-link app lists in the city drawer.

## Disclosure

The Partner links section states: "Some links are affiliate links — we
may earn a commission at no extra cost to you." Keep that line wherever
affiliate links appear.
