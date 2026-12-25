# Latamities Monetization Plan

## Status checklist — Dec 24, 2026

What is real today, and what still has to be done. Original plan follows below.

### Done / live

- [x] SEO city routes exist (`/city/<slug>`, David's commit) — city pages are
      crawlable; see open SEO issue #9 for remaining head-tag/sitemap work.
- [x] Vercel Analytics live Dec 24, 2026 (PR #10 merged) — visitor and
      monthly-unique counting has started.
- [x] Stay22 account created and script supplied by David (Dec 24, 2026);
      loader + env vars installed in PR #8.
- [x] Travelpayouts account created, latamities.com project added, Drive
      manual-install script supplied by David (Dec 24, 2026); loader + env
      var installed in PR #8.

### Built, waiting on David

- [ ] Airalo eSIM: CTA + Resources card built and config-gated (PR #8), slot
      already in code (`NUXT_PUBLIC_AIRALO_AFFILIATE_URL`). David's decision
      Dec 24, 2026: Airalo via Travelpayouts (not direct), because the other
      programs are there too and it's easier. Link still pending from his
      Travelpayouts dashboard — paste it and set the env var. Until then
      Airalo links are untracked. (Airalo also has a direct route; David
      chose Travelpayouts.) Note: David cannot move forward in
      Travelpayouts until the Drive script is deployed, so merging PR #8
      unblocks the Airalo link.
- [ ] Insurance affiliate link (e.g. SafetyWing): not yet supplied.
- [x] Wise / money-transfer link: supplied by David Dec 24, 2026 and set in
      Vercel as `NUXT_PUBLIC_WISE_AFFILIATE_URL` (production+preview+
      development). Direct in-app Earn tracking link, not via a network —
      $25 per qualifying friend, $125 per qualifying business per his invite
      page. Slot already exists in code (Partner links config in PR #11);
      it renders once PR #11 merges.

### Held off / planned

- [ ] Booking/Vrbo partner stay links: HELD OFF pending David's app overhaul
      (make updating cities easier/more organized). The only stay link today
      is Airbnb, which is not a Stay22 partner, so Stay22 will earn little
      until partner stay links are added after the overhaul.
- [ ] Flight-cost data via Travelpayouts Aviasales Data API: planned.
      First test coverage across all 73 cities (cached "from" prices, gaps on
      rare routes expected), token server-side only, then build per-city
      flight-cost snapshots + city comparison by flight cost into the overhaul.
      No headless-browser scraping of Skyscanner/Kiwi (partner-gated APIs,
      scraping prohibited/bot-blocked).
- [ ] PR #11 ride-sharing / food-delivery app lists: open, unmerged
      (descriptions removed, plain non-link chips, all-city coverage audit,
      placeholder Resources removed). Needs rebase after PR #8 merges;
      merge only on David's say-so.
- [ ] SEO issue #9: open (homepage head tags, SSR H1s, share images,
      `/about` 404, sitemap lastmod).
- [ ] No paywall before traffic — unchanged rule. Premium/relocation pass
      only after organic traffic and affiliate clicks are measurable.


## Positioning

Latamities is a Latin America city-discovery and relocation intelligence tool for digital nomads, remote workers, expats, and long-stay travelers.

The app should make money by helping users make high-intent relocation decisions: where to live, where to stay, how to move money, how to insure themselves, how to get connected, and how to plan arrival logistics.

## Core Strategy

The first monetization priority is not a paywall. The first priority is turning the existing city data into traffic-generating, indexable pages.

Current city data is valuable but must be exposed through crawlable pages such as:

- `/city/medellin`
- `/city/buenos-aires`
- `/city/mexico-city`
- `/city/lima`

Each page should combine useful decision content with monetized calls to action.

## Phase 1: SEO Pages + Affiliate Revenue

### Goal

Create search traffic and monetize it immediately with relevant affiliate offers.

### Why this comes first

The app currently has no launch audience. Affiliate revenue only works once people can discover individual city pages through search. City pages are also the foundation for subscriptions, lead generation, and sponsored placements later.

### Build

Create one server-rendered city page per profile using existing data from:

- `data/city-profiles.ts`
- `data/city-stay-guides.ts`
- `data/city-outdoor-guides.ts`
- `data/city-flight-destinations.ts`
- `data/country-finance.ts`
- `data/resource-directory.ts`
- `data/housing-tiers.ts`

Each city page should include:

- Housing cost tier
- Airbnb monthly average when available
- Neighborhood recommendations
- Internet speed
- Climate by month
- Airport and flight notes
- Money/currency notes
- Best-for and watchout sections
- Stay guide
- Resource links

### Affiliate categories

Implemented in this phase (see `docs/affiliates.md`): Stay22 for long-stay
accommodation links, Travelpayouts Drive, and Airalo for eSIMs, all
config-gated via Vercel env vars. Stay22 + Drive env vars were set
Dec 24, 2026; Airalo still waits on David's affiliate link.

Prioritize affiliate offers in this order:

1. Nomad insurance
   - Best fit for recurring revenue.
   - Good placement: arrival checklist, city page sidebar, relocation CTA.

2. Money transfer / banking
   - Wise or similar.
   - Best placement: country finance section, Argentina/Bolivia FX notes, arrival checklist.

3. eSIM
   - Easy conversion for travelers entering a new country.
   - Best placement: arrival checklist and country pages.

4. Long-stay accommodation
   - Highest upside per conversion.
   - Best placement: near Airbnb monthly average, stay-guide buildings, neighborhood section.

5. Flights
   - Lower margin but high intent.
   - Best placement: airport section and flight-destination module.

### Rule

Affiliate recommendations must be useful first. Do not add generic banners. CTAs should be contextual to the exact user decision.

Examples:

- Housing section: “Compare long-stay apartments in Medellín”
- Money section: “Set up low-fee transfers before arriving in Argentina”
- Arrival section: “Get an eSIM before landing”
- Safety section: “Compare nomad health insurance”

## Phase 2: City Comparison Tool

### Goal

Increase engagement and create a future premium product.

### Free version

Allow users to compare cities by:

- Housing tier
- Monthly housing estimate
- Internet speed
- Climate
- Altitude
- Population
- Airport access
- Nature access
- Purchasing-power rank

### Premium candidate

After traffic exists, add a paid relocation pass or subscription for:

- Saved shortlists
- Personalized city ranking
- Advanced filters
- Monthly price-change alerts
- Downloadable relocation checklist
- Side-by-side export
- Visa/tax checklist links

Recommended pricing to test:

- One-time relocation pass: `$19–$49`
- Subscription: `$5–$9/month`

A one-time pass likely fits better at first because relocation is episodic.

## Phase 3: Lead Generation

### Goal

Capture high-value relocation intent and sell qualified leads or referrals.

### Lead types

High-value partner categories:

- Visa lawyers
- Tax advisors
- Relocation consultants
- Serviced apartments
- Coworking spaces
- Spanish schools
- Health insurance brokers

### Lead form

Add a lightweight form on city pages:

- Target city
- Move date
- Monthly budget
- Nationality
- Remote-worker status
- Need help with housing, visa, tax, banking, insurance, or neighborhood choice

### Rule

Only pursue paid lead partnerships after the site has traffic data showing which cities and pages attract high-intent users.

## Phase 4: Sponsored Placements

### Goal

Monetize city-specific attention from local operators.

Potential sponsors:

- Coworking spaces
- Coliving spaces
- Furnished apartment operators
- Local relocation services
- Language schools
- Tour operators

Suggested placements:

- Featured coworking space
- Featured long-stay building
- Featured neighborhood guide
- Sponsored arrival checklist item

Sponsored content must be labeled clearly.

## Phase 5: B2B Data Products

### Goal

Turn structured LatAm relocation data into a paid dataset or API.

Potential buyers:

- Remote-work platforms
- Relocation companies
- Travel companies
- Real-estate investors
- HR/global mobility teams

Possible products:

- City affordability dataset
- Housing trend dataset
- Remote-work readiness index
- LatAm city comparison API
- Quarterly relocation report

This is a later-stage opportunity and should not distract from SEO and affiliate execution.

## Housing Affordability Standard

Cheap housing must not be assigned manually.

The app should use `data/housing-tiers.ts` as the source of truth:

- Source: `details.airbnb.avgMonthlyUSD`
- Minimum trusted sample size: `5`
- Cheap: bottom third of trusted cities by monthly housing cost
- Moderate: middle third
- Pricey: top third
- Unknown: no trusted housing data

This makes “cheap” mean “cheap relative to other Latin American cities in this dataset,” not globally cheap and not based on subjective copy.

## Launch Priority

The highest-value next step is:

1. Create SSR city pages.
2. Add housing tier badges.
3. Add contextual affiliate CTA slots.
4. Generate sitemap and SEO metadata.
5. Launch.
6. Measure which city pages get impressions and clicks.

Do not build a paywall before traffic exists.

## Success Metrics

Track:

- Organic impressions per city page
- Organic clicks per city page
- Affiliate CTA click-through rate
- Email capture rate
- City comparison usage
- Top searched / filtered cities
- Pages with highest commercial intent

Initial target:

- 50+ indexable city pages
- 1,000 monthly organic visits
- 3–5% affiliate CTA click-through rate
- First affiliate conversion within 90 days of launch

## Recommended Order of Execution

1. SSR city pages
2. SEO metadata and sitemap
3. Housing tier display
4. Affiliate CTA components
5. Resource-directory affiliate URLs
6. Analytics events
7. City comparison tool
8. Email capture / relocation checklist
9. Lead-generation form
10. Premium relocation pass
