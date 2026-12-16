/* Werkzeug 3: Zufallsmaschine – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const FARBEN = ["#1B5E7A", "#E76F51", "#F4A261"];
  const rng = WZ.zufall(Date.now() % 2147483647);

  /* ================= Erkunden ================= */
  const st = { exp: ZM.exp("wuerfel"), reihen: [], aktiv: 0, ausgang: 5, modell: false };

  function startExperiment(id) {
    st.exp = ZM.exp(id);
    st.reihen = [ZM.neueReihe(st.exp)]; st.aktiv = 0;
    st.ausgang = id === "wuerfel" || id === "quader" ? 5 : 0;
    $("#bedeutung").textContent = st.exp.text;
    $("#modell-titel").textContent = st.exp.bekannt ? "Wahrscheinlichkeit" : "Wahrscheinlichkeit der Maschine";
    st.modell = false; $$("#modell button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wert === "aus")));
    zeige();
  }

  function zeigeLetzte() {
    const r = st.reihen[st.aktiv], box = $("#letzte");
    if (!r.n) { box.innerHTML = '<span class="leer">Noch keine Würfe.</span>'; return; }
    if (st.exp.id === "monate") {
      const w = r.letzte[r.letzte.length - 1];
      const zaehl = {}; w.extra.forEach((m) => (zaehl[m] = (zaehl[m] || 0) + 1));
      box.innerHTML = '<span class="monat" aria-label="Letzte Gruppe: Monate ' + w.extra.join(", ") + '">' +
        w.extra.map((m) => `<span class="${zaehl[m] > 1 ? "dop" : ""}">${m}</span>`).join("") + "</span>" +
        `<span style="font-size:16px;margin-left:8px">→ ${st.exp.ausgaenge[w.i].text}</span>`;
      return;
    }
    box.innerHTML = r.letzte.map((w, j) => `<span class="chip${j === r.letzte.length - 1 ? " neu" : ""}">${w.zeige}</span>`).join("");
    box.setAttribute("aria-label", "Letzte Ergebnisse: " + r.letzte.map((w) => w.zeige).join(", "));
  }

  function zeigeTabelle() {
    const e = st.exp, R = st.reihen, G = ZM.gesamt(R);
    const kopf = e.ausgaenge.map((a, i) => `<th><button data-i="${i}" aria-pressed="${i === st.ausgang}" aria-label="${a.text} im Diagramm zeigen">${a.kurz === "ja" || a.kurz === "nein" ? a.text : a.kurz}</button></th>`).join("");
    const zelle = (x, i) => `<td class="${i === st.ausgang ? "gewaehlt" : ""}">${x}</td>`;
    const relZeile = (r) => e.ausgaenge.map((_, i) => zelle(r.n ? WZ.fmtP(r.abs[i] / r.n) : "–", i)).join("");
    let rows = `<tr><th>absolute Häufigkeit</th>${G.abs.map((x, i) => zelle(WZ.fmtAnzahl(x), i)).join("")}</tr>`;
    if (R.length > 1) {
      R.forEach((r, k) => { rows += `<tr><th><span style="color:${FARBEN[k]}">●</span> relativ, Reihe ${k + 1}</th>${relZeile(r)}</tr>`; });
      rows += `<tr class="gesamt"><th>relativ, alle Reihen</th>${relZeile(G)}</tr>`;
    } else rows += `<tr class="gesamt"><th>relative Häufigkeit</th>${relZeile(G)}</tr>`;
    if (st.modell) rows += `<tr class="modell"><th>Wahrscheinlichkeit</th>${e.ausgaenge.map((a, i) => zelle(WZ.fmtP(Math.round(a.p * 1000) / 1000), i)).join("")}</tr>`;
    const kopfText = e.id === "quader" || e.id === "wuerfel" ? "Augenzahl" : "Ergebnis";
    $("#tabelle").innerHTML = `<thead><tr><th>${kopfText}</th>${kopf}</tr></thead><tbody>${rows}</tbody>`;
    $$("#tabelle thead button").forEach((b) => b.addEventListener("click", () => { st.ausgang = +b.dataset.i; zeige(); }));
  }

  function achsenMax(n) { return [10, 50, 100, 500, 1000, 5000, 10000].find((m) => m >= n) || 10000; }

  function zeigeVerlauf() {
    const svg = $("#verlauf"), e = st.exp, i = st.ausgang;
    const L = 60, R = 620, O = 30, U = 250;
    const nMax = achsenMax(Math.max(10, ...st.reihen.map((r) => r.n)));
    const X = (n) => L + (n / nMax) * (R - L), Y = (h) => U - h * (U - O);
    let h = "";
    for (let k = 0; k <= 5; k++) {
      const v = k / 5;
      h += `<line class="gitter" x1="${L}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(v)}</text>`;
    }
    for (let k = 0; k <= 5; k++) {
      const n = (nMax / 5) * k;
      h += `<text x="${X(n)}" y="${U + 20}" text-anchor="middle">${WZ.fmtAnzahl(n)}</text>`;
    }
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/><line class="achse" x1="${L}" x2="${L}" y1="${O}" y2="${U}"/>`;
    h += `<text class="titel" x="${R}" y="${U + 42}" text-anchor="end">Anzahl n der Versuche</text>`;
    h += `<text class="titel" x="${L}" y="${O - 12}">relative Häufigkeit von „${e.ausgaenge[i].text}“</text>`;
    if (st.modell) h += `<line class="modell" x1="${L}" x2="${R}" y1="${Y(e.ausgaenge[i].p)}" y2="${Y(e.ausgaenge[i].p)}"/>`;
    st.reihen.forEach((r, k) => {
      if (!r.verlauf.length) return;
      const pts = r.verlauf.map(([n, abs]) => X(n).toFixed(1) + "," + Y(abs[i] / n).toFixed(1));
      h += `<polyline class="linie" stroke="${FARBEN[k]}" points="${pts.join(" ")}"/>`;
    });
    svg.innerHTML = h;
    const beschr = st.reihen.map((r, k) => "Reihe " + (k + 1) + ": n = " + r.n + (r.n ? ", relative Häufigkeit " + WZ.fmtP(ZM.rel(r, i)) : "")).join("; ");
    svg.setAttribute("aria-label", "Verlauf der relativen Häufigkeit von " + e.ausgaenge[i].text + ". " + beschr);
    const leg = st.reihen.map((r, k) => `<span><i style="background:${FARBEN[k]}"></i>Reihe ${k + 1} (n = ${WZ.fmtAnzahl(r.n)})</span>`);
    if (st.modell) leg.push('<span><i class="gestrichelt"></i>Wahrscheinlichkeit</span>');
    $("#legende").innerHTML = leg.join("");
  }

  function zeige() {
    const r = st.reihen[st.aktiv];
    $("#e-titel").textContent = st.exp.titel + (st.reihen.length > 1 ? " · Reihe " + (st.aktiv + 1) : "") + " · n = " + WZ.fmtAnzahl(r.n);
    $$(".wurf-knoepfe button").forEach((b) => (b.disabled = r.n >= ZM.MAX));
    $("#neue-reihe").disabled = st.reihen.length >= 3 || r.n === 0;
    zeigeLetzte(); zeigeTabelle(); zeigeVerlauf();
  }

  function initErkunden() {
    $("#experiment").innerHTML = ZM.experimente.map((e) => `<option value="${e.id}">${e.titel}</option>`).join("");
    $("#experiment").addEventListener("change", (ev) => startExperiment(ev.target.value));
    $$(".wurf-knoepfe button").forEach((b) => b.addEventListener("click", () => { ZM.werfe(st.reihen[st.aktiv], st.exp, +b.dataset.k, rng); zeige(); }));
    $("#neue-reihe").addEventListener("click", () => { st.reihen.push(ZM.neueReihe(st.exp)); st.aktiv = st.reihen.length - 1; zeige(); });
    $("#zuruecksetzen").addEventListener("click", () => startExperiment(st.exp.id));
    WZ.umschalter($("#modell"), (wert) => { st.modell = wert === "an"; zeige(); });
    startExperiment("wuerfel");
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = ZM.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }

  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function zeichneBuehne(a, geloest) {
    const b = $("#u-buehne");
    if (a.typ === "relH" || a.typ === "schaetz") {
      $("#u-titel").textContent = "Ergebnisse";
      const t = a.tabelle, mark = new Set(geloest ? t.markiert || [] : []);
      const kopfText = a.typ === "schaetz" ? "Augenzahl" : "Ergebnis";
      b.innerHTML = `<table class="haeuf"><thead><tr><th>${kopfText}</th>${t.kopf.map((k) => `<th style="padding:10px 2px">${k}</th>`).join("")}</tr></thead><tbody>` +
        t.zeilen.map((z) => `<tr><th>${z[0]}</th>${z.slice(1).map((x, j) => `<td class="${mark.has(j) ? "markiert" : ""}">${WZ.fmtAnzahl(x)}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
      return;
    }
    if (a.typ === "glgz") { $("#u-titel").textContent = "Frage"; b.innerHTML = `<p class="zitat">${a.frage}</p>`; return; }
    if (a.typ === "zuordnung") {
      const z = a.ziffern, hundert = z.bis === 100;
      $("#u-titel").textContent = hundert ? "Zufallszahlen 1 bis 100" : "Zufallsziffern 0 bis 9";
      const zahlen = []; for (let x = z.von; x <= z.bis; x++) zahlen.push(x);
      const t = (x) => geloest && x - z.von < z.treffer;
      b.innerHTML = `<div class="ziffern${hundert ? " hundert" : ""}" role="img" aria-label="${geloest ? "Markiert sind die Zahlen für das Ereignis" : "Alle möglichen Zufallszahlen"}">` +
        zahlen.map((x) => `<span class="${t(x) ? "t" : ""}">${x}</span>`).join("") + "</div>";
      return;
    }
    if (a.typ === "auswerten") {
      $("#u-titel").textContent = "Simulation: 20 Zeilen";
      const zeile = (z, j) => `<tr class="${geloest && a.passend[j] ? "ja" : ""}"><td>${j + 1}</td><td>${z.map((d) => (geloest && d < a.treffergrenze ? `<b>${d}</b>` : d)).join("")}</td></tr>`;
      const haelfte = (von) => `<table class="sim">${a.zeilen.slice(von, von + 10).map((z, j) => zeile(z, von + j)).join("")}</table>`;
      b.innerHTML = `<div class="sim-gitter">${haelfte(0)}${haelfte(10)}</div>`;
    }
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-text").textContent = a.text; $("#u-text").hidden = !a.text;
    $("#u-frage").textContent = a.typ === "glgz" ? "Welche Antwort ist richtig?" : a.frage;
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
    const r = ZM.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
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

  /* ================= Modus, Hilfe ================= */
  WZ.umschalter($("#modus"), (wert) => { $("#erkunden").hidden = wert !== "erkunden"; $("#ueben").hidden = wert !== "ueben"; });
  WZ.hilfe($("#hilfe-knopf"), $("#hilfe"));
  initErkunden();
  initUeben();
})();
