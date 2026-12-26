/* Werkzeug 2: Mengendiagramme – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const G = MD.GEO;
  const NAMEN = { a: "nur in A", b: "nur in B", ab: "in A und in B", o: "weder in A noch in B" };

  /* ================= Mengendiagramm zeichnen ================= */
  // o: { lage, an: [Bereiche], zahlen: bool, tippbar: bool, fehlt: [Bereiche] }
  function zeichneVenn(svg, o) {
    const an = new Set(o.an || []), fehlt = new Set(o.fehlt || []);
    const R = G.rahmen;
    let h = `<rect class="rahmen" x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="10"/>`;
    for (const b of ["o", "a", "b", "ab"]) {
      const kl = "flaeche" + (an.has(b) ? " an" : "") + (fehlt.has(b) ? " fehlt" : "");
      const tipp = o.tippbar ? ` tabindex="0" role="button" aria-pressed="${an.has(b)}" aria-label="Fläche ${NAMEN[b]}"` : "";
      h += `<path class="${kl}" d="${G.pfade[b]}" fill-rule="evenodd" data-bereich="${b}"${tipp}/>`;
    }
    h += `<circle class="kreis a" cx="${G.A.x}" cy="${G.A.y}" r="${G.r}"/><circle class="kreis b" cx="${G.B.x}" cy="${G.B.y}" r="${G.r}"/>`;
    const L = G.labels;
    h += `<text class="name s" x="${L.S.x}" y="${L.S.y}" text-anchor="middle" dominant-baseline="central">S</text>`;
    h += `<text class="name a" x="${L.A.x}" y="${L.A.y}" text-anchor="middle" dominant-baseline="central">A</text>`;
    h += `<text class="name b" x="${L.B.x}" y="${L.B.y}" text-anchor="middle" dominant-baseline="central">B</text>`;
    if (o.zahlen) {
      for (const p of MD.plaetze(o.lage)) {
        h += `<g class="chip${an.has(p.bereich) ? " an" : ""}"><circle cx="${p.px}" cy="${p.py}" r="${G.chip}"/>` +
          `<text x="${p.px}" y="${p.py}" text-anchor="middle" dominant-baseline="central">${p.x}</text></g>`;
      }
    }
    svg.innerHTML = h;
    const teile = ["a", "ab", "b", "o"].map((b) => NAMEN[b] + ": " + (o.zahlen ? (o.lage.filter((l) => l.bereich === b).map((l) => l.x).join(", ") || "keine Zahl") : ""));
    svg.setAttribute("aria-label", "Mengendiagramm mit den Ereignissen A und B" + (o.zahlen ? ". " + teile.join("; ") : ""));
  }

  /* ================= Erkunden ================= */
  const st = { raum: "wuerfel", a: "gerade", b: "gr3", op: "AoB" };
  const raum = () => MD.raeume[st.raum];
  const ereignis = (id) => raum().ereignisse.find((e) => e.id === id);

  function fuelleAuswahl() {
    const r = raum();
    for (const [sel, eigen, andere] of [[$("#ereignis-a"), "a", "b"], [$("#ereignis-b"), "b", "a"]]) {
      sel.innerHTML = r.ereignisse.filter((e) => e.id !== st[andere]).map((e) => `<option value="${e.id}"${e.id === st[eigen] ? " selected" : ""}>${e.text}</option>`).join("");
    }
  }

  function zeigeErkunden() {
    const r = raum(), eA = ereignis(st.a), eB = ereignis(st.b), op = MD.op(st.op);
    const lage = MD.lage(r, eA, eB);
    $("#e-ereignisse").innerHTML = `S = ${MD.mengeText(r.S)}<br><b class="a">A</b>: ${eA.text} &nbsp;·&nbsp; <b class="b">B</b>: ${eB.text}`;
    zeichneVenn($("#venn"), { lage, an: op.bereiche, zahlen: true });
    const rech = MD.rechnung(r, eA, eB, st.op);
    $("#e-ergebnis").innerHTML =
      `<div class="kopfzeile"><span class="sym">${op.sym}</span><span class="wort">${op.wort}${op.sprech ? " · " + op.sprech : ""}</span></div>` +
      `<div>${op.sym} = ${MD.mengeText(rech.menge)}</div>` +
      `<div>${rech.html}</div>` + (rech.zusatz ? `<div class="zusatz">${rech.zusatz}</div>` : "");
    $$("#ops button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wert === st.op)));
  }

  function initErkunden() {
    $("#ops").innerHTML = ["A", "B", "AuB", "nA", "nB", "AoB", "AnB", "nAB", "nAnB"]
      .map((id) => `<button data-wert="${id}" aria-pressed="false" aria-label="${MD.op(id).sym}: ${MD.op(id).wort}">${MD.op(id).sym}</button>`).join("");
    $$("#ops button").forEach((b) => b.addEventListener("click", () => { st.op = b.dataset.wert; zeigeErkunden(); }));
    WZ.umschalter($("#raum"), (wert) => {
      st.raum = wert;
      st.a = "gerade"; st.b = wert === "wuerfel" ? "gr3" : "gr10";
      fuelleAuswahl(); zeigeErkunden();
    });
    $("#ereignis-a").addEventListener("change", (e) => { st.a = e.target.value; fuelleAuswahl(); zeigeErkunden(); });
    $("#ereignis-b").addEventListener("change", (e) => { st.b = e.target.value; fuelleAuswahl(); zeigeErkunden(); });
    fuelleAuswahl(); zeigeErkunden();
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null, auswahl: new Set() };

  function neueRunde() {
    ue.aufgaben = MD.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }

  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  // Bühne zur Aufgabe; geloest: Lösung zeigen
  function zeichneBuehne(a, geloest, fehlt) {
    const lage = MD.lage(a.raum, a.eA, a.eB);
    const venn = $("#u-venn"), chips = $("#u-chips"), zitat = $("#u-zitat");
    venn.toggleAttribute("hidden", a.typ === "gegen" || (a.typ === "menge" && !geloest));
    chips.hidden = a.typ !== "menge";
    zitat.hidden = a.typ !== "gegen";
    $("#u-titel").textContent = a.typ === "gegen" ? "Ereignis" : a.typ === "menge" ? "Ergebnisse" : "Mengendiagramm";
    venn.classList.toggle("tippbar", a.typ === "flaeche" && !geloest);
    if (a.typ === "gegen") { zitat.textContent = a.satz; return; }
    if (a.typ === "flaeche") {
      zeichneVenn(venn, { lage, an: geloest ? MD.op(a.ziel).bereiche : Array.from(ue.auswahl), zahlen: geloest, tippbar: !geloest, fehlt });
      return;
    }
    if (a.typ === "menge") {
      chips.innerHTML = a.raum.S.map((x) => `<button data-x="${x}" aria-pressed="${ue.auswahl.has(x)}">${x}</button>`).join("");
      if (geloest) {
        $$("button", chips).forEach((b) => { b.disabled = true; const x = +b.dataset.x; b.setAttribute("aria-pressed", String(a.loesung.includes(x))); });
        zeichneVenn(venn, { lage, an: MD.op(a.ziel).bereiche, zahlen: true });
      }
      return;
    }
    zeichneVenn(venn, { lage, an: geloest ? MD.op(a.ziel).bereiche : [], zahlen: true });
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null; ue.auswahl = new Set();
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-legende").textContent = a.typ === "gegen" ? "Zufallsexperiment: " + a.kontext : (a.raum.titel + " · " + a.legende);
    $("#u-text").textContent = a.typ === "gegen" ? "" : a.satz;
    $("#u-text").hidden = a.typ === "gegen" || !a.satz;
    $("#u-frage").textContent = a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    const wahl = $("#u-wahl");
    wahl.hidden = a.art !== "auswahl";
    wahl.classList.toggle("lang", a.typ === "gegen");
    if (a.art === "auswahl") {
      wahl.innerHTML = a.optionen.map((o, k) => `<button data-k="${k}" aria-pressed="false">${o.text}</button>`).join("");
      $$("button", wahl).forEach((b) => b.addEventListener("click", () => {
        if (ue.fertig) return;
        ue.wahl = a.optionen[+b.dataset.k].id;
        $$("button", wahl).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }));
    }
    const ein = $("#u-eingabe"); ein.value = ""; ein.className = "antwort"; ein.disabled = false;
    $("#u-meldung").innerHTML = "";
    $("#u-weg").hidden = true;
    $("#u-pruefen").textContent = "Prüfen";
    $("#u-tipp").disabled = false;
    zeichneBuehne(a, false);
  }

  const ICON_OK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E7A6F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ICON_NEIN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B4442A" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICON_TIPP = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A6A12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8.9.8 1.6V16h5.4v-.5c0-.7.3-1.2.8-1.6A6 6 0 0 0 12 3z"/></svg>';
  const meldung = (art, kopf, text) => { $("#u-meldung").innerHTML = `<div class="meldung ${art}" role="status">${art === "ok" ? ICON_OK : art === "falsch" ? ICON_NEIN : ICON_TIPP}<div><strong>${kopf}</strong> ${text}</div></div>`; };

  function abschliessen(a, status) {
    ue.fertig = true; ue.status[ue.i] = status;
    $("#u-eingabe").disabled = true; $("#u-tipp").disabled = true;
    if (a.art === "auswahl") $$("#u-wahl button").forEach((b, k) => { b.disabled = true; if (a.optionen[k].id === a.ziel) b.classList.add("richtig"); });
    $("#u-weg").innerHTML = "<b>Lösung:</b> " + a.weg; $("#u-weg").hidden = false;
    zeichneBuehne(a, true);
    fortschritt($("#u-fortschritt"));
    $("#u-pruefen").textContent = ue.i + 1 < ue.aufgaben.length ? "Weiter" : "Ergebnis";
  }

  function pruefen() {
    const a = ue.aufgaben[ue.i];
    if (ue.fertig) {
      if (ue.i + 1 < ue.aufgaben.length) { ue.i++; zeigeAufgabe(); } else zeigeEnde();
      return;
    }
    const eingabe = a.art === "auswahl" ? ue.wahl : a.art === "zahl" ? $("#u-eingabe").value : Array.from(ue.auswahl);
    const r = MD.pruefe(a, eingabe);
    if (r.status === "ungueltig") { meldung("tipp", "Eingabe:", r.text); return; }
    if (r.status === "ok") {
      if (a.art === "zahl") $("#u-eingabe").className = "antwort ok";
      meldung("ok", "Richtig!", "");
      abschliessen(a, "ok");
      return;
    }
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

  function umschalten(wert) {
    if (ue.fertig) return;
    ue.auswahl.has(wert) ? ue.auswahl.delete(wert) : ue.auswahl.add(wert);
  }

  function initUeben() {
    $("#u-pruefen").addEventListener("click", pruefen);
    $("#u-eingabe").addEventListener("keydown", (e) => { if (e.key === "Enter") pruefen(); });
    $("#u-tipp").addEventListener("click", () => meldung("tipp", "Tipp:", ue.aufgaben[ue.i].tipp));
    // Flächen antippen
    const venn = $("#u-venn");
    const flaecheWaehlen = (e) => {
      const p = e.target.closest(".flaeche");
      if (!p || !venn.classList.contains("tippbar")) return;
      umschalten(p.dataset.bereich);
      zeichneBuehne(ue.aufgaben[ue.i], false);
      const neu = venn.querySelector(`[data-bereich="${p.dataset.bereich}"]`); if (neu && e.type === "keydown") neu.focus();
    };
    venn.addEventListener("click", flaecheWaehlen);
    venn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flaecheWaehlen(e); } });
    // Ergebnisse antippen
    $("#u-chips").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || ue.fertig) return;
      umschalten(+b.dataset.x); b.setAttribute("aria-pressed", String(ue.auswahl.has(+b.dataset.x)));
    });
    $("#u-neu").addEventListener("click", neueRunde);
    neueRunde();
  }

  /* ================= Modus, Hilfe ================= */
  WZ.umschalter($("#modus"), (wert) => {
    $("#erkunden").hidden = wert !== "erkunden";
    $("#ueben").hidden = wert !== "ueben";
  });
  WZ.hilfe($("#hilfe-knopf"), $("#hilfe"));

  initErkunden();
  initUeben();
})();
