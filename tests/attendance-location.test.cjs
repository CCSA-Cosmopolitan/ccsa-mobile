const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  ts = require("typescript");
const moduleValue = { exports: {} };
new Function(
  "exports",
  "module",
  ts.transpileModule(
    fs.readFileSync("src/utils/attendanceLocation.js", "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
  ).outputText,
)(moduleValue.exports, moduleValue);
const { attendancePlace, resolveAttendancePlace } = moduleValue.exports;
async function main() {
  const p = attendancePlace({
    name: "Fictional road",
    street: "Fictional road",
    city: "Review city",
    district: "Not a ward",
    subregion: "Birnin Kudu",
    region: "Jigawa",
    isoCountryCode: "NG",
  });
  assert.equal(p.lga, "Birnin Kudu");
  assert.equal(p.state, "Jigawa");
  assert.equal(p.countryCode, "NG");
  assert.equal(p.label.match(/Fictional road/g).length, 1);
  assert.equal(
    attendancePlace({ district: "Ward-looking district", city: "Jahun" }).lga,
    null,
    "Never infer electoral LGA/ward from a city/district",
  );
  assert.equal(attendancePlace(null), undefined);
  assert.equal(
    await resolveAttendancePlace(
      async () => {
        throw Error("Unavailable");
      },
      { latitude: 11, longitude: 9 },
    ),
    undefined,
  );
  assert.equal(
    await resolveAttendancePlace(
      () => new Promise(() => {}),
      { latitude: 11, longitude: 9 },
      5,
    ),
    undefined,
  );
  assert.equal(
    (
      await resolveAttendancePlace(
        async () => [
          {
            formattedAddress: "Fictional human-readable place",
            region: "Jigawa",
          },
        ],
        { latitude: 11, longitude: 9 },
      )
    ).label,
    "Fictional human-readable place",
  );
  console.log(
    "PASS readable place formatting, administrative fields, duplicate removal and non-blocking geocoder errors/timeouts",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
