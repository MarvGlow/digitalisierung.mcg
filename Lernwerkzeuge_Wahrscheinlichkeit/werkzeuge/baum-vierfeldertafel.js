/* Werkzeug 1: Baumdiagramm und Vierfeldertafel – Oberfläche */
(function () {
  "use strict";
  const { $, $$ } = WZ;
  const F = WZ.fmtP;
  const FARBE = { AB: "#E76F51", nAB: "#3A7CA5", AnB: "#F4A261", nAnB: "#D3DEE5" };

  /* ================= Zeichnen ================= */
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const teileSchnitt = (k) => { const a = k.startsWith("nA") ? "nA" : "A"; return [a, k.slice(a.length)]; };

  // Welche Baum-Elemente gehören zu einem Feld der Tafel?
  function elementeZu(feld, F1) {
    const F2 = F1 === "A" ? "B" : "A";
    const fs = [F1, "n" + F1];
    if (feld === "ges") return [];
    if (["AB", "AnB", "nAB", "nAnB"].includes(feld)) {
      const [a, b] = teileSchnitt(feld);
      const f = F1 === "A" ? a : b, s = F1 === "A" ? b : a;
      return ["b1:" + f, "b2:" + s + "|" + f, "blatt:" + feld];
    }
    if (feld.replace("n", "") === F1) return ["b1:" + feld];
    if (feld.replace("n", "") === F2) {
      const r = [];
      fs.forEach((f) => r.push("b2:" + feld + "|" + f, "blatt:" + BV.schnittKey(f, feld)));
      return r;
    }
    return [];
  }

  function markierung(erkl, auswahl, F1) {
    const z = new Set(), n = new Set();
    if (!erkl) return { z, n, zellZ: new Set(), zellN: new Set() };
    erkl.zaehler.forEach((k) => elementeZu(k, F1).forEach((e) => z.add(e)));
    erkl.nenner.forEach((k) => elementeZu(k, F1).forEach((e) => { if (!z.has(e)) n.add(e); }));
    if (auswahl && auswahl.includes("|")) z.add("b2:" + auswahl);
    return { z, n, zellZ: new Set(erkl.zaehler), zellN: new Set(erkl.nenner) };
  }

  // opts: { m, namen, F1, darst:'p'|'n', anz, mark, maske(key)->string|null, klickbar }
  function zeichneBaum(svg, o) {
    const v = o.m.v, F1 = o.F1, F2 = F1 === "A" ? "B" : "A";
    const fs = [F1, "n" + F1], ss = [F2, "n" + F2];
    const zei = (k) => BV.zeichen(o.namen, k);
    const istN = o.darst === "n";
    const wert = (key) => (o.maske ? o.maske(key) : F(v[key]));
    const kl = (id) => (o.mark && o.mark.z.has(id) ? " z" : o.mark && o.mark.n.has(id) ? " n" : "");
    const tz = (id, key, label) => o.klickbar ? ` class="tz${kl(id)}" data-key="${key}" tabindex="0" role="button" aria-label="${esc(label)}"` : ` class="${kl(id).trim()}"`;
    const R = { x: 280, y: istN ? 30 : 22 };
    const L1 = [{ x: 140, y: 150 }, { x: 420, y: 150 }];
    const L2 = [{ x: 70, y: 268 }, { x: 210, y: 268 }, { x: 350, y: 268 }, { x: 490, y: 268 }];
    const kw = istN ? 88 : 56, kh = istN ? 56 : 40;
    let linien = "", knoten = "";

    const ast = (id, key, p, c, text, aria) => {
      const mx = (p.x + c.x) / 2, my = (p.y + c.y) / 2;
      const links = c.x < p.x;
      const tx = links ? mx - 16 : mx + 16;
      const y1 = p.y + (p === R ? (istN ? kh / 2 : 5) : kh / 2), y2 = c.y - kh / 2;
      return `<g${tz(id, key, aria)} data-el="${id}">` +
        `<line class="treffer" x1="${p.x}" y1="${y1}" x2="${c.x}" y2="${y2}"/>` +
        `<line class="ast" x1="${p.x}" y1="${y1}" x2="${c.x}" y2="${y2}"/>` +
        `<text class="astwert" x="${tx}" y="${my}" text-anchor="${links ? "end" : "start"}" dominant-baseline="middle" data-wert-key="${key}">${esc(text)}</text></g>`;
    };
    const box = (x, y, sym, zahl) => istN
      ? `<g class="knoten"><rect x="${x - kw / 2}" y="${y - kh / 2}" width="${kw}" height="${kh}"/><text x="${x}" y="${y - 6}" text-anchor="middle">${esc(sym)}</text><text class="zahl" x="${x}" y="${y + 17}" text-anchor="middle">${esc(zahl)}</text></g>`
      : `<g class="knoten"><rect x="${x - kw / 2}" y="${y - kh / 2}" width="${kw}" height="${kh}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${esc(sym)}</text></g>`;

    fs.forEach((f, i) => {
      const id1 = "b1:" + f;
      linien += ast(id1, f, R, L1[i], wert(f) == null ? "" : wert(f), BV.zeichen(o.namen, f) + ": Wahrscheinlichkeit " + F(v[f]));
      ss.forEach((s, j) => {
        const c = L2[i * 2 + j], key = s + "|" + f, id2 = "b2:" + key;
        linien += ast(id2, key, L1[i], c, wert(key) == null ? "" : wert(key), "bedingte Wahrscheinlichkeit von " + zei(s) + " unter " + zei(f));
      });
    });
    let blaetter = "";
    fs.forEach((f, i) => {
      knoten += `<g${tz("k1:" + f, f, zei(f))} data-el="k1:${f}">` + box(L1[i].x, L1[i].y, zei(f), istN ? WZ.fmtAnzahl(o.anz[f]) : "") + "</g>";
      ss.forEach((s, j) => {
        const c = L2[i * 2 + j], sk = BV.schnittKey(f, s), id = "blatt:" + sk;
        const text = o.maske ? o.maske(sk) : (istN ? "" : F(v[sk]));
        const zielKl = text === "?" ? " ziel" : "";
        blaetter += `<g${tz(id, sk, "Pfad " + zei(f) + " und " + zei(s))} data-el="${id}">` + box(c.x, c.y, zei(s), istN ? WZ.fmtAnzahl(o.anz[sk]) : "") +
          `<text class="blatt${zielKl}" x="${c.x}" y="${c.y + kh / 2 + 30}" text-anchor="middle" data-wert-key="${sk}">${esc(text || "")}</text></g>`;
      });
    });
    const wurzel = istN
      ? `<g class="wurzel-box"><rect x="${R.x - 40}" y="${R.y - 17}" width="80" height="34"/><text x="${R.x}" y="${R.y}" text-anchor="middle" dominant-baseline="central">${WZ.fmtAnzahl(o.anz.ges)}</text></g>`
      : `<circle class="wurzel" cx="${R.x}" cy="${R.y}" r="5"/>`;
    svg.innerHTML = linien + wurzel + knoten + blaetter;
  }

  function zeichneTafel(tab, o) {
    const v = o.m.v, z = (k) => esc(BV.zeichen(o.namen, k));
    const wert = (k) => o.maske ? o.maske(k) : (o.darst === "n" ? WZ.fmtAnzahl(o.anz[k]) : F(v[k]));
    const zelle = (k, rand) => {
      const t = wert(k);
      let kl = "";
      if (o.mark && o.mark.zellZ.has(k)) kl = "z"; else if (o.mark && o.mark.zellN.has(k)) kl = "n";
      const inhalt = t == null || t === "" ? "&nbsp;" : esc(t);
      if (o.klickbar) return `<td class="${rand ? "rand" : ""}"><button class="${kl}" data-key="${k}" data-wert-key="${k}">${inhalt}</button></td>`;
      const leer = t == null || t === "" ? " leer" : "", ziel = t === "?" ? " ziel" : "";
      return `<td class="${rand ? "rand" : ""}"><span class="zelle${leer}${ziel}" data-wert-key="${k}">${inhalt}</span></td>`;
    };
    tab.innerHTML =
      `<thead><tr><th scope="col"><span class="vh" aria-hidden="true"></span></th><th scope="col">${z("B")}</th><th scope="col">${z("nB")}</th><th scope="col">Summe</th></tr></thead><tbody>` +
      `<tr><th scope="row">${z("A")}</th>${zelle("AB")}${zelle("AnB")}${zelle("A", true)}</tr>` +
      `<tr><th scope="row">${z("nA")}</th>${zelle("nAB")}${zelle("nAnB")}${zelle("nA", true)}</tr>` +
      `<tr><th scope="row">Summe</th>${zelle("B", true)}${zelle("nB", true)}${zelle("ges", true)}</tr></tbody>`;
  }

  function zeichneBild(svg, leg, satz, m, namen) {
    const anz = BV.anzahlen(m, 1000), z = (k) => esc(BV.zeichen(namen, k));
    const reihe = ["AB", "nAB", "AnB", "nAnB"];
    let i = 0, s = "";
    reihe.forEach((k) => { for (let c = 0; c < anz[k]; c++, i++) { const x = (i % 40) * 16, y = Math.floor(i / 40) * 16; s += `<rect x="${x}" y="${y}" width="14" height="14" rx="2" fill="${FARBE[k]}" data-k="${k}"/>`; } });
    svg.innerHTML = s;
    svg.setAttribute("aria-label", "1000 Fälle: " + reihe.map((k) => anz[k]).join(", "));
    leg.innerHTML = reihe.map((k) => { const [a, b] = teileSchnitt(k); return `<span><i style="background:${FARBE[k]}"></i>${z(a)} ∩ ${z(b)}: <b>${anz[k]}</b></span>`; }).join("");
    satz.innerHTML = anz.B > 0
      ? `Von <b>${anz.B}</b> Fällen mit ${z("B")} gehören <b>${anz.AB}</b> zu ${z("A")} (rot). Anteil: ${anz.AB}/${anz.B} ≈ ${F(anz.AB / anz.B)}`
      : `Bei 1000 Fällen tritt ${z("B")} hier nicht auf.`;
  }

  /* ================= Erkunden ================= */
  const st = { beispiel: "alarm", namen: null, pA: 0, pBA: 0, pBnA: 0, darst: "p", N: 1000, F1: "A", ansicht: "baum", auswahl: null };
  const regler = [
    { r: $("#r-pa"), w: $("#w-pa"), k: "pA" },
    { r: $("#r-pba"), w: $("#w-pba"), k: "pBA" },
    { r: $("#r-pbna"), w: $("#w-pbna"), k: "pBnA" }
  ];

  function ladeBeispiel(id) {
    const b = BV.beispiele[id];
    st.beispiel = id;
    st.namen = JSON.parse(JSON.stringify(b.namen));
    if (id === "eigene") { st.namen.A.text = $("#name-a").value || b.namen.A.text; st.namen.B.text = $("#name-b").value || b.namen.B.text; }
    st.pA = b.pA; st.pBA = b.pBA; st.pBnA = b.pBnA; st.auswahl = null;
    $("#eigene-namen").hidden = id !== "eigene";
    zeigeErkunden();
  }

  function zeigeErkunden() {
    const nm = st.namen, m = BV.modell(st.pA, st.pBA, st.pBnA);
    const anz = BV.anzahlen(m, st.N);
    $("#e-titel").textContent = BV.beispiele[st.beispiel].titel;
    $("#bedeutung").textContent = BV.zeichen(nm, "A") + ": " + nm.A.text + " · " + BV.zeichen(nm, "B") + ": " + nm.B.text;
    $("#l-pa").innerHTML = BV.html.p(nm, "A");
    $("#l-pba").innerHTML = BV.html.bed(nm, "A", "B");
    $("#l-pbna").innerHTML = BV.html.bed(nm, "nA", "B");
    $("#richtung-a").textContent = BV.zeichen(nm, "A") + " zuerst";
    $("#richtung-b").textContent = BV.zeichen(nm, "B") + " zuerst";
    regler.forEach(({ r, w, k }) => {
      r.value = Math.round(st[k] * 1000);
      if (document.activeElement !== w) { w.value = F(st[k]); w.classList.remove("falsch"); }
    });
    const erkl = st.auswahl ? BV.erklaere(st.auswahl, m, nm, st.darst === "n" ? anz : null) : null;
    const mark = markierung(erkl, st.auswahl, st.F1);
    const opt = { m, namen: nm, F1: st.F1, darst: st.darst, anz, mark, klickbar: true };
    zeichneBaum($("#baum"), opt);
    zeichneTafel($("#tafel"), opt);
    const leg = $("#bild-legende");
    const satz = document.createElement("p"); satz.className = "bild-satz";
    zeichneBild($("#bild"), leg, satz, m, nm); leg.appendChild(satz);
    satz.style.flexBasis = "100%";
    const rech = $("#rechnung");
    if (erkl) { rech.className = "rechnung"; rech.innerHTML = erkl.html; }
    else { rech.className = "rechnung leer"; rech.textContent = "Tippe auf einen Ast, ein Ende des Baums oder ein Feld der Tafel, um die Rechnung zu sehen."; }
    $("#unabh").innerHTML = BV.unabhaengigText(m, nm);
  }

  function waehle(key) { st.auswahl = st.auswahl === key ? null : key; zeigeErkunden(); }

  function initErkunden() {
    const sel = $("#beispiel");
    sel.innerHTML = Object.entries(BV.beispiele).map(([id, b]) => `<option value="${id}">${b.titel}</option>`).join("");
    sel.addEventListener("change", () => ladeBeispiel(sel.value));
    ["#name-a", "#name-b"].forEach((s, i) => $(s).addEventListener("input", (e) => { st.namen[i ? "B" : "A"].text = e.target.value || (i ? "Ereignis B" : "Ereignis A"); zeigeErkunden(); }));
    regler.forEach(({ r, w, k }) => {
      r.addEventListener("input", () => { st[k] = r.value / 1000; zeigeErkunden(); });
      const uebernehmen = () => {
        const x = WZ.lies(w.value);
        if (isFinite(x) && x >= 0 && x <= 1) { st[k] = x; w.classList.remove("falsch"); zeigeErkunden(); }
        else w.classList.add("falsch");
      };
      w.addEventListener("change", uebernehmen);
      w.addEventListener("keydown", (e) => { if (e.key === "Enter") { uebernehmen(); w.blur(); } });
      w.addEventListener("blur", () => { if (!w.classList.contains("falsch")) w.value = F(st[k]); });
    });
    WZ.umschalter($("#darstellung"), (wert) => { st.darst = wert; $("#anzahl-n").hidden = wert !== "n"; zeigeErkunden(); });
    $("#anzahl-n").addEventListener("change", (e) => { st.N = +e.target.value; zeigeErkunden(); });
    WZ.umschalter($("#richtung"), (wert) => { st.F1 = wert; zeigeErkunden(); });
    WZ.umschalter($("#ansicht"), (wert) => { st.ansicht = wert; $("#ansicht-baum").hidden = wert !== "baum"; $("#ansicht-bild").hidden = wert !== "bild"; });
    const klick = (e) => { const t = e.target.closest("[data-key]"); if (t) waehle(t.dataset.key); };
    $("#baum").addEventListener("click", klick);
    $("#tafel").addEventListener("click", klick);
    $("#baum").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset.key) { e.preventDefault(); waehle(e.target.dataset.key); } });
    ladeBeispiel("alarm");
  }

  /* ================= Üben ================= */
  const ue = { aufgaben: [], i: 0, status: [], versuche: 0, fertig: false, wahl: null };

  function neueRunde() {
    const rng = WZ.zufall(Date.now() % 2147483647);
    ue.aufgaben = BV.REIHE.map((t) => BV.aufgabe(t, rng));
    ue.i = 0; ue.status = []; $("#u-ende").hidden = true; $("#u-laeuft").hidden = false;
    zeigeAufgabe();
  }

  function fortschritt(el) {
    el.innerHTML = ue.aufgaben.map((_, j) => `<span class="${ue.status[j] || (j === ue.i && !$("#u-laeuft").hidden ? "jetzt" : "")}"></span>`).join("");
    el.setAttribute("aria-label", ue.status.filter((s) => s === "ok").length + " von " + ue.aufgaben.length + " richtig");
  }

  function maskeFuer(a, aufgedeckt) {
    if (aufgedeckt) return null;
    if (a.ansicht === "baum") return (key) => (key.includes("|") || ["A", "nA", "B", "nB"].includes(key) ? F(a.modell.v[key]) : key === a.ziel ? "?" : "");
    return (key) => (key === a.ziel ? "?" : a.gegeben.includes(key) ? F(a.modell.v[key]) : "");
  }

  function zeichneAufgabe(a, aufgedeckt) {
    const opt = { m: a.modell, namen: a.namen, F1: "A", darst: "p", anz: null, mark: null, klickbar: false, maske: maskeFuer(a, aufgedeckt) };
    $("#u-baum").toggleAttribute("hidden", a.ansicht !== "baum");
    $("#u-tafel").toggleAttribute("hidden", a.ansicht !== "tafel");
    $("#u-ansicht-titel").textContent = a.ansicht === "baum" ? "Baumdiagramm" : "Vierfeldertafel";
    if (a.ansicht === "baum") zeichneBaum($("#u-baum"), opt); else zeichneTafel($("#u-tafel"), opt);
  }

  function zeigeAufgabe() {
    const a = ue.aufgaben[ue.i];
    ue.versuche = 0; ue.fertig = false; ue.wahl = null;
    $("#u-nummer").textContent = "Aufgabe " + (ue.i + 1) + " von " + ue.aufgaben.length;
    fortschritt($("#u-fortschritt"));
    $("#u-text").textContent = a.text;
    $("#u-legende").textContent = a.legende;
    $("#u-frage").innerHTML = a.frage;
    $("#u-eingabe-feld").hidden = !!a.auswahl;
    $("#u-wahl").hidden = !a.auswahl;
    $$("#u-wahl button").forEach((b) => b.setAttribute("aria-pressed", "false"));
    const ein = $("#u-eingabe"); ein.value = ""; ein.className = "antwort"; ein.disabled = false;
    $("#u-meldung").innerHTML = "";
    $("#u-weg").hidden = true;
    $("#u-pruefen").textContent = "Prüfen";
    $("#u-tipp").disabled = false;
    zeichneAufgabe(a, false);
  }

  const ICON_OK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E7A6F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ICON_NEIN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B4442A" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICON_TIPP = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A6A12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8.9.8 1.6V16h5.4v-.5c0-.7.3-1.2.8-1.6A6 6 0 0 0 12 3z"/></svg>';
  const meldung = (art, kopf, text) => { $("#u-meldung").innerHTML = `<div class="meldung ${art}" role="status">${art === "ok" ? ICON_OK : art === "falsch" ? ICON_NEIN : ICON_TIPP}<div><strong>${kopf}</strong> ${text}</div></div>`; };

  function abschliessen(a, status) {
    ue.fertig = true; ue.status[ue.i] = status;
    $("#u-eingabe").disabled = true; $("#u-tipp").disabled = true;
    $("#u-weg").innerHTML = "<b>Lösungsweg:</b> " + a.weg; $("#u-weg").hidden = false;
    zeichneAufgabe(a, true);
    fortschritt($("#u-fortschritt"));
    $("#u-pruefen").textContent = ue.i + 1 < ue.aufgaben.length ? "Weiter" : "Ergebnis";
  }

  function pruefen() {
    const a = ue.aufgaben[ue.i];
    if (ue.fertig) {
      if (ue.i + 1 < ue.aufgaben.length) { ue.i++; zeigeAufgabe(); }
      else zeigeEnde();
      return;
    }
    const eingabe = a.auswahl ? ue.wahl : $("#u-eingabe").value;
    if (a.auswahl && !eingabe) { meldung("tipp", "Bitte wähle:", "Ja oder Nein."); return; }
    const r = BV.pruefe(a, eingabe);
    if (r.status === "ungueltig") { meldung("tipp", "Eingabe:", r.text); return; }
    if (r.status === "ok") {
      $("#u-eingabe").className = "antwort ok";
      meldung("ok", "Richtig!", "");
      abschliessen(a, "ok");
      return;
    }
    ue.versuche++;
    $("#u-eingabe").className = "antwort falsch";
    if (ue.versuche >= 2) { meldung("falsch", "Leider nicht.", r.text + " Sieh dir den Lösungsweg an."); abschliessen(a, "falsch"); }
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
    $("#u-tipp").addEventListener("click", () => { const a = ue.aufgaben[ue.i]; meldung("tipp", "Tipp:", a.tipp); });
    $$("#u-wahl button").forEach((b) => b.addEventListener("click", () => {
      if (ue.fertig) return;
      ue.wahl = b.dataset.wert;
      $$("#u-wahl button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }));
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
