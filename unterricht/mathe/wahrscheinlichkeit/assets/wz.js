/* Lernwerkzeuge Wahrscheinlichkeit – gemeinsamer Kern
   Läuft im Browser (window.WZ) und in Node (require). */
(function (root) {
  "use strict";
  const WZ = {};

  /* ---------- Zahlen ---------- */
  const nf = (min, max) => new Intl.NumberFormat("de-DE", { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: false });

  // feste Nachkommastellen, deutsches Komma
  WZ.fmt = function (x, stellen) {
    if (!isFinite(x)) return "–";
    return nf(0, stellen).format(WZ.runde(x, stellen));
  };

  // Wahrscheinlichkeit: so viele Stellen, dass drei gültige Ziffern sichtbar sind (max. 6)
  WZ.fmtP = function (x) {
    if (!isFinite(x)) return "–";
    // exakte Dezimalzahlen (bis 5 Stellen) vollständig zeigen, sonst drei gültige Ziffern
    if (Math.abs(x - WZ.runde(x, 5)) < 1e-12) return nf(0, 5).format(WZ.runde(x, 5));
    if (Math.abs(x) < 1e-12) return "0";
    if (Math.abs(x - 1) < 1e-12) return "1";
    const a = Math.abs(x);
    let st = 3;
    if (a < 0.1) st = 4;
    if (a < 0.01) st = 5;
    if (a < 0.001) st = 6;
    return nf(0, st).format(WZ.runde(x, st));
  };

  WZ.fmtProzent = function (x, stellen) {
    return WZ.fmt(x * 100, stellen == null ? 1 : stellen) + " %";
  };

  // Ganzzahlen mit schmalem Leerzeichen als Tausendertrenner
  WZ.fmtAnzahl = function (n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  WZ.runde = function (x, stellen) {
    const f = Math.pow(10, stellen);
    return Math.round((x + Number.EPSILON * Math.sign(x)) * f) / f;
  };

  // Eingabe lesen: "0,25", "0.25", "1/4", "25 %", "2/3", "−0,5"
  WZ.lies = function (text) {
    if (text == null) return NaN;
    let s = String(text).trim().replace(/\s+/g, "").replace(/−/g, "-");
    if (s === "") return NaN;
    let faktor = 1;
    if (s.endsWith("%")) { faktor = 0.01; s = s.slice(0, -1); }
    if (s.endsWith("‰")) { faktor = 0.001; s = s.slice(0, -1); }
    const zahl = (t) => {
      if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return NaN;
      return parseFloat(t.replace(",", "."));
    };
    let wert;
    if (s.includes("/")) {
      const teile = s.split("/");
      if (teile.length !== 2) return NaN;
      const z = zahl(teile[0]), n = zahl(teile[1]);
      if (!isFinite(z) || !isFinite(n) || n === 0) return NaN;
      wert = z / n;
    } else {
      wert = zahl(s);
    }
    return isFinite(wert) ? wert * faktor : NaN;
  };

  // Antwortvergleich: 2 % relative Toleranz (Rundung), sehr kleine Werte absolut
  WZ.nahe = function (eingabe, soll, rel) {
    rel = rel == null ? 0.02 : rel;
    if (!isFinite(eingabe) || !isFinite(soll)) return false;
    if (Math.abs(soll) < 1e-9) return Math.abs(eingabe) < 5e-4;
    return Math.abs(eingabe - soll) <= Math.abs(soll) * rel + 1e-9;
  };

  // reproduzierbarer Zufall (für Übungsaufgaben)
  WZ.zufall = function (saat) {
    let a = (saat >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  WZ.wahl = (rng, liste) => liste[Math.floor(rng() * liste.length)];

  /* ---------- Oberfläche (nur Browser) ---------- */
  WZ.$ = (sel, ctx) => (ctx || document).querySelector(sel);
  WZ.$$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  // Umschalter-Gruppen: Buttons mit data-wert, aria-pressed
  WZ.umschalter = function (gruppe, beiWechsel) {
    const knoepfe = WZ.$$("button", gruppe);
    knoepfe.forEach((k) => k.addEventListener("click", () => {
      knoepfe.forEach((x) => x.setAttribute("aria-pressed", String(x === k)));
      beiWechsel(k.dataset.wert);
    }));
    return {
      setze(wert) { knoepfe.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.wert === wert))); }
    };
  };

  // Hilfe-Fenster
  WZ.hilfe = function (knopf, dialog) {
    knopf.addEventListener("click", () => dialog.showModal());
    WZ.$(".schliessen", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  };

  /* ---------- Divisionen als Bruch darstellen ---------- */
  // Wandelt „a / b“ in einem Text in zweizeilige Brüche um. Liefert HTML oder null, wenn nichts zu tun ist.
  const BUCHSTABE = /[A-Za-zÄÖÜäöüßμσπ√]/, ZIFFER = /[0-9]/, HOCH = "²³ⁿ!";
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function linkerOperand(s, ende) { // ende: Index des letzten Zeichens des Operanden
    let i = ende;
    while (i >= 0 && HOCH.includes(s[i])) i--;
    if (i < 0) return -1;
    if (s[i] === ")") {
      let tiefe = 0;
      for (; i >= 0; i--) { if (s[i] === ")") tiefe++; else if (s[i] === "(") { tiefe--; if (tiefe === 0) break; } }
      if (i < 0) return -1;
      while (i > 0 && BUCHSTABE.test(s[i - 1])) i--;       // Funktionsname wie ln, P, F, √
      return i;
    }
    if (ZIFFER.test(s[i])) { while (i > 0 && /[0-9,]/.test(s[i - 1])) i--; return BUCHSTABE.test(s[i - 1] || "") ? -1 : i; }
    if (BUCHSTABE.test(s[i]) && !BUCHSTABE.test(s[i - 1] || "") && !ZIFFER.test(s[i - 1] || "")) return i;
    return -1;
  }
  function rechterOperand(s, start) { // liefert Index nach dem Operanden
    let i = start;
    while (i < s.length && BUCHSTABE.test(s[i]) && s[i + 1] !== undefined && (BUCHSTABE.test(s[i + 1]) || s[i + 1] === "(")) i++;
    if (s[i] === "(") {
      let tiefe = 0;
      for (; i < s.length; i++) { if (s[i] === "(") tiefe++; else if (s[i] === ")") { tiefe--; if (tiefe === 0) break; } }
      if (i >= s.length) return -1;
      i++;
    } else if (ZIFFER.test(s[i] || "")) { while (i < s.length && /[0-9,]/.test(s[i])) i++; if (s[i - 1] === ",") i--; if (BUCHSTABE.test(s[i] || "")) return -1; }
    else if (i === start && BUCHSTABE.test(s[i] || "") && !BUCHSTABE.test(s[i + 1] || "")) i++;
    else return -1;
    while (i < s.length && HOCH.includes(s[i])) i++;
    return i;
  }
  const ohneKlammern = (t) => {
    if (!(t.startsWith("(") && t.endsWith(")"))) return t;
    let tiefe = 0;
    for (let i = 0; i < t.length; i++) { if (t[i] === "(") tiefe++; else if (t[i] === ")") tiefe--; if (tiefe === 0 && i < t.length - 1) return t; }
    return t.slice(1, -1);
  };
  WZ.bruchText = function (s) {
    if (s.indexOf("/") < 0) return null;
    let aus = "", pos = 0, geaendert = false;
    for (let k = 0; k < s.length; k++) {
      if (s[k] !== "/") continue;
      const lEnde = s[k - 1] === " " ? k - 2 : k - 1, rStart = s[k + 1] === " " ? k + 2 : k + 1;
      if (lEnde < pos) continue;
      const l = linkerOperand(s, lEnde), r = l >= pos ? rechterOperand(s, rStart) : -1;
      if (l < pos || r < 0) continue;
      const z = ohneKlammern(s.slice(l, lEnde + 1)), n = ohneKlammern(s.slice(rStart, r));
      aus += esc(s.slice(pos, l)) + `<span class="bruch"><span>${WZ.bruchText(z) || esc(z)}</span><span>${WZ.bruchText(n) || esc(n)}</span></span>`;
      pos = r; k = r - 1; geaendert = true;
    }
    return geaendert ? aus + esc(s.slice(pos)) : null;
  };

  // Alle Texte der Seite laufend prüfen (nicht in Grafiken, Hochzahlen, Auswahllisten und vorhandenen Brüchen)
  const AUSNAHME = "svg, sup, sub, .bruch, script, style, option, select, textarea, title, [data-ohne-bruch]";
  function bearbeiteText(t) {
    const el = t.parentElement;
    if (!el || el.closest(AUSNAHME)) return;
    const html = WZ.bruchText(t.nodeValue);
    if (html == null) return;
    const span = document.createElement("span");
    span.innerHTML = html;
    t.replaceWith(...span.childNodes);
  }
  function bearbeite(knoten) {
    if (knoten.nodeType === 3) return bearbeiteText(knoten);
    if (knoten.nodeType !== 1 || knoten.closest(AUSNAHME)) return;
    const w = document.createTreeWalker(knoten, NodeFilter.SHOW_TEXT), liste = [];
    while (w.nextNode()) if (w.currentNode.nodeValue.indexOf("/") >= 0) liste.push(w.currentNode);
    liste.forEach(bearbeiteText);
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    const start = () => {
      bearbeite(document.body);
      new MutationObserver((ms) => ms.forEach((m) => { if (m.type === "characterData") bearbeiteText(m.target); else m.addedNodes.forEach(bearbeite); }))
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  }

  if (typeof module !== "undefined" && module.exports) module.exports = WZ;
  else root.WZ = WZ;
})(typeof window !== "undefined" ? window : globalThis);
