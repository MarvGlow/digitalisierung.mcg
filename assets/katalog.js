/* Gemeinsame Funktionen für Übersicht (index.html) und Formular (eintrag.html). */
"use strict";

const BEREICHE = ["Unterricht", "Tools", "Fortbildung"];
const KLASSEN = ["5", "6", "7", "8", "9", "10", "EF", "Q1", "Q2"];
const DAUERN = ["bis 10 Min.", "10–20 Min.", "über 20 Min.", "offen"];

/* Farbe je Fach. Unbekannte Fächer bekommen automatisch eine eigene Farbe. */
const FARBEN = {
  Mathe: "#1f5aa8", Deutsch: "#a8322b", Englisch: "#96480a", Biologie: "#2d6e35",
  Chemie: "#6a3f9c", Physik: "#33508f", Politik: "#0d6674", Knobeln: "#79590a",
  Informatik: "#3f4fb0", Organisation: "#4d5a70", Medienbildung: "#97306a"
};
function farbe(fach) {
  if (Object.hasOwn(FARBEN, fach)) return FARBEN[fach];
  let h = 0;
  for (const z of fach) h = (h * 31 + z.codePointAt(0)) % 360;
  return `hsl(${h} 55% 32%)`;
}

/* Kleiner Helfer zum Erzeugen von Elementen; Text wird nie als HTML gelesen. */
function el(tag, eigenschaften = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== "style") e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kinder);
  return e;
}

async function ladeListe() {
  const antwort = await fetch("spiele.json", { cache: "no-cache" });
  if (!antwort.ok) throw new Error("spiele.json wurde nicht gefunden.");
  const liste = JSON.parse(await antwort.text());
  if (!Array.isArray(liste)) throw new Error("spiele.json enthält keine Liste.");
  /* Fehlende Angaben ergänzen, damit ein unvollständiger Eintrag nicht die ganze Seite lahmlegt. */
  const standard = { titel: "Ohne Titel", kuerzel: "?", datei: "", bereich: "Unterricht", fach: "Sonstiges", thema: "", klassen: [], typ: "", dauer: "offen", beschreibung: "", schlagwoerter: [], hinzugefuegt: "" };
  for (const s of liste) for (const k in standard) s[k] ??= standard[k];
  return liste;
}

/* ["5","6","7","9"] -> "5–7, 9" */
function klassenText(klassen) {
  const idx = klassen.map(k => KLASSEN.indexOf(k)).filter(i => i >= 0).sort((a, b) => a - b);
  const teile = [];
  for (let i = 0; i < idx.length; i++) {
    let j = i;
    while (idx[j + 1] === idx[j] + 1) j++;
    teile.push(i === j ? KLASSEN[idx[i]] : `${KLASSEN[idx[i]]}–${KLASSEN[idx[j]]}`);
    i = j;
  }
  return teile.join(", ");
}

/* Suche: Umlaute vereinheitlichen, kleine Tippfehler verzeihen */
function norm(text) {
  return text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
const woerter = text => norm(text).split(/[^a-z0-9]+/).filter(Boolean);

function abstand(a, b) { // Damerau-Levenshtein: zählt Tippfehler, Buchstabendreher als einen
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const gleich = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + gleich);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function wortTreffer(gesucht, wort) { // 3 = exakt, 2 = Wortanfang, 1 = enthalten, 0.5 = Tippfehler
  if (wort === gesucht) return 3;
  if (/^\d+$/.test(gesucht)) return 0;
  if (wort.startsWith(gesucht)) return 2;
  if (gesucht.length >= 3 && wort.includes(gesucht)) return 1;
  if (gesucht.length < 5) return 0;
  const erlaubt = gesucht.length >= 9 ? 2 : 1;
  const anfang = wort.slice(0, gesucht.length);
  return Math.min(abstand(gesucht, wort), abstand(gesucht, anfang)) <= erlaubt ? 0.5 : 0;
}
/* Jedes Suchwort muss irgendwo passen; Treffer im Titel zählen am meisten. */
function punkte(s, suchwoerter) {
  s.index ??= [
    [6, woerter(s.titel)],
    [4, woerter(`${s.thema} ${s.fach} ${s.schlagwoerter.join(" ")}`)],
    [2, woerter(`${s.beschreibung} ${s.typ} ${s.klassen.length ? "Klasse Jahrgang " + s.klassen.join(" ") : ""}`)]
  ];
  let summe = 0;
  for (const g of suchwoerter) {
    let best = 0;
    for (const [gewicht, liste] of s.index) for (const w of liste) best = Math.max(best, gewicht * wortTreffer(g, w));
    if (!best) return 0;
    summe += best;
  }
  return summe;
}

/* Kachel bauen (auch für die Vorschau im Formular) */
function istNeu(datum) {
  const alter = Date.now() - new Date(datum).getTime();
  return alter > -864e5 && alter < 30 * 864e5;
}
function kachel(s, zeigeQr) {
  const titel = el("h2", {}, el("a", { href: s.datei, target: "_blank", rel: "noopener" }, s.titel));
  if (istNeu(s.hinzugefuegt)) titel.append(el("span", { className: "neu" }, "Neu"));
  const fuss = el("div", { className: "fuss-zeile" }, el("span", {}, [s.typ, s.dauer === "offen" ? "" : s.dauer].filter(Boolean).join(" · ")));
  if (zeigeQr) fuss.append(el("button", { type: "button", "aria-label": `QR-Code für ${s.titel} zeigen`, onclick: () => zeigeQr(s.titel, new URL(s.datei, location.href).href) }, "QR-Code"));
  const k = el("li", { className: "kachel" },
    el("div", { className: "element" },
      el("span", { className: "klasse" }, s.klassen.length ? klassenText(s.klassen) : "Lehrkräfte"),
      el("span", { className: "kuerzel", "aria-hidden": "true" }, s.kuerzel),
      el("span", { className: "fachname" }, s.fach)),
    el("div", { className: "inhalt" }, titel, el("p", {}, s.beschreibung), fuss));
  k.style.setProperty("--farbe", farbe(s.fach));
  return k;
}

async function kopiere(text, knopf) {
  const vorher = knopf.textContent;
  try { await navigator.clipboard.writeText(text); knopf.textContent = "Kopiert"; }
  catch { knopf.textContent = "Bitte von Hand kopieren"; }
  setTimeout(() => { knopf.textContent = vorher; }, 2000);
}
