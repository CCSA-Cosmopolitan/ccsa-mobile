# CCSA Mobile UI implementation

Implemented locally on 29 November 2026 against baseline `811134b`. See `UI-REVIEW-2026-11-29.md` for the source inspection and proposed acceptance criteria.

## What changed

- Shared teal/mineral colour tokens replace legacy navy and bright-blue UI actions across screens, form steps, selectors, verification modals, maps, surveys, correction flows, profiles, attendance and error/loading components. Supporting type is more readable, interactive controls have explicit roles and expanded targets, and core safe-area imports use a navigation-header-aware wrapper.
- A role-aware Home, Records, Activity and More workspace is the default signed-in entry. Farmer and household modules open their registries rather than capture forms. Existing module/detail route names remain available. Records opens the user's primary assigned module; additional authorised modules are available from Home and More. Opening a legacy module uses its existing navigation stack with a return-to-workspace action.
- Shared buttons, cards, notices, menu rows, form draft banners and review sheets establish the reusable native UI layer. Simple and searchable selectors now share their modal implementation. Option lists can wrap and no longer assume a fixed row height.
- Farmer, household and agri-business capture have account-scoped device drafts and a review sheet before the existing save operation. Survey answers can be resumed for the same account, survey and farmer. Drafts expire after seven days and require renewed identity/phone checks after restore. Server acceptance is independent of draft persistence; a device storage failure does not block submission. Drafts use the application's existing AsyncStorage mechanism, not a new encrypted storage subsystem. Household photos are not included in its draft snapshot.
- Device sync status reads the farmer, farm, household and operation queues without migrating or uploading records. Existing upload controls remain in the relevant modules. The offline banner takes layout space instead of covering controls; connectivity is not presented as proof of successful upload.
- Performance views identify server versus device data and the scope of the counts. They show unavailable values explicitly, retain rolling-period wording and separate queue entries from accepted registrations. Farmer list review status is no longer counted as transport failure, and missing dates no longer become today.
- Agri-business and household list request failures have visible retry notices. Existing service-level household cache/fallback behaviour is preserved; a displayed fallback is not a new successful server fetch.
- A failed survey submission stays on the review screen. Success requires a confirmed response ID; only then is its saved draft cleared.
- Certificate previews use a clean portrait registration-record layout with escaped, wrapping fields, explicit missing values and a separate geometry appendix when present. Public verification QR codes require a certificate reference actually supplied with the record. The mobile farmer response does not necessarily include an issued reference: in that case the app presents a registration preview, rather than inventing one. Document generation does not issue a new server certificate. Dwelling previews distinguish recorded/device state and no longer call a missing NIN “Verified”.
- Farm geometry previews react to window width. The mapper uses the same existing area helper as farm capture; adding a point gives inline feedback and retains Undo and GPS error handling. It remains the existing geometry preview, not a new offline satellite imagery service.

## Server compatibility

The existing `src/config/api.js`, `app.config.js`, authentication provider, endpoint selection, token refresh, server payload mapping and offline sync engines remain unchanged. Two new local-only services provide form drafts and queue summaries. One service helper is intentionally guarded: `farmerService.deleteFarmer` previously called an unsupported mobile DELETE endpoint. No current screen invokes it; it now rejects locally with an instruction to use FIMS administration and does not remove a record or claim success. The existing server's mobile farmer route supports GET/PUT only. No new deletion permission or backend change is introduced.

The navigation model preserves the existing module role lists. The FIMS server continues to enforce access, including denying specific actions to roles without permission. Server analytics supports farmers/households and can reject roles without analytics access; the app reports that failure and labels any device fallback. It does not invent business/survey analytics or request additional permissions.

The local environment previously targeted `http://172.20.10.6:3000`, which failed a read-only health check from this workspace. Its public API base setting now points to `https://fims.cosmopolitan.edu.ng`. Preview and APK build profiles explicitly use that same HTTPS origin; the production profile already did. Other environment values, Firebase configuration and authentication credentials are unchanged. Development still allows an intentional environment override. The final exports were rebuilt after this target correction to remove the old LAN target.

The only added dependency declaration is `@react-navigation/elements` at the already-installed compatible version, for the header context used by safe-area handling. The lockfile pins the resolved dependency. The certificate's existing `documentDirectory`/`moveAsync` use imports `expo-file-system/legacy`, as required for that API with the installed Expo generation ([Expo file-system documentation](https://docs.expo.dev/versions/latest/sdk/filesystem-legacy/)). No OTA update, app-store submission, mobile build upload or server deployment was performed.

## Verification commands

```text
npm run typecheck
npm run test:mobile
npm run check:fims-api
npx expo export --platform android --output-dir ../ui-proposals/ccsa-mobile/implemented/android --max-workers 2
npx expo export --platform ios --output-dir ../ui-proposals/ccsa-mobile/implemented/ios --max-workers 2
```

`test:mobile` exercises draft ownership, expiry, storage errors, queue availability, date handling, document escaping/reference behaviour and role routing. Transport tests mock writes and verify the actual existing service methods' URL, method, bearer header, request body and rejection behaviour. They do not create records or call paid identity/AI/message providers.

`check:fims-api` compares 38 route contracts with the adjacent FIMS source and sends 21 read-only requests to the configured HTTPS origin. Its successful public health/location responses and anonymous denial of protected mobile reads establish connectivity and authentication boundaries. They do **not** establish successful authenticated submissions. Set `FIMS_CHECK_ORIGIN` to an explicitly chosen HTTPS FIMS environment and `FIMS_CHECK_OUTPUT` for a machine-readable report. It never consumes user credentials or invokes record writes, SMS/email delivery, NIN lookup, AI extraction or queue sync.

Validation reports and exported bundles are outside the repository under `C:/projects/ccsa-deploy/ui-proposals/ccsa-mobile/implemented`. Metro exports are JavaScript/assets bundles, not signed APK/IPA binaries or evidence of a successful native runtime walkthrough.

## Device acceptance still required

The user selected automated checks for this implementation. No phone or emulator was used. Before distributing a release, verify actual rendering and navigation for each supported role on a small phone and with larger system text, plus Android/iOS native integration where supported. Exercise capture/review/back/resume, termination and restore, upload retries, offline/reconnect transitions, live sign-in and token refresh, camera and GPS permissions, correction review, survey failures, PDF printing/sharing and QR scanning.

Do not call every API fully working until the authenticated workflows and external providers have been checked in the intended release environment. This UI work preserves those contracts and records the tested boundaries explicitly.

## Final automated results

TypeScript, both test suites, the 38 supported route contracts, all 21 read-only HTTP checks and route-preservation checks passed. Android and iOS Metro/Hermes bundle exports completed. All 47 existing named routes remain present. The active bundle checks verify the public FIMS origin and absence of the old LAN origin. These are local verification results, not deployment or authenticated device acceptance.
