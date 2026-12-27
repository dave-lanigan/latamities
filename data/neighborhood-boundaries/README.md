# Neighborhood boundaries and pins

Each city has one `<city-id>.geojson` FeatureCollection with exactly one feature per
neighborhood listed in `data/sections/stays.json`:

- **Polygon / MultiPolygon**: a verified boundary, outlined on the city map in the
  neighborhood's category color. `boundary: "osm"` is an OpenStreetMap object;
  `boundary: "official"` comes from a government open dataset (see
  [Official datasets](#official-datasets)).
- **Point**: a colored pin for neighborhoods without a verified boundary. Its `reason`
  says why no outline is drawn.

The map always colors by the neighborhood's *current* category (Tourist `#f59e0b`,
Residential `#0f766e`, Hip `#f43f5e`). The `stroke`/`fill`/`marker-color` properties are
only kept for GeoJSON previews on GitHub. The files are bundled into the server build
as Nitro server assets (see `nuxt.config.ts`), so they also work on Vercel.

## Updating

```sh
bun scripts/update-neighborhood-boundaries.mjs --city <id>            # dry run: report only
bun scripts/update-neighborhood-boundaries.mjs --city <id> --write    # write GeoJSON + coverage below
bun run cities:validate                                               # every neighborhood has a boundary or pin
```

- New or renamed neighborhoods are researched automatically; removed ones are deleted.
- `--retry-pins` searches OSM again for neighborhoods that only have a pin.
- `--refresh` re-downloads the geometry of existing OSM boundaries; official boundaries are
  kept as they are.
- `--use "<city>:<name>=relation/123[,relation/456]"` forces specific OSM objects (several are
  unioned, e.g. official sub-districts that together form the named area).
- `--note "<city>:<name>=<text>"` stores why a `--use` object matches the neighborhood name.
- `--pin "<city>:<name>=<lng>,<lat>"` forces a pin; edit the feature's `reason` to explain why.

If the shell has an unreachable `HTTPS_PROXY`, run the script with `env -u HTTPS_PROXY`.

## How boundaries are found and verified

1. **Search**: one Overpass query per city. It does a case- and accent-insensitive name
   search over `boundary=*`, `place=*` and residential areas only, and allows generic
   prefixes ("Barrio", "Colonia", "Bairro", "Comuna 14 -", "Sector"). Semicolon-separated
   name lists count, e.g. corregimiento San Felipe has `alt_name=Casco Viejo;Casco Antiguo`.
2. **Geometry**: Nominatim `lookup`, up to 50 objects per request. Objects Nominatim does
   not index (e.g. `boundary=place`, or broken relations) are rebuilt from Overpass
   `out geom` member ways; gaps of up to 200 m between member ways are bridged (the Cusco
   World Heritage relation has two, of 126 m and 6 m).
3. **Verification**: the name must match, and the object must be an administrative,
   place or neighbourhood boundary, or a named residential area. Businesses, buildings,
   parks and sports facilities are rejected. The area must be 0.05–60 km²
   (official administrative barrios ≥ 0.02 km²) and within 30 km of the city center.
   Larger results are whole districts or municipalities; they are only used when the
   listing names the district itself (e.g. Castilla, Las Condes, Nuevo Chimbote), via `--use`.
4. Rejected OSM objects are recorded on the pin (`rejected`) and are never proposed again.

The map frames each outline by its main part (islands do not zoom it out). Outlines over
60 km² or longer than 12 km frame the map only by a 4 km box around their point nearest
the city center, and every outline is clipped to the visible image before simplification.

Do not hand-draw boundaries or substitute a hotel, park, plaza, sports facility,
apartment complex or distant namesake.

Manual (`selection: "manual"`) boundaries were reviewed on 2026-12-26 and include a `note`,
e.g. Recife Antigo = OSM "Ilha do Recife" island shoreline, Laureles = Comuna 11
Laureles–Estadio, Casco Viejo = corregimiento San Felipe, Carmelitas = barrio Las Lomas,
Cusco Centro = OSM's mapping of the World Heritage perimeter (OSM data, ODbL; UNESCO's own
polygon service is not used).

## Official datasets

Where OpenStreetMap has no polygon, neighborhoods use an official unit from a government
dataset whose terms allow free reuse with attribution and do not exclude commercial use.
Each `boundary: "official"`
feature records the common name → official unit mapping (`official`, `officialIds`,
`note`), plus `dataset`, `publisher`, `license`, `attribution` and `source`. They are static:
the updater keeps them and never re-fetches them. A name is only mapped to a documented
equivalent (same name with or without a generic prefix, a union of the named unit's
sections, or a well-known alias such as Zona Romántica = Emiliano Zapata).

| Dataset | Used for | License | Required credit (shown under the map) |
| --- | --- | --- | --- |
| [INEGI, Delimitación de colonias y otros asentamientos humanos 2026](https://www.inegi.org.mx/programas/dcah/) (colonias supplied by each municipality) | Guadalajara, Puerto Vallarta, León, Oaxaca, Veracruz, Mazatlán | [INEGI free-use terms](https://www.inegi.org.mx/inegi/terminos.html): commercial use allowed | "Fuente: INEGI, Delimitación de colonias y otros asentamientos humanos 2026" |
| [MinTIC – Servicios Postales Nacionales 4-72, barrios](https://visor.codigopostal.gov.co/arcgis/rest/services/DivisionAdministrativa/MapServer/1) | Barranquilla, Bucaramanga, Cúcuta, Armenia, Manizales, Montería, Pasto, Pereira, Santa Marta, Valledupar | [Licencia Abierta (Open Definition)](https://visor.codigopostal.gov.co/472/visor/Clausula_Licencia_Abierta.pdf); do not distort the data | "Fuente: MINTIC- Servicios Postales Nacionales 4-72 (Unidad Código Postal Colombia)" |
| [GeoSampa, patrimônio cultural – bairro ambiental](https://metadados.geosampa.prefeitura.sp.gov.br/geonetwork/srv/api/records/a6e17a6b-20d4-4d68-8e95-51b47d6db6c4) | São Paulo (Jardins) | [CC BY-SA 4.0](https://prefeitura.sp.gov.br/web/licenciamento/w/licen%C3%A7a-para-uso-de-dados-do-geosampa): adaptations stay CC BY-SA | "GeoSampa – Prefeitura de São Paulo (CC BY-SA 4.0)" |
| [GAMLP, zonas de La Paz 2019](https://sitservicios.lapaz.bo/geoestadistico2023/) (GeoBolivia layer `GobMunicipal:Zonas_GAMLP_2019`) | La Paz | GeoBolivia metadata: "Uso y acceso libre de la información" (free use and access) | "Fuente: Gobierno Autónomo Municipal de La Paz (GAMLP), zonas 2019" |

The city map lists the credits of every source it draws (`attribution` in `/api/city-map`),
including "© OpenStreetMap contributors" for OSM boundaries and pins.

## Sources to try for remaining gaps

Checked on 2026-12-26; none of these are used yet:

- **License unclear (ask the publisher before using)**: Santa Cruz unidades vecinales
  (numbered, no names), Cusco *zonas monumentales y centros históricos*, Guayaquil
  *centralidad histórica*, Manta barrios, Honduras barrios (Palmira, Lomas del Guijarro,
  Los Andes), Valparaíso census barrios (the three cerros), Floridablanca (Cañaveral) and
  Ibagué (Ambalá) municipal layers.
- **Not usable**: Salvador SEDUR bairros forbid commercializing the data; UNESCO's World
  Heritage polygon service prohibits commercial use without written permission; Cuenca's
  historic-areas viewer is CC BY-NC; Panama corregimiento polygons carry conflicting
  CC BY-SA / CC BY-NC notices; San José's barrio layer is stated as municipal property
  (Escalante now comes from OSM).
- **Only partial matches (CC0 / CC BY)**: Chile's national monuments layer has one
  "Cerros Alegre y Concepción" zone for two listed neighborhoods and the University of
  Concepción campus for Barrio Universitario; Providencia's unidad vecinal 6 covers only
  part of Barrio Italia.
- **No public polygons found**: Cochabamba, Oruro and Sucre zones; Trujillo, Piura,
  Chiclayo and Chimbote neighborhoods; Villavicencio barrios (the municipal service needs a
  token).

Pins are the right fallback for streets, plazas and colloquial areas
(e.g. Calle Lima, Plaza Alfonso López, Zona Rosa, Parque 93).

OSM data © OpenStreetMap contributors, ODbL: <https://www.openstreetmap.org/copyright>

## Coverage

<!-- coverage:start -->
150 of 210 listed neighborhoods have a verified boundary; 60 use a pin.

| City | Boundaries | Pins (no verified boundary) |
| --- | --- | --- |
| Guadalajara | 3/3 | None |
| Buenos Aires | 3/3 | None |
| Santiago | 2/3 | Barrio Italia |
| Lima | 3/3 | None |
| Bogotá | 0/2 | Chapinero Alto, Parque 93 |
| Mexico City | 3/3 | None |
| Medellín | 2/2 | None |
| Cali | 3/3 | None |
| Rio de Janeiro | 3/3 | None |
| Barranquilla | 2/2 | None |
| São Paulo | 2/3 | Vila Madalena |
| Curitiba | 3/3 | None |
| Caracas | 3/3 | None |
| Quito | 3/3 | None |
| Montevideo | 3/3 | None |
| Asunción | 3/3 | None |
| La Paz | 3/3 | None |
| Santa Cruz de la Sierra | 0/3 | Centro, Urubó, Equipetrol |
| Cochabamba | 1/3 | Cala Cala, Queru Queru |
| San Salvador | 1/3 | San Benito, Zona Rosa |
| Cuenca | 0/3 | El Centro Histórico, El Ejido, Ordoñez Lasso |
| Arequipa | 3/3 | None |
| Puebla | 2/2 | None |
| Salvador | 3/3 | None |
| Cartagena | 3/3 | None |
| Cusco | 2/3 | San Blas |
| Trujillo | 0/3 | Centro Histórico, El Golf, California |
| Bucaramanga | 2/3 | Cañaveral |
| Pereira | 3/3 | None |
| San José | 3/3 | None |
| Córdoba | 3/3 | None |
| Manaus | 3/3 | None |
| Belo Horizonte | 3/3 | None |
| Florianópolis | 3/3 | None |
| Fortaleza | 3/3 | None |
| Recife | 3/3 | None |
| Mérida | 2/3 | Paseo de Montejo |
| León | 2/3 | Campestre |
| Tegucigalpa | 1/3 | Lomas del Guijarro, Colonia Palmira |
| Guatemala City | 3/3 | None |
| Managua | 2/3 | Carretera Masaya |
| San Pedro Sula | 1/3 | Zona Viva, Los Andes |
| Valparaíso | 0/3 | Cerro Alegre, Cerro Concepción, Cerro Bellavista |
| Concepción | 1/3 | Barrio Universitario, Pedro de Valdivia |
| Mendoza | 3/3 | None |
| Porto Alegre | 3/3 | None |
| Panama City | 1/3 | Miraflores, Punta Pacífica |
| Sucre | 0/3 | Centro Histórico, Recoleta, San Roque |
| Ibagué | 2/3 | Ambala |
| Santa Marta | 2/3 | Bello Horizonte |
| Chiclayo | 1/2 | Centro |
| Piura | 1/3 | Centro, Calle Lima |
| Iquitos | 2/2 | None |
| Chimbote | 1/3 | Centro, Puerto |
| Guayaquil | 1/3 | Centro, Malecón |
| Santo Domingo | 1/3 | Centro, La Magdalena |
| Manta | 2/3 | Centro |
| Cúcuta | 3/3 | None |
| Manizales | 2/3 | Tebaida |
| Villavicencio | 0/3 | Centro Commercial, Lourdes, Los Libertadores |
| Pasto | 3/3 | None |
| Montería | 2/3 | Circunvalar |
| Valledupar | 2/3 | Plaza Alfonso López |
| Armenia | 1/3 | Centro, Bolívar |
| Oaxaca | 3/3 | None |
| Monterrey | 1/1 | None |
| Puerto Vallarta | 3/3 | None |
| Mazatlan | 2/3 | Olas Altas |
| Veracruz | 2/2 | None |
| Belém | 3/3 | None |
| Vitória | 3/3 | None |
| João Pessoa | 3/3 | None |
| Oruro | 0/3 | Centro Histórico, Barrio Jardín, El Socavón |

### Neighborhoods without a verified boundary

- **Santiago** — Barrio Italia (Hip): No boundary in OpenStreetMap; Providencia's open neighbourhood units (CC BY) cover only part of it, and it extends into Ñuñoa
- **Bogotá** — Chapinero Alto (Tourist): Colloquial sector spanning several official barrios (Pardo Rubio, Bosque Calderón, …); no official Chapinero Alto boundary
- **Bogotá** — Parque 93 (Hip): Area named after the park; no official neighbourhood of that name
- **São Paulo** — Vila Madalena (Hip): No official boundary: São Paulo has no legal bairro limits (only districts); OSM only has a place point
- **Santa Cruz de la Sierra** — Centro (Tourist): No boundary in OpenStreetMap; the city's unidades vecinales are numbered without names and have no stated license
- **Santa Cruz de la Sierra** — Urubó (Residential): No single boundary: Urubó is a zone of Porongo municipality and OSM only maps its individual condominiums
- **Santa Cruz de la Sierra** — Equipetrol (Hip): No boundary in OpenStreetMap; the city's unidades vecinales are numbered without names and have no stated license
- **Cochabamba** — Cala Cala (Residential): No boundary in OpenStreetMap (only a park of that name) or in public official data
- **Cochabamba** — Queru Queru (Hip): No boundary in OpenStreetMap (only a park of that name) or in public official data
- **San Salvador** — San Benito (Residential): No boundary in OpenStreetMap or in public official data
- **San Salvador** — Zona Rosa (Hip): Colloquial nightlife zone without official limits
- **Cuenca** — El Centro Histórico (Tourist): No boundary in OpenStreetMap; Cuenca publishes its historic-area polygons under CC BY-NC (no commercial use)
- **Cuenca** — El Ejido (Residential): No boundary in OpenStreetMap or in public official data
- **Cuenca** — Ordoñez Lasso (Hip): No boundary in OpenStreetMap or in public official data (Ordóñez Lasso is an avenue corridor)
- **Cusco** — San Blas (Tourist): No boundary in OpenStreetMap or in public official data; it lies inside the Centro (historic centre) outline
- **Trujillo** — Centro Histórico (Tourist): No boundary in OpenStreetMap or in public official data (the historic-centre plan is only published as a PDF)
- **Trujillo** — El Golf (Residential): No boundary in OpenStreetMap or in public official data
- **Trujillo** — California (Hip): No boundary in OpenStreetMap or in public official data
- **Bucaramanga** — Cañaveral (Hip): No single official unit: official data splits Cañaveral into 13 small sectors (0.5 km²) with differently named sectors in between
- **Mérida** — Paseo de Montejo (Residential): An avenue, not a neighbourhood with official limits
- **León** — Campestre (Residential): No official colonia named Campestre (INEGI lists Club Campestre, Lomas del Campestre, Valle del Campestre, …)
- **Tegucigalpa** — Lomas del Guijarro (Residential): OSM only maps the southern part (Lomas del Guijarro Sur); the regional RMGIR barrio layer has it, but with no stated license
- **Tegucigalpa** — Colonia Palmira (Hip): No boundary in OpenStreetMap; the regional RMGIR barrio layer has it, but with no stated license
- **Managua** — Carretera Masaya (Residential): A highway corridor, not a neighbourhood; pin on Carretera a Masaya near Santo Domingo
- **San Pedro Sula** — Zona Viva (Tourist): Colloquial nightlife zone without official limits
- **San Pedro Sula** — Los Andes (Hip): No boundary in OpenStreetMap; the regional RMGIR barrio layer has it, but with no stated license
- **Valparaíso** — Cerro Alegre (Tourist): No boundary in OpenStreetMap; the municipal census barrio layer has no stated license, and the open (CC0) heritage zone covers Cerros Alegre and Concepción together
- **Valparaíso** — Cerro Concepción (Residential): No boundary in OpenStreetMap; the municipal census barrio layer has no stated license, and the open (CC0) heritage zone covers Cerros Alegre and Concepción together
- **Valparaíso** — Cerro Bellavista (Hip): No boundary in OpenStreetMap; the municipal census barrio layer has no stated license
- **Concepción** — Barrio Universitario (Tourist): No boundary in OpenStreetMap; the only open polygon is the University of Concepción campus (CC0 monument layer), which is not the whole barrio
- **Concepción** — Pedro de Valdivia (Hip): No boundary in OpenStreetMap or in public official data
- **Panama City** — Miraflores (Residential): No boundary in OpenStreetMap (the previous outline was an industrial lot); official data only has whole corregimientos, under conflicting licenses
- **Panama City** — Punta Pacífica (Hip): No boundary in OpenStreetMap; official data only has whole corregimientos, under conflicting licenses
- **Sucre** — Centro Histórico (Tourist): No boundary in OpenStreetMap or in public official data
- **Sucre** — Recoleta (Residential): No boundary in OpenStreetMap or in public official data
- **Sucre** — San Roque (Hip): No boundary in OpenStreetMap or in public official data
- **Ibagué** — Ambala (Tourist): OSM only maps part of the area (Ambalá parte Alta); the municipal barrio layer of Ibagué has no open license
- **Santa Marta** — Bello Horizonte (Hip): No boundary in OpenStreetMap or MinTIC 4-72 barrio data (the previous OSM outline was an untagged plot)
- **Chiclayo** — Centro (Tourist): No boundary in OpenStreetMap or in public official data
- **Piura** — Centro (Tourist): No boundary in OpenStreetMap or in public official data
- **Piura** — Calle Lima (Hip): A street, not a neighbourhood
- **Chimbote** — Centro (Tourist): No boundary in OpenStreetMap or in public official data
- **Chimbote** — Puerto (Hip): No boundary in OpenStreetMap or in public official data
- **Guayaquil** — Centro (Tourist): No boundary in OpenStreetMap; the municipal "centralidad histórica" polygon has no stated license
- **Guayaquil** — Malecón (Hip): Riverside promenade (Malecón 2000), not a neighbourhood
- **Santo Domingo** — Centro (Tourist): No downtown boundary mapped in OpenStreetMap; pin marks Parque Zaracay (central park)
- **Santo Domingo** — La Magdalena (Hip): Check this listing: the only OSM match is a rural hamlet 26 km east of the city
- **Manta** — Centro (Tourist): No boundary in OpenStreetMap; the municipal barrio layer (Centro De Manta) has no stated license
- **Manizales** — Tebaida (Hip): Check this listing: the only OSM match is the rural locality La Tebaida, 15 km west of the city
- **Villavicencio** — Centro Commercial (Tourist): Check this listing: not a neighbourhood name (pin is the Centro Comercial Viva mall)
- **Villavicencio** — Lourdes (Residential): No boundary in OpenStreetMap, and Villavicencio publishes no open barrio polygons
- **Villavicencio** — Los Libertadores (Hip): No boundary in OpenStreetMap, and Villavicencio publishes no open barrio polygons
- **Montería** — Circunvalar (Residential): No boundary in OpenStreetMap, and no official barrio named Circunvalar (MinTIC 4-72)
- **Valledupar** — Plaza Alfonso López (Hip): A plaza, not a neighbourhood
- **Armenia** — Centro (Tourist): No boundary in OpenStreetMap, and no official barrio named Centro (MinTIC 4-72 lists only Centro Occidental)
- **Armenia** — Bolívar (Residential): Check this listing: Armenia has no barrio named just Bolívar (MinTIC 4-72 lists Simón Bolívar, Simón Bolívar I and Ciudadela Simón Bolívar); the pin marks Plaza de Bolívar. The previous outline was a Barrio Bolívar 19 km away in another town
- **Mazatlan** — Olas Altas (Residential): No official colonia named Olas Altas; it is the seafront of the official colonia Centro
- **Oruro** — Centro Histórico (Tourist): No boundary in OpenStreetMap or in public official data (OSM only has an unofficial 11-point sketch)
- **Oruro** — Barrio Jardín (Residential): No boundary in OpenStreetMap or in public official data
- **Oruro** — El Socavón (Hip): No boundary in OpenStreetMap or in public official data
<!-- coverage:end -->
