# FIMS v3 correction update — 9 December 2026

Deploy the companion FIMS web correction update before distributing this mobile release. No API base URL, authentication headers or offline capture endpoint changed.

- **My corrections** shows readable record names and requested-field labels, including **House front capture**, **Household head photo** and **Farmer photo**.
- Agents can use the camera or gallery to prepare bounded replacement photos. Originals remain unchanged until management approves the proposal.
- A farmer correction can request **Capture a farm**. The assigned agent opens the full Add Farm screen from the request, syncs the capture, returns and submits it for review. The server requires a real linked farm and checks the assignment.
- Refresh retains current edits when the request revision is unchanged. If management changes the request, the latest instructions replace stale edits with an explanation. Drafts are account-scoped, and drafts from an older revision are not applied to a newer request.
- Successful FIMS responses remain usable when local cache storage fails. Large inline evidence is excluded from server-response caches; draft photo data is stored separately.

`expo-image-manipulator` is added for photo resizing/compression. Build a fresh signed APK/AAB (`npm run build:apk` or `npm run build:aab`) to include the native module. Small supported images have a guarded fallback when the module is unavailable; the complete release should use a new binary. A web Git push does not distribute the mobile app.

Automated verification includes TypeScript, all five mobile test groups, the Android JavaScript export and authenticated web/mobile API tests against fictional loopback staging records. Physical-device camera/gallery checks remain required on the signed binary; no Android device was connected for this update.
