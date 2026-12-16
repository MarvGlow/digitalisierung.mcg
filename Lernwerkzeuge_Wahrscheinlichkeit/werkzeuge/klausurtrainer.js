/* Werkzeug 9: Klausurtrainer – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$, Q = KT.Q;
  const st = { teil: "B", aufgabe: null, zustand: [], letzte: { A: null, B: null } };

  /* ----- Säulendiagramm (auch absichtlich fehlerhafte Varianten) ----- */
  function histo(n, p, art) {
    let v = Array.from({ length: n + 2 }, (_, k) => (k <= n ? KT.B(n, p, k) : 0));
    if (art === "mu") v = Array.from({ length: n + 2 }, (_, k) => (k <= n ? KT.B(n, 20 / 36, k) : 0));
    if (art === "summe") v = v.map((x) => x * 1.7);
    if (art === "wert") { v = v.map((x) => x * 0.94); v[n + 1] = 0.06; }
    const zeigeBis = art === "wert" || art ? n + 1 : n;
    const von = art !== undefined ? 10 : 0;
    const W = 320, H = 170, L = 26, R = W - 8, O = 10, U = H - 24, m = Math.max(...v), yMax = art !== undefined ? 0.3 : m > 0.3 ? 0.4 : m > 0.2 ? 0.3 : 0.2; // gleiche Skala für alle Vergleichsbilder
    const w = (R - L) / (zeigeBis - von + 1), X = (k) => L + (k - von + 0.5) * w;
    let h = "";
    for (let k = von; k <= zeigeBis; k++) { const hh = (v[k] / yMax) * (U - O); h += `<rect x="${X(k) - w * 0.4}" y="${U - hh}" width="${w * 0.8}" height="${hh}"/>`; }
    const step = zeigeBis - von > 20 ? 5 : 2;
    for (let k = Math.ceil(von / step) * step; k <= zeigeBis; k += step) h += `<text x="${X(k)}" y="${U + 16}" text-anchor="middle">${k}</text>`;
    if (art === "wert") h += `<text x="${X(n + 1)}" y="${U + 16}" text-anchor="middle">${n + 1}</text>`;
    [0.1, 0.2, 0.3, 0.4].filter((q) => q <= yMax).forEach((q) => { h += `<text x="${L - 4}" y="${U - (q / yMax) * (U - O)}" text-anchor="end" dominant-baseline="central">${WZ.fmtP(q)}</text>`; });
    h += `<line class="achse" x1="${L}" x2="${R}" y1="${U}" y2="${U}"/>`;
    return `<svg class="histo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Säulendiagramm">${h}</svg>`;
  }

  /* ----- Material ----- */
  function material(m) {
    if (!m) return "";
    if (m.tabelle) return `<table class="mat"><tr>${m.tabelle.kopf.map((x) => `<th>${x}</th>`).join("")}</tr>${m.tabelle.zeilen.map((z) => `<tr><th>${z[0]}</th>${z.slice(1).map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;
    if (m.verteilung) return `<table class="mat"><tr><th>x (in €)</th>${m.verteilung.map((t) => `<td>${Q.text(t.x)}</td>`).join("")}</tr><tr><th>P(X = x)</th>${m.verteilung.map((t) => `<td>${KT.bruchHTML(t.p)}</td>`).join("")}</tr></table>`;
    if (m.vierfeld) {
      const v = m.vierfeld, zelle = (x) => (x == null ? '<td class="leer">?</td>' : `<td>${x}</td>`);
      return `<table class="mat"><tr><th></th>${v.spalten.map((s) => `<th>${s}</th>`).join("")}<th>Summe</th></tr>` +
        v.zeilen.map((z, i) => `<tr><th>${z}</th>${v.werte[i].map(zelle).join("")}${zelle(v.summenZ[i])}</tr>`).join("") +
        `<tr><th>Summe</th>${v.summenS.map(zelle).join("")}<td>${v.N}</td></tr></table>`;
    }
    return "";
  }

  /* ----- Aufgabe aufbauen ----- */
  function neueAufgabe() {
    const namen = KT.namen(st.teil).filter((n) => n !== st.letzte[st.teil]);
    const name = namen[Math.floor(Math.random() * namen.length)];
    st.letzte[st.teil] = name;
    st.aufgabe = KT.aufgabe(st.teil, name, WZ.zufall(Date.now() % 2147483647));
    st.zustand = st.aufgabe.teile.map(() => ({ fertig: false, punkte: 0, status: null, wahl: null, mehr: [], krit: [] }));
    zeigeAufgabe();
  }

  function zeigeAufgabe() {
    const a = st.aufgabe;
    $("#teil-pille").textContent = a.teil === "A" ? "Prüfungsteil A" : "Prüfungsteil B";
    $("#a-titel").textContent = a.titel;
    $("#hilfsmittel").textContent = a.teil === "A" ? "Ohne Hilfsmittel: kein Taschenrechner, keine Formelsammlung." : "Hilfsmittel: einfacher wissenschaftlicher Taschenrechner und Formelsammlung.";
    let h = `<p class="kontext">${a.kontext}</p>${material(a.material)}`;
    a.teile.forEach((t, i) => {
      h += `<div class="teil" id="teil-${t.buchstabe}" data-i="${i}"><div class="teil-kopf"><span class="bu">${t.buchstabe})</span><span class="tx">${t.text.replace(new RegExp("^" + t.op), `<span class="op">${t.op}</span>`)}</span><span class="pk">${t.punkte} P</span></div>`;
      if (t.histogramme) h += `<div class="abbildungen">${t.histogramme.map((hh, j) => `<figure><figcaption>Abbildung ${j + 1}</figcaption>${histo(hh.n, hh.p)}</figure>`).join("")}</div>`;
      if (t.art === "zahl") h += `<div class="antwort-zeile"><input class="antwort" data-eingabe="${i}" inputmode="decimal" autocomplete="off" aria-label="Ergebnis Teilaufgabe ${t.buchstabe}" placeholder="${t.ganz ? "ganze Zahl" : a.teil === "A" ? "z. B. 3/8" : "Ergebnis"}"><button class="knopf abgeben" data-abgeben="${i}">Abgeben</button></div>`;
      if (t.art === "auswahl") h += `<div class="wahl${t.histogramme ? " kurz" : ""}" data-wahl="${i}">${t.optionen.map((o) => `<button data-o="${o.id}" aria-pressed="false">${o.text}</button>`).join("")}</div><button class="knopf abgeben" data-abgeben="${i}">Abgeben</button>`;
      if (t.art === "mehrfach") h += `<div class="abbildungen">${t.abbildungen.map((ab, j) => `<figure><figcaption>Abbildung ${ab.nr}</figcaption>${histo(36, 25 / 36, ab.fehler)}<select data-mehr="${i}" data-j="${j}" aria-label="Grund für Abbildung ${ab.nr}"><option value="">Grund wählen …</option>${t.optionen.map(([txt, id]) => `<option value="${id}">${txt}</option>`).join("")}</select></figure>`).join("")}</div><button class="knopf abgeben" data-abgeben="${i}">Abgeben</button>`;
      if (t.art === "selbst") h += `<p class="bedeutung">Bearbeite die Teilaufgabe auf Papier und vergleiche dann mit dem Erwartungshorizont.</p><button class="knopf neben abgeben" data-abgeben="${i}">Erwartungshorizont zeigen</button>`;
      h += `<div data-rueck="${i}"></div></div>`;
    });
    $("#blatt").innerHTML = h;
    verbinden(); uebersicht();
  }

  function verbinden() {
    $$("[data-wahl]").forEach((box) => $$("button", box).forEach((b) => b.addEventListener("click", () => {
      const i = +box.dataset.wahl; if (st.zustand[i].fertig) return;
      st.zustand[i].wahl = b.dataset.o; $$("button", box).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    })));
    $$("[data-mehr]").forEach((sel) => sel.addEventListener("change", () => { st.zustand[+sel.dataset.mehr].mehr[+sel.dataset.j] = sel.value || null; }));
    $$("[data-abgeben]").forEach((b) => b.addEventListener("click", () => abgeben(+b.dataset.abgeben)));
    $$("[data-eingabe]").forEach((inp) => inp.addEventListener("keydown", (e) => { if (e.key === "Enter") abgeben(+inp.dataset.eingabe); }));
  }

  const ICON = { ok: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E7A6F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    falsch: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B4442A" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    tipp: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A6A12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8.9.8 1.6V16h5.4v-.5c0-.7.3-1.2.8-1.6A6 6 0 0 0 12 3z"/></svg>' };
  const meldung = (art, kopf, text) => `<div class="meldung ${art}" role="status">${ICON[art]}<div><strong>${kopf}</strong> ${text}</div></div>`;

  function abgeben(i) {
    const t = st.aufgabe.teile[i], z = st.zustand[i], box = $(`[data-rueck="${i}"]`);
    if (z.fertig) return;
    const eingabe = t.art === "zahl" ? $(`[data-eingabe="${i}"]`).value : t.art === "auswahl" ? z.wahl : t.art === "mehrfach" ? t.abbildungen.map((_, j) => z.mehr[j] || null) : null;
    const r = KT.pruefe(t, eingabe);
    if (r.status === "ungueltig") { box.innerHTML = meldung("tipp", "Eingabe:", r.text); return; }
    z.fertig = true;
    $$(`#teil-${t.buchstabe} button[data-abgeben], #teil-${t.buchstabe} input, #teil-${t.buchstabe} select`).forEach((el) => (el.disabled = true));
    const erw = `<div class="erwartung"><b>Erwartungshorizont:</b> ${t.erwartung}</div>`;
    if (r.status === "selbst") {
      z.status = "selbst";
      box.innerHTML = erw + `<div class="kriterien" data-krit="${i}">${t.kriterien.map((k, j) => `<button data-j="${j}" aria-pressed="false"><i></i>${k}</button>`).join("")}</div><p class="bedeutung">Hake ab, was deine Lösung enthält (je 1 Punkt).</p>`;
      $$(`[data-krit="${i}"] button`).forEach((b) => b.addEventListener("click", () => {
        z.krit[+b.dataset.j] = !z.krit[+b.dataset.j]; b.setAttribute("aria-pressed", String(z.krit[+b.dataset.j]));
        z.punkte = Math.min(t.punkte, z.krit.filter(Boolean).length); uebersicht();
      }));
      uebersicht(); return;
    }
    z.punkte = r.punkte; z.status = r.status;
    if (t.art === "auswahl") $$(`[data-wahl="${i}"] button`).forEach((b) => { b.disabled = true; if (b.dataset.o === t.ziel) b.classList.add("richtig"); else if (b.dataset.o === z.wahl) b.classList.add("daneben"); });
    if (t.art === "zahl") $(`[data-eingabe="${i}"]`).classList.add(r.status === "ok" ? "ok" : "falsch");
    const kopf = r.status === "ok" ? "Richtig!" : r.status === "teil" ? "Teilweise richtig." : "Leider nicht.";
    box.innerHTML = meldung(r.status === "ok" ? "ok" : r.status === "teil" ? "tipp" : "falsch", kopf, (r.text || "") + ` (${z.punkte} von ${t.punkte} P)`) + erw;
    uebersicht();
  }

  function uebersicht() {
    const a = st.aufgabe, erreicht = st.zustand.reduce((s, z) => s + z.punkte, 0);
    $("#punkte").textContent = erreicht + " / " + a.punkte + " Punkte";
    $("#liste").innerHTML = a.teile.map((t, i) => {
      const z = st.zustand[i], kl = !z.fertig ? "" : z.status === "selbst" ? (z.punkte === t.punkte ? "ok" : z.punkte ? "teil" : "") : z.status;
      return `<a href="#teil-${t.buchstabe}"><i class="${kl}"></i>${t.buchstabe}) ${t.op}<span class="p">${z.fertig ? z.punkte + " / " : ""}${t.punkte} P</span></a>`;
    }).join("");
    const fertig = st.zustand.every((z) => z.fertig);
    $("#ergebnis").hidden = !fertig;
    if (fertig) $("#ergebnis").innerHTML = `<b>Aufgabe bearbeitet:</b> ${erreicht} von ${a.punkte} Punkten (${Math.round((erreicht / a.punkte) * 100)} %).`;
  }

  WZ.umschalter($("#modus"), (wert) => { st.teil = wert; neueAufgabe(); });
  $("#neu").addEventListener("click", neueAufgabe);
  WZ.hilfe($("#hilfe-knopf"), $("#hilfe"));
  neueAufgabe();
})();
