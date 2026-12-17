# Cherry Hills Missions V2

Netlify publishes this folder from main using the repository root netlify.toml. Run the commands below from v2/. The previous admin and gallery remain available at /admin.html and /gallery.html. Their Railway collections are separate from the V2 editor. All kiosk resources come from the static build. QR codes link to the church profiles and require internet on the visitor’s phone.

## Local preview

Run `npm ci` on a fresh copy with Node 22.12 or newer and then `npm run dev`. For the standalone viewer run `npm run build` and `go run preview.go`. Open http://127.0.0.1:5187/ and use full screen. The standalone viewer needs no network or remote tile service. Close the server before running another copy.

## Samsung test

On the Mac with Go installed, run `npm run windows` to build Missions-V2.exe for 64-bit Windows on Intel or AMD. Copy that one file to the Windows desktop outside the live kiosk. Run it from the desktop, press F11 in the browser and close the console when done. It does not change Windows startup. This is an unsigned test build. Use the church's normal software approval process.

Confirm 3840 × 2160 active signal in Windows and check TV edge cropping. Browser zoom should be 100%. At 300% Windows scaling the logical viewport can be 1280 × 720. The interface uses viewport units and the globe alone renders at 75% native resolution to reduce graphics load.

Walk past from 20 feet. Read the invitation and touch the portrait. Check the QR code on a phone, open each category, drag the globe, pinch, tap the Illinois cluster and leave a profile untouched for 90 seconds. Test reach from a seated position. F11 exits fullscreen. This preview does not take over the V1 kiosk.

## Content

Run `npm run editor` on the editing machine and open http://127.0.0.1:5189/. The editor runs separately on loopback. All 27 partners appear for 12 seconds each, with a globe flight before each new story. Each flight resumes at the last partner’s pin, pulls back to a world view, turns toward the next partner and zooms in. The camera holds there for 1.5 seconds before the story appears. Touch the globe to take control. View on globe flies to the current partner. When a welcome question is blank, the partner name and story appear instead. Mark one partner as featured to show it first. No trip photos were in the source. Add approved images to enable the gallery. Gallery removals exclude photos from new builds and keep the source files. Replace portraits with high resolution originals where possible (around 1800 × 2160 or higher). Rebuild after changes. Edit interests in stories.json and map locations in missions.json.

Run `npm run sync` to refresh saved profile pages and remote portraits. Local portrait overrides in originals take precedence. Review the extracted text in the editor and update the short stories manually. The existing daily scraper updates the legacy files. V2 uses its own reviewed stories and photos. Commit V2 content changes under v2/ and merge into main to publish. The kiosk checks for a new build after 12 hours while idle.

Before public use, check the older map labels against ministry contacts. The Lohses’ profile says Indianapolis while the map says Chicago. The Grafs describe the Rio Grande Valley while the map says New Mexico. Amigos en Cristo serves Juárez and is pinned in El Paso. Powerlight Fest has no saved description. Confirm all partner names, locations, photos and summaries for public display.

## Earth at night

Daylight imagery uses the [NASA Blue Marble July composite](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) tiled locally in public/day. The star field uses Cesium’s local Tycho skybox. The daylight boundary follows the computer clock. Spin toward the dark side to see the [NASA Earth Observatory Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) city lights. These are historical satellite observations, not a live feed. The 3 km composite is stored as local geographic tiles in public/night.

## Springfield and tour order

Each round includes 9 local, 3 regional and 15 global partners. A global stop separates every Illinois visit. Selecting a featured partner rotates the starting point without duplicating a stop. The itinerary uses the original partner categories and map coordinates.

Tap the Springfield label or the Illinois cluster for the city overview. Tap a pin or a directory entry for a closer view and use View story to open its profile. Local partners lists all nine area partners, including Refuge Ranch southeast of Springfield. The road and water layer covers the Springfield area. It was drawn from the [2025 U.S. Census Bureau TIGER/Line files](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) for Sangamon County. Selected street names are shown for orientation. Verify the partner coordinates before public use.

At city zoom each visible Springfield pin lists its partners by name. Tap a name to focus a partner, then tap the highlighted name or View story to open the profile. Shared pins list the partners separately. The welcome and profile panels fit the entire source photo, with controls outside the image. Use the editor to replace photos that were cropped before upload.

## Touchscreen recovery

On the hosted V2 page, hold the upper left corner for five seconds or press F8, then confirm to open /classic/ on this device. Return to the root URL to retry V2. The switch is local to that browser tab. For a site-wide rollback, restore the last V1 deploy on Netlify and lock publishing until the Git change is reverted or fixed. A running V2 tab checks for the old site every minute. If the browser is frozen, restart it.

## Adaptive globe and maintenance

Press F9 or tap the top center five times within three seconds. The panel displays the graphics renderer (when available), globe pixel dimensions and motion FPS. Leave it open on the welcome screen to watch a flight. A dash means the globe is idle, hidden or collecting a sample. The panel closes after 90 seconds without input. Done, Escape or F9 closes it immediately.

Auto targets 30 FPS. On a 4K display it starts motion at 1920 × 1080, drops to 1440 × 810 below 24 FPS over a 1.2 second sample, and returns to 1080p after three consecutive samples at 28 FPS or better. At rest it uses 2880 × 1620. Text, pins, controls and photos keep their original layout and resolution. High, Balanced, Performance and Low lock the globe at 75%, 60%, 50% and 37.5% respectively. Settings are local to this browser and site. Preview choices do not carry over to production.

After a WebGL failure, the app makes one retry after five seconds per page load. If the failure persists, use the directory or the original site. F8 and the upper-left recovery hold are unchanged. Run the quality tests from v2 with Node 22.12 or newer using `node --experimental-strip-types --test tests/performance.mjs`.
