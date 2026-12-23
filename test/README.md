# Tests

Run these before each release. They need Node, Python 3 and Playwright with Chromium (`require('playwright')`; `cd test && npm ci` installs the version in `test/package-lock.json`, then `npx playwright install chromium`).

The quick way, from the repo root: `test/run-all.sh`. It serves the repo itself on port 8123 (or `PORT=8456 test/run-all.sh` for another port), runs every suite, prints a table of passes, failures and times, and exits non-zero if anything failed. `test/run-all.sh v54 sync` runs only the suites whose names contain those words. Every suite reads `PS_URL` (or `URL`, or `PORT`) for where the app is served. The GitHub workflow `.github/workflows/tests.yml` runs it on each pull request and on each push to main.

One at a time:

```
python3 -m http.server --bind 127.0.0.1 8123 &      # from the repo root, this machine only
node test/app.test.cjs             # app checks on an emulated iPhone 14, with the demo property
node test/sw-release.test.cjs      # the offline update path (starts its own server)
node test/release-c.test.cjs       # v26: contract and snag PDFs, price by trade, rates from a quote, Wales LTT, end tenancy, one-property backup
node test/v27.test.cjs             # v27: grouped works picker, 44px targets, instant photo, pulses, expand transitions, before/after wipe
node test/v28.test.cjs             # v28: label library photos to the missing shots (sheet, viewer dropdown, drag)
node test/v29.test.cjs             # v29: blurred backdrop, walkthrough shutter (no fading since v38), swipe between photos with rubber band
node test/lidar.test.cjs           # in-app LiDAR scanner with the iPhone plugin faked: sizes, L-shape area, doors/windows, Undo, 3D preview
node test/scan-file.test.cjs       # v32: scan files with named walls/doors/windows, measured floor plan PDF, door and window schedule, 3D openings; v51: no other scanning app is named anywhere in the app
node test/raw-scan.test.cjs         # v34: raw LiDAR mesh (no named walls): floor from upward surfaces, walls split rooms, one floor per storey; scan viewer storeys, cut-away, measure
node test/v36.test.cjs              # v36: unsized works lines hold the verdict, sizes in feet and fractions, late extras, portfolio = Deal, double counts, scan review sheet, floor plan PDF pages, 2028-29 bank holidays
node test/sync.test.cjs             # v37: two phones and two accounts on a pretend Supabase: stale screens, merges, pushes that cross, photos that won't download, delete against edit, Replace with the backup, signing in as someone else
node test/v37.test.cjs              # v37: dropped or outdated database connection, text part-typed when the app is hidden, Undo for rooms, builders and Purchase items, what is kept when they go
node test/v38.test.cjs              # v38: markup in plan positions, what a deleted property leaves in the cloud and its Undo, erase while signed out, 320px fit, 44px targets, contrast of the colour tokens
node test/v39.test.cjs              # v39: part-priced quotes in the Deal, work with no size, deposit deadline, deleting an offer, one capture of two floors, open captures, rotating a scan
node test/v40.test.cjs              # v40: deletes against later work, screens of deleted properties, erase, records that won't save, Settings rates, scan Undo, captures read again, unsafe ids, crafted scans
node test/v41.test.cjs              # v41: what each scan gives and the photos that come next, scan cards, Photos tab add and move, walkthrough scan, unsaved property form, verdict on missing sizes, focus after a tap, last Undos
node test/v42.test.cjs              # v42: backup reminder in Settings, red dot on the Settings icon
node test/v43.test.cjs              # v43: refinance pack figures, workings that add up, company name, lump sum against lines, builder pack, words in number boxes, meter history, feet and inches, backup confirmation
node test/v44.test.cjs              # v44: locked check-in and dated corrections, past tenancies reprinted, EXIF dates, what's ticked in Tenancy on the PDF, late deposits, one due list on Home, repair report, same as check-in
node test/v45.test.cjs              # v45: mortgage and cash deals, rooms the verdict is based on, targets beside it, words explained, the Deal button, 11px and 150% text, a preview of standard items
node test/v46.test.cjs              # v46: builder price sheet out and back, spreadsheet formulas made harmless, signatures on the phone, portfolio and deal spreadsheets, one-page deal summary, portfolio totals, a house already owned
node test/v47.test.cjs              # v47: red flags and unanswered checks hold the verdict, no offer above asking, how far short, a typed works budget kept, plain feet, half-typed forms kept, messages above a pop-up, sums to the pound, payments due later, old fuse boxes
node test/v48.test.cjs              # v48: tenancy details kept by the inventory lock, EPC below E on Home, date and meter questions, 5 or 6 week deposit cap, only repairs ticked, privacy signed out, inspections, one retention wording, snags edited, assumed heights, quantities beside prices, Back and scroll, quick walkthrough, 0 m², due receipts, spec overlaps
node test/v49.test.cjs              # v49: blank and £0 works figures, readings, documents and signed check-out frozen, unchecked items counted at signing, houses with no rent in the portfolio profit, one rounding, fuse box or rewire, rents by the week, ranges and minus figures refused, feet mode wording, six more drafts, Back after a link to the same screen
node test/v50.test.cjs              # v50: what the agreement covers, stages that add up with extras, money paid to a previous builder, like-for-like quotes, lines for a specialist, totals on a phone, the refinance pack beside the deal summary, part-measured areas, targets no price meets, a contract dearer than the deal, offers that are not agreed, unknown causes, deposits returned, odd dates, owned houses
node test/v52.test.cjs              # v52: a check-in locked on two phones, a check-out changed after signing, the address and landlord on signed records, a record's photos deleted elsewhere, restoring over signed records, damaged properties on Home, ids named like built-ins, the 6-digit sign-in code
node test/v53.test.cjs              # v53: erase and account changes with a second window open, late or odd sign-in answers, dates in the future, damaged backups, unknown codes, email links and calendar text, scans split into many storeys, a lost or half-arrived offline copy
node test/v54.test.cjs              # v54: bridge what-ifs through the rent cover, plan against actual after a refinance, equity created, one tap for an accepted offer, one budget wording, refinance pack labels, asbestos, damp causes in the checklist, Replaster, floor plan honesty, rates date and a 6-month defects period, check-out gaps, dated "given" ticks, paperwork by start date and the landlord register, late check-in photos, forwarding address, accessibility, wording, a 400-photo backup under 250 MB of heap and a 600 MB file called too big, the PrintShare bridge, the runner and the error log
node test/v55.test.cjs              # v55: quick add "+" in 4 taps with no scrolling, a shorter Builders tab and bars under 25% of a 320 × 568 screen, one Walkthrough entry and no zero tiles, a short new-property form, backup version 2 (2,000 photos and 3D scans under 300 MB of heap, restored whole into a clean profile, version 1 still read, a cut-off file restoring what is whole), PDF photos at 1000 px, a first sync 3 times as fast with 4 files at a time against v54's sync.js (test/fixtures/sync-v54.js), deposit claims with age apportionment, item photo pairs, the deposit at the end, the tenant's read-first, comments and sent date, inspections with photos, notice and defects, letting dates in the calendar, house facts and rate uplift, the deal with months empty, offers and portfolio cash in now
```

Each prints PASS or FAIL per check and exits non-zero if anything fails. Nothing here talks to Supabase: `mock-supabase.cjs` stands in for it, answers its requests from memory and blocks every other request that isn't for localhost.
