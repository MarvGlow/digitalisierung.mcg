/* Werkzeug 7: Histogramm-Werkstatt – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const P = (p) => HW.kommaP(p);
  const f2 = (x) => WZ.fmt(x, 2);
  // Anzeige von Wahrscheinlichkeiten; extreme Werte als Schranke
  const fp = (x) => (x > 0 && x < 0.0001 ? "< 0,0001" : x < 1 && x > 0.9999 ? "> 0,9999" : x > 0 && x < 0.001 ? WZ.fmt(x, Math.min(12, 2 - Math.floor(Math.log10(x)))) : WZ.fmtP(x));
  const ungefaehr = (x) => (/^[<>]/.test(fp(x)) ? fp(x) : (Math.abs(WZ.lies(fp(x)) - x) < 1e-12 ? "= " : "≈ ") + fp(x));

  /* ================= Histogramm zeichnen ================= */
  // o: { n, p, modus: "B"|"F", markiert: Set, stellen: [], mu, band, geist: {n,p}|null, klein, bereich: [a,b], yMax }
  function zeichne(svg, o) {
    const W = 640, H = o.klein ? 220 : 320, L = o.klein ? 34 : 56, R = W - 16, O = o.klein ? 12 : 34, U = H - (o.klein ? 30 : 48);
    let [a, b] = o.bereich || HW.bereich(o.n, o.p);
    if (o.geist) { const g = HW.bereich(o.geist.n, o.geist.p); a = Math.min(a, g[0]); b = Math.max(b, g[1]); }
    // Werte für alle k im Bereich; außerhalb von 0 … n ist P = 0 bzw. F = 1
    const werte = (n, p) => Array.from({ length: Math.max(n, b) + 1 }, (_, k) => (o.modus === "F" ? HW.F(n, p, k) : HW.B(n, p, k)));
    const v = werte(o.n, o.p), vg = o.geist ? werte(o.geist.n, o.geist.p) : [];
    let max = o.yMax || Math.max(...v.slice(a, b + 1), ...vg.slice(a, b + 1));
    const yMax = o.modus === "F" ? 1 : [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((y) => y >= max - 1e-12) || 1;
    const schritt = { 0.05: 0.01, 0.1: 0.02, 0.15: 0.05, 0.2: 0.05, 0.25: 0.05, 0.3: 0.1, 0.4: 0.1, 0.5: 0.1, 0.6: 0.1, 0.8: 0.2, 1: 0.2 }[yMax];
    const w = (R - L) / (b - a + 1), X = (k) => L + (k - a + 0.5) * w, Y = (q) => U - (q / yMax) * (U - O);
    let h = "";
    for (let q = 0; q <= yMax + 1e-9; q += schritt) { const qq = Math.round(q * 100) / 100; h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(qq)}" y2="${Y(qq)}"/><text x="${L - 6}" y="${Y(qq)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(qq)}</text>`; }
    const mu = o.n * o.p, s = HW.sigma(o.n, o.p);
    if (o.band && s > 0 && o.modus !== "F") {
      const xa = Math.max(L, X(mu - s)), xb = Math.min(R, X(mu + s));
      h += `<rect class="band" x="${xa}" y="${O}" width="${Math.max(0, xb - xa)}" height="${U - O}"/><line class="bandrand" x1="${xa}" x2="${xa}" y1="${O}" y2="${U}"/><line class="bandrand" x1="${xb}" x2="${xb}" y1="${O}" y2="${U}"/>`;
    }
    const bb = Math.max(1, w * (w > 8 ? 0.86 : 1) - (w > 8 ? 0 : 0.5));
    const stellen = new Set(o.stellen || []);
    for (let k = a; k <= b; k++) {
      const an = o.modus === "F" ? stellen.has(k) : o.markiert && o.markiert.has(k);
      const kl = "saeule" + (an ? " an" : o.modus === "F" && stellen.size ? " blass" : "");
      h += `<rect class="${kl}" x="${X(k) - bb / 2}" y="${Y(v[k])}" width="${bb}" height="${U - Y(v[k])}"/>`;
      if (o.geist) h += `<rect class="geist" x="${X(k) - bb / 2}" y="${Y(vg[k])}" width="${bb}" height="${U - Y(vg[k])}"/>`;
      if (!o.klein) h += `<rect class="treffer" data-k="${k}" x="${X(k) - w / 2}" y="${O}" width="${w}" height="${U - O + 26}"/>`;
    }
    const lab = Math.max(1, [1, 2, 5, 10, 20, 25, 50].find((t) => (b - a + 1) / t <= (o.klein ? 8 : 14)) || 50);
    for (let k = Math.ceil(a / lab) * lab; k <= b; k += lab) h += `<text x="${X(k)}" y="${U + 20}" text-anchor="middle">${k}</text>`;
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/>`;
    if (o.mu && o.modus !== "F") {
      h += `<line class="mu" x1="${X(mu)}" x2="${X(mu)}" y1="${O - 6}" y2="${U}"/>`;
      if (!o.klein) { const anker = X(mu) > R - 60 ? "end" : X(mu) < L + 60 ? "start" : "middle"; h += `<text class="mu-text" x="${X(mu)}" y="${O - 12}" text-anchor="${anker}">μ = ${f2(mu)}</text>`; }
    }
    if (!o.klein) h += `<text class="titel" x="${R}" y="${U + 42}" text-anchor="end">k</text><text class="titel" x="${L}" y="${O - 12 - (o.mu && o.modus !== "F" ? 0 : 0)}" text-anchor="start">${o.modus === "F" ? "F(k) = P(X ≤ k)" : ""}</text>`;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = h;
    svg.setAttribute("aria-label", (o.modus === "F" ? "Kumulierte Verteilung" : "Histogramm") + " der Binomialverteilung mit n = " + o.n + " und p = " + P(o.p) + ", dargestellt für k von " + a + " bis " + b + (o.mu ? ", μ = " + f2(mu) : ""));
  }

  /* ================= Erkunden ================= */
  const st = { n: 20, p: 0.5, art: "mindestens", k: 12, a: 8, b: 12, modus: "B", mu: true, band: false, geist: null };

  function ereignis() { return st.art === "zwischen" ? { art: "zwischen", a: Math.min(st.a, st.b), b: Math.max(st.a, st.b) } : { art: st.art, k: st.k }; }
  function begrenze() {
    st.k = Math.max(0, Math.min(st.n, st.k)); st.a = Math.max(0, Math.min(st.n, st.a)); st.b = Math.max(0, Math.min(st.n, st.b));
  }

  function zeige() {
    begrenze();
    const e = ereignis(), [ga, gb] = HW.grenzen(e, st.n), mark = new Set();
    for (let k = Math.max(0, ga); k <= Math.min(st.n, gb); k++) mark.add(k);
    const f = HW.formel(e, st.n), pr = HW.wahrsch(e, st.n, st.p);
    $("#e-titel").textContent = "n = " + st.n + ", p = " + P(st.p) + (st.geist ? " · gestrichelt: n = " + st.geist.n + ", p = " + P(st.geist.p) : "");
    zeichne($("#diagramm"), { n: st.n, p: st.p, modus: st.modus, markiert: mark, stellen: f.stellen.filter((k) => k >= 0), mu: st.mu, band: st.band, geist: st.geist });
    const mu = st.n * st.p, s = HW.sigma(st.n, st.p);
    $("#kenn").innerHTML =
      `<div class="kachel"><div class="klein">Erwartungswert μ</div><div class="gross">${f2(mu)}</div></div>` +
      `<div class="kachel"><div class="klein">Standardabweichung σ</div><div class="gross">${Math.abs(s * 100 - Math.round(s * 100)) < 1e-9 ? "" : "≈ "}${f2(s)}</div></div>` +
      `<div class="kachel ereignis"><div class="klein">P(${HW.bedeutung(e, st.n)})</div><div class="gross">${ungefaehr(pr)}</div></div>`;
    // Übersetzung mit eingesetzten Werten
    const einsetzen = f.text.replace(/^B\(\d+\) = /, "").replace(/F\((-?\d+)\)/g, (_, k) => fp(HW.F(st.n, st.p, +k)));
    const leer = ga > gb;
    $("#uebersetzung").innerHTML = `„${HW.wort(e)}“<span class="pfeil">→</span>${HW.bedeutung(e, st.n)}<span class="pfeil">→</span>${f.text}` +
      (leer ? "<br>Kein Wert von X gehört zu diesem Ereignis: P = 0." : /^F\(\d+\)$/.test(f.text) ? ` <b>${ungefaehr(pr)}</b>` : `<br>= ${einsetzen} <b>${ungefaehr(pr)}</b>`);
    // Regler und Felder angleichen
    $("#r-k").max = st.n; $("#r-k").value = st.k; $("#w-k").value = st.k; $("#w-a").value = Math.min(st.a, st.b); $("#w-b").value = Math.max(st.a, st.b);
    $("#festhalten").textContent = st.geist ? "Vergleich entfernen" : "Zum Vergleich festhalten";
  }

  function initErkunden() {
    $("#art").innerHTML = HW.ARTEN.map((a) => `<option value="${a.id}">${a.text}</option>`).join("");
    $("#art").value = st.art;
    const rn = $("#r-n"), wn = $("#w-n"), rp = $("#r-p"), wp = $("#w-p");
    const setzeN = (n) => { const alt = st.n; st.n = Math.max(1, Math.min(100, Math.round(n))); rn.value = st.n; wn.value = st.n;
      if (alt !== st.n) { const f = st.n / alt; st.k = Math.round(st.k * f); st.a = Math.round(st.a * f); st.b = Math.round(st.b * f); } zeige(); };
    const setzeP = (p) => { st.p = Math.max(0.01, Math.min(0.99, Math.round(p * 1000) / 1000)); rp.value = Math.round(st.p * 100); wp.value = P(st.p); zeige(); };
    rn.addEventListener("input", () => setzeN(+rn.value));
    rp.addEventListener("input", () => setzeP(+rp.value / 100));
    const feld = (inp, f, zurueck) => { const go = () => { const x = WZ.lies(inp.value); if (isFinite(x)) f(x); else inp.value = zurueck(); }; inp.addEventListener("change", go); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); };
    feld(wn, setzeN, () => st.n); feld(wp, setzeP, () => P(st.p));
    feld($("#w-k"), (x) => { st.k = Math.round(x); zeige(); }, () => st.k);
    feld($("#w-a"), (x) => { st.a = Math.round(x); zeige(); }, () => st.a);
    feld($("#w-b"), (x) => { st.b = Math.round(x); zeige(); }, () => st.b);
    $("#r-k").addEventListener("input", (e) => { st.k = +e.target.value; zeige(); });
    $("#art").addEventListener("change", (e) => { st.art = e.target.value; $("#feld-k").hidden = st.art === "zwischen"; $("#feld-ab").hidden = st.art !== "zwischen"; zeige(); });
    WZ.umschalter($("#ansicht"), (wert) => { st.modus = wert; zeige(); });
    $$("#anzeige button").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.wert; st[k] = !st[k]; b.setAttribute("aria-pressed", String(st[k])); zeige(); }));
    $("#festhalten").addEventListener("click", () => { st.geist = st.geist ? null : { n: st.n, p: st.p }; zeige(); });
    $("#diagramm").addEventListener("click", (e) => {
      const t = e.target.closest(".treffer"); if (!t) return;
      const k = +t.dataset.k;
      if (st.art === "zwischen") { if (Math.abs(k - st.a) <= Math.abs(k - st.b)) st.a = k; else st.b = k; } else st.k = k;
      zeige();
    });
    rn.value = st.n; wn.value = st.n; rp.value = Math.round(st.p * 100); wp.value = P(st.p);
    zeige();
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = HW.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }
  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function zeichneBuehne(a, geloest) {
    const b = $("#u-buehne");
    const svg = (cls = "diagramm") => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("class", cls); s.setAttribute("role", "img"); return s; };
    if (a.typ === "deuten") { $("#u-titel").textContent = "Frage"; b.innerHTML = `<p class="zitat">${a.frage}</p>`; return; }
    if (a.typ === "histo") {
      $("#u-titel").textContent = "Histogramme";
      b.innerHTML = '<div class="vier">' + a.optionen.map((o) => `<figure class="${geloest && o.id === a.ziel ? "richtig" : ""}"><figcaption>${o.text}${geloest ? " n = " + o.n + ", p = " + P(o.p) : ""}</figcaption><div data-o="${o.id}"></div></figure>`).join("") + "</div>";
      const yMax = Math.max(...a.optionen.map((o) => Math.max(...Array.from({ length: o.n + 1 }, (_, k) => HW.B(o.n, o.p, k)))));
      a.optionen.forEach((o) => { const s = svg(); b.querySelector(`[data-o="${o.id}"]`).appendChild(s); zeichne(s, { n: o.n, p: o.p, modus: "B", klein: true, bereich: [0, a.nMax], yMax, mu: geloest }); });
      return;
    }
    $("#u-titel").textContent = a.typ === "mu_sigma" ? "Binomialverteilung" : "Histogramm";
    b.innerHTML = a.typ === "mu_sigma" ? `<div class="kacheln-reihe"><div class="kachel"><div class="klein">Länge</div><div class="gross">n = ${a.n}</div></div><div class="kachel"><div class="klein">Trefferwahrscheinlichkeit</div><div class="gross">p = ${Math.abs(a.p - 1 / 6) < 1e-12 ? "1/6" : P(a.p)}</div></div></div>` : "";
    if (a.typ === "mu_sigma" && !geloest) return;
    const s = svg(); b.appendChild(s);
    const mark = new Set();
    if (a.e && geloest) { const [ga, gb] = HW.grenzen(a.e, a.n); for (let k = ga; k <= gb; k++) mark.add(k); }
    zeichne(s, { n: a.n, p: a.p, modus: "B", markiert: mark, mu: a.typ === "mu_sigma", band: a.typ === "mu_sigma" && a.groesse === "sigma" });
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-text").textContent = a.text; $("#u-text").hidden = !a.text;
    $("#u-frage").textContent = a.typ === "deuten" ? "Welche Antwort ist richtig?" : a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    const wahl = $("#u-wahl"); wahl.hidden = a.art !== "auswahl"; wahl.classList.toggle("kurz", a.typ === "histo" || a.typ === "formulierung");
    if (a.art === "auswahl") {
      wahl.innerHTML = a.optionen.map((o, k) => `<button data-k="${k}" aria-pressed="false">${o.text}</button>`).join("");
      $$("button", wahl).forEach((bt) => bt.addEventListener("click", () => {
        if (ue.fertig) return;
        ue.wahl = a.optionen[+bt.dataset.k].id;
        $$("button", wahl).forEach((x) => x.setAttribute("aria-pressed", String(x === bt)));
      }));
    }
    const ein = $("#u-eingabe"); ein.value = ""; ein.className = "antwort"; ein.disabled = false;
    ein.placeholder = a.typ === "mu_sigma" ? "z. B. 4,5" : "z. B. 0,185";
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
    const r = HW.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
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
