# Point Survey

Offline web app (PWA) for property viewings and refurbs: room-by-room photo prompts, room sizes, floor plan, schedule of works, utilities, checklists and PDF reports.

All property data is stored on the device (IndexedDB). Nothing is sent to a server. Back up from Settings.

No build step: plain ES modules. Serve the folder over HTTPS (GitHub Pages). Bump `VERSION` in `sw.js` on each release.
