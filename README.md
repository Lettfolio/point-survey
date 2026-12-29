# Point Survey

Offline web app (PWA) for property viewings and refurbs: room-by-room photo prompts, room sizes, floor plan, schedule of works, utilities, checklists and PDF reports.

All property data is stored on the device (IndexedDB) and, once you sign in, synced to Supabase. Back up from Settings. AI reading (below) sends only what you tap to send: the images you choose, or a house's facts for its summary.

No build step: plain ES modules. Serve the folder over HTTPS (GitHub Pages). Bump `VERSION` in `sw.js` on each release.

## AI reading (v13)

"Read rooms from a plan" (Plan tab) and "Suggest from photos" (room screen, or a photo's viewer) send the image to the Supabase edge function `ps-ai` (`supabase/functions/ps-ai`), which reads it with Claude (`claude-opus-5-5`) and returns suggestions. The app shows them for review and writes only what the user ticks, with Undo.

"House summary" (Overview, v63) sends no images. `houseFacts()` in `app.js` turns the house into numbered facts, with every figure already worked out by the app and known names and the address taken out. The function's `brief` mode returns short points that each name the facts behind them, and `takeBrief()` drops any point that names none or gives a number or verdict that isn't in them. The "Second opinion" list (`secondLook()`) is plain rules on the phone, with no AI.

"Talk it through" (v70) sends no images and no sound: `talkDraft()` in `app.js` sends the words of `property.talks`, the rooms and what is already logged, and the `talk` mode returns draft problems, works and notes. Each has to quote what was said: `takeTalk()` drops any whose quote isn't there, and any number that wasn't said. Nothing is added until it is ticked, all in one go with one Undo.

- Speech to text is the iPhone's own (`DictatePlugin` in `CapacitorView.swift`, on the phone only), and it keeps listening from room to room in viewing mode. `hearing()` joins up its guesses. On the website the keyboard's microphone is used.
- Needs signal and a cloud sync sign-in. The function checks the caller with `ps_ai_take()` (`supabase/005_ai.sql`, latest version `011_ai_talk.sql`): allow-listed accounts only, 40 reads a day, each read logged in `ps_ai_log`.
- The Anthropic key is the edge function secret `ANTHROPIC_API_KEY` (Supabase dashboard, Edge Functions, Secrets). It is never in this repo or the app.
- Deploy the function with `verify_jwt` off (set in `supabase/config.toml`): it checks the user's token itself through `ps_ai_take()`.

## Viewing mode and the next step (v69)

- Viewing mode (`#/p/<id>/view`, `renderView()` in `app.js`) is one screen per room for a viewing with one hand: photo, problem, talking (a voice note on the website) and condition as big buttons at the bottom, nothing to type. It took the place of the Quick walkthrough and saves the same records. Problems and damp checks logged there don't ask about works on the spot: they stay under "not in the works yet".
- `nextStep()` works out the one next thing to do for a house from what is recorded, by its status. Overview shows it as a card and Home as a line on each house. A to-do row that says the same thing is left out of "Still to do".

## Pricing links (v65)

On the Builders tab, "Send a pricing link" makes a private page (`quote.html`) where a builder with no account prices the job. The prices wait until the owner looks through them and applies them, in the same review the price sheet uses.

- `linkPack()` in `app.js` builds the copy the builder sees, and `readReply()` checks what comes back. The page itself (`quote.js`, `quote.css`) loads nothing of the app's but `config.js`, and only ever puts text on the page as text.
- Each line of work is paid for one way only (v71): the builder's own price for it, one price for a list that had it on, an agreed extra tied to it, or our estimate until somebody is asked. `coverOf()` is that rule, and the contract sum, the works figure, the valuation and the papers all read it. Every reply carries the lines that were on the builder's page (`seen`). Applying one dates the price (`builder.priced`: `at`, the link and reply in `from`, and `not`, the lines they weren't shown).
- One list says what a house has due (`dueOf`, v71): Home, Next step and Overview read it, and "Nothing to do now" shows only when it is empty and the move-in list is ticked. It holds the move-in papers, inspections, the register renewal, urgent repairs and the end of the bridge.
- Two people talking through one house: put both phones on v71. Each keeps its own words, and one draft uses them all.
- A phone still on v70 or older ignores all of that: it counts work the builder never saw as in one price, and an extra twice once the builder's price covers it. No stored figure differs, only what that phone shows, so update every phone.
- The database part is `supabase/009_links.sql`: two tables only the owner can reach, and three functions open to people without a sign-in, each of which needs the link's token. How to undo it is at the top of that file. Until it is applied, the app says pricing links aren't switched on, and everything else works as before.
- `test/links-db.sh` runs every migration on a throwaway Postgres and checks who can do what.

## Signing links (v66)

On the Inventory tab, once the check-in is locked, "Send … a link" makes a private page (`sign.html`) where a tenant with no account reads the record, comments on any room and signs once. The owner looks it through, and saving puts the signature in the inventory and the comments in its addendum.

- `signPack()` in `app.js` builds the copy the tenant sees, from the locked record and its corrections, and `takeSign()` checks what comes back. The page is `sign.js`; `linkpage.js` has what it shares with the pricing page.
- The database part is `supabase/010_signs.sql`. A link is signed once, for the copy that was on the tenant's screen, with the server's time, and after that the row can only be deleted. How to undo it is at the top of that file. Until it is applied, the app says signing links aren't switched on, and everything else works as before.

## App lock and "Check a PDF" (v68)

**App lock** (iPhone app only): Settings, App lock asks for Face ID, Touch ID or the iPhone's passcode before the app can be seen. It is all in `AppLock` in `native/ios/App/App/CapacitorView.swift`; the page (`lockHtml()` in `app.js`) only changes its settings. It is a lock on the screen, not encryption, and each phone has its own setting.

**Check a PDF**: tells whether a saved check-in inventory or check-out report has been changed. Two things are kept in the property's `seals`, which sync:

- the SHA-256 of the PDF file. The iPhone app gives it when Save PDF is shared. On the website the print dialog can't, so the saved file is picked once with "Keep its fingerprint". A match proves the file is the same. No match doesn't prove it was tampered with: some apps re-save a PDF they pass on.
- the record code printed near the end of the report (`recCode()`): made from the locked entries, corrections, check-out and signatures (from a signing link too), not the photos. It says which version of the record a copy came from. Changing what goes into it changes every code already printed, so give it a new `v` and keep the old one working.
