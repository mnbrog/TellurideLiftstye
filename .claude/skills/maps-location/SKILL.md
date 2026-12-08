---
name: maps-location
description: Use when building any map, map search, geocoding, travel times, neighborhood boundaries, nearby places or location sections on the site.
---

# Maps and location

Every location question gets answered on our own pages. Visitors should never
need Google Maps to understand where a home is.

## Stack

- MapLibre GL JS with vector tiles from MapTiler, Stadia Maps or self-hosted
  Protomaps (PMTiles). The style and key come from env and tenant config.
- Terrain: a raster-dem source with hillshade, plus an optional 3D terrain
  toggle. In a mountain town, the slopes are the story.
- A satellite layer toggle.
- Load the map library only when the map scrolls into view or is opened,
  never on first load.

## Layers (GeoJSON in `tenants/<slug>/geo/`)

- Neighborhood and subdivision boundaries, with names on the map.
- For Telluride: the gondola line and stations, ski lifts and runs, trailheads,
  Main Street, the airport, schools and groceries. Use OpenStreetMap data
  (ODbL: attribute it on the map), and hand-check the important points.
- Every layer can be toggled and has a legend.

## Map search

- Price-pill markers ($3.2M) with clustering above a zoom threshold. Hovering a
  card highlights its pin, and the reverse.
- "Search as I move the map" sends the map bounds to the API, debounced. Add
  draw-your-own-area with a polygon filter.
- On mobile, a list/map toggle with a bottom sheet that snaps to three heights.
- Accessibility: every pin is in a list alternative, the map has a text
  summary ("24 homes in view"), and it works by keyboard.

## Listing location section

- An interactive map centered on the home with the layers above.
- Travel times to the gondola, Main Street, the nearest trailhead, the grocery
  store and the airport, by walking and driving. Use OpenRouteService, OSRM or
  the tile provider's routing API, compute at sync time and cache in the database.
  Label every time as an estimate.
- Respect `InternetAddressDisplayYN = false`: no street address and no exact pin.
  Show a 400 m circle around a point randomly offset by 150–300 m. Seed the
  offset by listing id so it doesn't move between visits. Also compute travel
  times from that offset point.

## Geocoding

- Prefer the MLS's own lat/lng. Geocode only when they're missing, cache the
  result forever, and record the source and confidence. Never geocode in the browser.

## Checks

- Unit test the offset (stable, within range) and the bounds query.
- Playwright: pan the map and check the results update; open a listing and
  check the location section renders; on a 390 px screen check the bottom sheet
  works.
