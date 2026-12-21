# Point Survey iPhone app

A thin iPhone app around the same web app, adding the in-app **LiDAR scanner** (Apple RoomPlan): one room
at a time from a room screen, or the **whole house in one walk-through** (iOS 17+) from the Plan tab, with
every room placed on the plan in its real position and upstairs rooms on the next floor.
The web app in the repo root is copied in at build time, so the iPhone app works offline and gets every
web change on its next build. Sign in with the same account and your properties sync across.

- `ios/App/App/CapacitorView.swift`: the RoomScan plugin and the full-screen scanner.
- `app.js` (repo root): `lidarScan()`/`resFromRoomPlan()` (one room) and `lidarHouse()`/`resFromHouse()`
  (whole house) turn a scan into room sizes; the buttons
  only show inside the iPhone app.
- `.github/workflows/ios.yml`: compiles on every push; on `main`, once the Apple secrets are set,
  signs and uploads a TestFlight build.

## One-off setup once Apple has approved the developer account

1. **App Store Connect > Apps > + > New App**: iOS, name *Point Survey*, bundle ID
   `uk.lettfolio.pointsurvey` (register it under Certificates, Identifiers & Profiles > Identifiers if
   it isn't offered), SKU `point-survey`.
2. **Users and Access > Integrations > App Store Connect API > +**: name *GitHub builds*, access
   **Admin** (needed so the build can create its own signing certificate). Download the .p8 file and
   note the Key ID and Issuer ID.
3. **GitHub repo > Settings > Secrets and variables > Actions > New repository secret**, four times:
   `APPLE_TEAM_ID` (developer.apple.com > Account > Membership details), `ASC_KEY_ID`,
   `ASC_ISSUER_ID`, and `ASC_KEY_P8` (open the .p8 file in Notepad and paste all of it).
4. **Actions > iPhone app > Run workflow** on `main`. About 20 minutes later the build shows in
   TestFlight; add yourself as an internal tester and install it from the TestFlight app.

## Building locally (Mac only)

```
cd native && npm install && npm run sync
open ios/App/App.xcodeproj
```
