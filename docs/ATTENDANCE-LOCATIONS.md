# Attendance location reporting

The updated Attendance screen records check-in, lunch start/end and check-out with fresh GPS and a readable place name when the device can resolve one. Agents select their active posting; a configured geofence is optional. Outside, low-accuracy and unresolved locations are saved and labelled for management review instead of blocking attendance.

Location is captured only on an attendance action. Place lookup has a four-second deadline and falls back to GPS coordinates if unavailable. No background or continuous tracking is added. FIMS compares the state/LGA resolved by the device with the server's posting snapshot; city/district names are not assumed to be electoral wards. Exact radius checks are available when management configures a reference point. Missing place/posting information and uncertain GPS are shown honestly as unable to assess.

Saved-request retries, server timestamps, identity checks, mock-location rejection and lunch ordering remain. The same posting stays attached to an open shift. No attendance action is presented as confirmed until the server accepts it.

Deploy the FIMS attendance-location schema/server update first, then distribute an updated signed app build or compatible OTA through the established release channel. Older server versions retain the previous geofence flow. Git push alone does not install an app update on agents' phones.

Validation: `npm run test:mobile` includes readable-place formatting, native administrative fields, timeout/error fallback and existing API/offline/correction contracts. `npm run typecheck` and Android JavaScript export validate the bundle. A physical-device walkthrough is still needed for native GPS/place resolution.
