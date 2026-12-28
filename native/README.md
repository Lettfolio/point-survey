# Point Survey iPhone app

A thin iPhone app around the same web app, adding the in-app **LiDAR scanner** (Apple RoomPlan): one room
at a time from a room screen, or the **whole house in one walk-through** (iOS 17+) from the Plan tab, with
every room placed on the plan in its real position and upstairs rooms on the next floor.
It can also **capture a photo-real 3D model**: the LiDAR mesh (ARKit scene reconstruction) with the
camera's photos laid onto it, saved as a .glb that the app's own 3D viewer opens. Up to 150 photos are kept
as you walk (only when the phone is steady and has moved on); each triangle of the mesh is coloured from the
photo that saw it best, checked against that photo's LiDAR depth so walls don't take colour from the room
behind. The model is for looking at; room sizes still come from the RoomPlan scans.
The web app in the repo root is copied in at build time, so the iPhone app works offline and gets every
web change on its next build. Sign in with the same account and your properties sync across.

- `ios/App/App/CapacitorView.swift`: the RoomScan plugin and the full-screen scanner, and (v54) the PrintShare plugin: Save PDF lays the page out as A4 and opens the share sheet, and backups and spreadsheets are written in pieces then shared. Without it the web app uses the print dialog and the web share sheet. Check on a TestFlight build: Save PDF on three reports, share a backup and a spreadsheet, on iPhone and iPad.
- The same file, (v70) the PSDictate plugin: speech to text on the iPhone itself for Talk it through. It needs the microphone and speech recognition reasons in Info.plist, and the phone's Dictation for English (UK). The sound is never recorded or sent. Check on a TestFlight build: Say it in viewing mode, a pause of a few seconds, the next room, a photo while it listens, and a phone call coming in.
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

## App Store Connect paperwork (copy and paste)

Everything App Store Connect asks for before TestFlight and review. The privacy manifest
(`ios/App/App/PrivacyInfo.xcprivacy`) is already in the build.

- **Privacy Policy URL**: https://lettfolio.github.io/point-survey/privacy.html
- **Support URL**: https://lettfolio.uk (support email hello@lettfolio.uk)
- **Category**: Productivity (secondary: Business). **Age rating**: answer *None* to every question (4+).
- **Export compliance** (asked on each build): uses only standard encryption (HTTPS) → *None of the algorithms mentioned above*.
- **App Privacy ("nutrition label")**: Data used to track you: *No*. Data linked to you, all for *App Functionality* only:
  Contact Info > Email Address; User Content > Photos or Videos, Audio Data, Other User Content.
  Nothing else (no location, identifiers, usage data or diagnostics).

**TestFlight: What to Test**
> Try the LiDAR scanner. On a room, tap *Scan with LiDAR* and walk the room slowly, pointing at every
> wall, door and window. On the Plan tab, *Scan the whole house* does every room in one walk (iOS 17).
> Check the sizes, wall areas and door and window counts, then look at the Measured floor plan PDF and
> the 3D view. Tell us about any room that came out the wrong size or in the wrong place.

**TestFlight: Beta App Description**
> Point Survey is for property viewings and refurbishments. This beta adds the iPhone LiDAR scanner,
> which measures rooms, walls, doors and windows and lays them out on the floor plan.

**App Store: Subtitle** (30 characters max)
> Survey, scan and plan refurbs

**App Store: Promotional Text**
> Scan a whole house with your iPhone's LiDAR and get a measured floor plan, wall areas and a priced
> schedule of works before you leave the property.

**App Store: Description**
> Point Survey turns a property viewing into a costed refurbishment plan.
>
> SCAN WITH LIDAR
> On iPhone Pro models, walk through the house and Point Survey measures every room with Apple's RoomPlan:
> floor size, ceiling height, exact wall area and skirting, and every door and window. Rooms are placed on the
> floor plan in their real shape, with upstairs rooms on the next floor.
>
> SURVEY EVERY ROOM
> Guided photo prompts, defects with condition ratings, damp readings, meter readings and notes for each
> room. Works offline.
>
> PRICE THE WORKS
> Build a schedule of works from the rooms you surveyed, with quantities from the scan. Compare builders'
> quotes line by line, track stage payments and keep receipts.
>
> PHOTO-REAL 3D MODEL
> Walk round with the camera and Point Survey builds a 3D model from the LiDAR mesh with your photos laid
> onto it, to look round the property again back at the desk.
>
> RUN THE NUMBERS
> Purchase costs, stamp duty, refinance and rental yield in one deal view, with a clear go or no-go.
>
> SHARE IT
> Measured floor plan, door and window schedule, builder pack, schedule of works and before and after
> reports as PDFs. 3D doll's-house view of the whole property.
>
> Your surveys stay on your phone. Sign in to back them up and sync them across devices. No ads, no tracking.

**App Store: Keywords** (100 characters max)
> lidar,floor plan,property,survey,refurbishment,landlord,room scan,measure,builder,schedule of works

**App Review notes**
> Point Survey works without an account; tap *Load a demo property to explore* on the home screen to see a filled-in
> survey. The LiDAR scanner needs an iPhone with LiDAR (iPhone 12 Pro or later Pro models); on other
> devices the scan buttons are hidden. Sign-in is only for syncing and is limited to invited users, so no
> demo login is needed.

## Building locally (Mac only)

```
cd native && npm ci && npm run sync
open ios/App/App.xcodeproj
```
