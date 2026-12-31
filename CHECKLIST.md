# PVSim delivery checklist
Review every line between milestones. Checked items represent implementation. Record verification in the ledger.

## Site
- [x] Snap a ridge, hip, valley or custom boundary between roof edges, preview and split. Support rectangular hip roofs, shared corners and apex clearances.
- [x] Check viewport tile availability, show magnification, query the England aerial archive and align a local image by scale, rotation and position.
- [ ] Inferring unmarked ridges from height data and automatic imagery registration remain open.
- [x] Preview site changes, cancel a pending search, undo vertices and display live draft measurements
- [x] OpenStreetMap street layer with attribution, satellite layer, geolocation, address and coordinates
- [x] User-initiated OSM detection by address and by two-corner box. Verify mapped building against roof planes.
- [x] Draw, edit, undo, measure, exclude obstructions and apply setbacks
- [x] Pitch and compass azimuth, usable surface and portrait/landscape fit
- [x] Align panel rows to the dominant edge of each roof, support map and keyboard overrides, group partial arrays and sample shade across rotated modules
- [x] Independent pitch, azimuth and setback for up to eight roof faces, gable ridge split, migration of shared-slope projects
- [x] Automatic hourly direct shade estimate from user-entered heights on the same face
- [x] Recheck grid fit with an extra 5 cm of clearance and flag sensitive rows in Panels and Review
- [ ] Image segmentation, external trees, neighbouring roofs, cross-face shadows and module mismatch remain open

## Energy and array
- [x] Auto-load missing sunlight by usable face, cancel stale queries, retry errors and preserve edits while forecasts update.
- [x] Rank daily and annual consumption, edit custom devices, cancel sunlight requests and suggest counts within screened limits
- [x] Device picker with accessible quantity controls, use estimates and custom appliances
- [x] Device-led demand without asking for total wattage, daily pattern, solar target and tariffs
- [x] Module class, adjustable specifications, automatic sizing and manual panel count
- [x] Site-specific hourly irradiance, losses, battery dispatch, clipping, surplus and estimates
- [x] Use separate sunlight series, report output per face and screen mixed tracker directions, including manual swaps

## Electrical
- [x] Keep selection between graph, split, DIN and 3D workspaces, support same-width swaps and full-screen inspection
- [x] Search and filter connections, locate open links and keep direct busbar joints out of cable measurements
- [x] Extensible UK and European review profiles and linked sources
- [x] Automatic and manual series split, cold Voc, float headroom, operating range and current checks
- [x] Wall and floor equipment plus DIN position control, protection allowances, selectable battery and cabinet
- [x] Manufacturer STEP downloads and conversion preserving metric geometry
- [x] Inspect 3D wall layout and DIN rail with source model sizes
- [x] Verify circuit diagram, conductor grouping, schedule, automatic and manual review
- [x] Self-hosted React Flow graph with matching ports, editable device positions, pan, zoom, reset, undo and redo
- [x] Create circuits automatically or by hand, optionally add AC OUT 2 and reserve Q3 in a wider cabinet
- [x] Link the graph with selectable 3D equipment and connection traces in split view
- [x] Preserve link state and measured lengths, block incomplete forecasts and generate a shared CSV and print schedule
- [x] Remove repetitive planning notices from screens and exports, retain specific checks
- [x] Preserve STEP part names, extract CAD faces, posts, openings and mounting axes and verify the generated coordinates during build
- [x] Optimise DIN order, route separate conductors and grouped runs with bend and clash checks, display busbar joints and inspect cable ends
- [x] Check surge tap continuity and modelled length to PE. Distinguish surveyed lengths, covered connections and vendor naming conflicts
- [ ] Verify BAT-3 M8 part labels against the M10 manual, controller ports, PE bonding, GX supply, distributor RJ10, cable data, parallel path resistance and actual enclosure clearances
- [ ] Exact protection SKUs, verified fixings, full terminal routing and regional compliance calculations remain engineering work

## Customer proposals
- [x] Size from 12 months of billed electricity or the saved device list. Keep the standing charge separate from savings and export income.
- [x] Edit customer, installer, reference, validity, scope and next steps. Support fixed and itemised pricing, extras and discounts.
- [x] Simulate up to three designs independently, show monthly generation and demand, compare savings and apply a selected configuration with undo.
- [x] Present the current roof before and after, or use the scaled roof plan. Exclude internal notes and editing controls.
- [x] Print the selected offer with comparison, or save a standalone offline HTML copy with selectable systems.
- [x] Reuse installer details and same-region unit rates in new projects without customer details, extras or discounts.
- [ ] Measured interval usage, variable import and export schedules, finance, equipment replacement and degradation models remain open.

## Release
- [x] Browser project library with separate autosaves, duplicate, guarded deletion, stale-save protection and unreadable file recovery
- [x] Cross-workflow undo and redo, project and export shortcuts and responsive shared navigation
- [x] Review by overview, outstanding checks, equipment or wiring with full unfiltered print output
- [x] Check text contrast and consistent corner radii against the shared theme in automated tests
- [x] Local save, import/export, materials, print report and review notes
- [x] Reusable components only, dark DESIGN.md, UI check, no inline style
- [x] Test geometry, sizing, limitations, invalid designs, cabinet, live providers and exports
- [x] Check desktop, mobile, modal focus, keyboard and 3D in browser
- [x] Document run instructions, evidence, assumptions and unresolved limitations
- [x] Build for the GitHub Pages project path and restrict deployment to the production bundle


## Private site test
- [x] Confirm address point lies within the selected footprint, inspect elevation profile, isolate approximate west slope
- [x] Check local weather, save private JSON separately, reopen layout, inspect output and print report
- [x] Verify zoom ceiling, source resolution and image date at map centre
- [x] Compare the unchanged western strip with a separate hypothetical east and west design and test sensitivity to width
- [ ] Site measurements, actual appliance profile, obstructions, shade, tariffs and installation approval remain unconfirmed
