export function attendancePlace(address) {
  if (!address) return undefined;
  const clean = (v) => (typeof v === "string" ? v.trim().slice(0, 300) : "");
  const parts = [
    address.name,
    address.street,
    address.district,
    address.city,
    address.subregion,
    address.region,
    address.country,
  ]
    .map(clean)
    .filter(Boolean);
  const label =
    clean(address.formattedAddress) ||
    [...new Map(parts.map((p) => [p.toLowerCase(), p])).values()]
      .join(", ")
      .slice(0, 300);
  if (!label) return undefined;
  // Only the native administrative subregion is used as LGA; cities/districts are not electoral wards.
  return {
    label,
    state: clean(address.region) || null,
    lga: clean(address.subregion) || null,
    countryCode: clean(address.isoCountryCode).slice(0, 3) || null,
  };
}
export async function resolveAttendancePlace(
  reverseGeocode,
  coords,
  timeoutMs = 4000,
) {
  let timer;
  try {
    const results = await Promise.race([
      Promise.resolve().then(() =>
        reverseGeocode({
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
      ),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve([]), timeoutMs);
      }),
    ]);
    return attendancePlace(results?.[0]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}
