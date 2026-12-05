const ical = require("node-ical");

// Öffentlicher iCal-Link des Google-Kalenders (in site.json gepflegt)
const ICS_URL =
  "https://calendar.google.com/calendar/ical/htv06j7337loagigeeivdk8c5c%40group.calendar.google.com/public/basic.ics";

// Textfelder können in iCal Parameter tragen (z. B. LANGUAGE=de) – node-ical
// liefert sie dann als { params, val }. Hier zählt nur der Text.
const text = (wert) => (wert && typeof wert === "object" ? wert.val : wert) || "";

// Aus den geparsten Kalenderdaten die Termine von heute bis in zwei Jahren
// machen. Wiederkehrende Termine löst node-ical selbst auf, samt Ausnahmen
// (EXDATE) und einzeln verschobener Termine (RECURRENCE-ID). Eigene Funktion,
// damit die Tests sie ohne Netz mit einer Beispieldatei prüfen können.
function termine(data, jetzt = new Date()) {
  const from = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()); // ab heute 00:00
  const to = new Date(from);
  to.setFullYear(to.getFullYear() + 2); // Horizont: 2 Jahre

  const out = [];
  for (const ev of Object.values(data)) {
    // Verschobene Einzeltermine hängen am Grundtermin und kommen über ihn
    if (!ev || ev.type !== "VEVENT" || ev.recurrenceid) continue;
    let instanzen = [];
    try {
      instanzen = ical.expandRecurringEvent(ev, { from, to, expandOngoing: true });
    } catch (err) {
      console.warn("[events] Termin übersprungen:", text(ev.summary), err.message);
      continue;
    }
    for (const i of instanzen) {
      out.push({
        title: text(i.summary) || "Termin",
        start: new Date(i.start),
        end: new Date(i.end || i.start),
        allDay: i.isFullDay,
        location: text(i.event.location),
        description: text(i.event.description),
      });
    }
  }

  out.sort((a, b) => a.start - b.start);
  return out;
}

module.exports = async function () {
  let data;
  try {
    data = await ical.async.fromURL(ICS_URL);
  } catch (err) {
    console.warn("[events] Kalender konnte nicht geladen werden:", err.message);
    return [];
  }
  return termine(data);
};
module.exports.termine = termine;
