# CCSA Mobile — field operations update

Farm previews now offer satellite imagery with numbered recorded vertices, pan/zoom, fit, expansion, road view and boundary-only view. This covers capture/correction previews, farmer/household farm details and the certificate screen. Previewing does not request GPS, change a capture or alter the FIMS API transport. Imagery errors offer retry and alternate views. A new signed mobile build is required to distribute this change; a web Git push alone does not update installed apps.

- **Attendance** records server-confirmed status and locations for check-in → lunch start → lunch end → check-out. [The updated location-reporting policy](ATTENDANCE-LOCATIONS.md) makes geofences optional and records outside/uncertain locations with comparison indicators. Retrying an unconfirmed request is idempotent. A connection is required; old device-only attendance is not presented as confirmed server attendance.
- Household **Family Members** records how many members are farmers. After saving, **Capture household farmers** opens the household detail, where agents register/link individual farmer records and capture each member’s farms. Identity linking requires the household to be synced; member forms retain local drafts.
- Household member farms retain both farmer and household ownership, while the existing farm queue keeps parent-first sync and stable retry IDs.
- Farm ownership, category, season and whole-year experience are compulsory. Zero years is valid. Secondary crops/livestock remain optional. Farm size/area are read-only GPS calculations, independently recomputed by FIMS on save.
- Farm correction screens support GPS boundary recapture and automatic area. Original source records remain unchanged until management approves corrections.

Deploy the paired FIMS additive SQL and web release first, then distribute a fresh signed APK/AAB. Server base URLs, Firebase authentication and ordinary capture/sync APIs are unchanged. Older queued farm drafts lacking compulsory fields remain saved for completion and retry.

Automated validation includes TypeScript, seven mobile test groups, the guarded authenticated FIMS workflow tests, and Android JavaScript/Hermes export. Physical GPS, geofence edge conditions, permissions and device sign-out/retry behaviour require a field-device walkthrough before broad rollout. The JavaScript export does not constitute a signed app binary.
