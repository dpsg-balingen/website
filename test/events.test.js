// Prüft, wie src/_data/events.js den Google-Kalender aufbereitet – mit einer
// Beispieldatei statt dem echten Kalender, also ohne Netz.
// Aufruf: npm test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const ical = require("node-ical");
const { termine } = require("../src/_data/events.js");

const daten = ical.sync.parseICS(fs.readFileSync(path.join(__dirname, "kalender.ics"), "utf8"));
const liste = termine(daten, new Date(2027, 0, 1));

// Datum und Uhrzeit so, wie die Website sie zeigt: deutsche Zeit
const berlin = (d) =>
  new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "short" }).format(d);

test("vergangene Termine fallen weg, der Rest ist nach Beginn sortiert", () => {
  assert.deepStrictEqual(liste.map((t) => t.title), [
    "Gruppenstunde Wichtel",
    "Gruppenstunde Wichtel (verschoben)",
    "Gruppenstunde Wichtel",
    "Stammesversammlung",
    "Zeltlager",
  ]);
});

test("Wiederholung mit Ausnahme (EXDATE) und verschobenem Einzeltermin", () => {
  const gs = liste.filter((t) => t.title.startsWith("Gruppenstunde"));
  assert.deepStrictEqual(gs.map((t) => berlin(t.start)), ["04.01.27, 17:00", "19.01.27, 17:00", "25.01.27, 17:00"]);
  assert.ok(gs.every((t) => !t.allDay));
});

test("Termin mit Uhrzeit: deutsche Zeit, Ort übernommen", () => {
  const v = liste.find((t) => t.title === "Stammesversammlung");
  assert.strictEqual(berlin(v.start), "14.03.27, 15:00");
  assert.strictEqual(berlin(v.end), "14.03.27, 16:30");
  assert.strictEqual(v.location, "Pfadi-Haus");
});

test("ganztägiger Termin über mehrere Tage", () => {
  const z = liste.find((t) => t.title === "Zeltlager");
  assert.strictEqual(z.allDay, true);
  assert.strictEqual(berlin(z.start).slice(0, 8), "30.07.27");
  // DTEND ist exklusiv: letzter Tag ist der 8. August
  assert.strictEqual(berlin(new Date(z.end - 86400000)).slice(0, 8), "08.08.27");
});
