# Tests

Run these before each release. They need Node and Playwright with Chromium (`require('playwright')`).

```
python3 -m http.server 8123 &      # from the repo root
node test/app.test.cjs             # app checks on an emulated iPhone 14, with the demo property
node test/sw-release.test.cjs      # the offline update path (starts its own server)
```

Each prints PASS or FAIL per check and exits non-zero if anything fails. Nothing here talks to Supabase.
