# PVSim interface

Adapted from [VoltAgent’s Linear design study](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/linear.app/DESIGN.md) and informed by [frontend-design-deslop](https://github.com/samber/cc-skills/blob/main/skills/frontend-design-deslop/SKILL.md). Use the dense product workspace, restrained hierarchy and single accent principle.

## Hierarchy
Give the map the largest continuous surface. Anchor controls to their subject. Keep the active tool, geometry and next action in the same cool blue family. Reserve solid cobalt for primary actions. Use pale blue text, an inset marker or an underline for selection. Use sky blue over a thin dark keyline on aerial images. Reserve amber for obstructions and unresolved constraints. Avoid gradients, decorative dashboards, oversized headers and promotional copy.

## Type and tone
Self-host Inter. Use 13–15 px controls, 22–24 px section headings, small negative tracking on headings and tabular numerals for measurements. Put units beside values. Use verbs on actions and explicit errors.

## Surfaces
Use near-black canvas, graphite sidebar, quiet hairlines and opaque floating controls that stay readable over aerial photos. Use 3 px tags, 5 px controls, 8 px groups, 12 px dialogs, 4 px spacing increments. Use a single line icon family. Show selected and disabled states with redundant indicators. Use a two-pixel high contrast focus ring. Respect reduced motion and keyboard order.

## Workspace
Keep project identity and save status separate from the six workflow steps. Use the same header, previous and next actions, metric groups and labelled editing controls throughout. Put direct manipulation on the map, diagram or DIN rail. Keep the corresponding numeric or keyboard controls available. Maintain selection across electrical views. Preserve report details in print regardless of the selected on-screen filter. Always surface save failures and allow a backup.

## Appliance picker
Use one native modal. Present device types with recognisable icons, quantity controls, usage adjustment and an always visible energy estimate. Never require a target wattage. Keep custom devices and their assumptions in the project. Cancel discards edits.

## Proposals
Separate seller inputs from the customer presentation. Share the same figures, equipment, price lines and survey actions across the live screen, print pages and offline file. Hide editing and project shortcuts during presentation. Use the same Leaflet module geometry on the aerial preview and metric SVG polygons on the offline roof plan. Monthly bar coordinates encode model output. The downloaded document embeds the shared customer stylesheet and the rendered customer content without JavaScript or external resources. Its light palette is defined by the document tokens.

## Implementation contract
Use ui.tsx primitives and shared.tsx fields, icon actions, segmented controls and rows. All dialogs use Modal. Feature components compose these controls and use stylesheets only. Static document structure and SVG icons are semantic markup. Native Leaflet layers and Three.js canvas drawing require provider APIs. Local aerial registration uses an SVG image, metric coordinates and its rotation transform inside Leaflet’s georeferenced SVG overlay. React Flow owns node transforms, viewport sizing and connection handles. Supply dimensions through the graph API and visual styling through shared CSS. The graph and print diagram share PartSymbol. Solar, AC, storage and control routes combine labels with colour. Use dashes for control data and dots for open links. SVG coordinates represent measured values. The DIN rail uses CSS grid spans for reserved pitches and a stepped background for the rail profile. Browser file downloads use a programmatic anchor in download.ts. These are the only rendering exceptions. Run npm run check:ui before handing off.
