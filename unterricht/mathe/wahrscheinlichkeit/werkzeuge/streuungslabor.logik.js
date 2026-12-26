/* Werkzeug 4: Streuungslabor – Mittelwert und Standardabweichung (Kapitel VII.5)
   Reine Funktionen ohne Oberfläche (im Browser: window.SL, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const SL = {};

  /* ---------- Kenngrößen ---------- */
  // auf 10 Nachkommastellen glätten, damit 14,83 nicht als 14,830000000000002 erscheint
  const glatt = (x) => Math.round(x * 1e10) / 1e10;
  SL.mittel = (w) => glatt(w.reduce((s, x) => s + x, 0) / w.length);
  SL.varianz = (w) => { const m = SL.mittel(w); return glatt(w.reduce((s, x) => s + (x - m) * (x - m), 0) / w.length); };
  SL.stabw = (w) => Math.sqrt(SL.varianz(w));
  SL.summe = (w) => glatt(w.reduce((s, x) => s + x, 0));
  // Häufigkeitstabelle: [{x, anzahl}] aufsteigend
  SL.gruppiere = function (w) {
    const m = new Map(); for (const x of w) m.set(x, (m.get(x) || 0) + 1);
    return Array.from(m, ([x, anzahl]) => ({ x, anzahl })).sort((a, b) => a.x - b.x);
  };
  SL.imBand = (w) => { const m = SL.mittel(w), s = SL.stabw(w); return w.filter((x) => x >= m - s - 1e-9 && x <= m + s + 1e-9).length; };

  /* ---------- Datensätze (wie in der Präsentation) ---------- */
  const ausTabelle = (werte, anzahlen) => werte.flatMap((x, i) => Array(anzahlen[i]).fill(x));
  SL.datensaetze = [
    { id: "mehl", titel: "Mehl: gehäufter Löffel", einheit: "g", stellen: 1, min: 10, max: 20, schritt: 0.1, tick: 1,
      text: "Masse eines gehäuften Löffels Mehl, 10 Messungen.", werte: [14.2, 16.1, 12.8, 15.5, 16.2, 15.5, 14.1, 14.2, 12.4, 17.3] },
    { id: "dartA", titel: "Dart: Spieler A", einheit: "Punkte", stellen: 0, min: 0, max: 180, schritt: 5, tick: 20,
      text: "Punkte von Spieler A in 8 Runden.", werte: [125, 50, 75, 100, 125, 50, 100, 75] },
    { id: "dartB", titel: "Dart: Spieler B", einheit: "Punkte", stellen: 0, min: 0, max: 180, schritt: 5, tick: 20,
      text: "Punkte von Spieler B in 8 Runden.", werte: [150, 125, 150, 0, 25, 125, 125, 0] },
    { id: "baeckA", titel: "Brötchen: Bäckerei A", einheit: "g", stellen: 0, min: 40, max: 60, schritt: 1, tick: 2,
      text: "Gewichte von 6 Brötchen der Bäckerei A.", werte: [52, 48, 50, 51, 49, 50] },
    { id: "baeckB", titel: "Brötchen: Bäckerei B", einheit: "g", stellen: 0, min: 40, max: 60, schritt: 1, tick: 2,
      text: "Gewichte von 6 Brötchen der Bäckerei B.", werte: [55, 44, 50, 58, 42, 51] },
    { id: "noten", titel: "Klausurnoten", einheit: "", stellen: 0, min: 1, max: 6, schritt: 1, tick: 1,
      text: "Noten von 30 Klausuren (4 × 1, 7 × 2, 10 × 3, 5 × 4, 4 × 5, 0 × 6).", werte: ausTabelle([1, 2, 3, 4, 5, 6], [4, 7, 10, 5, 4, 0]) }
  ];
  SL.ds = (id) => SL.datensaetze.find((d) => d.id === id);
  SL.passend = { dartA: "dartB", dartB: "dartA", baeckA: "baeckB", baeckB: "baeckA" };

  // Achsenbereich für beliebige Werte: runde Grenzen und passende Teilstriche
  SL.bereichFuer = function (werte) {
    let lo = Math.min(...werte), hi = Math.max(...werte);
    if (hi - lo < 4) { lo -= 2; hi += 2; }
    const roh = (hi - lo) / 8, p = Math.pow(10, Math.floor(Math.log10(roh)));
    let tick = [1, 2, 5, 10].map((f) => f * p).find((t) => t >= roh);
    if (werte.every((x) => Number.isInteger(x))) tick = Math.max(1, tick);
    return { min: Math.floor(lo / tick) * tick, max: Math.ceil(hi / tick) * tick, tick };
  };

  // Wert auf das Raster des Datensatzes setzen
  SL.raste = (d, x) => glatt(Math.min(d.max, Math.max(d.min, Math.round((x - d.min) / d.schritt) * d.schritt + d.min)));

  /* ---------- Übungsaufgaben ---------- */
  SL.REIHE = ["mittel", "mittelH", "streu", "vergleich", "deuten", "mittel", "mittelH", "streu", "vergleich", "deuten"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  SL.toleranz = (soll) => Math.max(0.0051, 0.0025 * Math.abs(soll));
  const unterscheidbar = (a, b) => Math.abs(a - b) > 2.2 * SL.toleranz(Math.max(Math.abs(a), Math.abs(b)));
  const ablenker = (liste, wert) => liste.filter((f, i) => unterscheidbar(f.wert, wert) && liste.slice(0, i).every((g) => unterscheidbar(f.wert, g.wert)));
  const fmt = (x) => WZ.fmt(x, 2);
  const gleichZeichen = (x) => (Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? " = " : " ≈ ");

  const URLISTEN = [
    { text: "Ein Schüler misst seinen Schulweg an mehreren Tagen (in Minuten).", einheit: "min", erzeuge: (rng, n) => Array.from({ length: n }, () => ganz(rng, 14, 26)) },
    { text: "Die Weite von Papierfliegern wird gemessen (in m).", einheit: "m", erzeuge: (rng, n) => Array.from({ length: n }, () => ganz(rng, 30, 90) / 10) },
    { text: "Die Temperatur wird an mehreren Mittagen gemessen (in °C).", einheit: "°C", erzeuge: (rng, n) => Array.from({ length: n }, () => ganz(rng, 12, 24)) },
    { text: "Die Wartezeit an einer Kasse wird notiert (in min).", einheit: "min", erzeuge: (rng, n) => Array.from({ length: n }, () => ganz(rng, 1, 9)) }
  ];

  const TABELLEN = [
    { text: "In einem Kurs wurde nach der Anzahl der Geschwister gefragt.", merkmal: "Geschwister", werte: [0, 1, 2, 3, 4], bereich: [1, 9], max: [6, 9, 8, 4, 2] },
    { text: "Ein Würfel wurde mehrmals geworfen.", merkmal: "Augenzahl", werte: [1, 2, 3, 4, 5, 6], bereich: [1, 8] },
    { text: "Die Noten einer Klausur:", merkmal: "Note", werte: [1, 2, 3, 4, 5, 6], bereich: [0, 9], max: [5, 9, 9, 8, 4, 1] },
    { text: "Die Anzahl der Tore pro Spiel in einer Saison:", merkmal: "Tore", werte: [0, 1, 2, 3, 4, 5], bereich: [1, 8], max: [5, 8, 8, 6, 3, 2] }
  ];

  // Aussagen zu Kenngrößen: [Frage, richtig, [[falsch, Rückmeldung], …]]
  SL.AUSSAGEN = [
    ["Alle Werte eines Datensatzes werden um 3 erhöht. Was passiert?",
      "Der Mittelwert steigt um 3, die Standardabweichung bleibt gleich.",
      [["Mittelwert und Standardabweichung steigen beide um 3.", "Alle Werte verschieben sich gemeinsam: Die Abstände zum Mittelwert ändern sich nicht."],
       ["Beide Kenngrößen bleiben gleich.", "Der Mittelwert verschiebt sich mit den Werten um 3."]]],
    ["Alle Werte eines Datensatzes werden verdoppelt. Was passiert mit der Standardabweichung?",
      "Sie verdoppelt sich.",
      [["Sie bleibt gleich.", "Auch die Abstände zum Mittelwert verdoppeln sich."],
       ["Sie vervierfacht sich.", "Die Varianz vervierfacht sich. Die Standardabweichung ist ihre Wurzel und verdoppelt sich."]]],
    ["Was bedeutet s = 0?",
      "Alle Werte sind gleich.",
      [["Der Mittelwert ist 0.", "s misst die Streuung, nicht die Lage. Die Werte können alle z. B. 5 sein."],
       ["Die Abweichungen vom Mittelwert heben sich gegenseitig auf.", "Das gilt für jeden Datensatz: Die Abweichungen summieren sich immer zu 0. Durch das Quadrieren heben sie sich bei s nicht auf."]]],
    ["Zu einem Datensatz kommt ein Wert hinzu, der sehr weit vom Mittelwert entfernt ist. Was passiert mit der Standardabweichung?",
      "Sie wird größer.",
      [["Sie bleibt gleich, weil nur ein Wert hinzukommt.", "Ein weit entfernter Wert hat eine große quadratische Abweichung und vergrößert s deutlich."],
       ["Sie wird kleiner, weil man durch mehr Werte teilt.", "Der Nenner wächst nur wenig, die neue quadratische Abweichung ist aber sehr groß."]]],
    ["Was bedeutet der Ausdruck x₁ + x₂ + … + x₈ geschrieben mit dem Summenzeichen?",
      "∑ xᵢ für i = 1 bis 8",
      [["∑ i für i = 1 bis 8", "Summiert werden die Werte xᵢ, nicht die Nummern i."],
       ["8 · xᵢ", "Die Werte xᵢ sind verschieden; man addiert alle acht einzeln."]]],
    ["Warum quadriert man bei der Varianz die Abweichungen vom Mittelwert?",
      "Sonst würden sich positive und negative Abweichungen gegenseitig aufheben.",
      [["Damit das Ergebnis größer und besser ablesbar wird.", "Ohne Quadrieren ergibt die Summe der Abweichungen immer 0."],
       ["Weil die Einheit dann gleich bleibt.", "Gerade durch das Quadrieren ändert sich die Einheit (z. B. g²). Deshalb zieht man für s die Wurzel."]]],
    ["Zwei Bäckereien verkaufen Brötchen mit gleichem mittlerem Gewicht. Bei Bäckerei A ist s = 1,3 g, bei B ist s = 5,6 g. Was folgt?",
      "Die Brötchen von A sind gleichmäßiger schwer.",
      [["Die Brötchen von B sind im Mittel schwerer.", "Der Mittelwert ist gleich. s beschreibt nur die Streuung."],
       ["Bei A gibt es mehr Brötchen.", "s hängt nicht von der Anzahl ab, sondern davon, wie stark die Gewichte schwanken."]]]
  ];

  SL.aufgabe = function (typ, rng) {
    if (typ === "mittel") {
      for (let v = 0; v < 100; v++) {
        const k = WZ.wahl(rng, URLISTEN), n = ganz(rng, 5, 8), w = k.erzeuge(rng, n);
        const m = SL.mittel(w);
        const sortiert = w.slice().sort((a, b) => a - b);
        const median = n % 2 ? sortiert[(n - 1) / 2] : (sortiert[n / 2 - 1] + sortiert[n / 2]) / 2;
        const fehler = ablenker([
          { wert: SL.summe(w) / (n - 1), text: "Du hast durch " + (n - 1) + " geteilt. Es sind " + n + " Werte." },
          { wert: (sortiert[0] + sortiert[n - 1]) / 2, text: "Das ist die Mitte zwischen kleinstem und größtem Wert. Für den Mittelwert addiert man alle Werte." },
          { wert: SL.summe(w), text: "Das ist die Summe. Teile noch durch die Anzahl n = " + n + "." }
        ], m);
        if (Math.abs(median - m) < 1e-9) continue;
        return { typ, art: "zahl", text: k.text, frage: "Berechne den Mittelwert x̄.", werte: w, einheit: k.einheit, loesung: m, fehler,
          tipp: "Addiere alle Werte und teile durch ihre Anzahl.",
          weg: "x̄ = (" + w.map((x) => WZ.fmt(x, 2)).join(" + ") + ") / " + n + " = " + WZ.fmt(SL.summe(w), 2) + " / " + n + gleichZeichen(m) + fmt(m) };
      }
    }
    if (typ === "mittelH") {
      for (let v = 0; v < 100; v++) {
        const k = WZ.wahl(rng, TABELLEN);
        const anz = k.werte.map((_, i) => ganz(rng, Math.min(k.bereich[0], k.max ? k.max[i] : 9), k.max ? Math.min(k.bereich[1], k.max[i]) : k.bereich[1]));
        const w = ausTabelle(k.werte, anz), n = w.length;
        if (n < 12) continue;
        const m = SL.mittel(w);
        const besetzt = k.werte.filter((_, i) => anz[i] > 0);
        const fehler = ablenker([
          { wert: besetzt.reduce((s, x) => s + x, 0) / besetzt.length, text: "Du hast nur die Ausprägungen gemittelt. Jeder Wert muss mit seiner Anzahl gewichtet werden." },
          { wert: n / k.werte.length, text: "Das ist die mittlere Anzahl. Gesucht ist der Mittelwert des Merkmals: Summe aus Wert · Anzahl, geteilt durch n." },
          { wert: SL.summe(w) / k.werte.length, text: "Teile durch die Anzahl aller Daten n = " + n + ", nicht durch die Anzahl der Spalten." }
        ], m);
        return { typ, art: "zahl", text: k.text, frage: "Berechne den Mittelwert x̄.", tabelle: { merkmal: k.merkmal, werte: k.werte, anzahl: anz },
          werte: w, loesung: m, fehler, einheit: "",
          tipp: "Multipliziere jeden Wert mit seiner Anzahl, addiere und teile durch die Gesamtzahl n = " + n + ". Oder: x̄ = ∑ hᵢ · xᵢ.",
          weg: "x̄ = (" + k.werte.map((x, i) => anz[i] + " · " + x).join(" + ") + ") / " + n + " = " + SL.summe(w) + "/" + n + gleichZeichen(m) + fmt(m) };
      }
    }
    if (typ === "streu") {
      for (let v = 0; v < 200; v++) {
        const kx = WZ.wahl(rng, [["Die Punktzahlen bei einem Test:", 12, 24], ["Die Anzahl der Liegestütze an mehreren Tagen:", 15, 40],
          ["Die Höhe von Zimmerpflanzen (in cm):", 20, 60], ["Der Ruhepuls (Schläge pro Minute) an mehreren Tagen:", 64, 80]]);
        const n = ganz(rng, 4, 6), basis = ganz(rng, kx[1], kx[2]);
        const w = Array.from({ length: n }, () => basis + ganz(rng, -6, 6));
        const m = SL.mittel(w), s2 = SL.varianz(w), s = Math.sqrt(s2);
        if (s < 1.2 || Math.abs(m * 10 - Math.round(m * 10)) > 1e-9) continue; // Mittelwert mit höchstens einer Nachkommastelle
        const fehler = ablenker([
          { wert: s2, text: "Das ist die Varianz s². Die Standardabweichung ist die Wurzel daraus." },
          { wert: Math.sqrt((s2 * n) / (n - 1)), text: "Du hast durch n − 1 = " + (n - 1) + " geteilt (am WTR: sx). Hier gilt s² = 1/n · ∑ (xᵢ − x̄)², am WTR σx." },
          { wert: w.reduce((t, x) => t + Math.abs(x - m), 0) / n, text: "Das ist die mittlere Abweichung ohne Quadrieren. Quadriere die Abweichungen, mittle sie und ziehe dann die Wurzel." }
        ], s);
        const quad = w.map((x) => glatt((x - m) * (x - m)));
        return { typ, art: "zahl", text: kx[0], frage: "Berechne die Standardabweichung s.", werte: w, einheit: "", loesung: s, fehler,
          tipp: "Erst x̄ berechnen, dann die Abweichungen xᵢ − x̄ quadrieren, deren Mittelwert ist s², und daraus die Wurzel ziehen.",
          weg: "x̄ = " + WZ.fmt(m, 2) + "; s² = (" + quad.map((q) => WZ.fmt(q, 2)).join(" + ") + ") / " + n + " = " + WZ.fmt(s2, 4) + "; s = √s² ≈ " + fmt(s) };
      }
    }
    if (typ === "vergleich") {
      for (let v = 0; v < 200; v++) {
        const n = 8, m = WZ.wahl(rng, [20, 30, 40, 50]);
        const abw = (breite) => { const h = Array.from({ length: n / 2 }, () => ganz(rng, 0, breite)); return h.concat(h.map((x) => -x)); };
        const art = WZ.wahl(rng, ["streu", "streu", "schieb"]);
        let A, B;
        if (art === "streu") { A = mischen(rng, abw(3)).map((x) => m + x); B = mischen(rng, abw(9)).map((x) => m + x); if (rng() < 0.5) [A, B] = [B, A]; }
        else { A = mischen(rng, abw(6)).map((x) => m + x); const c = WZ.wahl(rng, [5, 8, 10]); B = mischen(rng, A.map((x) => x + c)); }
        const sA = SL.stabw(A), sB = SL.stabw(B);
        if (art === "streu" && Math.max(sA, sB) < 1.6 * Math.min(sA, sB)) continue;
        if (Math.min(sA, sB) < 1) continue;
        const ziel = Math.abs(sA - sB) < 1e-9 ? "gleich" : sA > sB ? "A" : "B";
        const rueck = {
          A: ziel === "gleich" ? "Die Werte von B sind nur verschoben. Die Abstände zum eigenen Mittelwert sind gleich, also auch s." : "Die Werte von A liegen enger um den Mittelwert.",
          B: ziel === "gleich" ? "Die Werte von B sind nur verschoben. Die Abstände zum eigenen Mittelwert sind gleich, also auch s." : "Die Werte von B liegen enger um den Mittelwert.",
          gleich: art === "streu" ? "Der Mittelwert ist gleich, die Streuung aber nicht: Vergleiche, wie weit die Punkte vom Mittelwert entfernt liegen." : ""
        };
        delete rueck[ziel];
        return { typ, art: "auswahl", text: "Zwei Datensätze A und B mit je " + n + " Werten sind im Punktdiagramm dargestellt.",
          frage: "Welcher Datensatz hat die größere Standardabweichung?", A, B, ziel,
          optionen: [{ id: "A", text: "A" }, { id: "B", text: "B" }, { id: "gleich", text: "Beide gleich" }], rueck,
          tipp: "Achte nicht auf die Lage der Punkte, sondern darauf, wie weit sie von ihrem eigenen Mittelwert entfernt liegen.",
          weg: "A: x̄ = " + WZ.fmt(SL.mittel(A), 2) + ", s ≈ " + fmt(sA) + " · B: x̄ = " + WZ.fmt(SL.mittel(B), 2) + ", s ≈ " + fmt(sB) };
      }
    }
    if (typ === "deuten") {
      const [frage, richtig, falsch] = WZ.wahl(rng, SL.AUSSAGEN);
      return { typ, art: "auswahl", text: "", frage, ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })),
        rueck: Object.fromEntries(falsch), tipp: "Der Mittelwert beschreibt die Lage, die Standardabweichung die Streuung um den Mittelwert.", weg: richtig };
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  SL.runde = function (rng) {
    const gesehen = new Set();
    return SL.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = SL.aufgabe(typ, rng);
        const key = typ + "|" + (typ === "deuten" ? a.frage : a.text + (a.werte || a.A || []).join() + "|" + (a.B || []).join());
        const k2 = typ === "mittel" || typ === "mittelH" ? typ + "|" + a.text : "";
        if (gesehen.has(key) || (k2 && gesehen.has(k2))) continue;
        gesehen.add(key); if (k2) gesehen.add(k2);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  SL.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. 14,83." };
    if (Math.abs(x - a.loesung) <= SL.toleranz(a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= SL.toleranz(f.wert)) return { status: "falsch", text: f.text };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Rechnung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = SL;
  else root.SL = SL;
})(typeof window !== "undefined" ? window : globalThis);
