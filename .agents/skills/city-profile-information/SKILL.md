---
name: city-profile-information
description: Add a new city to LatAmities, update an existing city, or batch-update a single city section across cities. Guides research requirements, exact section JSON schemas under data/sections/, sourced service coverage, OSM neighborhood boundaries, 50 Best dining updates, template section changes, and mandatory validation. Use whenever the user asks to add a city, update city data, refresh a section (internet, climate, stays, restaurants, airports, coworking, outdoors), or modify the city page template.
---

# LatAmities City Management Skill

Use this skill whenever adding a new city, updating an existing city, updating a single section across multiple cities, or modifying a city template section.

## Architecture Map (Section-First Layout)

Every city is identified by a **unique lowercase kebab-case slug** (`cityId`, e.g., `buenos-aires`, `mexico-city`, `santa-cruz-de-la-sierra`). All data files under `data/sections/` are keyed by this slug and assembled automatically by `data/city-profiles.ts` and `data/city-view-model.ts`.

| Section | Data File | Required? | UI Component |
| --- | --- | --- | --- |
| Identity & Map Pin | `data/sections/core.json` (ordered array) | Yes | `app/components/CityExplorer.vue` |
| About | `data/sections/about.json` | Yes | `app/components/city/sections/AboutSection.vue` |
| Food & Drink Identity | `data/sections/food-and-drink.json` | Recommended | `app/components/city/sections/AboutSection.vue` |
| Neighborhoods & Stays | `data/sections/stays.json` | Yes | `app/components/city/sections/StaysSection.vue` |
| Flights & Airport | `data/sections/airports.json` | Yes | `app/components/city/sections/FlightsSection.vue` |
| Internet Speed | `data/sections/internet.json` | Yes | `app/components/city/sections/WorkSection.vue` |
| Work, Coworking & Gyms | `data/sections/work.json` | Yes (`coworking`/`gyms` optional) | `WorkSection.vue`, `AmenitiesSection.vue` |
| Ride Sharing & Delivery | `data/city-services.ts` | Yes (verified HTTPS source) | `app/components/city/sections/ServicesSection.vue` |
| Restaurants, Cafes, Bars, Attractions | `data/sections/places.json` | Optional | `PlaceListSection.vue`, `AttractionsSection.vue` |
| Climate & Nature | `data/sections/climate.json` | Yes | `app/components/city/sections/ClimateSection.vue` |
| Outdoor Activities | `data/sections/outdoors.json` | Optional | `app/components/city/sections/ClimateSection.vue` |
| Activities (Running/Surfing/Golfing/Trekking) | `data/sections/activities.json` | Yes | `app/components/city/sections/ActivitiesSection.vue` |
| Money & Exchange | `data/country-finance.ts` | Country-level (optional) | `app/components/city/sections/MoneySection.vue` |
| Housing Prices (Airbnb) | `data/airbnb-snapshots/*.json` | Script-generated | `StaysSection.vue`, `CityPreviewBubble.vue` |
| Neighborhood Map (boundaries + pins) | `data/neighborhood-boundaries/<slug>.geojson` (one feature per listed neighborhood: verified OSM polygon, or Point pin with `reason`) | Yes (`cities:validate` enforces it) | `AboutSection.vue` via `/api/city-map` |

The city template blueprint lives in `app/components/city/section-registry.ts` and is rendered by `app/components/city/CityProfileTemplate.vue`.

---

## Research Rules (Mandatory Before Writing Data)

### 1. About & Food/Drink Identity (`about.json`, `food-and-drink.json`)
Research and include accurate, city-specific details for:
- Top local dishes/foods the city is known for (`foods`)
- Whether the country is a coffee producer and how coffee culture shows up locally (`coffee`)
- Whether the country is a wine producer and local wine context (`wine`)
- Local types of liquor or spirits produced (`spirits`)
- Well-known cocktails originating in the city or region (`cocktails`)

### 2. Internet Speed (`internet.json`)
- Check **speedtest.net** first (Speedtest Global Index / city benchmarks). If the city is listed there, use Speedtest data for `downloadMbps`, `uploadMbps`, and `latencyMs`.

### 3. Neighborhoods & Stays (`stays.json` + OSM Boundaries)
Define up to **3 labeled neighborhood categories** (omit a category if it genuinely does not exist):
- `Tourist: <Name>` (e.g., Quito → `Tourist: Centro Histórico`, Lima → `Tourist: Miraflores`)
- `Residential: <Name>` (e.g., Quito → `Residential: La Carolina`, Lima → `Residential: San Isidro`)
- `Hip: <Name>` (e.g., Quito → `Hip: La Floresta`, Lima → `Hip: Barranco`)

Every listed neighborhood must appear on the city map as either a colored boundary or a colored pin (colors come from the category: `Tourist #f59e0b`, `Residential #0f766e`, `Hip #f43f5e`):
1. Run `env -u HTTPS_PROXY bun scripts/update-neighborhood-boundaries.mjs --city <slug>` (dry run), review the report, then add `--write`. It searches OpenStreetMap (Overpass), verifies candidates (name match, neighbourhood/administrative area, 0.05–60 km², ≤ 30 km from the city) and writes `data/neighborhood-boundaries/<slug>.geojson`.
2. Review anything that fell back to a pin. If OSM maps the area under its official name (e.g. Recife Antigo = "Bairro do Recife") or as official sub-areas, force it with `--use "<slug>:<Name>=relation/123[,relation/456]"`; if the pin location is wrong, use `--pin "<slug>:<Name>=<lng>,<lat>"` and write a clear `reason`.
3. **Never draw fake polygons** or substitute a hotel, park, plaza, sports facility, apartment complex or distant namesake. Streets, plazas and colloquial zones stay as pins.
4. See `data/neighborhood-boundaries/README.md` for the rules and the generated coverage list (neighborhoods without a verified boundary).

Optional monetization fields in `stays.json`:
- `blurb`: custom editorial stay summary (falls back automatically if omitted)
- `buildings`: recommended long-stay apartment buildings
- `airbnbStays`: affiliate-tracked stay recommendations (`[{ label, url, note }]`)

### 4. Airport & Rideshare From Airport (`airports.json`)
- Always verify via search whether **Uber / rideshare pickup is allowed at the airport**—many Latin American airports restrict or ban rideshare pickups.
- Set `rideshareFromAirport` (`true` or `false`), explain pickup rules in `rideshareNote` when relevant, and include the 3-letter `iata` airport code + `flightLabel`.

### 5. Ride Sharing & Food Delivery (`data/city-services.ts`)
- Verify which providers operate in the **specific city** (do not assume country-wide availability):
  - Ride sharing: `uber`, `didi`, `indrive`, `yango`
  - Food delivery: `rappi`, `pedidosya`, `ubereats`
- Add the city's slug to each verified provider's `cityIds` array in `data/city-services.ts` backed by a real HTTPS `sourceUrl`. (Tests in `data/resource-directory.test.ts` assert every city has at least one sourced service and no duplicate `cityId:providerId` pairs.)

### 6. Restaurants & Bars (`places.json`)
- Run the 50 Best script to populate verified World's 50 Best restaurants and bars directly into `data/sections/places.json`:
  ```bash
  bun scripts/update-50-best.mjs --city <slug> --write
  ```
- You may also add curated `cafes` or `attractions` under `data/sections/places.json`.

---

## Workflow 1: Adding a New City

1. **Choose the slug**: lowercase ASCII kebab-case (e.g., `Bariloche` → `bariloche`, `San Miguel de Allende` → `san-miguel-de-allende`).
2. **Verify country profile**: Ensure the `country` string exists in `data/country-profiles.ts` (add it there if introducing a new country).
3. **Add required entries** (keyed by `<slug>`) to all 6 required section files:
   - `data/sections/core.json` (append object to array):
     ```json
     {
       "id": "bariloche",
       "name": "Bariloche",
       "country": "Argentina",
       "timezone": "America/Argentina/Cordoba",
       "coordinates": [-71.3103, -41.1335],
       "populationMetro": "150K",
       "altitudeM": 893,
       "landscape": "Andean lake and mountain town in Patagonia",
       "purchasingPowerRank": 40
     }
     ```
   - `data/sections/about.json`:
     ```json
     "bariloche": {
       "tagline": "Patagonian lake town with trails, lakes, and winter ski access.",
       "overview": "2-4 sentence overview...",
       "bestFor": ["Mountain outdoors", "Cool summers"],
       "watchouts": ["Seasonal peak pricing", "Windy winters"],
       "pace": "Relaxed mountain town pace."
     }
     ```
   - `data/sections/internet.json`:
     ```json
     "bariloche": { "downloadMbps": 95, "uploadMbps": 45, "latencyMs": 22 }
     ```
   - `data/sections/climate.json` (12 numbers for Jan–Dec in °C and mm):
     ```json
     "bariloche": {
       "temperatureByMonth": [15, 14.5, 11.5, 8, 5, 2.5, 2, 3, 5.5, 8.5, 11.5, 13.5],
       "rainfallByMonth": [25, 22, 35, 65, 145, 165, 135, 115, 65, 45, 30, 28],
       "climateNote": "Dry, mild summers and wet, snowy Andean winters.",
       "timeToNature": "Lakes and trailheads start 10–25 minutes from town."
     }
     ```
   - `data/sections/stays.json`:
     ```json
     "bariloche": {
       "neighborhoods": ["Tourist: Centro Cívico", "Residential: Melipal", "Hip: Belgrano"],
       "mobility": "Compact center; buses and rideshare cover lakefront routes.",
       "blurb": "Optional custom stay guide...",
       "buildings": [],
       "airbnbStays": []
     }
     ```
   - `data/sections/airports.json`:
     ```json
     "bariloche": {
       "description": "BRC connects regularly to Buenos Aires and seasonal regional hubs.",
       "rideshareFromAirport": true,
       "rideshareNote": "Verify local taxi/rideshare pickup rules at arrivals.",
       "iata": "BRC",
       "flightLabel": "Bariloche"
     }
     ```
   - `data/sections/work.json`:
     ```json
     "bariloche": {
       "workstyle": "Quiet cafe workdays with reliable fiber in central neighborhoods."
     }
     ```
4. **Add recommended / optional sections**:
   - `data/sections/food-and-drink.json`
   - `data/sections/outdoors.json` (if outdoor guide is researched)
   - `data/sections/places.json` via `bun scripts/update-50-best.mjs --city <slug> --write`
5. **Add sourced services** in `data/city-services.ts` (at least one verified ride-sharing or delivery provider).
6. **Add neighborhood boundaries / pins**:
   - Run `env -u HTTPS_PROXY bun scripts/update-neighborhood-boundaries.mjs --city <slug> --write`, then review pins as described in the Neighborhoods research rules.
7. **Validate and test** (see Verification below).

---

## Workflow 2: Updating a Single Section (One City or Many Cities)

Because each section lives in its own slug-keyed file, **only edit the relevant file**:
- Internet speeds → `data/sections/internet.json`
- Neighborhoods / buildings / Airbnb affiliate links → `data/sections/stays.json` (after changing neighborhoods, rerun `bun scripts/update-neighborhood-boundaries.mjs --city <slug> --write`)
- Airports / rideshare rules / IATA codes → `data/sections/airports.json`
- Coworking & gyms → `data/sections/work.json`
- Food & drink identity → `data/sections/food-and-drink.json`
- Climate / nature notes → `data/sections/climate.json`
- Outdoor guides → `data/sections/outdoors.json`
- Activities (running/surfing/golfing/trekking, each sourced blurb; golf links official) → `data/sections/activities.json`
- Restaurants / cafes / bars / attractions → `data/sections/places.json` (or run `bun scripts/update-50-best.mjs --write`)
- Ride sharing / delivery coverage → `data/city-services.ts`
- Affiliate partner links → `data/resource-directory.ts`

---

## Workflow 3: Updating the City Page Template UI

- **Change how one section looks**: edit its single component in `app/components/city/sections/`.
- **Add, remove, or reorder a section across all cities**: update `CITY_SECTIONS` in `app/components/city/section-registry.ts`.
- **Add a contextual affiliate CTA** inside any section: use `app/components/city/shared/ContextualAffiliateCta.vue` so links stay consistent, sponsored-tagged, and trackable via `data-affiliate-city` / `data-affiliate-placement`.

---

## Mandatory Verification Before Finishing

Always run all three checks after adding or updating any city or section:

```bash
bun run cities:validate
bun test
bun run build
```

Once all checks pass, return a concise confirmation listing:
- City name, country, and route (`/city/<slug>`)
- Which section files were created or updated
- Whether exact OSM neighborhood boundaries were found (or which neighborhoods fell back to markers)
- Confirmation that `cities:validate`, `bun test`, and `bun run build` passed.
