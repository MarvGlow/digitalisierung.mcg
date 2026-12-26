/* Werkzeug 4: Streuungslabor – Oberfläche */
(function () {
  "use strict";
  const $ = WZ.$, $$ = WZ.$$;
  const FARBEN = ["#1B5E7A", "#F4A261"];
  const minus = (t) => t.replace("-", "−");
  const f2 = (x) => minus(WZ.fmt(x, 2));
  const f4 = (x) => minus(WZ.fmt(x, 4));
  // „=“ wenn der angezeigte Wert exakt ist, sonst „≈“
  const gl = (x) => (Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? " = " : " ≈ ");

  /* ================= Punktdiagramm ================= */
  // o: { bereich {min,max,tick}, reihen [{name, werte}], zeige {mittel, band, abw}, ziehbar, aktiv {r,i}, einheit }
  function zeichnePlot(svg, o) {
    const L = o.reihen.some((r) => r.name) ? 56 : 24, R = 620, RAD = 8, DY = 17;
    const span = o.bereich.max - o.bereich.min, lo = o.bereich.min - span * 0.04, hi = o.bereich.max + span * 0.04;
    const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
    let y0 = 8, h = "";
    const geom = [];
    o.reihen.forEach((reihe, r) => {
      // Punkte stapeln: jeder Punkt kommt auf die niedrigste freie Ebene
      const idx = reihe.werte.map((_, i) => i).sort((a, b) => reihe.werte[a] - reihe.werte[b] || a - b);
      const ebenen = [], ebene = [];
      for (const i of idx) {
        const x = X(reihe.werte[i]);
        let e = 0; while ((ebenen[e] || []).some((x2) => Math.abs(x2 - x) < 2 * RAD + 1)) e++;
        (ebenen[e] = ebenen[e] || []).push(x); ebene[i] = e;
      }
      const stapel = Math.max(3, ebenen.length);
      const oben = y0 + 30, achse = oben + stapel * DY + 12, unten = achse + 28;
      const m = SL.mittel(reihe.werte), s = SL.stabw(reihe.werte);
      if (o.zeige.band) {
        const xa = X(Math.max(lo, m - s)), xb = X(Math.min(hi, m + s));
        h += `<rect class="band" x="${xa}" y="${oben - 6}" width="${xb - xa}" height="${achse - oben + 6}"/>`;
        h += `<line class="bandrand" x1="${xa}" x2="${xa}" y1="${oben - 6}" y2="${achse}"/><line class="bandrand" x1="${xb}" x2="${xb}" y1="${oben - 6}" y2="${achse}"/>`;
      }
      // Achse mit Teilstrichen
      h += `<line class="achse" x1="${L}" x2="${R}" y1="${achse}" y2="${achse}"/>`;
      const t0 = Math.ceil(o.bereich.min / o.bereich.tick - 1e-9) * o.bereich.tick;
      for (let t = t0; t <= o.bereich.max + 1e-9; t += o.bereich.tick) {
        const tt = Math.round(t * 1e6) / 1e6 || 0;
        h += `<line class="strich" x1="${X(tt)}" x2="${X(tt)}" y1="${achse}" y2="${achse + 6}"/><text x="${X(tt)}" y="${achse + 20}" text-anchor="middle">${WZ.fmt(tt, 2)}</text>`;
      }
      if (reihe.name) h += `<text class="reihe-name" x="${8}" y="${achse - 4}" fill="${FARBEN[r]}">${reihe.name}</text>`;
      const py = (i) => achse - RAD - 3 - ebene[i] * DY;
      if (o.zeige.abw) reihe.werte.forEach((v, i) => { h += `<line class="abw" x1="${X(v)}" x2="${X(m)}" y1="${py(i)}" y2="${py(i)}"/>`; });
      if (o.zeige.mittel) {
        h += `<line class="mittel" x1="${X(m)}" x2="${X(m)}" y1="${oben - 8}" y2="${achse}"/>`;
        const anker = X(m) > R - 70 ? "end" : X(m) < L + 70 ? "start" : "middle";
        h += `<text class="mittel-text" x="${X(m)}" y="${oben - 14}" text-anchor="${anker}">x̄ = ${f2(m)}</text>`;
      }
      reihe.werte.forEach((v, i) => {
        const aktiv = o.aktiv && o.aktiv.r === r && o.aktiv.i === i;
        const zieh = o.ziehbar ? ` tabindex="0" role="slider" aria-valuemin="${o.bereich.min}" aria-valuemax="${o.bereich.max}" aria-valuenow="${v}" aria-label="${(reihe.name ? reihe.name + ", " : "") + "Wert " + (i + 1) + ": " + WZ.fmt(v, 2)}"` : "";
        h += `<circle class="punkt${aktiv ? " aktiv" : ""}" data-r="${r}" data-i="${i}" cx="${X(v)}" cy="${py(i)}" r="${RAD}" fill="${FARBEN[r]}"${zieh}/>`;
      });
      geom.push({ L, R, lo, hi });
      y0 = unten + 6;
    });
    svg.setAttribute("viewBox", `0 0 640 ${y0}`);
    svg.innerHTML = h;
    svg._geom = { L, R, lo, hi };
    if (!o.ziehbar) svg.setAttribute("aria-label", "Punktdiagramm: " + o.reihen.map((r) => (r.name ? r.name + ": " : "") + r.werte.map((v) => WZ.fmt(v, 2)).join(", ")).join("; "));
  }

  /* ================= Erkunden ================= */
  const st = { ds: null, reihen: [], vergleich: false, zeige: { mittel: true, band: false, abw: false }, aktiv: null };

  function lade(id) {
    st.ds = SL.ds(id);
    const partner = SL.passend[id];
    $("#vergleich-feld").hidden = !partner;
    if (!partner) st.vergleich = false;
    $$("#vergleich button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.wert === "an") === st.vergleich)));
    if (partner) $("#vergleich-an").textContent = "mit " + SL.ds(partner).titel.split(": ")[1];
    st.reihen = [{ name: "", werte: st.ds.werte.slice() }];
    if (st.vergleich) st.reihen.push({ name: "", werte: SL.ds(partner).werte.slice() });
    benenne();
    $("#bedeutung").textContent = st.ds.text + (st.vergleich ? " " + SL.ds(partner).text : "");
    zeige();
  }
  function benenne() {
    if (st.reihen.length > 1) { st.reihen[0].name = st.ds.titel.split(": ")[1].replace("Spieler ", "").replace("Bäckerei ", ""); st.reihen[1].name = SL.ds(SL.passend[st.ds.id]).titel.split(": ")[1].replace("Spieler ", "").replace("Bäckerei ", ""); }
    else st.reihen[0].name = "";
  }

  function kennzahlen() {
    const e = st.ds.einheit ? " " + st.ds.einheit : "";
    const e2 = st.ds.einheit ? " " + st.ds.einheit + "²" : "";
    return st.reihen.map((r, k) => {
      const w = r.werte, m = SL.mittel(w), s2 = SL.varianz(w), s = Math.sqrt(s2);
      return `<div class="kenn-reihe">${st.reihen.length > 1 ? `<span class="name" style="color:${k ? "#A85A12" : FARBEN[0]}">${r.name}</span>` : ""}
        <div class="kennzahlen">
          <div class="kachel"><div class="klein">Anzahl n</div><div class="gross">${w.length}</div></div>
          <div class="kachel"><div class="klein">Mittelwert x̄</div><div class="gross">${f2(m)}${e}</div></div>
          <div class="kachel"><div class="klein">Varianz s²</div><div class="gross">${f2(s2)}${e2}</div></div>
          <div class="kachel"><div class="klein">Standardabw. s</div><div class="gross">${f2(s)}${e}</div></div>
        </div>
        <p class="band-satz">${SL.imBand(w)} von ${w.length} Werten liegen zwischen x̄ − s = ${f2(m - s)} und x̄ + s = ${f2(m + s)}.</p></div>`;
    }).join("");
  }

  function rechentabelle() {
    return st.reihen.map((r) => {
      const w = r.werte, n = w.length, m = SL.mittel(w), g = SL.gruppiere(w), mehrfach = g.some((z) => z.anzahl > 1);
      const zeilen = g.map((z) => `<tr><td>${WZ.fmt(z.x, 2)}</td>${mehrfach ? `<td>${z.anzahl}</td>` : ""}<td>${f2(z.x - m)}</td><td>${f4((z.x - m) ** 2)}</td>${mehrfach ? `<td>${f4(z.anzahl * (z.x - m) ** 2)}</td>` : ""}</tr>`).join("");
      const summeQ = g.reduce((t, z) => t + z.anzahl * (z.x - m) ** 2, 0);
      const kopf = `<tr><th>xᵢ</th>${mehrfach ? "<th>Anzahl</th>" : ""}<th>xᵢ − x̄</th><th>(xᵢ − x̄)²</th>${mehrfach ? "<th>Anzahl · (xᵢ − x̄)²</th>" : ""}</tr>`;
      const fuss = `<tr><td>∑ = ${WZ.fmt(SL.summe(w), 2)}</td>${mehrfach ? `<td>n = ${n}</td>` : ""}<td></td><td>${mehrfach ? "" : "∑ = " + WZ.fmt(summeQ, 4)}</td>${mehrfach ? `<td>∑ = ${WZ.fmt(summeQ, 4)}</td>` : ""}</tr>`;
      return (st.reihen.length > 1 ? `<h3 style="margin:8px 0 4px">${r.name}</h3>` : "") +
        `<table class="rechen"><thead>${kopf}</thead><tbody>${zeilen}</tbody><tfoot>${fuss}</tfoot></table>` +
        `<p class="formel">x̄ = ${WZ.fmt(SL.summe(w), 2)} / ${n}${gl(m)}${f2(m)} &nbsp;·&nbsp; s² = ${f4(summeQ)} / ${n}${gl(summeQ / n)}${f2(summeQ / n)} &nbsp;·&nbsp; s = √s²${gl(Math.sqrt(summeQ / n))}${f2(Math.sqrt(summeQ / n))}</p>`;
    }).join("");
  }

  function zeige() {
    $("#e-titel").textContent = st.reihen.length > 1 ? st.ds.titel.split(":")[0] + ": Vergleich" : st.ds.titel;
    zeichnePlot($("#plot"), { bereich: st.ds, reihen: st.reihen, zeige: st.zeige, ziehbar: true, aktiv: st.aktiv });
    $("#kennzahlen").innerHTML = kennzahlen();
    $("#rechentabelle").innerHTML = rechentabelle();
    $("#hinzu").disabled = st.reihen[0].werte.length >= 40;
  }

  // Werte verschieben (Finger, Maus, Pfeiltasten)
  function initZiehen() {
    const svg = $("#plot");
    const wertAus = (e) => {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse()), g = svg._geom;
      return SL.raste(st.ds, g.lo + ((q.x - g.L) / (g.R - g.L)) * (g.hi - g.lo));
    };
    svg.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".punkt"); if (!c) return;
      e.preventDefault();
      st.aktiv = { r: +c.dataset.r, i: +c.dataset.i };
      svg.setPointerCapture(e.pointerId);
      zeige();
    });
    svg.addEventListener("pointermove", (e) => {
      if (!st.aktiv || !svg.hasPointerCapture(e.pointerId)) return;
      const v = wertAus(e), w = st.reihen[st.aktiv.r].werte;
      if (v !== w[st.aktiv.i]) { w[st.aktiv.i] = v; zeige(); }
    });
    const ende = (e) => { if (st.aktiv) { st.aktiv = null; if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId); zeige(); } };
    svg.addEventListener("pointerup", ende); svg.addEventListener("pointercancel", ende);
    svg.addEventListener("keydown", (e) => {
      const c = e.target.closest(".punkt"); if (!c || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      const r = +c.dataset.r, i = +c.dataset.i, w = st.reihen[r].werte;
      w[i] = SL.raste(st.ds, w[i] + (e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 1) * st.ds.schritt);
      zeige();
      const neu = svg.querySelector(`.punkt[data-r="${r}"][data-i="${i}"]`); if (neu) neu.focus();
    });
  }

  function initErkunden() {
    $("#datensatz").innerHTML = SL.datensaetze.map((d) => `<option value="${d.id}">${d.titel}</option>`).join("");
    $("#datensatz").addEventListener("change", (e) => lade(e.target.value));
    WZ.umschalter($("#vergleich"), (wert) => { st.vergleich = wert === "an"; lade(st.ds.id); });
    $$("#anzeige button").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.wert; st.zeige[k] = !st.zeige[k]; b.setAttribute("aria-pressed", String(st.zeige[k])); zeige();
    }));
    $("#hinzu").addEventListener("click", () => { const w = st.reihen[0].werte; w.push(SL.raste(st.ds, SL.mittel(w))); zeige(); });
    $("#zuruecksetzen").addEventListener("click", () => lade(st.ds.id));
    initZiehen();
    lade("mehl");
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    ue.aufgaben = SL.runde(WZ.zufall(Date.now() % 2147483647));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }
  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function zeichneBuehne(a, geloest) {
    const daten = $("#u-daten"), plot = $("#u-plot");
    const zeige = { mittel: geloest && a.typ !== "mittelH" ? true : geloest, band: geloest && (a.typ === "streu" || a.typ === "vergleich"), abw: false };
    plot.toggleAttribute("hidden", a.typ === "deuten");
    if (a.typ === "deuten") { $("#u-titel").textContent = "Frage"; daten.innerHTML = `<p class="zitat">${a.frage}</p>`; return; }
    if (a.typ === "vergleich") {
      $("#u-titel").textContent = "Punktdiagramm";
      daten.innerHTML = "";
      zeichnePlot(plot, { bereich: SL.bereichFuer(a.A.concat(a.B)), reihen: [{ name: "A", werte: a.A }, { name: "B", werte: a.B }], zeige });
      return;
    }
    if (a.typ === "mittelH") {
      $("#u-titel").textContent = "Häufigkeitstabelle";
      const t = a.tabelle;
      daten.innerHTML = `<table class="haeuf"><tr><th>${t.merkmal}</th>${t.werte.map((x) => `<td>${x}</td>`).join("")}</tr><tr><th>Anzahl</th>${t.anzahl.map((x) => `<td>${x}</td>`).join("")}</tr></table>`;
    } else {
      $("#u-titel").textContent = "Urliste";
      daten.innerHTML = `<div class="urliste">${a.werte.map((x) => `<span>${WZ.fmt(x, 2)}</span>`).join("")}</div>`;
    }
    zeichnePlot(plot, { bereich: SL.bereichFuer(a.werte), reihen: [{ name: "", werte: a.werte }], zeige });
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-text").textContent = a.text; $("#u-text").hidden = !a.text;
    $("#u-frage").textContent = a.typ === "deuten" ? "Welche Antwort ist richtig?" : a.frage;
    $("#u-eingabe-feld").hidden = a.art !== "zahl";
    const wahl = $("#u-wahl"); wahl.hidden = a.art !== "auswahl"; wahl.classList.toggle("kurz", a.typ === "vergleich");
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
    const r = SL.pruefe(a, a.art === "auswahl" ? ue.wahl : $("#u-eingabe").value);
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
