# Point Survey

Offline web app (PWA) for property viewings and refurbs: room-by-room photo prompts, room sizes, floor plan, schedule of works, utilities, checklists and PDF reports.

All property data is stored on the device (IndexedDB) and, once you sign in, synced to Supabase. Back up from Settings. AI reading (below) sends only the images you choose to read.

No build step: plain ES modules. Serve the folder over HTTPS (GitHub Pages). Bump `VERSION` in `sw.js` on each release.

## AI reading (v13)

"Read rooms from a plan" (Plan tab) and "Suggest from photos" (room screen, or a photo's viewer) send the image to the Supabase edge function `ps-ai` (`supabase/functions/ps-ai`), which reads it with Claude (`claude-opus-5-5`) and returns suggestions. The app shows them for review and writes only what the user ticks, with Undo.

- Needs signal and a cloud sync sign-in. The function checks the caller with `ps_ai_take()` (`supabase/005_ai.sql`): allow-listed accounts only, 100 reads a day, each read logged in `ps_ai_log`.
- The Anthropic key is the edge function secret `ANTHROPIC_API_KEY` (Supabase dashboard, Edge Functions, Secrets). It is never in this repo or the app.
- Deploy the function with `verify_jwt` off (set in `supabase/config.toml`): it checks the user's token itself through `ps_ai_take()`.
