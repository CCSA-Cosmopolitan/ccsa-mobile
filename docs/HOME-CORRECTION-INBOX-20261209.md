# Home correction inbox — 9 December 2026

The home screen displays **My corrections** after login. The card uses the existing authenticated FIMS review endpoint to show the signed-in user's pending count and three recent requests. Each request opens its correction editor directly; **Open corrections** opens the complete assigned queue. Submitted corrections awaiting management review are counted separately.

The inbox refreshes when the home screen gains focus and when the app resumes. It has its own loading and failure state, so it does not delay capture/navigation. Saved offline copies are labelled; a failed request without a saved copy does not appear as zero pending work. Existing account-scoped caching, token headers and API base URL remain unchanged.

Deploy the companion web update first, then build/distribute the updated mobile app. A new native binary remains required for the complete photo-correction release from earlier on 9 December; this inbox adds no further native dependencies.

Checks include assigned-count API integration, direct correction routing, fresh/offline/unavailable inbox unit cases, existing transport/draft/household sync tests, TypeScript and Android JavaScript export. No device was connected, so physical-device login, app-resume and camera verification remain release checks.
