/* Werkzeug 6: Galton-Brett – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const rng = WZ.zufall(Date.now() % 2147483647);
  const ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hoch = (t) => String(t).replace(/\^(\d+)/g, "<sup>$1</sup>");
  const P = (p) => GB.kommaP(p);
  const eq = GB.eq;

  /* ================= Erkunden ================= */
  const st = { n: 6, p: 0.5, reihe: GB.neueReihe(6), k: 3, pfade: false, modell: true, spur: null, aktiv: [], geo: null };

  function geometrie() {
    const n = st.n, cx = 280, dx = Math.min(52, 500 / (n + 1)), dy = Math.max(32, dx * 0.85), y0 = 56;
    const yR = (r) => y0 + r * dy, xP = (r, j) => cx + (j - r / 2) * dx, xF = (k) => cx + (k - n / 2) * dx;
    const fachOben = yR(n - 1) + dy * 0.75 + (st.pfade ? 22 : 0), fachH = 130, boden = fachOben + fachH;
    return { n, cx, dx, dy, y0, yR, xP, xF, fachOben, fachH, boden, H: boden + 34 };
  }

  // Punkte des Weges einer Kugel
  function wegPunkte(weg) {
    const g = st.geo, pts = [[g.cx, g.y0 - 40]];
    let j = 0;
    weg.forEach((s, r) => { pts.push([g.xP(r, j), g.yR(r) - 10]); j += s; });
    const k = j;
    pts.push([g.xF(k), g.fachOben + 6]);
    return pts;
  }

  function zeichneBrett() {
    const g = st.geo = geometrie(), svg = $("#brett"), r0 = st.reihe;
    svg.setAttribute("viewBox", `0 0 560 ${g.H}`);
    let h = "";
    const maxA = Math.max(1, ...r0.anz);
    // Fächer
    for (let k = 0; k <= g.n; k++) {
      const x = g.xF(k), w = g.dx;
      h += `<rect class="fach${k === st.k ? " gewaehlt" : ""}" data-k="${k}" x="${x - w / 2}" y="${g.fachOben}" width="${w}" height="${g.fachH}" role="button" tabindex="0" aria-pressed="${k === st.k}" aria-label="Fach ${k}: ${r0.anz[k]} Kugeln"/>`;
      const fh = (r0.anz[k] / maxA) * (g.fachH - 26);
      if (fh > 0) h += `<rect class="fuellung" x="${x - w / 2 + 4}" y="${g.boden - fh}" width="${w - 8}" height="${fh}" pointer-events="none"/>`;
      if (r0.n) h += `<text class="fachtext" x="${x}" y="${g.boden - fh - 6}" text-anchor="middle" pointer-events="none">${r0.anz[k]}</text>`;
      h += `<text class="fachnr" x="${x}" y="${g.boden + 22}" text-anchor="middle">${k}</text>`;
      if (st.pfade) h += `<text class="pfadzahl" x="${x}" y="${g.fachOben - 8}" text-anchor="middle">${GB.nUeberK(g.n, k)}</text>`;
    }
    for (let k = 0; k <= g.n + 1; k++) { const x = g.xF(k) - g.dx / 2; h += `<line class="fachwand" x1="${x}" x2="${x}" y1="${g.fachOben}" y2="${g.boden}"/>`; }
    h += `<line class="boden" x1="${g.xF(0) - g.dx / 2}" x2="${g.xF(g.n) + g.dx / 2}" y1="${g.boden}" y2="${g.boden}"/>`;
    // Stifte
    for (let r = 0; r < g.n; r++) for (let j = 0; j <= r; j++) {
      h += `<circle class="stift" cx="${g.xP(r, j)}" cy="${g.yR(r)}" r="4.5"/>`;
      if (st.pfade) h += `<text class="pfadzahl" x="${g.xP(r, j)}" y="${g.yR(r) + 19}" text-anchor="middle">${GB.nUeberK(r, j)}</text>`;
    }
    h += `<text class="hinweis" x="${g.cx + 14}" y="${g.y0 - 30}">rechts mit p = ${P(st.p)}</text>`;
    if (st.spur) h += `<polyline class="spur" points="${wegPunkte(st.spur).map((q) => q.join(",")).join(" ")}"/>`;
    h += '<g id="kugel-ebene"></g>';
    svg.innerHTML = h;
    zeichneKugeln();
  }

  function zeichneKugeln() {
    const ebene = $("#kugel-ebene"); if (!ebene) return;
    ebene.innerHTML = st.aktiv.map((b) => `<circle class="kugel" cx="${b.x}" cy="${b.y}" r="7"/>`).join("");
  }

  function zeichneHisto() {
    const svg = $("#histo"), n = st.n, r0 = st.reihe;
    const L = 48, R = 548, O = 20, U = 226;
    const mod = GB.verteilung(n, st.p), hs = r0.n ? r0.anz.map((a) => a / r0.n) : [];
    const yMax = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((y) => y >= Math.max(st.modell ? Math.max(...mod) : 0, ...hs, 0.01) - 1e-12);
    const Y = (q) => U - (q / yMax) * (U - O), w = (R - L) / (n + 1), X = (k) => L + w * (k + 0.5);
    const schritt = yMax <= 0.2 ? 0.05 : yMax <= 0.6 ? 0.1 : 0.2;
    let h = "";
    for (let q = 0; q <= yMax + 1e-9; q += schritt) { const qq = Math.round(q * 100) / 100; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(qq)}" y2="${Y(qq)}"/><text x="${L - 6}" y="${Y(qq)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(qq)}</text>`; }
    const b = Math.min(28, w * 0.38);
    for (let k = 0; k <= n; k++) {
      const beide = st.modell && r0.n, x = X(k);
      if (st.modell) h += `<rect class="modell${k === st.k ? " gewaehlt" : ""}" x="${beide ? x - b : x - b / 2}" y="${Y(mod[k])}" width="${b}" height="${U - Y(mod[k])}"/>`;
      if (r0.n) h += `<rect class="daten${k === st.k ? " gewaehlt" : ""}" x="${beide ? x : x - b / 2}" y="${Y(hs[k])}" width="${b}" height="${U - Y(hs[k])}"/>`;
      h += `<text x="${x}" y="${U + 18}" text-anchor="middle">${k}</text>`;
      h += `<rect class="balken-treffer" data-k="${k}" x="${x - w / 2}" y="${O}" width="${w}" height="${U - O + 22}"/>`;
    }
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/><text x="${R}" y="${U + 38}" text-anchor="end" style="font-weight:600;fill:var(--tinte)">k (Anzahl der Treffer)</text>`;
    svg.innerHTML = h;
    svg.setAttribute("aria-label", "Säulendiagramm: " + Array.from({ length: n + 1 }, (_, k) => "k = " + k + (st.modell ? ": B = " + WZ.fmtP(mod[k]) : "") + (r0.n ? ", relative Häufigkeit " + WZ.fmtP(hs[k]) : "")).join("; "));
    const leg = [];
    if (st.modell) leg.push('<span><i style="background:var(--tuerkis)"></i>Modell: P(X = k)</span>');
    leg.push(`<span><i style="background:var(--orange)"></i>Daten: relative Häufigkeit (${WZ.fmtAnzahl(r0.n)} Kugeln)</span>`);
    $("#legende").innerHTML = leg.join("");
  }

  function zeigeRechnung() {
    const n = st.n, k = st.k, p = st.p, c = GB.nUeberK(n, k), pf = GB.pfadP(n, p, k), b = GB.B(n, p, k), r0 = st.reihe;
    $("#rechnung").innerHTML =
      `<div><b>Fach k = ${k}:</b> genau ${k}-mal rechts (Treffer) und ${n - k}-mal links (Niete)</div>` +
      `<div>Anzahl der Pfade: (${n} über ${k}) = ${c}</div>` +
      `<div>Wahrscheinlichkeit eines Pfades: ${hoch(P(p) + "^" + k + " · " + P(1 - p) + "^" + (n - k))}${eq(pf)}${GB.fmt(pf)}</div>` +
      `<div><b>P(X = ${k}) = ${c} · ${hoch(P(p) + "^" + k + " · " + P(1 - p) + "^" + (n - k))}${eq(b)}${GB.fmt(b)}</b></div>` +
      (r0.n ? `<div class="klein">Daten: ${r0.anz[k]} von ${WZ.fmtAnzahl(r0.n)} Kugeln im Fach ${k}, relative Häufigkeit ${WZ.fmtP(r0.anz[k] / r0.n)}</div>` : "");
    $$("#k-wahl button").forEach((bt) => bt.setAttribute("aria-pressed", String(+bt.dataset.k === k)));
  }

  function zeige() {
    $("#e-titel").textContent = "n = " + st.n + ", p = " + P(st.p) + (st.reihe.n ? " · " + WZ.fmtAnzahl(st.reihe.n) + " Kugeln" : "");
    $$(".wurf-knoepfe button").forEach((b) => (b.disabled = st.reihe.n + st.aktiv.length >= GB.MAX));
    zeichneBrett(); zeichneHisto(); zeigeRechnung();
  }

  function neuesBrett() {
    st.reihe = GB.neueReihe(st.n); st.aktiv = []; st.spur = null;
    if (st.k > st.n) st.k = Math.round(st.n / 2);
    $("#k-wahl").innerHTML = '<span style="font-size:16px;font-weight:600;margin-right:4px">Fach k:</span>' + Array.from({ length: st.n + 1 }, (_, k) => `<button data-k="${k}" aria-pressed="false">${k}</button>`).join("");
    zeige();
  }

  /* ----- Kugeln animieren ----- */
  let laeuft = false;
  function starte(anzahl) {
    if (ruhig || anzahl > 10) {
      let letzter = null;
      for (let i = 0; i < anzahl && st.reihe.n < GB.MAX; i++) { letzter = GB.kugel(st.n, st.p, rng); GB.zaehle(st.reihe, letzter); }
      st.spur = letzter; zeige(); return;
    }
    const t0 = performance.now();
    for (let i = 0; i < anzahl; i++) {
      const weg = GB.kugel(st.n, st.p, rng);
      st.aktiv.push({ weg, pts: wegPunkte(weg), start: t0 + i * 140, x: st.geo.cx, y: st.geo.y0 - 40 });
    }
    if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  }
  function schritt(t) {
    const dauer = 110; // ms je Abschnitt
    const fertig = [];
    for (const b of st.aktiv) {
      const s = Math.max(0, (t - b.start) / dauer), i = Math.floor(s);
      if (i >= b.pts.length - 1) { fertig.push(b); continue; }
      const [x1, y1] = b.pts[i], [x2, y2] = b.pts[i + 1], f = s - i;
      b.x = x1 + (x2 - x1) * f; b.y = y1 + (y2 - y1) * f;
    }
    if (fertig.length) {
      st.aktiv = st.aktiv.filter((b) => !fertig.includes(b));
      fertig.forEach((b) => { if (st.reihe.n < GB.MAX) GB.zaehle(st.reihe, b.weg); st.spur = b.weg; });
      zeige();
    } else zeichneKugeln();
    if (st.aktiv.length) requestAnimationFrame(schritt); else laeuft = false;
  }

  function initErkunden() {
    const rn = $("#r-n"), wn = $("#w-n"), rp = $("#r-p"), wp = $("#w-p");
    const setzeN = (n) => { st.n = Math.max(1, Math.min(10, Math.round(n))); rn.value = st.n; wn.value = st.n; neuesBrett(); };
    const setzeP = (p) => { st.p = Math.max(0.01, Math.min(0.99, p)); rp.value = Math.round(st.p * 20); wp.value = P(st.p); neuesBrett(); };
    rn.addEventListener("input", () => setzeN(+rn.value));
    rp.addEventListener("input", () => setzeP(+rp.value / 20));
    const tipp = (inp, f) => { const go = () => { const x = WZ.lies(inp.value); if (isFinite(x)) f(x); else inp.value = inp === wn ? st.n : P(st.p); }; inp.addEventListener("change", go); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); };
    tipp(wn, setzeN); tipp(wp, setzeP);
    $$(".wurf-knoepfe button").forEach((b) => b.addEventListener("click", () => starte(+b.dataset.k)));
    $("#zuruecksetzen").addEventListener("click", neuesBrett);
    $$("#anzeige button").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.wert; st[k] = !st[k]; b.setAttribute("aria-pressed", String(st[k])); zeige(); }));
    const waehle = (e) => { const el = e.target.closest("[data-k]"); if (!el || el.closest(".wurf-knoepfe")) return; st.k = +el.dataset.k; zeige(); };
    $("#brett").addEventListener("click", waehle);
    $("#brett").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); waehle(e); } });
    $("#histo").addEventListener("click", waehle);
    $("#k-wahl").addEventListener("click", waehle);
    rn.value = st.n; wn.value = st.n; rp.value = Math.round(st.p * 20); wp.value = P(st.p);
    neuesBrett();
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = GB.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }
  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function kleinesHisto(n, p, k) {
    const mod = GB.verteilung(n, p), L = 40, R = 540, O = 14, U = 180;
    const yMax = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((y) => y >= Math.max(...mod) - 1e-12);
    const w = (R - L) / (n + 1), Y = (q) => U - (q / yMax) * (U - O);
    let h = "";
    for (let j = 0; j <= n; j++) { const x = L + w * (j + 0.5), b = Math.min(30, w * 0.6); h += `<rect class="modell${j === k ? " gewaehlt" : ""}" x="${x - b / 2}" y="${Y(mod[j])}" width="${b}" height="${U - Y(mod[j])}"/><text x="${x}" y="${U + 18}" text-anchor="middle">${j}</text>`; }
    return `<svg class="diagramm" viewBox="0 0 560 205" role="img" aria-label="Binomialverteilung mit n = ${n} und p = ${P(p)}, markiert k = ${k}">${h}<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/></svg>`;
  }

  function zeichneBuehne(a, geloest) {
    const b = $("#u-buehne");
    if (a.typ === "binko") {
      $("#u-titel").textContent = "Pascal-Dreieck";
      let h = '<div class="pascal">';
      for (let r = 0; r <= a.n; r++) {
        h += `<div class="zeile-p"><span class="nr">n = ${r}</span>` + Array.from({ length: r + 1 }, (_, j) => {
          if (r < a.n) return `<span class="z">${GB.nUeberK(r, j)}</span>`;
          if (j === a.k) return `<span class="z frage">${geloest ? a.loesung : "?"}</span>`;
          return `<span class="z leer">${geloest ? GB.nUeberK(r, j) : "·"}</span>`;
        }).join("") + "</div>";
      }
      b.innerHTML = h + "</div>";
      return;
    }
    if (a.typ === "pfad") {
      $("#u-titel").textContent = "Reihenfolge";
      b.innerHTML = '<div class="folge">' + a.folge.map((x) => `<span><b class="${x ? "t" : "n"}">${x ? "T" : "N"}</b>${geloest ? `<small>${P(x ? a.p : 1 - a.p)}</small>` : ""}</span>`).join("") + "</div>";
      return;
    }
    if (a.typ === "bernoulli") {
      $("#u-titel").textContent = "Bernoulli-Kette";
      b.innerHTML = `<div class="kacheln-reihe"><div class="kachel"><div class="klein">Länge</div><div class="gross">n = ${a.n}</div></div>` +
        `<div class="kachel"><div class="klein">Trefferwahrscheinlichkeit</div><div class="gross">p = ${P(a.p)}</div></div>` +
        `<div class="kachel"><div class="klein">Anzahl der Treffer</div><div class="gross">k = ${a.k}</div></div></div>` + (geloest ? kleinesHisto(a.n, a.p, a.k) : "");
      return;
    }
    if (a.typ === "term") { $("#u-titel").textContent = "Term"; b.innerHTML = `<p class="zitat">${hoch(a.term)}</p>`; return; }
    $("#u-titel").textContent = "Situation"; b.innerHTML = `<p class="zitat">${a.text}</p>`;
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    const zeigeText = a.text && a.typ !== "modell";
    $("#u-text").textContent = a.typ === "term" ? a.text + ":" : a.text; $("#u-text").hidden = !zeigeText;
    $("#u-frage").textContent = a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    $("#u-eingabe").placeholder = a.ganz ? "z. B. 10" : "z. B. 0,073";
    const wahl = $("#u-wahl"); wahl.hidden = a.art !== "auswahl"; wahl.classList.toggle("kurz", a.typ === "term");
    if (a.art === "auswahl") {
      wahl.innerHTML = a.optionen.map((o, k) => `<button data-k="${k}" aria-pressed="false">${o.text}</button>`).join("");
      $$("button", wahl).forEach((bt) => bt.addEventListener("click", () => {
        if (ue.fertig) return;
        ue.wahl = a.optionen[+bt.dataset.k].id;
        $$("button", wahl).forEach((x) => x.setAttribute("aria-pressed", String(x === bt)));
      }));
    }
    const ein = $("#u-eingabe"); ein.value = ""; ein.className = "antwort"; ein.disabled = false;
    $("#u-meldung").innerHTML = ""; $("#u-weg").hidden = true;
    $("#u-pruefen").textContent = "Prüfen"; $("#u-tipp").disabled = false;
    zeichneBuehne(a, false);
  }

  const ICON_OK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E7A6F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ICON_NEIN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B4442A" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICON_TIPP = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A6A12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8.9.8 1.6V16h5.4v-.5c0-.7.3-1.2.8-1.6A6 6 0 0 0 12 3z"/></svg>';
  const meldung = (art, kopf, text) => { $("#u-meldung").innerHTML = `<div class="meldung ${art}" role="status">${art === "ok" ? ICON_OK : art === "falsch" ? ICON_NEIN : ICON_TIPP}<div><strong>${kopf}</strong> ${hoch(text)}</div></div>`; };

  function abschliessen(a, status) {
    ue.fertig = true; ue.status[ue.i] = status;
    $("#u-eingabe").disabled = true; $("#u-tipp").disabled = true;
    if (a.art === "auswahl") $$("#u-wahl button").forEach((bt, k) => { bt.disabled = true; if (a.optionen[k].id === a.ziel) bt.classList.add("richtig"); });
    $("#u-weg").innerHTML = "<b>Lösung:</b> " + hoch(a.weg); $("#u-weg").hidden = false;
    zeichneBuehne(a, true);
    fortschritt($("#u-fortschritt"));
    $("#u-pruefen").textContent = ue.i + 1 < ue.aufgaben.length ? "Weiter" : "Ergebnis";
  }

  function pruefen() {
    const a = ue.aufgaben[ue.i];
    if (ue.fertig) { if (ue.i + 1 < ue.aufgaben.length) { ue.i++; zeigeAufgabe(); } else zeigeEnde(); return; }
    const r = GB.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
    if (r.status === "ungueltig") { meldung("tipp", "Eingabe:", r.text); return; }
    if (r.status === "ok") { if (a.art === "zahl") $("#u-eingabe").className = "antwort ok"; meldung("ok", "Richtig!", ""); abschliessen(a, "ok"); return; }
    ue.versuche++;
    if (a.art === "zahl") $("#u-eingabe").className = "antwort falsch";
    if (ue.versuche >= 2) { meldung("falsch", "Leider nicht.", r.text); abschliessen(a, "falsch"); }
    else meldung("falsch", "Noch nicht.", r.text + " Du hast noch einen Versuch.");
  }

  function zeigeEnde() {
    const ok = ue.status.filter((s) => s === "ok").length;
    $("#u-laeuft").hidden = true; $("#u-ende").hidden = false;
    $("#u-ergebnis").textContent = ok + " von " + ue.aufgaben.length + " richtig";
    fortschritt($("#u-fortschritt-ende"));
  }

  function initUeben() {
    $("#u-pruefen").addEventListener("click", pruefen);
    $("#u-eingabe").addEventListener("keydown", (e) => { if (e.key === "Enter") pruefen(); });
    $("#u-tipp").addEventListener("click", () => meldung("tipp", "Tipp:", ue.aufgaben[ue.i].tipp));
    $("#u-neu").addEventListener("click", neueRunde);
    neueRunde();
  }

  WZ.umschalter($("#modus"), (wert) => { $("#erkunden").hidden = wert !== "erkunden"; $("#ueben").hidden = wert !== "ueben"; });
  WZ.hilfe($("#hilfe-knopf"), $("#hilfe"));
  initErkunden();
  initUeben();
})();
