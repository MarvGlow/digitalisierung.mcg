/* Werkzeug 5: Daten und Modell – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$, Q = DM.Q;
  const rng = WZ.zufall(Date.now() % 2147483647);
  const minus = (t) => t.replace("-", "−");
  const f2 = (x) => minus(WZ.fmt(x, 2));
  const gl = (x) => (Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? " = " : " ≈ ");
  // Bruch als zweizeilige Darstellung
  const bruch = (q) => (q.n === 1 ? minus(String(q.z)) : (q.z < 0 ? "−" : "") + `<span class="bruch"><span>${Math.abs(q.z)}</span><span>${q.n}</span></span>`);
  const qMitDez = (q) => (q.n === 1 ? minus(String(q.z)) : bruch(q) + gl(Q.wert(q)) + f2(Q.wert(q)));

  /* ================= Erkunden ================= */
  const st = { m: null, vert: [], reihe: null, band: false, eigen: [["-2", "1/2"], ["1", "1/3"], ["5", "1/6"]], gueltig: true };

  function lade(id) {
    st.m = DM.modell(id);
    $("#bedeutung").textContent = st.m.text;
    $("#editor-feld").hidden = id !== "eigen";
    if (id === "eigen") { zeigeEditor(); leseEditor(); }
    else { st.vert = st.m.vert; st.gueltig = true; }
    st.reihe = DM.neueReihe(st.vert);
    zeige();
  }

  /* ----- eigenes Spiel ----- */
  function zeigeEditor() {
    $("#editor").innerHTML = '<span class="kopf-zelle">Gewinn xᵢ in €</span><span class="kopf-zelle">P(X = xᵢ)</span><span></span>' +
      st.eigen.map(([x, p], i) => `<input data-i="${i}" data-f="0" value="${x}" inputmode="decimal" aria-label="Gewinn in Zeile ${i + 1}">` +
        `<input data-i="${i}" data-f="1" value="${p}" inputmode="decimal" aria-label="Wahrscheinlichkeit in Zeile ${i + 1}">` +
        `<button data-weg="${i}" aria-label="Zeile ${i + 1} entfernen"${st.eigen.length <= 2 ? " disabled" : ""}>×</button>`).join("");
    $("#zeile-neu").disabled = st.eigen.length >= 6;
  }
  function leseEditor() {
    const vert = []; let ok = true;
    $$("#editor input").forEach((inp) => {
      const q = Q.lies(inp.value), i = +inp.dataset.i, f = +inp.dataset.f;
      const falsch = !q || (f === 1 && (q.z < 0 || Q.wert(q) > 1));
      inp.classList.toggle("falsch", falsch);
      if (falsch) ok = false;
      vert[i] = vert[i] || {}; vert[i][f ? "p" : "x"] = q;
    });
    const status = $("#editor-status");
    if (!ok) { status.className = "editor-status falsch"; status.textContent = "Bitte gültige Zahlen eingeben, z. B. 2,5 oder 1/6."; st.gueltig = false; return; }
    const doppelt = new Set(vert.map((v) => Q.text(v.x))).size < vert.length;
    const summe = DM.summeP(vert);
    if (doppelt) { status.className = "editor-status falsch"; status.textContent = "Jeder Gewinn darf nur einmal vorkommen."; st.gueltig = false; return; }
    if (!Q.gleich(summe, Q(1))) { status.className = "editor-status falsch"; status.textContent = "Summe der Wahrscheinlichkeiten: " + Q.text(summe) + ". Sie muss 1 ergeben."; st.gueltig = false; return; }
    status.className = "editor-status ok"; status.textContent = "Summe der Wahrscheinlichkeiten: 1 ✓";
    st.vert = vert.slice().sort((a, b) => Q.wert(a.x) - Q.wert(b.x)); st.gueltig = true;
  }

  /* ----- Darstellung ----- */
  function zeigeTabelle() {
    const r = st.reihe, eng = st.vert.length > 7;
    let h = `<tr class="kopfzeile"><th>${st.m.groesse} xᵢ</th>${st.vert.map((v) => `<td>${minus(Q.text(v.x))}</td>`).join("")}</tr>`;
    h += `<tr class="modell"><th>P(X = xᵢ)</th>${st.vert.map((v) => `<td>${bruch(v.p)}</td>`).join("")}</tr>`;
    if (r.n) h += `<tr class="daten"><th>rel. Häufigkeit</th>${r.anz.map((a) => `<td>${WZ.fmtP(a / r.n)}</td>`).join("")}</tr>`;
    $("#vert").className = "vert" + (eng ? " eng" : "");
    $("#vert").innerHTML = h;
  }

  function zeigeBalken() {
    const svg = $("#balken"), r = st.reihe, xs = st.vert.map((v) => Q.wert(v.x));
    const L = 52, R = 620, O = 34, U = 218;
    const lo = Math.min(...xs), hi = Math.max(...xs), span = hi - lo || 1;
    const X = (x) => L + 26 + ((x - lo) / span) * (R - L - 52);
    const luecke = xs.length > 1 ? Math.min(...xs.slice(1).map((x, i) => X(x) - X(xs[i]))) : 200;
    const b = Math.max(6, Math.min(34, luecke * 0.36));
    const hs = r.n ? r.anz.map((a) => a / r.n) : [];
    const yMax = [0.2, 0.25, 0.4, 0.5, 0.6, 0.8, 1].find((y) => y >= Math.max(...st.vert.map((v) => Q.wert(v.p)), ...hs) - 1e-12);
    const Y = (p) => U - (p / yMax) * (U - O);
    let h = "";
    const schritt = { 0.2: 0.05, 0.25: 0.05, 0.4: 0.1, 0.5: 0.1, 0.6: 0.1, 0.8: 0.2, 1: 0.2 }[yMax];
    for (let k = 0; k <= Math.round(yMax / schritt); k++) { const p = Math.round(schritt * k * 100) / 100; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(p)}" y2="${Y(p)}"/><text x="${L - 8}" y="${Y(p)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(p)}</text>`; }
    const mu = Q.wert(DM.mu(st.vert)), sig = DM.sigma(st.vert);
    if (st.band) {
      const xa = Math.max(L, X(mu - sig)), xb = Math.min(R, X(mu + sig));
      h += `<rect class="band" x="${xa}" y="${O}" width="${xb - xa}" height="${U - O}"/><line class="bandrand" x1="${xa}" x2="${xa}" y1="${O}" y2="${U}"/><line class="bandrand" x1="${xb}" x2="${xb}" y1="${O}" y2="${U}"/>`;
    }
    st.vert.forEach((v, i) => {
      const x = X(Q.wert(v.x)), p = Q.wert(v.p);
      const xm = r.n ? x - b : x - b / 2;
      h += `<rect class="modell" x="${xm}" y="${Y(p)}" width="${b}" height="${U - Y(p)}"/>`;
      if (r.n) h += `<rect class="daten" x="${x}" y="${Y(hs[i])}" width="${b}" height="${U - Y(hs[i])}"/>`;
      h += `<text x="${x}" y="${U + 20}" text-anchor="middle">${minus(Q.text(v.x))}</text>`;
    });
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/>`;
    h += `<line class="mu" x1="${X(mu)}" x2="${X(mu)}" y1="${O - 4}" y2="${U}"/>`;
    const anker = X(mu) > R - 80 ? "end" : X(mu) < L + 80 ? "start" : "middle";
    h += `<text class="mu-text" x="${X(mu)}" y="${O - 12}" text-anchor="${anker}">μ = ${f2(mu)}</text>`;
    svg.innerHTML = h;
    svg.setAttribute("aria-label", "Säulendiagramm der Verteilung. " + st.vert.map((v, i) => "x = " + Q.text(v.x) + ": P = " + Q.text(v.p) + (r.n ? ", relative Häufigkeit " + WZ.fmtP(hs[i]) : "")).join("; ") + ". Erwartungswert " + f2(mu));
  }

  function zeigeVerlauf() {
    const svg = $("#verlauf"), r = st.reihe, xs = st.vert.map((v) => Q.wert(v.x));
    const L = 52, R = 620, O = 26, U = 182;
    const muW = Q.wert(DM.mu(st.vert)), sg = DM.sigma(st.vert) || 1;
    // Ausschnitt μ ± σ mit runden Teilstrichen
    const roh = (2 * sg) / 4, pz = Math.pow(10, Math.floor(Math.log10(roh)));
    const schritt = [1, 2, 2.5, 5, 10].map((f) => f * pz).find((t) => t >= roh);
    const lo = Math.floor((muW - sg) / schritt) * schritt, hi = Math.ceil((muW + sg) / schritt) * schritt;
    const nMax = [10, 50, 100, 500, 1000, 5000, 10000].find((m) => m >= Math.max(10, r.n));
    const X = (n) => L + (n / nMax) * (R - L), Y = (x) => U - ((Math.min(hi, Math.max(lo, x)) - lo) / (hi - lo || 1)) * (U - O);
    let h = "";
    for (let x = lo; x <= hi + 1e-9; x += schritt) { const xx = Math.round(x * 1e6) / 1e6 || 0; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(xx)}" y2="${Y(xx)}"/><text x="${L - 8}" y="${Y(xx)}" text-anchor="end" dominant-baseline="central">${minus(WZ.fmt(xx, 2))}</text>`; }
    for (let k = 0; k <= 5; k++) { const n = (nMax / 5) * k; h += `<text x="${X(n)}" y="${U + 18}" text-anchor="middle">${WZ.fmtAnzahl(n)}</text>`; }
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/><line class="achse" x1="${L}" x2="${L}" y1="${O}" y2="${U}"/>`;
    const mu = Q.wert(DM.mu(st.vert));
    h += `<line class="mu-gestrichelt" x1="${L}" x2="${R}" y1="${Y(mu)}" y2="${Y(mu)}"/>`;
    h += `<text class="titel" x="${L}" y="${O - 10}">Mittelwert x̄ der simulierten Werte (orange) und Erwartungswert μ (gestrichelt)</text>`;
    h += `<text class="titel" x="${R}" y="${U + 40}" text-anchor="end">Anzahl n der Spiele</text>`;
    if (r.verlauf.length) h += `<polyline class="linie" points="${r.verlauf.map(([n, m]) => X(n).toFixed(1) + "," + Y(m).toFixed(1)).join(" ")}"/>`;
    svg.innerHTML = h;
    svg.setAttribute("aria-label", "Verlauf des Mittelwerts: n = " + r.n + (r.n ? ", x̄ = " + f2(DM.xquer(r)) : "") + ", μ = " + f2(mu));
  }

  const dez = (q) => (gl(Q.wert(q)).trim() === "=" ? "" : "≈ ") + f2(Q.wert(q));
  const exakt = (q) => (q.n === 1 || gl(Q.wert(q)).trim() === "=" && String(Q.wert(q)).length < 6 ? "" : `<div class="klein">exakt ${minus(Q.text(q))}</div>`);
  function zeigeKennzahlen() {
    const r = st.reihe, mu = DM.mu(st.vert), V = DM.V(st.vert), e = st.m.einheit ? " " + st.m.einheit : "";
    const sig = DM.sigma(st.vert);
    $("#kenn").innerHTML =
      `<div class="kenn-gruppe modell"><span class="pille modell" style="align-self:flex-start">Modell</span><div class="reihe">
        <div class="kachel"><div class="klein">Erwartungswert μ</div><div class="gross">${dez(mu)}${e}</div>${exakt(mu)}</div>
        <div class="kachel"><div class="klein">Varianz V(X)</div><div class="gross">${dez(V)}</div>${exakt(V)}</div>
        <div class="kachel"><div class="klein">Standardabw. σ</div><div class="gross">${gl(sig).trim() === "=" ? "" : "≈ "}${f2(sig)}${e}</div></div></div></div>` +
      `<div class="kenn-gruppe daten"><span class="pille daten" style="align-self:flex-start">Daten · n = ${WZ.fmtAnzahl(r.n)}</span><div class="reihe">
        <div class="kachel"><div class="klein">Mittelwert x̄</div><div class="gross">${r.n ? f2(DM.xquer(r)) + e : "–"}</div></div>
        <div class="kachel"><div class="klein">Standardabw. s</div><div class="gross">${r.n ? f2(DM.s(r)) + e : "–"}</div></div></div></div>`;
    const par = (q) => (q.z < 0 ? "(" + bruch(q) + ")" : bruch(q));
    $("#rechnung").innerHTML =
      "μ = " + st.vert.map((v) => par(v.x) + " · " + bruch(v.p)).join(" + ") + " = " + qMitDez(mu) + "<br>" +
      "V(X) = " + st.vert.map((v) => "(" + bruch(v.x) + " − " + par(mu) + ")² · " + bruch(v.p)).join(" + ") + " = " + qMitDez(V) + "<br>" +
      "σ = √V(X)" + gl(sig) + f2(sig);
  }

  function zeige() {
    const gueltig = st.gueltig && st.vert.length;
    $("#e-titel").textContent = st.m.titel + " · X = " + st.m.groesse;
    $$(".wurf-knoepfe button").forEach((b) => (b.disabled = !gueltig || st.reihe.n >= DM.MAX));
    $("#zuruecksetzen").disabled = !st.reihe.n;
    for (const id of ["#vert", "#balken", "#kenn", "#verlauf"]) $(id).style.opacity = gueltig ? "" : ".35";
    if (!gueltig) return;
    zeigeTabelle(); zeigeBalken(); zeigeKennzahlen(); zeigeVerlauf();
  }

  function initErkunden() {
    $("#modell-wahl").innerHTML = DM.modelle.map((m) => `<option value="${m.id}">${m.titel}</option>`).join("");
    $("#modell-wahl").addEventListener("change", (e) => lade(e.target.value));
    $$(".wurf-knoepfe button").forEach((b) => b.addEventListener("click", () => { DM.spiele(st.reihe, st.vert, +b.dataset.k, rng); zeige(); }));
    $("#zuruecksetzen").addEventListener("click", () => { st.reihe = DM.neueReihe(st.vert); zeige(); });
    $$("#anzeige button").forEach((b) => b.addEventListener("click", () => { st.band = !st.band; b.setAttribute("aria-pressed", String(st.band)); zeige(); }));
    $("#editor").addEventListener("input", (e) => {
      const inp = e.target.closest("input"); if (!inp) return;
      st.eigen[+inp.dataset.i][+inp.dataset.f] = inp.value;
      leseEditor(); st.reihe = DM.neueReihe(st.vert); zeige();
    });
    $("#editor").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-weg]"); if (!b) return;
      st.eigen.splice(+b.dataset.weg, 1); zeigeEditor(); leseEditor(); st.reihe = DM.neueReihe(st.vert); zeige();
    });
    $("#zeile-neu").addEventListener("click", () => { st.eigen.push(["", ""]); zeigeEditor(); leseEditor(); zeige(); const l = $$("#editor input"); l[l.length - 2].focus(); });
    lade("karteB");
    $("#modell-wahl").value = "karteB";
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = DM.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }
  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function zeichneBuehne(a, geloest) {
    const b = $("#u-buehne");
    if (a.vert) {
      $("#u-titel").textContent = "Wahrscheinlichkeitsverteilung";
      const kopf = a.typ === "streuung" ? "xᵢ" : "Gewinn xᵢ in €";
      b.innerHTML = `<table class="vert"><tr class="kopfzeile"><th>${kopf}</th>${a.vert.map((v) => `<td>${v.x ? minus(Q.text(v.x)) : geloest ? f2(a.loesung) : "g"}</td>`).join("")}</tr>` +
        `<tr class="modell"><th>P(X = xᵢ)</th>${a.vert.map((v) => `<td>${bruch(v.p)}</td>`).join("")}</tr></table>`;
      return;
    }
    $("#u-titel").textContent = a.typ === "deuten" ? "Frage" : "Situation";
    b.innerHTML = `<p class="zitat">${a.typ === "deuten" ? a.frage : a.text}</p>`;
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-text").textContent = a.typ === "verteilung" ? "" : a.text; $("#u-text").hidden = !a.text || a.typ === "verteilung";
    $("#u-frage").textContent = a.typ === "deuten" ? "Welche Antwort ist richtig?" : a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    const wahl = $("#u-wahl"); wahl.hidden = a.art !== "auswahl";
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
  const meldung = (art, kopf, text) => { $("#u-meldung").innerHTML = `<div class="meldung ${art}" role="status">${art === "ok" ? ICON_OK : art === "falsch" ? ICON_NEIN : ICON_TIPP}<div><strong>${kopf}</strong> ${text}</div></div>`; };

  function abschliessen(a, status) {
    ue.fertig = true; ue.status[ue.i] = status;
    $("#u-eingabe").disabled = true; $("#u-tipp").disabled = true;
    if (a.art === "auswahl") $$("#u-wahl button").forEach((bt, k) => { bt.disabled = true; if (a.optionen[k].id === a.ziel) bt.classList.add("richtig"); });
    $("#u-weg").innerHTML = "<b>Lösung:</b> " + a.weg; $("#u-weg").hidden = false;
    zeichneBuehne(a, true);
    fortschritt($("#u-fortschritt"));
    $("#u-pruefen").textContent = ue.i + 1 < ue.aufgaben.length ? "Weiter" : "Ergebnis";
  }

  function pruefen() {
    const a = ue.aufgaben[ue.i];
    if (ue.fertig) { if (ue.i + 1 < ue.aufgaben.length) { ue.i++; zeigeAufgabe(); } else zeigeEnde(); return; }
    const r = DM.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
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
