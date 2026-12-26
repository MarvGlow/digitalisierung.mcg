/* Werkzeug 3: Zufallsmaschine – Simulieren und Schätzen (Kapitel VII.4)
   Reine Funktionen ohne Oberfläche (im Browser: window.ZM, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const ZM = {};

  /* ---------- Zufallsexperimente ---------- */
  // ziehe(rng) liefert { i: Index des Ausgangs, zeige: kurze Anzeige, extra?: Zusatzdaten }
  const nachP = (rng, ps) => { let u = rng(), s = 0; for (let i = 0; i < ps.length; i++) { s += ps[i]; if (u < s) return i; } return ps.length - 1; };
  const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

  ZM.experimente = [
    { id: "wuerfel", titel: "Würfel (fair)", text: "Ein normaler Würfel wird geworfen.",
      ausgaenge: [1, 2, 3, 4, 5, 6].map((k) => ({ text: "Augenzahl " + k, kurz: String(k), p: 1 / 6 })), bekannt: true },
    { id: "muenze", titel: "Münze", text: "Eine Münze wird geworfen.",
      ausgaenge: [{ text: "Kopf", kurz: "K", p: 0.5 }, { text: "Zahl", kurz: "Z", p: 0.5 }], bekannt: true },
    { id: "zwecke", titel: "Reißzwecke", text: "Eine Reißzwecke wird geworfen. Sie landet auf dem Kopf oder auf der Seite.",
      ausgaenge: [{ text: "Kopf", kurz: "Kopf", p: 0.62 }, { text: "Seite", kurz: "Seite", p: 0.38 }], bekannt: false },
    { id: "quader", titel: "Quader als Würfel", text: "Ein Quader mit den Augenzahlen 1 bis 6 wird geworfen. Gegenüberliegende Seiten ergeben zusammen 7.",
      ausgaenge: [0.13, 0.10, 0.27, 0.27, 0.10, 0.13].map((p, k) => ({ text: "Augenzahl " + (k + 1), kurz: String(k + 1), p })), bekannt: false },
    { id: "monate", titel: "Geburtsmonate (5 Personen)", text: "Für 5 Personen wird je eine Zufallszahl von 1 bis 12 als Geburtsmonat erzeugt. Haben mindestens zwei denselben Monat?",
      ausgaenge: [{ text: "mindestens zwei gleich", kurz: "ja", p: 1 - (12 * 11 * 10 * 9 * 8) / Math.pow(12, 5) },
                  { text: "alle verschieden", kurz: "nein", p: (12 * 11 * 10 * 9 * 8) / Math.pow(12, 5) }], bekannt: true,
      exakt: "1 − (12 · 11 · 10 · 9 · 8) / 12⁵" }
  ];
  ZM.exp = (id) => ZM.experimente.find((e) => e.id === id);

  ZM.ziehe = function (e, rng) {
    if (e.id === "monate") {
      const z = Array.from({ length: 5 }, () => 1 + Math.floor(rng() * 12));
      const doppelt = new Set(z).size < 5;
      return { i: doppelt ? 0 : 1, zeige: z.join(" "), extra: z };
    }
    const i = nachP(rng, e.ausgaenge.map((a) => a.p));
    return { i, zeige: e.ausgaenge[i].kurz };
  };
  ZM.MONATE = MONATE;

  /* ---------- Versuchsreihen ---------- */
  ZM.MAX = 10000;
  // Messpunkte für den Verlauf: bis 100 jeder Wurf, bis 1000 jeder 5., danach jeder 50.
  ZM.messpunkt = (n) => n <= 100 || (n <= 1000 && n % 5 === 0) || n % 50 === 0;
  ZM.neueReihe = (e) => ({ n: 0, abs: e.ausgaenge.map(() => 0), verlauf: [], letzte: [] });
  ZM.werfe = function (reihe, e, k, rng) {
    k = Math.min(k, ZM.MAX - reihe.n);
    for (let j = 0; j < k; j++) {
      const w = ZM.ziehe(e, rng);
      reihe.abs[w.i]++; reihe.n++;
      reihe.letzte.push(w); if (reihe.letzte.length > 12) reihe.letzte.shift();
      if (ZM.messpunkt(reihe.n)) reihe.verlauf.push([reihe.n, reihe.abs.slice()]);
    }
    return k;
  };
  ZM.rel = (reihe, i) => (reihe.n ? reihe.abs[i] / reihe.n : NaN);
  // zusammengefasste Reihen
  ZM.gesamt = function (reihen) {
    const abs = reihen[0].abs.map((_, i) => reihen.reduce((s, r) => s + r.abs[i], 0));
    return { n: reihen.reduce((s, r) => s + r.n, 0), abs };
  };

  /* ---------- Übungsaufgaben ---------- */
  ZM.REIHE = ["relH", "zuordnung", "glgz", "auswerten", "schaetz", "relH", "zuordnung", "glgz", "auswerten", "schaetz"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const binom = (rng, n, p) => { let k = 0; for (let i = 0; i < n; i++) if (rng() < p) k++; return k; };
  const multinom = (rng, n, ps) => { const a = ps.map(() => 0); for (let i = 0; i < n; i++) a[nachP(rng, ps)]++; return a; };
  const unterscheidbar = (a, b) => Math.abs(a - b) > 0.012;
  // nur Ablenker, die sich von der Lösung und voneinander deutlich unterscheiden
  const ablenker = (liste, wert) => liste.filter((f, i) => unterscheidbar(f.wert, wert) && liste.slice(0, i).every((g) => unterscheidbar(f.wert, g.wert)));

  const ZWEI = [
    { ding: "Eine Reißzwecke", a: "Kopf", b: "Seite", p: 0.62, verb: "landete", satz: (n, k, a) => "Eine Reißzwecke wurde " + n + "-mal geworfen. Sie landete " + k + "-mal auf dem " + a + "." , frage: "Kopf" },
    { ding: "Ein Kronkorken", a: "Rücken", b: "Zacken", p: 0.35, satz: (n, k) => "Ein Kronkorken wurde " + n + "-mal geworfen. Er landete " + k + "-mal auf dem Rücken.", frage: "Rücken" },
    { ding: "Ein Legostein", a: "Noppen oben", b: "anders", p: 0.55, satz: (n, k) => "Ein Legostein wurde " + n + "-mal geworfen. " + k + "-mal lag er mit den Noppen nach oben.", frage: "Noppen oben" },
    { ding: "Eine Spielfigur", a: "stehend", b: "liegend", p: 0.4, satz: (n, k) => "Eine Spielfigur wurde " + n + "-mal geworfen. " + k + "-mal blieb sie stehen.", frage: "stehend" }
  ];

  const QUADER_EREIGNISSE = [
    { text: "gerade Augenzahl", menge: [2, 4, 6], laplace: 1 / 2 },
    { text: "Augenzahl größer als 4", menge: [5, 6], laplace: 1 / 3 },
    { text: "Augenzahl 3 oder 4", menge: [3, 4], laplace: 1 / 3 },
    { text: "keine 3", menge: [1, 2, 4, 5, 6], laplace: 5 / 6 },
    { text: "Augenzahl höchstens 2", menge: [1, 2], laplace: 1 / 3 },
    { text: "Augenzahl 1 oder 6", menge: [1, 6], laplace: 1 / 3 }
  ];

  // Aussagen zum Gesetz der großen Zahlen und zu Simulationen: [Frage, richtig, [[falsch, Rückmeldung], …]]
  ZM.AUSSAGEN = [
    ["Eine Münze zeigte fünfmal hintereinander Kopf. Was gilt für den sechsten Wurf?",
      "Kopf und Zahl sind weiterhin gleich wahrscheinlich.",
      [["Zahl ist jetzt wahrscheinlicher, weil sich die Ergebnisse ausgleichen müssen.", "Die Münze hat kein Gedächtnis: Jeder Wurf ist unabhängig von den vorherigen."],
       ["Kopf ist jetzt wahrscheinlicher, weil die Münze gerade eine Kopf-Serie hat.", "Die Münze hat kein Gedächtnis: Jeder Wurf ist unabhängig von den vorherigen."]]],
    ["Gruppe A warf eine Reißzwecke 20-mal und erhielt h = 0,40 für „Kopf“. Gruppe B warf 2000-mal und erhielt h = 0,63. Welcher Schätzwert ist verlässlicher?",
      "Der Wert von Gruppe B, weil er auf viel mehr Würfen beruht.",
      [["Der Wert von Gruppe A, weil bei wenigen Würfen weniger Fehler passieren.", "Bei wenigen Würfen schwankt die relative Häufigkeit stark. Mehr Würfe liefern einen verlässlicheren Schätzwert."],
       ["Beide sind gleich verlässlich, es sind ja beides relative Häufigkeiten.", "Die Anzahl der Würfe entscheidet: Je größer n, desto verlässlicher der Schätzwert."]]],
    ["Was besagt das empirische Gesetz der großen Zahlen?",
      "Bei sehr vielen Wiederholungen stabilisiert sich die relative Häufigkeit.",
      [["Nach genügend vielen Würfen ist die relative Häufigkeit genau gleich der Wahrscheinlichkeit.", "Die relative Häufigkeit schwankt weiter, nur immer weniger. Genau gleich ist sie in der Regel nicht."],
       ["Bei vielen Würfen eines fairen Würfels werden die absoluten Häufigkeiten aller Augenzahlen gleich.", "Die relativen Häufigkeiten nähern sich an. Die absoluten Häufigkeiten unterscheiden sich weiterhin."]]],
    ["Ein Würfel wird 60-mal geworfen. Die Sechs fällt 14-mal. Was folgt daraus?",
      "Das kann auch bei einem fairen Würfel gut passieren.",
      [["Der Würfel ist unfair, denn bei einem fairen Würfel fällt die Sechs genau 10-mal.", "Auch bei einem fairen Würfel schwanken die Häufigkeiten. 14 statt 10 Sechsen bei 60 Würfen ist nicht ungewöhnlich."],
       ["Die Wahrscheinlichkeit für eine Sechs beträgt bei diesem Würfel genau 14/60.", "14/60 ist nur ein Schätzwert, und bei 60 Würfen ist er noch recht ungenau."]]],
    ["Wozu simuliert man ein Zufallsexperiment?",
      "Um Wahrscheinlichkeiten zu schätzen, die man nicht oder nur schwer berechnen kann.",
      [["Um Wahrscheinlichkeiten exakt zu berechnen.", "Eine Simulation liefert relative Häufigkeiten, also Schätzwerte, keine exakten Werte."],
       ["Weil eine Simulation bei jeder Durchführung dasselbe Ergebnis liefert.", "Simulationen beruhen auf Zufallszahlen: Jede Durchführung liefert etwas andere Werte."]]],
    ["Drei Gruppen warfen je 1000-mal eine Reißzwecke und erhielten für „Kopf“ h = 0,61, 0,64 und 0,62. Welcher Schätzwert ist am besten?",
      "Etwa 0,62, die relative Häufigkeit aller 3000 Würfe zusammen.",
      [["0,64, weil das der größte Wert ist.", "Der größte Wert ist nicht verlässlicher. Am besten fasst man alle Würfe zusammen."],
       ["Man kann nichts schätzen, weil die Werte verschieden sind.", "Kleine Unterschiede sind normal. Fasst man alle 3000 Würfe zusammen, erhält man einen guten Schätzwert."]]]
  ];

  const ZUORDNUNG_KONTEXTE = [
    { satz: (p) => "Eine Basketballspielerin trifft beim Freiwurf mit der Wahrscheinlichkeit " + p + ".", treffer: "Treffer", sonst: "Fehlwurf" },
    { satz: (p) => "Ein Samenkorn keimt mit der Wahrscheinlichkeit " + p + ".", treffer: "keimt", sonst: "keimt nicht" },
    { satz: (p) => "Ein Glücksrad bleibt mit der Wahrscheinlichkeit " + p + " auf Rot stehen.", treffer: "Rot", sonst: "nicht Rot" },
    { satz: (p) => "Ein Bauteil ist mit der Wahrscheinlichkeit " + p + " defekt.", treffer: "defekt", sonst: "in Ordnung" }
  ];

  const bereich = (a, b) => (a === b ? String(a) : a + " bis " + b);

  ZM.aufgabe = function (typ, rng) {
    if (typ === "relH") {
      const k0 = WZ.wahl(rng, ZWEI), n = WZ.wahl(rng, [50, 80, 200, 250, 400, 500]);
      let k; do { k = binom(rng, n, k0.p); } while (k === 0 || k === n);
      const wert = k / n;
      const fehler = [
        { wert: k / (n - k), text: "Du hast durch die Anzahl der anderen Ergebnisse geteilt. Teile durch die Gesamtzahl der Würfe." },
        { wert: (n - k) / n, text: "Das ist die relative Häufigkeit des anderen Ergebnisses." },
        { wert: n / k, text: "Zähler und Nenner sind vertauscht: relative Häufigkeit = <span class=\"bruch\"><span>Anzahl</span><span>Gesamtzahl</span></span>." }
      ];
      return { typ, art: "zahl", text: k0.satz(n, k, k0.a), frage: "Berechne die relative Häufigkeit für „" + k0.frage + "“.",
        loesung: wert, fehler: ablenker(fehler, wert), tabelle: { kopf: [k0.a, k0.b, "gesamt"], zeilen: [["absolute Häufigkeit", k, n - k, n]] },
        tipp: "Relative Häufigkeit = <span class=\"bruch\"><span>absolute Häufigkeit</span><span>Anzahl aller Würfe</span></span>",
        weg: "h = " + k + "/" + n + " = " + WZ.fmtP(wert) };
    }
    if (typ === "schaetz") {
      const n = WZ.wahl(rng, [200, 400, 500, 1000]);
      const ps = ZM.exp("quader").ausgaenge.map((a) => a.p);
      const abs = multinom(rng, n, ps);
      const ev = WZ.wahl(rng, QUADER_EREIGNISSE);
      const k = ev.menge.reduce((s, z) => s + abs[z - 1], 0), wert = k / n;
      const fehler = [{ wert: ev.laplace, text: "Das wäre der Wert für einen fairen Würfel. Der Quader ist nicht fair: Nutze die gemessenen Häufigkeiten." }];
      if (ev.menge.length > 1) fehler.push({ wert: abs[ev.menge[0] - 1] / n, text: "Das ist nur die relative Häufigkeit von Augenzahl " + ev.menge[0] + ". Addiere alle passenden Augenzahlen." });
      if (ev.menge.length === 5) fehler.push({ wert: 1 - wert, text: "Das ist die relative Häufigkeit des Gegenereignisses." });
      return { typ, art: "zahl", text: "Ein Quader mit den Augenzahlen 1 bis 6 wurde " + n + "-mal geworfen.",
        frage: "Schätze die Wahrscheinlichkeit für „" + ev.text + "“.", loesung: wert,
        fehler: ablenker(fehler, wert),
        tabelle: { kopf: ["1", "2", "3", "4", "5", "6"], zeilen: [["absolute Häufigkeit"].concat(abs)], markiert: ev.menge.map((z) => z - 1) },
        tipp: "Addiere die absoluten Häufigkeiten der passenden Augenzahlen und teile durch " + n + ".",
        weg: "P ≈ (" + ev.menge.map((z) => abs[z - 1]).join(" + ") + ") / " + n + " = " + k + "/" + n + " = " + WZ.fmtP(wert) };
    }
    if (typ === "glgz") {
      const [frage, richtig, falsch] = WZ.wahl(rng, ZM.AUSSAGEN);
      return { typ, art: "auswahl", text: "", frage, ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })),
        rueck: Object.fromEntries(falsch), tipp: "Denke an das Gesetz der großen Zahlen: Mit wachsender Anzahl der Versuche schwankt die relative Häufigkeit immer weniger.",
        weg: richtig };
    }
    if (typ === "zuordnung") {
      const kx = WZ.wahl(rng, ZUORDNUNG_KONTEXTE);
      if (rng() < 0.6) {
        const z = WZ.wahl(rng, [1, 2, 3, 4, 6, 7, 8, 9]); // Anzahl der Ziffern für „Treffer“
        const opt = [
          { id: "r", text: kx.treffer + " bei " + bereich(0, z - 1), anzahl: z },
          { id: "f1", text: kx.treffer + " bei " + bereich(0, z), anzahl: z + 1, rueck: "Das sind " + (z + 1) + " von 10 Ziffern, also " + (z + 1) * 10 + " %." },
          null,
          { id: "f3", text: kx.treffer + " bei " + bereich(z, 9), anzahl: 10 - z, rueck: "Das sind " + (10 - z) + " von 10 Ziffern, also " + (10 - z) * 10 + " %. Hier sind " + kx.treffer + " und " + kx.sonst + " vertauscht." }
        ];
        // dritter Ablenker: eine Ziffer zu wenig (bei z = 1: eine zu viel mehr)
        opt[2] = z > 1 ? { id: "f2", text: kx.treffer + " bei " + bereich(1, z - 1), anzahl: z - 1, rueck: "Das sind nur " + (z - 1) + " von 10 Ziffern, also " + (z - 1) * 10 + " %." }
                       : { id: "f2", text: kx.treffer + " bei 0 bis 2", anzahl: 3, rueck: "Das sind 3 von 10 Ziffern, also 30 %." };
        const p = WZ.fmtP(z / 10);
        return { typ, art: "auswahl", text: kx.satz(p) + " Simuliert wird mit Zufallsziffern von 0 bis 9, z. B. RanInt(0; 9).",
          frage: "Welche Zuordnung passt?", ziel: "r", optionen: mischen(rng, opt).map((o) => ({ id: o.id, text: o.text })),
          rueck: Object.fromEntries(opt.filter((o) => o.id !== "r").map((o) => [o.id, o.rueck])),
          ziffern: { von: 0, bis: 9, treffer: z }, tipp: "Jede Ziffer von 0 bis 9 tritt mit 10 % auf. Wie viele Ziffern braucht man für " + WZ.fmtProzent(z / 10, 0) + "?",
          weg: "Wahrscheinlichkeit " + p + " = " + z + " von 10 Ziffern: " + kx.treffer + " bei " + bereich(0, z - 1) + ", " + kx.sonst + " bei " + bereich(z, 9) + "." };
      }
      const z = WZ.wahl(rng, [15, 25, 35, 45, 55, 65, 85]);
      const opt = [
        { id: "r", text: kx.treffer + " bei 1 bis " + z },
        { id: "f1", text: kx.treffer + " bei 1 bis " + (z + 1), rueck: "Das sind " + (z + 1) + " von 100 Zahlen, also " + (z + 1) + " %." },
        { id: "f2", text: kx.treffer + " bei " + z + " bis 100", rueck: "Das sind " + (101 - z) + " von 100 Zahlen, also " + (101 - z) + " %." },
        { id: "f3", text: kx.treffer + " bei 1 bis " + (100 - z), rueck: "Das sind " + (100 - z) + " %. Hier sind " + kx.treffer + " und " + kx.sonst + " vertauscht." }
      ];
      const p = WZ.fmtP(z / 100);
      return { typ, art: "auswahl", text: kx.satz(p) + " Simuliert wird mit Zufallszahlen von 1 bis 100, z. B. RanInt(1; 100).",
        frage: "Welche Zuordnung passt?", ziel: "r", optionen: mischen(rng, opt).map((o) => ({ id: o.id, text: o.text })),
        rueck: Object.fromEntries(opt.filter((o) => o.id !== "r").map((o) => [o.id, o.rueck])),
        ziffern: { von: 1, bis: 100, treffer: z }, tipp: "Jede Zahl von 1 bis 100 tritt mit 1 % auf. Wie viele Zahlen braucht man für " + z + " %?",
        weg: "Wahrscheinlichkeit " + p + " = " + z + " von 100 Zahlen: " + kx.treffer + " bei 1 bis " + z + ", " + kx.sonst + " bei " + (z + 1) + " bis 100." };
    }
    if (typ === "auswerten") {
      for (let v = 0; v < 200; v++) {
        const t = WZ.wahl(rng, [6, 7, 8]), m = WZ.wahl(rng, [3, 4]);
        const ev = WZ.wahl(rng, [
          { text: "mindestens 2 Treffer", f: (k) => k >= 2 }, { text: "genau 2 Treffer", f: (k) => k === 2 },
          { text: "höchstens 1 Treffer", f: (k) => k <= 1 }, { text: "lauter Treffer", f: (k) => k === m },
          { text: "mindestens 3 Treffer", f: (k) => k >= 3 }
        ].filter((e) => !(m === 3 && e.text === "mindestens 3 Treffer")));
        const zeilen = Array.from({ length: 20 }, () => Array.from({ length: m }, () => Math.floor(rng() * 10)));
        const zaehle = (grenze) => zeilen.filter((z) => ev.f(z.filter((d) => d < grenze).length)).length;
        const k = zaehle(t);
        if (k < 3 || k > 17) continue;
        const wert = k / 20;
        const fehler = [
          { wert: zaehle(t + 1) / 20, text: "Achtung: Treffer sind nur die Ziffern 0 bis " + (t - 1) + "." },
          { wert: 1 - wert, text: "Das ist die relative Häufigkeit des Gegenereignisses." }
        ];
        return { typ, art: "zahl",
          text: "Ein Spieler verwandelt einen Elfmeter mit der Wahrscheinlichkeit " + WZ.fmtP(t / 10) + ". Er schießt " + m + "-mal. Simulation: Jede Zeile enthält " + m + " Zufallsziffern; die Ziffern 0 bis " + (t - 1) + " bedeuten Treffer.",
          frage: "Schätze mit den 20 Zeilen die Wahrscheinlichkeit für „" + ev.text + "“.", loesung: wert, fehler: ablenker(fehler, wert),
          zeilen, treffergrenze: t, passend: zeilen.map((z) => ev.f(z.filter((d) => d < t).length)),
          tipp: "Zähle in jeder Zeile die Ziffern von 0 bis " + (t - 1) + ". Wie viele Zeilen passen zum Ereignis?",
          weg: k + " von 20 Zeilen passen: P ≈ " + k + "/20 = " + WZ.fmtP(wert) };
      }
      throw new Error("keine passende Simulation gefunden");
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  ZM.runde = function (rng) {
    const gesehen = new Set();
    return ZM.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = ZM.aufgabe(typ, rng);
        const key = typ + "|" + (a.art === "auswahl" ? a.frage + a.text : a.text + a.frage);
        const glgzKey = typ === "glgz" ? "f|" + a.frage : "";
        if (gesehen.has(key) || (glgzKey && gesehen.has(glgzKey))) continue;
        gesehen.add(key); if (glgzKey) gesehen.add(glgzKey);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  // Antwort prüfen: { status: 'ok' | 'falsch' | 'ungueltig', text }
  ZM.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. 0,35 oder 35 % oder 7/20." };
    // auf zwei Nachkommastellen gerundete Werte gelten als richtig
    if (Math.abs(x - a.loesung) <= 0.0051) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= 0.0051) return { status: "falsch", text: f.text };
    if (x < 0 || x > 1) return { status: "falsch", text: Number.isInteger(x) ? "Das ist eine absolute Häufigkeit. Gesucht ist ein Anteil zwischen 0 und 1." : "Eine relative Häufigkeit liegt immer zwischen 0 und 1." };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Rechnung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = ZM;
  else root.ZM = ZM;
})(typeof window !== "undefined" ? window : globalThis);
