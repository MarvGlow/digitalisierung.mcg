/* Werkzeug 8: n, p oder k gesucht – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const kp = NK.kp, pr = NK.pr;
  const hoch = (t) => String(t).replace(/\^\(1\/(\d+)\)/g, "<sup>1/$1</sup>").replace(/\^(\d+)/g, "<sup>$1</sup>");
  const pz = (p) => (Math.abs(p - 1 / 6) < 1e-9 ? "1/6" : kp(p));

  /* ================= Erkunden ================= */
  const st = { modus: "n", n: { p: 0.05, S: 0.99 }, p: { n: 20, S: 0.95, art: "kein" }, k: { n: 20, p: 1 / 6, art: "rechts", a: 0.1, b: 0.95 } };
  const TEXTE = {
    n: "Wie lang muss die Kette mindestens sein, damit mit einer Sicherheit S mindestens ein Treffer dabei ist? (Beispiel: Bakterien vom Typ X)",
    p: "Wie groß darf bzw. muss p sein, damit eine Bedingung mit vorgegebener Sicherheit S erfüllt ist? (Beispiel: Flaschen ohne Fehler)",
    k: "Ab welcher Trefferzahl k ist ein Ergebnis durch Zufall unwahrscheinlich, bzw. wie viele Plätze reichen? (Beispiel: Sam und die Sechsen)"
  };

  function feld(id, label, wert, hinweis) {
    return `<div class="feld"><div class="feld-kopf"><label for="${id}">${label}</label><input class="wert" id="${id}" value="${wert}" inputmode="decimal"></div>${hinweis ? `<p class="bedeutung">${hinweis}</p>` : ""}</div>`;
  }
  function auswahl(id, label, optionen, wert) {
    return `<div class="feld"><label for="${id}">${label}</label><select id="${id}" class="auswahl">${optionen.map(([v, t]) => `<option value="${v}"${v === wert ? " selected" : ""}>${t}</option>`).join("")}</select></div>`;
  }

  function baueFelder() {
    const m = st.modus, f = $("#felder");
    $("#situation").textContent = TEXTE[m];
    if (m === "n") f.innerHTML = feld("f-p", "Trefferwahrscheinlichkeit p", pz(st.n.p)) + feld("f-S", "Sicherheit S", kp(st.n.S), "„mit mindestens S Wahrscheinlichkeit mindestens ein Treffer“");
    if (m === "p") f.innerHTML = auswahl("f-art", "Bedingung", [["kein", "kein Treffer (z. B. kein Fehler)"], ["ein", "mindestens ein Treffer"]], st.p.art) + feld("f-n", "Länge n", st.p.n) + feld("f-S", "Sicherheit S", kp(st.p.S));
    if (m === "k") f.innerHTML = auswahl("f-art", "Bedingung", [["rechts", "P(X ≥ k) < α (Zufall unwahrscheinlich)"], ["links", "P(X ≤ k) ≥ β (Plätze reichen)"]], st.k.art) +
      feld("f-n", "Länge n", st.k.n) + feld("f-p", "Trefferwahrscheinlichkeit p", pz(st.k.p)) + (st.k.art === "rechts" ? feld("f-a", "α", kp(st.k.a)) : feld("f-b", "β", kp(st.k.b)));
    $$("#felder input").forEach((inp) => {
      const go = () => lies(inp);
      inp.addEventListener("change", go); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    });
    $$("#felder select").forEach((s) => s.addEventListener("change", () => { st[st.modus].art = s.value; baueFelder(); zeige(); }));
  }

  function lies(inp) {
    const x = WZ.lies(inp.value), z = st[st.modus], name = inp.id.slice(2);
    const ok = isFinite(x) && (name === "n" ? Number.isInteger(x) && x >= 1 && x <= (st.modus === "k" ? 500 : 1000) : x > 0 && x < 1);
    if (ok) { z[name] = x; inp.classList.remove("falsch"); zeige(); }
    inp.style.borderColor = ok ? "" : "var(--koralle)";
    if (ok) inp.value = name === "n" ? x : name === "p" ? pz(x) : kp(x);
  }

  function zeichneAchsen(L, R, O, U, yTicks) {
    return yTicks.map((q) => `<line class="gitter" x1="${L}" x2="${R}" y1="${U - q * (U - O)}" y2="${U - q * (U - O)}"/><text x="${L - 6}" y="${U - q * (U - O)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(q)}</text>`).join("") +
      `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/>`;
  }
  const TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];

  function zeigeN() {
    const { p, S } = st.n, q = 1 - p, g = NK.nGrenze(p, S), n = NK.nMin(p, S);
    $("#e-titel").textContent = "n gesucht: p = " + pz(p) + ", S = " + kp(S);
    $("#rechenweg").innerHTML =
      `<div>P(X ≥ 1) = 1 − P(X = 0) = 1 − ${kp(q)}ⁿ ≥ ${kp(S)}</div>` +
      `<div>⇔ ${kp(q)}ⁿ ≤ ${kp(1 - S)}</div>` +
      `<div>⇔ n · ln(${kp(q)}) ≤ ln(${kp(1 - S)}) &nbsp;⇔&nbsp; n ≥ ln(${kp(1 - S)}) / ln(${kp(q)}) ≈ ${WZ.fmt(g, 2)}</div>` +
      `<div class="klein">Das Zeichen dreht sich um, weil ln(${kp(q)}) ≈ ${WZ.fmt(Math.log(q), 4).replace("-", "−")} negativ ist.</div>` +
      `<div class="ergebnis-zeile">Kleinstes n: ${n}</div>`;
    // Diagramm: P(X ≥ 1) für n = 1 … nMax
    const nMax = Math.max(10, Math.ceil(n * 1.6)), L = 52, R = 624, O = 40, U = 250, w = (R - L) / nMax;
    let h = zeichneAchsen(L, R, O, U, TICKS);
    for (let m = 1; m <= nMax; m++) {
      const P = 1 - Math.pow(q, m), x = L + (m - 0.5) * w, bw = Math.max(1, w * 0.8);
      h += `<rect class="saeule${m === n ? " an" : P >= S - 1e-12 ? " ok" : ""}" x="${x - bw / 2}" y="${U - P * (U - O)}" width="${bw}" height="${P * (U - O)}"/>`;
    }
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((t) => nMax / t <= 12);
    for (let m = step; m <= nMax; m += step) h += `<text x="${L + (m - 0.5) * w}" y="${U + 20}" text-anchor="middle">${m}</text>`;
    h += `<line class="schwelle" x1="${L}" x2="${R}" y1="${U - S * (U - O)}" y2="${U - S * (U - O)}"/><text class="schwelle-text" x="${R - 6}" y="${U - S * (U - O) + 20}" text-anchor="end">S = ${kp(S)}</text>`;
    h += `<text class="titel" x="${L}" y="${O - 22}">P(X ≥ 1) = 1 − ${kp(q)}ⁿ</text><text class="titel" x="${R}" y="${U + 42}" text-anchor="end">n</text>`;
    $("#diagramm").setAttribute("viewBox", "0 0 640 300"); $("#diagramm").innerHTML = h;
    $("#diagramm").setAttribute("aria-label", "Säulendiagramm von P(X ≥ 1) in Abhängigkeit von n; die Schwelle S = " + kp(S) + " wird ab n = " + n + " erreicht.");
    const ns = [n - 2, n - 1, n, n + 1].filter((m) => m >= 1);
    $("#probe").innerHTML = `<table class="probe" aria-label="Systematisches Probieren"><tr><th>n</th>${ns.map((m) => `<td>${m}</td>`).join("")}</tr>` +
      `<tr><th>1 − ${kp(q)}ⁿ</th>${ns.map((m) => { const P = 1 - Math.pow(q, m), ja = P >= S - 1e-12; return `<td class="${ja ? "ja" : "nein"}${m === n ? " treffer" : ""}">${WZ.fmt(P, 4)} ${ja ? "≥" : "<"} ${kp(S)}</td>`; }).join("")}</tr></table>`;
  }

  function zeigeP() {
    const { n, S, art } = st.p, kein = art === "kein", ps = kein ? NK.pMaxKein(n, S) : NK.pMinEin(n, S);
    $("#e-titel").textContent = "p gesucht: n = " + n + ", S = " + kp(S);
    $("#rechenweg").innerHTML = kein
      ? `<div>P(X = 0) = (1 − p)<sup>${n}</sup> ≥ ${kp(S)}</div><div>⇔ 1 − p ≥ ${kp(S)}<sup>1/${n}</sup> ≈ ${WZ.fmt(Math.pow(S, 1 / n), 5)}</div><div class="ergebnis-zeile">⇔ p ≤ ${WZ.fmtP(ps)} (≈ ${WZ.fmtProzent(ps, 2)})</div>`
      : `<div>P(X ≥ 1) = 1 − (1 − p)<sup>${n}</sup> ≥ ${kp(S)}</div><div>⇔ (1 − p)<sup>${n}</sup> ≤ ${kp(1 - S)}</div><div>⇔ 1 − p ≤ ${kp(1 - S)}<sup>1/${n}</sup> ≈ ${WZ.fmt(Math.pow(1 - S, 1 / n), 5)}</div><div class="ergebnis-zeile">⇔ p ≥ ${WZ.fmtP(ps)} (≈ ${WZ.fmtProzent(ps, 2)})</div>`;
    // runder Ausschnitt für p und P
    const roh = Math.min(1, kein ? 3 * ps : 2.2 * ps), e10 = Math.pow(10, Math.floor(Math.log10(roh)));
    const xStep = [0.2, 0.25, 0.5, 1, 2].map((f) => f * e10).find((t) => roh / t <= 5) || e10, pMax = Math.min(1, Math.ceil(roh / xStep - 1e-9) * xStep);
    const f = (p) => (kein ? Math.pow(1 - p, n) : 1 - Math.pow(1 - p, n));
    const fMin = Math.min(f(0), f(pMax), S), yLo = Math.max(0, Math.floor((fMin - 0.05) * 10) / 10), yStep = (1 - yLo) <= 0.5 ? 0.1 : 0.2;
    const L = 52, R = 606, O = 26, U = 250;
    const X = (p) => L + (p / pMax) * (R - L), Y = (P) => U - ((Math.max(yLo, P) - yLo) / (1 - yLo)) * (U - O);
    let h = "";
    for (let y = yLo; y <= 1 + 1e-9; y += yStep) { const yy = Math.round(y * 100) / 100; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(yy)}" y2="${Y(yy)}"/><text x="${L - 6}" y="${Y(yy)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(yy)}</text>`; }
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/>`;
    h += kein ? `<rect class="bereich" x="${L}" y="${O}" width="${X(ps) - L}" height="${U - O}"/>` : `<rect class="bereich" x="${X(ps)}" y="${O}" width="${R - X(ps)}" height="${U - O}"/>`;
    const pts = []; for (let i = 0; i <= 200; i++) { const p = (pMax * i) / 200; pts.push(X(p).toFixed(1) + "," + Y(f(p)).toFixed(1)); }
    h += `<polyline class="kurve" points="${pts.join(" ")}"/>`;
    h += `<line class="schwelle" x1="${L}" x2="${R}" y1="${Y(S)}" y2="${Y(S)}"/><text class="schwelle-text" x="${R - 6}" y="${Y(S) - 8}" text-anchor="end">S = ${kp(S)}</text>`;
    h += `<line class="marke" x1="${X(ps)}" x2="${X(ps)}" y1="${O}" y2="${U}"/><text class="marke-text" x="${X(ps) + 6}" y="${U - 10}">p = ${WZ.fmtP(ps)}</text>`;
    for (let p = 0; p <= pMax + 1e-12; p += xStep) { const pp = Number(p.toPrecision(6)); h += `<text x="${X(pp)}" y="${U + 20}" text-anchor="middle">${WZ.fmtP(pp)}</text>`; }
    h += `<text class="titel" x="${L}" y="${O - 10}">${kein ? "P(X = 0) = (1 − p)" : "P(X ≥ 1) = 1 − (1 − p)"}<tspan dy="-6" font-size="11">${n}</tspan></text><text class="titel" x="${R}" y="${U + 42}" text-anchor="end">p</text>`;
    $("#diagramm").setAttribute("viewBox", "0 0 640 300"); $("#diagramm").innerHTML = h;
    $("#diagramm").setAttribute("aria-label", "Kurve der Wahrscheinlichkeit in Abhängigkeit von p; die Bedingung gilt für p " + (kein ? "≤ " : "≥ ") + WZ.fmtP(ps) + ".");
    // Probe mit Werten knapp unter und knapp über der Grenze (zwei gültige Ziffern)
    const e = Math.pow(10, Math.floor(Math.log10(ps)) - 1), lo = Math.floor(ps / e) * e, hi = Math.ceil(ps / e) * e;
    const proben = (kein ? [lo / 2, lo, hi] : [lo, hi, Math.min(0.99, hi * 1.5)]).map((p) => Number(p.toPrecision(2)));
    $("#probe").innerHTML = `<table class="probe" aria-label="Probe"><tr><th>p</th>${proben.map((p) => `<td>${WZ.fmtP(p)}</td>`).join("")}</tr>` +
      `<tr><th>${kein ? "P(X = 0)" : "P(X ≥ 1)"}</th>${proben.map((p) => { const P = f(p), ja = P >= S - 1e-12; return `<td class="${ja ? "ja" : "nein"}">${WZ.fmt(P, 4)} ${ja ? "≥" : "<"} ${kp(S)}</td>`; }).join("")}</tr></table>`;
  }

  function zeigeK() {
    const { n, p, art, a, b } = st.k, rechts = art === "rechts";
    const k = rechts ? NK.kRechts(n, p, a) : NK.kLinks(n, p, b);
    $("#e-titel").textContent = "k gesucht: n = " + n + ", p = " + pz(p);
    const wert = (j) => (rechts ? NK.mindestens(n, p, j) : NK.F(n, p, j));
    $("#rechenweg").innerHTML = rechts
      ? `<div>Gesucht: kleinstes k mit P(X ≥ k) = 1 − F(k − 1) &lt; ${kp(a)}</div><div>μ = n · p = ${WZ.fmt(n * p, 2)}: Probieren ab k ≈ μ aufwärts.</div>` +
        (k <= n ? `<div class="ergebnis-zeile">k = ${k}, denn P(X ≥ ${k - 1}) ≈ ${WZ.fmtP(wert(k - 1))} und P(X ≥ ${k}) ≈ ${WZ.fmtP(wert(k))}</div>` : `<div class="ergebnis-zeile">Selbst P(X ≥ ${n}) ist nicht kleiner als ${kp(a)}.</div>`)
      : `<div>Gesucht: kleinstes k mit P(X ≤ k) = F(k) ≥ ${kp(b)}</div><div>μ = n · p = ${WZ.fmt(n * p, 2)}: Probieren ab k ≈ μ aufwärts.</div>` +
        `<div class="ergebnis-zeile">k = ${k}, denn F(${k - 1}) ≈ ${WZ.fmtP(wert(k - 1))} und F(${k}) ≈ ${WZ.fmtP(wert(k))}</div>`;
    // Histogramm mit markiertem Bereich
    const m = n * p, s = Math.sqrt(n * p * (1 - p)), a0 = n <= 30 ? 0 : Math.max(0, Math.floor(m - 5 * s)), b0 = n <= 30 ? n : Math.min(n, Math.ceil(m + 5 * s));
    const vals = Array.from({ length: n + 1 }, (_, j) => NK.B(n, p, j)), max = Math.max(...vals);
    const yMax = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((y) => y >= max), L = 52, R = 624, O = 26, U = 250, w = (R - L) / (b0 - a0 + 1);
    const yStep = { 0.05: 0.01, 0.1: 0.02, 0.15: 0.05, 0.2: 0.05, 0.25: 0.05, 0.3: 0.1, 0.4: 0.1, 0.5: 0.1, 0.6: 0.1, 0.8: 0.2, 1: 0.2 }[yMax];
    let h = "";
    for (let y = 0; y <= yMax + 1e-9; y += yStep) { const yy = Math.round(y * 100) / 100, f = yy / yMax; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${U - f * (U - O)}" y2="${U - f * (U - O)}"/><text x="${L - 6}" y="${U - f * (U - O)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(yy)}</text>`; }
    for (let j = a0; j <= b0; j++) {
      const x = L + (j - a0 + 0.5) * w, hh = (vals[j] / yMax) * (U - O), an = rechts ? j >= k : j <= k;
      h += `<rect class="saeule${an ? " an" : ""}" x="${x - w * 0.42}" y="${U - hh}" width="${w * 0.84}" height="${hh}"/>`;
    }
    const step = [1, 2, 5, 10, 20, 25, 50].find((t) => (b0 - a0 + 1) / t <= 14);
    for (let j = Math.ceil(a0 / step) * step; j <= b0; j += step) h += `<text x="${L + (j - a0 + 0.5) * w}" y="${U + 20}" text-anchor="middle">${j}</text>`;
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/><text class="titel" x="${L}" y="${O - 10}">P(X = j), rot: ${rechts ? "X ≥ " + k : "X ≤ " + k}</text><text class="titel" x="${R}" y="${U + 42}" text-anchor="end">j</text>`;
    $("#diagramm").setAttribute("viewBox", "0 0 640 300"); $("#diagramm").innerHTML = h;
    $("#diagramm").setAttribute("aria-label", "Histogramm der Binomialverteilung mit n = " + n + " und p = " + pz(p) + "; markiert ist " + (rechts ? "X ≥ " : "X ≤ ") + k + ".");
    const ks = [k - 3, k - 2, k - 1, k, k + 1].filter((j) => j >= 0 && j <= n);
    $("#probe").innerHTML = `<table class="probe" aria-label="Systematisches Probieren"><tr><th>k</th>${ks.map((j) => `<td>${j}</td>`).join("")}</tr>` +
      `<tr><th>${rechts ? "P(X ≥ k)" : "F(k)"}</th>${ks.map((j) => { const P = wert(j), ja = rechts ? P < a : P >= b - 1e-12; return `<td class="${ja ? "ja" : "nein"}${j === k ? " treffer" : ""}">${WZ.fmtP(P)}</td>`; }).join("")}</tr></table>`;
  }

  function zeige() { ({ n: zeigeN, p: zeigeP, k: zeigeK })[st.modus](); }

  function initErkunden() {
    WZ.umschalter($("#gesucht"), (wert) => { st.modus = wert; baueFelder(); zeige(); });
    baueFelder(); zeige();
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = NK.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }
  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function zeichneBuehne(a, geloest) {
    const titel = { n: "n gesucht", p: "p gesucht", k: "k gesucht", ansatz: "Ansatz finden", deuten: "Frage" }[a.typ];
    $("#u-titel").textContent = titel;
    let h = `<p class="zitat">${a.typ === "deuten" ? a.frage : a.text}</p>`;
    if (geloest && a.typ === "k") {
      const ks = [a.loesung - 2, a.loesung - 1, a.loesung, a.loesung + 1].filter((j) => j >= 0 && j <= a.n);
      const w = (j) => (a.kArt === "rechts" ? NK.mindestens(a.n, a.p, j) : NK.F(a.n, a.p, j));
      h += `<table class="probe" style="margin-top:12px"><tr><th>k</th>${ks.map((j) => `<td>${j}</td>`).join("")}</tr><tr><th>${a.kArt === "rechts" ? "P(X ≥ k)" : "F(k)"}</th>${ks.map((j) => { const P = w(j), ja = a.kArt === "rechts" ? P < a.a : P >= a.b; return `<td class="${ja ? "ja" : "nein"}${j === a.loesung ? " treffer" : ""}">${WZ.fmtP(P)}</td>`; }).join("")}</tr></table>`;
    }
    if (geloest && a.typ === "n") {
      const ns = [a.loesung - 1, a.loesung].filter((m) => m >= 1);
      h += `<table class="probe" style="margin-top:12px"><tr><th>n</th>${ns.map((m) => `<td>${m}</td>`).join("")}</tr><tr><th>P(X ≥ 1)</th>${ns.map((m) => { const P = 1 - Math.pow(1 - a.p, m), ja = P >= a.S - 1e-12; return `<td class="${ja ? "ja" : "nein"}">${WZ.fmt(P, 4)}</td>`; }).join("")}</tr></table>`;
    }
    $("#u-buehne").innerHTML = h;
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-frage").textContent = a.typ === "deuten" ? "Welche Antwort ist richtig?" : a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    $("#u-eingabe").placeholder = a.ganz ? "z. B. 90" : "z. B. 0,00256";
    const wahl = $("#u-wahl"); wahl.hidden = a.art !== "auswahl";
    if (a.art === "auswahl") {
      wahl.innerHTML = a.optionen.map((o, k) => `<button data-k="${k}" aria-pressed="false">${hoch(o.text)}</button>`).join("");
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
    const r = NK.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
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
