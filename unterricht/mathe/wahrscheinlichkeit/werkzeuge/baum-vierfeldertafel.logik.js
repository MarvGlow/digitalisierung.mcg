/* Werkzeug 1: Baumdiagramm und Vierfeldertafel – Rechenlogik
   Reine Funktionen ohne Oberfläche (im Browser: window.BV, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const BV = {};

  /* ---------- Bezeichnungen ---------- */
  const VORGEFERTIGT = { A: "Ā", E: "Ē", I: "Ī", O: "Ō", U: "Ū", a: "ā", e: "ē" };
  BV.quer = function (sym) {
    if (VORGEFERTIGT[sym]) return VORGEFERTIGT[sym];
    return sym.charAt(0) + "̄" + sym.slice(1);
  };
  // Zeichen für die vier Grundereignisse 'A','nA','B','nB'
  BV.zeichen = function (namen, k) {
    const neg = k.charAt(0) === "n";
    const s = namen[neg ? k.slice(1) : k].sym;
    return neg ? BV.quer(s) : s;
  };
  // HTML-Schreibweisen
  BV.html = {
    p: (namen, k) => "P(" + BV.zeichen(namen, k) + ")",
    bed: (namen, bed, ev) => "P<sub>" + BV.zeichen(namen, bed) + "</sub>(" + BV.zeichen(namen, ev) + ")",
    schnitt: (namen, a, b) => "P(" + BV.zeichen(namen, a) + " ∩ " + BV.zeichen(namen, b) + ")"
  };

  const bruch = (z, n) => '<span class="bruch"><span>' + z + "</span><span>" + n + "</span></span>";
  BV.bruch = bruch;

  /* ---------- Modell ---------- */
  // pA = P(A), pBA = P_A(B), pBnA = P_Ā(B)
  BV.modell = function (pA, pBA, pBnA) {
    const v = {};
    v.A = pA; v.nA = 1 - pA;
    v["B|A"] = pBA; v["nB|A"] = 1 - pBA;
    v["B|nA"] = pBnA; v["nB|nA"] = 1 - pBnA;
    v.AB = pA * pBA; v.AnB = pA * (1 - pBA);
    v.nAB = (1 - pA) * pBnA; v.nAnB = (1 - pA) * (1 - pBnA);
    v.B = v.AB + v.nAB; v.nB = v.AnB + v.nAnB;
    const teil = (z, n) => (n > 0 ? z / n : NaN);
    v["A|B"] = teil(v.AB, v.B); v["nA|B"] = teil(v.nAB, v.B);
    v["A|nB"] = teil(v.AnB, v.nB); v["nA|nB"] = teil(v.nAnB, v.nB);
    v.ges = 1;
    return { pA, pBA, pBnA, v, unabhaengig: Math.abs(pBA - pBnA) < 1e-12 };
  };

  // Schnitt-Schlüssel immer in der Form A-Teil + B-Teil
  BV.schnittKey = function (x, y) {
    const a = x.replace("n", "") === "A" ? x : y;
    const b = a === x ? y : x;
    return a + b;
  };

  // innere Stimmigkeit eines Modells (leere Liste = stimmig)
  BV.stimmig = function (m) {
    const v = m.v, f = [];
    const nah = (a, b) => Math.abs(a - b) < 1e-9;
    if (![v.A, v["B|A"], v["B|nA"]].every((x) => x >= -1e-12 && x <= 1 + 1e-12)) f.push("Eingabewerte außerhalb von 0 bis 1");
    if (!nah(v.AB + v.AnB + v.nAB + v.nAnB, 1)) f.push("Innenfelder ergeben nicht 1");
    if (!nah(v.AB + v.AnB, v.A)) f.push("Zeile A stimmt nicht");
    if (!nah(v.nAB + v.nAnB, v.nA)) f.push("Zeile Ā stimmt nicht");
    if (!nah(v.B + v.nB, 1)) f.push("Spaltensummen ergeben nicht 1");
    if (v.B > 0 && !nah(v.B * v["A|B"], v.A * v["B|A"])) f.push("Satz von Bayes verletzt");
    return f;
  };

  // Anzahlen bei N Fällen; Innenfelder nach größtem Rest gerundet, Summe genau N
  BV.anzahlen = function (m, N) {
    const keys = ["AB", "AnB", "nAB", "nAnB"];
    const roh = keys.map((k) => m.v[k] * N);
    const ganz = roh.map(Math.floor);
    let rest = N - ganz.reduce((s, x) => s + x, 0);
    const reihen = roh.map((x, i) => [x - ganz[i], i]).sort((a, b) => b[0] - a[0]);
    for (let j = 0; j < rest; j++) ganz[reihen[j % 4][1]] += 1;
    const n = {};
    keys.forEach((k, i) => { n[k] = ganz[i]; });
    n.A = n.AB + n.AnB; n.nA = n.nAB + n.nAnB; n.B = n.AB + n.nAB; n.nB = n.AnB + n.nAnB; n.ges = N;
    return n;
  };

  /* ---------- Beispiele ---------- */
  BV.beispiele = {
    alarm: { titel: "Alarmanlage", namen: { A: { sym: "E", text: "Einbruch" }, B: { sym: "A", text: "Alarm" } }, pA: 0.002, pBA: 0.99, pBnA: 0.005 },
    test: { titel: "Schnelltest", namen: { A: { sym: "K", text: "Person ist krank" }, B: { sym: "T", text: "Test ist positiv" } }, pA: 0.01, pBA: 127 / 130, pBnA: 4 / 270 },
    karten_ohne: { titel: "Zwei Buben ohne Zurücklegen", namen: { A: { sym: "R₁", text: "1. Karte rot" }, B: { sym: "R₂", text: "2. Karte rot" } }, pA: 1 / 3, pBA: 0, pBnA: 1 / 2 },
    karten_mit: { titel: "Zwei Buben mit Zurücklegen", namen: { A: { sym: "R₁", text: "1. Karte rot" }, B: { sym: "R₂", text: "2. Karte rot" } }, pA: 1 / 3, pBA: 1 / 3, pBnA: 1 / 3 },
    eigene: { titel: "Eigene Werte", namen: { A: { sym: "A", text: "Ereignis A" }, B: { sym: "B", text: "Ereignis B" } }, pA: 0.3, pBA: 0.6, pBnA: 0.2 }
  };

  /* ---------- Erklärungen zum angetippten Wert ---------- */
  // liefert { wert, html (Rechnung), zaehler:[felder], nenner:[felder] }
  BV.erklaere = function (key, m, namen, anz) {
    const v = m.v, F = WZ.fmtP, z = (k) => BV.zeichen(namen, k);
    const P = (k) => BV.html.p(namen, k);
    const S = (a, b) => BV.html.schnitt(namen, a, b);
    const PB = (b, e) => BV.html.bed(namen, b, e);
    const gl = " = ";
    let html = "", zaehler = [], nenner = [];
    const anzahl = (zk, nk) => anz ? '<div class="anz">Bei ' + WZ.fmtAnzahl(anz.ges) + " Fällen: " + WZ.fmtAnzahl(anz[zk]) + " von " + WZ.fmtAnzahl(anz[nk]) + (anz[nk] > 0 ? " ≈ " + WZ.fmtP(anz[zk] / anz[nk]) : "") + "</div>" : "";

    if (["A", "nA", "B", "nB"].includes(key)) {
      const istA = key.replace("n", "") === "A";
      const anderes = istA ? ["B", "nB"] : ["A", "nA"];
      const t1 = BV.schnittKey(key, anderes[0]), t2 = BV.schnittKey(key, anderes[1]);
      html = P(key) + gl + S(istA ? key : anderes[0], istA ? anderes[0] : key) + " + " + S(istA ? key : anderes[1], istA ? anderes[1] : key) + gl + F(v[t1]) + " + " + F(v[t2]) + gl + "<b>" + F(v[key]) + "</b>";
      if (!istA) {
        const a1 = "A", a2 = "nA", c1 = key + "|" + a1, c2 = key + "|" + a2;
        html += "<div>" + P(key) + gl + P(a1) + " · " + PB(a1, key) + " + " + P(a2) + " · " + PB(a2, key) + gl + F(v[a1]) + " · " + F(v[c1]) + " + " + F(v[a2]) + " · " + F(v[c2]) + "</div>";
      }
      if (anz) html += '<div class="anz">Bei ' + WZ.fmtAnzahl(anz.ges) + " Fällen: " + WZ.fmtAnzahl(anz[key]) + " Fälle</div>";
      zaehler = [t1, t2]; nenner = [];
    } else if (["AB", "AnB", "nAB", "nAnB"].includes(key)) {
      const a = key.startsWith("nA") ? "nA" : "A";
      const b = key.slice(a.length);
      html = S(a, b) + gl + P(a) + " · " + PB(a, b) + gl + F(v[a]) + " · " + F(v[b + "|" + a]) + gl + "<b>" + F(v[key]) + "</b>";
      if (v[b] > 0) html += "<div>" + S(a, b) + gl + P(b) + " · " + PB(b, a) + gl + F(v[b]) + " · " + F(v[a + "|" + b]) + "</div>";
      if (anz) html += '<div class="anz">Bei ' + WZ.fmtAnzahl(anz.ges) + " Fällen: " + WZ.fmtAnzahl(anz[key]) + " Fälle</div>";
      zaehler = [key]; nenner = [];
    } else if (key.includes("|")) {
      const [ev, bed] = key.split("|");
      const sk = BV.schnittKey(ev, bed);
      const sA = sk.startsWith("nA") ? "nA" : "A", sB = sk.slice(sA.length);
      html = PB(bed, ev) + gl + '<span class="bruch"><span>' + S(sA, sB) + "</span><span>" + P(bed) + "</span></span>" + gl +
        '<span class="bruch"><span>' + F(v[sk]) + "</span><span>" + F(v[bed]) + "</span></span>" + gl + "<b>" + (isFinite(v[key]) ? F(v[key]) : "nicht definiert") + "</b>";
      html += anzahl(sk, bed);
      zaehler = [sk]; nenner = [bed];
    }
    return { wert: v[key], html, zaehler, nenner };
  };

  BV.unabhaengigText = function (m, namen) {
    const v = m.v;
    const PB = BV.html.bed(namen, "A", "B"), P = BV.html.p(namen, "B");
    if (Math.abs(v["B|A"] - v.B) < 1e-9) return BV.zeichen(namen, "A") + " und " + BV.zeichen(namen, "B") + " sind stochastisch unabhängig: " + PB + " = " + P + " = " + WZ.fmtP(v.B) + ".";
    return BV.zeichen(namen, "A") + " und " + BV.zeichen(namen, "B") + " sind stochastisch abhängig: " + PB + " = " + WZ.fmtP(v["B|A"]) + " ≠ " + P + " = " + WZ.fmtP(v.B) + ".";
  };

  /* ---------- Übungsaufgaben ---------- */
  const KONTEXTE = [
    { id: "test", namen: { A: { sym: "K", text: "krank" }, B: { sym: "T", text: "Test positiv" } },
      satz: (a, b, c) => WZ.fmtProzent(a, 0) + " der Personen einer Gruppe sind krank. Bei Kranken fällt ein Test mit " + WZ.fmtProzent(b, 0) + " positiv aus, bei Gesunden mit " + WZ.fmtProzent(c, 0) + "." },
    { id: "maschine", namen: { A: { sym: "D", text: "Bauteil defekt" }, B: { sym: "M", text: "Prüfgerät meldet Fehler" } },
      satz: (a, b, c) => WZ.fmtProzent(a, 0) + " der Bauteile sind defekt. Ein Prüfgerät meldet bei defekten Bauteilen mit " + WZ.fmtProzent(b, 0) + " einen Fehler, bei intakten mit " + WZ.fmtProzent(c, 0) + "." },
    { id: "bus", namen: { A: { sym: "V", text: "Bus verspätet" }, B: { sym: "Z", text: "zu spät in der Schule" } },
      satz: (a, b, c) => "Der Schulbus ist an " + WZ.fmtProzent(a, 0) + " der Tage verspätet. Ist er verspätet, kommt Lea mit " + WZ.fmtProzent(b, 0) + " zu spät, sonst mit " + WZ.fmtProzent(c, 0) + "." },
    { id: "wetter", namen: { A: { sym: "R", text: "es regnet" }, B: { sym: "W", text: "Regen vorhergesagt" } },
      satz: (a, b, c) => "An " + WZ.fmtProzent(a, 0) + " der Tage regnet es. An Regentagen war mit " + WZ.fmtProzent(b, 0) + " Regen vorhergesagt, an trockenen Tagen mit " + WZ.fmtProzent(c, 0) + "." }
  ];
  BV.KONTEXTE = KONTEXTE;
  const W_A = [0.05, 0.1, 0.2, 0.25, 0.3, 0.4];
  const W_BA = [0.6, 0.7, 0.75, 0.8, 0.9, 0.95];
  const W_BnA = [0.05, 0.1, 0.15, 0.2, 0.3];

  BV.REIHE = ["pfad", "gesamt", "umkehr", "pfad", "gesamt", "umkehr", "tafel", "umkehr", "tafel", "unabh"];

  // Schlüssel für Ereignis/Gegenereignis zufällig wählen
  const zuf = (rng, a) => (rng() < 0.5 ? a : "n" + a);

  BV.aufgabe = function (typ, rng) {
    for (let versuch = 0; versuch < 50; versuch++) {
      const a = BV._aufgabe(typ, rng);
      if (a && BV.aufgabeGueltig(a)) return a;
    }
    throw new Error("Keine gültige Aufgabe für Typ " + typ);
  };

  BV._aufgabe = function (typ, rng) {
    const k = WZ.wahl(rng, KONTEXTE);
    const namen = k.namen;
    const z = (key) => BV.zeichen(namen, key);
    const P = (key) => BV.html.p(namen, key), S = (a, b) => BV.html.schnitt(namen, a, b), PB = (b, e) => BV.html.bed(namen, b, e);
    const pA = WZ.wahl(rng, W_A), pBA = WZ.wahl(rng, W_BA), pBnA = WZ.wahl(rng, W_BnA);
    const m = BV.modell(pA, pBA, pBnA), v = m.v, F = WZ.fmtP;
    const legende = z("A") + ": " + namen.A.text + ", " + z("B") + ": " + namen.B.text;
    const basis = { typ, kontext: k.id, namen, modell: m, legende };

    if (typ === "pfad") {
      const a = zuf(rng, "A"), b = zuf(rng, "B"), key = BV.schnittKey(a, b);
      return Object.assign(basis, {
        ansicht: "baum", ziel: key, loesung: v[key], frage: "Berechne " + S(a, b) + ".", text: k.satz(pA, pBA, pBnA),
        tipp: "Gehe den Pfad über " + z(a) + " nach " + z(b) + " entlang und multipliziere die Wahrscheinlichkeiten an den Ästen.",
        weg: S(a, b) + " = " + P(a) + " · " + PB(a, b) + " = " + F(v[a]) + " · " + F(v[b + "|" + a]) + " = " + F(v[key]),
        fehler: [
          { wert: v[b + "|" + a], text: "Das ist nur die Wahrscheinlichkeit am zweiten Ast. Multipliziere noch mit " + P(a) + "." },
          { wert: v[a] + v[b + "|" + a], text: "Entlang eines Pfades wird multipliziert, nicht addiert." },
          { wert: v[b], text: "Das ist " + P(b) + " (beide Pfade). Gefragt ist nur der Pfad über " + z(a) + "." }
        ]
      });
    }
    if (typ === "gesamt") {
      const b = zuf(rng, "B");
      const t1 = BV.schnittKey("A", b), t2 = BV.schnittKey("nA", b);
      return Object.assign(basis, {
        ansicht: "baum", ziel: b, loesung: v[b], frage: "Berechne " + P(b) + ".", text: k.satz(pA, pBA, pBnA),
        tipp: "Zu " + z(b) + " führen zwei Pfade. Berechne beide und addiere sie.",
        weg: P(b) + " = " + S("A", b) + " + " + S("nA", b) + " = " + F(v[t1]) + " + " + F(v[t2]) + " = " + F(v[b]),
        fehler: [
          { wert: v[t1], text: "Das ist nur der Pfad über " + z("A") + ". Zu " + z(b) + " führt noch ein zweiter Pfad." },
          { wert: v[t2], text: "Das ist nur der Pfad über " + z("nA") + ". Zu " + z(b) + " führt noch ein zweiter Pfad." },
          { wert: v[b + "|A"] + v[b + "|nA"], text: "Die Astwahrscheinlichkeiten allein reichen nicht: Multipliziere jeweils mit der Wahrscheinlichkeit der ersten Stufe." }
        ]
      });
    }
    if (typ === "umkehr") {
      const b = zuf(rng, "B"), a = zuf(rng, "A"), key = a + "|" + b, sk = BV.schnittKey(a, b);
      return Object.assign(basis, {
        ansicht: "baum", ziel: key, loesung: v[key], frage: "Berechne " + PB(b, a) + ".", text: k.satz(pA, pBA, pBnA),
        tipp: "Gesucht ist der Anteil von " + S(a, b) + " an allen Fällen mit " + z(b) + ". Berechne zuerst " + P(b) + ".",
        weg: PB(b, a) + " = " + bruch(S(a, b), P(b)) + " = " + bruch(F(v[sk]), F(v[b])) + " ≈ " + F(v[key]),
        fehler: [
          { wert: v[b + "|" + a], text: "Das ist " + PB(a, b) + ". Die Bedingung ist vertauscht: Gegeben ist hier " + z(b) + "." },
          { wert: v[sk], text: "Das ist " + S(a, b) + ". Teile noch durch " + P(b) + "." },
          { wert: v[b], text: "Das ist " + P(b) + ". Gesucht ist der Anteil von " + S(a, b) + " daran." }
        ]
      });
    }
    if (typ === "tafel") {
      // gegeben: P(A), P(B), P(A∩B) – gesucht: ein anderes Innenfeld oder eine bedingte Wahrscheinlichkeit
      const ziele = ["nAnB", "AnB", "nAB", "B|A", "A|B"];
      const key = WZ.wahl(rng, ziele);
      let frage, weg, tipp, fehler;
      if (key.includes("|")) {
        const [ev, bed] = key.split("|");
        frage = "Berechne " + PB(bed, ev) + ".";
        tipp = "Teile das passende Innenfeld durch die Summe der " + (bed === "A" ? "Zeile " : "Spalte ") + z(bed) + ".";
        weg = PB(bed, ev) + " = " + bruch(S("A", "B"), P(bed)) + " = " + bruch(F(v.AB), F(v[bed])) + " ≈ " + F(v[key]);
        const anders = bed === "A" ? "A|B" : "B|A";
        fehler = [{ wert: v[anders], text: "Das ist " + (bed === "A" ? PB("B", "A") : PB("A", "B")) + ". Die Bedingung ist vertauscht." },
                  { wert: v.AB, text: "Das ist das Innenfeld " + S("A", "B") + ". Teile noch durch " + P(bed) + "." }];
      } else {
        const a = key.startsWith("nA") ? "nA" : "A", b = key.slice(a.length);
        frage = "Berechne " + S(a, b) + ".";
        tipp = "Nutze, dass sich jede Zeile und jede Spalte zur Randsumme ergänzt.";
        if (key === "AnB") weg = S("A", "nB") + " = " + P("A") + " − " + S("A", "B") + " = " + F(v.A) + " − " + F(v.AB) + " = " + F(v.AnB);
        if (key === "nAB") weg = S("nA", "B") + " = " + P("B") + " − " + S("A", "B") + " = " + F(v.B) + " − " + F(v.AB) + " = " + F(v.nAB);
        if (key === "nAnB") weg = S("nA", "nB") + " = 1 − " + P("A") + " − " + P("B") + " + " + S("A", "B") + " = " + F(v.nAnB);
        fehler = [{ wert: v.nA * v.nB, text: "Das Produkt " + P("nA") + " · " + P("nB") + " stimmt nur bei unabhängigen Ereignissen. Rechne mit den Summen der Tafel." },
                  { wert: 1 - v[key], text: "Das ist die Gegenwahrscheinlichkeit. Prüfe, welches Feld gesucht ist." }];
      }
      return Object.assign(basis, {
        ansicht: "tafel", ziel: key, loesung: v[key], frage, tipp, weg, fehler,
        text: "Die Vierfeldertafel ist nur teilweise ausgefüllt.", gegeben: ["A", "B", "AB", "nA", "nB", "ges"]
      });
    }
    if (typ === "unabh") {
      const pa = WZ.wahl(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
      const pb = WZ.wahl(rng, [0.2, 0.25, 0.4, 0.5]);
      const unab = rng() < 0.5;
      let pab = pa * pb;
      if (!unab) pab = Math.min(pa, pb) * WZ.wahl(rng, [0.3, 0.6, 0.9]);
      pab = WZ.runde(pab, 4);
      const mm = BV.modell(pa, pab / pa, (pb - pab) / (1 - pa));
      const istUnab = Math.abs(mm.v.AB - mm.v.A * mm.v.B) < 1e-9;
      return Object.assign(basis, {
        modell: mm, ansicht: "tafel", ziel: null, loesung: istUnab, auswahl: true,
        frage: "Sind " + z("A") + " und " + z("B") + " stochastisch unabhängig?", text: "Die Vierfeldertafel ist vollständig ausgefüllt.",
        tipp: "Vergleiche " + S("A", "B") + " mit dem Produkt " + P("A") + " · " + P("B") + ".",
        weg: P("A") + " · " + P("B") + " = " + F(mm.v.A) + " · " + F(mm.v.B) + " = " + F(mm.v.A * mm.v.B) + (istUnab ? " = " : " ≠ ") + S("A", "B") + " = " + F(mm.v.AB) +
          ". Also sind die Ereignisse " + (istUnab ? "unabhängig." : "abhängig."),
        fehler: [], gegeben: ["A", "B", "AB", "AnB", "nAB", "nAnB", "nA", "nB", "ges"]
      });
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  // Eine Aufgabe ist gültig, wenn alle Werte sinnvoll sind und sich Fehlerwerte deutlich von der Lösung unterscheiden
  BV.aufgabeGueltig = function (a) {
    if (a.auswahl) return BV.stimmig(a.modell).length === 0 && a.modell.v.nAB >= 0 && a.modell.v["B|nA"] <= 1;
    if (!(a.loesung > 0 && a.loesung < 1)) return false;
    if (BV.stimmig(a.modell).length) return false;
    for (const f of a.fehler) {
      if (!isFinite(f.wert)) return false;
      if (WZ.nahe(f.wert, a.loesung, 0.05) || WZ.nahe(a.loesung, f.wert, 0.05)) return false;
    }
    for (let i = 0; i < a.fehler.length; i++)
      for (let j = i + 1; j < a.fehler.length; j++)
        if (WZ.nahe(a.fehler[i].wert, a.fehler[j].wert, 0.05)) return false;
    return true;
  };

  // Antwort prüfen: { status: 'ok' | 'falsch' | 'ungueltig', text }
  BV.pruefe = function (a, eingabe) {
    if (a.auswahl) {
      const ja = eingabe === true || eingabe === "ja";
      return ja === a.loesung ? { status: "ok", text: "" } : { status: "falsch", text: "Vergleiche " + BV.html.schnitt(a.namen, "A", "B") + " mit " + BV.html.p(a.namen, "A") + " · " + BV.html.p(a.namen, "B") + "." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. 0,284 oder 28,4 % oder 2/7." };
    if (x < 0 || x > 1) return { status: "falsch", text: "Eine Wahrscheinlichkeit liegt immer zwischen 0 und 1." };
    if (WZ.nahe(x, a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (WZ.nahe(x, f.wert)) return { status: "falsch", text: f.text };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deinen Rechenweg." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = BV;
  else root.BV = BV;
})(typeof window !== "undefined" ? window : globalThis);
