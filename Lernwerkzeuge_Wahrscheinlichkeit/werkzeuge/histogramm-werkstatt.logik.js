/* Werkzeug 7: Histogramm-Werkstatt – Histogramme, Erwartungswert, kumulierte Wahrscheinlichkeiten,
   Standardabweichung (Kapitel VIII.2 bis VIII.4)
   Reine Funktionen ohne Oberfläche (im Browser: window.HW, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const HW = {};

  /* ---------- Binomialverteilung (stabil bis n = 200) ---------- */
  const LNF = [0]; for (let i = 1; i <= 200; i++) LNF[i] = LNF[i - 1] + Math.log(i);
  HW.nUeberK = (n, k) => (k < 0 || k > n ? 0 : Math.round(Math.exp(LNF[n] - LNF[k] - LNF[n - k])));
  HW.B = function (n, p, k) {
    if (k < 0 || k > n) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(LNF[n] - LNF[k] - LNF[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
  };
  HW.verteilung = (n, p) => Array.from({ length: n + 1 }, (_, k) => HW.B(n, p, k));
  HW.F = function (n, p, k) {
    if (k < 0) return 0;
    if (k >= n) return 1;
    let s = 0; for (let j = 0; j <= k; j++) s += HW.B(n, p, j);
    return Math.min(1, s);
  };
  HW.mu = (n, p) => n * p;
  // Stelle der höchsten Säule
  HW.modus = (n, p) => { let best = 0; for (let k = 1; k <= n; k++) if (HW.B(n, p, k) > HW.B(n, p, best) + 1e-15) best = k; return best; };
  HW.sigma = (n, p) => Math.sqrt(n * p * (1 - p));

  /* ---------- Ereignisse: Text → Bedeutung → Berechnung mit F ---------- */
  // art: genau | hoechstens | weniger | mindestens | mehr | zwischen
  HW.ARTEN = [
    { id: "genau", text: "genau k" }, { id: "hoechstens", text: "höchstens k" }, { id: "weniger", text: "weniger als k" },
    { id: "mindestens", text: "mindestens k" }, { id: "mehr", text: "mehr als k" }, { id: "zwischen", text: "zwischen a und b" }
  ];
  // Grenzen [von, bis] der Werte von X, die zum Ereignis gehören
  HW.grenzen = function (e, n) {
    switch (e.art) {
      case "genau": return [e.k, e.k];
      case "hoechstens": return [0, e.k];
      case "weniger": return [0, e.k - 1];
      case "mindestens": return [e.k, n];
      case "mehr": return [e.k + 1, n];
      case "zwischen": return [Math.min(e.a, e.b), Math.max(e.a, e.b)];
    }
  };
  HW.wahrsch = function (e, n, p) {
    const [a, b] = HW.grenzen(e, n);
    if (a > b) return 0;
    return Math.max(0, HW.F(n, p, b) - HW.F(n, p, a - 1));
  };
  HW.wort = function (e) {
    switch (e.art) {
      case "genau": return "genau " + e.k;
      case "hoechstens": return "höchstens " + e.k;
      case "weniger": return "weniger als " + e.k;
      case "mindestens": return "mindestens " + e.k;
      case "mehr": return "mehr als " + e.k;
      case "zwischen": return "zwischen " + Math.min(e.a, e.b) + " und " + Math.max(e.a, e.b) + " (einschließlich)";
    }
  };
  HW.bedeutung = function (e, n) {
    const [a, b] = HW.grenzen(e, n);
    if (e.art === "genau") return "X = " + e.k;
    if (a === 0) return "X ≤ " + b;
    if (b === n) return "X ≥ " + a;
    return a + " ≤ X ≤ " + b;
  };
  // Berechnung mit F als Text und benutzte F-Stellen
  HW.formel = function (e, n) {
    const [a, b] = HW.grenzen(e, n);
    if (e.art === "genau") return { text: "B(" + e.k + ") = F(" + e.k + ") − F(" + (e.k - 1) + ")", stellen: [e.k, e.k - 1] };
    if (a === 0) return { text: "F(" + b + ")", stellen: [b] };
    if (b === n) return { text: "1 − F(" + (a - 1) + ")", stellen: [a - 1] };
    return { text: "F(" + b + ") − F(" + (a - 1) + ")", stellen: [b, a - 1] };
  };

  /* ---------- Darstellungsbereich ---------- */
  // sichtbarer Bereich von k: alles mit nennenswerter Wahrscheinlichkeit
  HW.bereich = function (n, p) {
    if (n <= 30) return [0, n];
    const m = n * p, s = Math.max(1, HW.sigma(n, p));
    return [Math.max(0, Math.floor(m - 5 * s)), Math.min(n, Math.ceil(m + 5 * s))];
  };

  /* ---------- Übungsaufgaben ---------- */
  HW.REIHE = ["mu_sigma", "formulierung", "kumuliert", "histo", "deuten", "mu_sigma", "formulierung", "kumuliert", "histo", "deuten"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  HW.toleranzP = (soll) => Math.max(0.00051, 0.005 * Math.abs(soll));
  HW.toleranzZ = (soll) => Math.max(0.0051, 0.0025 * Math.abs(soll));
  const ablenker = (liste, wert, tol) => liste.filter((f, i) => Math.abs(f.wert - wert) > 2.2 * tol(Math.max(Math.abs(f.wert), Math.abs(wert))) &&
    liste.slice(0, i).every((g) => Math.abs(f.wert - g.wert) > 2.2 * tol(Math.max(Math.abs(f.wert), Math.abs(g.wert)))));
  const kommaP = (p) => WZ.fmt(p, 4);
  HW.kommaP = kommaP;

  const KONTEXTE = [
    { satz: (n, p) => "Eine Maschine produziert Bauteile, von denen " + WZ.fmtProzent(p, 0) + " fehlerhaft sind. Es werden " + n + " Bauteile zufällig entnommen.", x: "Anzahl fehlerhafter Bauteile", ps: [0.05, 0.1, 0.2] },
    { satz: (n, p) => "Ein Medikament wirkt bei " + WZ.fmtProzent(p, 0) + " der Patienten. Es wird an " + n + " Patienten erprobt.", x: "Anzahl der Patienten, bei denen es wirkt", ps: [0.3, 0.6, 0.7, 0.8] },
    { satz: (n, p) => "Eine Basketballspielerin trifft " + WZ.fmtProzent(p, 0) + " ihrer Freiwürfe. Sie wirft " + n + "-mal.", x: "Anzahl der Treffer", ps: [0.6, 0.7, 0.75, 0.8] },
    { satz: (n, p) => "Ein Würfel wird " + n + "-mal geworfen.", x: "Anzahl der Sechsen", ps: [1 / 6] },
    { satz: (n, p) => WZ.fmtProzent(p, 0) + " der Bevölkerung tragen eine Brille. Es werden " + n + " Personen zufällig ausgewählt.", x: "Anzahl der Brillenträger", ps: [0.3, 0.4, 0.6] }
  ];
  const pText = (p) => (Math.abs(p - 1 / 6) < 1e-12 ? "1/6" : kommaP(p));

  // falsche Übersetzungen eines Ereignisses mit Rückmeldung
  function falscheFormeln(e, n) {
    const k = e.k;
    switch (e.art) {
      case "hoechstens": return [["F(" + (k - 1) + ")", "„höchstens " + k + "“ schließt " + k + " ein: X ≤ " + k + "."], ["1 − F(" + k + ")", "Das ist „mehr als " + k + "“, das Gegenereignis."], ["1 − F(" + (k - 1) + ")", "Das ist „mindestens " + k + "“."]];
      case "weniger": return [["F(" + k + ")", "„weniger als " + k + "“ schließt " + k + " aus: X ≤ " + (k - 1) + "."], ["1 − F(" + (k - 1) + ")", "Das ist „mindestens " + k + "“, das Gegenereignis."], ["1 − F(" + k + ")", "Das ist „mehr als " + k + "“."]];
      case "mindestens": return [["1 − F(" + k + ")", "„mindestens " + k + "“ schließt " + k + " ein. Das Gegenereignis ist „höchstens " + (k - 1) + "“."], ["F(" + k + ")", "F(" + k + ") ist „höchstens " + k + "“. „mindestens“ berechnet man über das Gegenereignis."], ["F(" + (k - 1) + ")", "Das ist die Wahrscheinlichkeit des Gegenereignisses „höchstens " + (k - 1) + "“."]];
      case "mehr": return [["1 − F(" + (k - 1) + ")", "„mehr als " + k + "“ schließt " + k + " aus: X ≥ " + (k + 1) + ", Gegenereignis X ≤ " + k + "."], ["F(" + k + ")", "Das ist „höchstens " + k + "“, das Gegenereignis."], ["1 − F(" + (k + 1) + ")", "Damit fehlt der Wert " + (k + 1) + ": „mehr als " + k + "“ beginnt bei " + (k + 1) + "."]];
      case "zwischen": { const a = e.a, b = e.b; return [["F(" + b + ") − F(" + a + ")", "Damit fehlt der Wert " + a + ". Ziehe F(" + (a - 1) + ") ab, damit " + a + " dazugehört."], ["F(" + (b - 1) + ") − F(" + (a - 1) + ")", "Damit fehlt der Wert " + b + ": „einschließlich“ heißt, " + b + " gehört dazu."], ["1 − F(" + b + ") + F(" + (a - 1) + ")", "Das ist die Wahrscheinlichkeit, außerhalb des Bereichs zu liegen."]]; }
      case "genau": return [["F(" + k + ")", "Das ist „höchstens " + k + "“."], ["1 − F(" + k + ")", "Das ist „mehr als " + k + "“."], ["F(" + k + ") − F(" + (k - 2) + ")", "Damit werden zwei Werte erfasst: " + (k - 1) + " und " + k + "."]];
    }
  }
  // Wert eines F-Ausdrucks wie „1 − F(4) + F(1)“
  HW.werteAus = function (ausdruck, n, p) {
    const t = ausdruck.replace(/B\((\d+)\)/g, (_, k) => String(HW.B(n, p, +k))).replace(/F\((-?\d+)\)/g, (_, k) => String(HW.F(n, p, +k))).replace(/−/g, "-");
    if (!/^[\d.eE+\- ]+$/.test(t)) throw new Error("Ausdruck " + ausdruck);
    return t.split(/(?=[+-] )/).reduce((s, teil) => s + Number(teil.replace(/\s+/g, "")), 0);
  };

  function zufallsEreignis(rng, n, p) {
    const art = WZ.wahl(rng, ["hoechstens", "weniger", "mindestens", "mehr", "zwischen"]);
    const m = n * p, s = HW.sigma(n, p);
    const nahe = () => Math.max(2, Math.min(n - 2, Math.round(m + (rng() * 2.4 - 1.2) * s)));
    if (art === "zwischen") { let a = nahe(), b = nahe(); if (a > b) [a, b] = [b, a]; if (b - a < 2) b = Math.min(n - 1, a + ganz(rng, 2, 4)); if (a < 2 || b >= n - 1 || b - a < 2) return null; return { art, a, b }; }
    return { art, k: nahe() };
  }

  HW.AUSSAGEN = [
    ["Wie verändert sich das Histogramm der Binomialverteilung mit n = 20, wenn p von 0,2 auf 0,8 wächst?",
      "Es wandert nach rechts; die Histogramme für 0,2 und 0,8 sind Spiegelbilder.",
      [["Es wird breiter und flacher.", "Beide haben σ = √(20 · 0,2 · 0,8) = √3,2. Nur die Lage ändert sich: μ wächst von 4 auf 16."],
       ["Es bleibt an derselben Stelle, wird aber höher.", "Der Erwartungswert μ = n · p wächst von 4 auf 16, das Histogramm wandert also nach rechts."]]],
    ["Wie verändert sich das Histogramm, wenn bei p = 0,3 die Anzahl n vergrößert wird?",
      "Es wandert nach rechts und wird breiter und flacher.",
      [["Es wird schmaler und höher.", "σ = √(n · p · (1 − p)) wächst mit n. Das Histogramm wird breiter, die Säulen niedriger."],
       ["Es bleibt an derselben Stelle.", "μ = n · p wächst mit n, das Histogramm wandert nach rechts."]]],
    ["Was ergeben alle Säulenflächen eines Histogramms einer Binomialverteilung zusammen?",
      "1",
      [["n", "Jede Säulenfläche ist eine Wahrscheinlichkeit P(X = k). Alle zusammen ergeben 1."],
       ["μ = n · p", "μ ist die Summe k · P(X = k). Die Flächen allein ergeben zusammen 1."]]],
    ["Für n = 7 und p = 0,5 ist μ = 3,5. Was folgt daraus?",
      "Die höchsten Säulen liegen bei 3 und 4; 3,5 ist kein möglicher Wert von X.",
      [["Das Histogramm hat bei 3,5 eine Säule.", "X nimmt nur ganze Zahlen an. Der Erwartungswert muss kein möglicher Wert sein."],
       ["μ ist falsch berechnet, weil X nur ganze Zahlen annimmt.", "μ = n · p = 3,5 ist richtig. Der Erwartungswert muss kein möglicher Wert von X sein."]]],
    ["Welche Aussage über F(k) = P(X ≤ k) ist richtig?",
      "F(k) wächst mit k und erreicht bei k = n den Wert 1.",
      [["F(k) ist bei k = μ am größten.", "F addiert die Säulen von 0 bis k. Mit jedem weiteren k kommt etwas dazu, bis F(n) = 1."],
       ["F(n) = n · p", "F(n) = P(X ≤ n) umfasst alle möglichen Werte und ist deshalb 1."]]],
    ["Zwei Binomialverteilungen haben μ = 10: n = 20, p = 0,5 und n = 100, p = 0,1. Welche streut stärker?",
      "n = 100, p = 0,1, denn σ = 3 ist größer als σ = √5 ≈ 2,24.",
      [["n = 20, p = 0,5, weil p größer ist.", "Entscheidend ist σ = √(n · p · (1 − p)): √5 ≈ 2,24 gegenüber √9 = 3."],
       ["Beide gleich stark, weil μ gleich ist.", "Gleiche Lage bedeutet nicht gleiche Streuung: σ ≈ 2,24 gegenüber σ = 3."]]],
    ["Warum berechnet man P(X ≥ 3) als 1 − F(2)?",
      "Weil „mindestens 3“ das Gegenereignis von „höchstens 2“ ist.",
      [["Weil F(2) die Wahrscheinlichkeit für genau 2 ist.", "F(2) = P(X ≤ 2) umfasst 0, 1 und 2."],
       ["Weil 1 − F(3) die Drei mitzählen würde.", "1 − F(3) = P(X ≥ 4): Dort fehlt die 3. Darum zieht man F(2) ab."]]]
  ];

  HW.aufgabe = function (typ, rng) {
    if (typ === "mu_sigma") {
      for (let v = 0; v < 100; v++) {
        const kx = WZ.wahl(rng, KONTEXTE), n = WZ.wahl(rng, [20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200]), p = WZ.wahl(rng, kx.ps);
        const groesse = WZ.wahl(rng, ["mu", "sigma", "sigma"]);
        const mu = n * p, s = HW.sigma(n, p);
        if (groesse === "mu") {
          if (Math.abs(mu * 100 - Math.round(mu * 100)) > 1e-6 && kx.ps[0] !== 1 / 6) continue;
          return { typ, art: "zahl", text: kx.satz(n, p) + " X ist die " + kx.x + ".", frage: "Berechne den Erwartungswert μ von X.", n, p, groesse, loesung: mu, tol: HW.toleranzZ,
            fehler: ablenker([{ wert: n * (1 - p), text: "Das ist der Erwartungswert für das Gegenteil. p ist die Wahrscheinlichkeit für einen Treffer im Sinne von X." },
              { wert: s, text: "Das ist die Standardabweichung σ. Der Erwartungswert ist μ = n · p." }], mu, HW.toleranzZ),
            tipp: "Für binomialverteiltes X gilt μ = n · p.", weg: "μ = n · p = " + n + " · " + pText(p) + (Math.abs(mu - Math.round(mu * 100) / 100) < 1e-9 ? " = " : " ≈ ") + WZ.fmt(mu, 2) };
        }
        return { typ, art: "zahl", text: kx.satz(n, p) + " X ist die " + kx.x + ".", frage: "Berechne die Standardabweichung σ von X.", n, p, groesse, loesung: s, tol: HW.toleranzZ,
          fehler: ablenker([{ wert: s * s, text: "Das ist die Varianz V(X) = n · p · (1 − p). σ ist die Wurzel daraus." },
            { wert: Math.sqrt(mu), text: "Unter der Wurzel fehlt der Faktor (1 − p): σ = √(n · p · (1 − p))." },
            { wert: mu, text: "Das ist der Erwartungswert μ. σ = √(n · p · (1 − p))." }], s, HW.toleranzZ),
          tipp: "σ = √(n · p · (1 − p)).", weg: "σ = √(" + n + " · " + pText(p) + " · " + pText(1 - p) + ") = √" + WZ.fmt(s * s, 4) + (Math.abs(s * 100 - Math.round(s * 100)) < 1e-9 ? " = " : " ≈ ") + WZ.fmt(s, 2) };
      }
    }
    if (typ === "formulierung") {
      for (let v = 0; v < 100; v++) {
        const n = WZ.wahl(rng, [20, 30, 50, 100]), p = WZ.wahl(rng, [0.1, 0.2, 0.3, 0.5, 0.7, 0.8]);
        const e = zufallsEreignis(rng, n, p); if (!e) continue;
        const richtig = HW.formel(e, n).text, falsch = falscheFormeln(e, n);
        if (new Set([richtig].concat(falsch.map((f) => f[0]))).size < 4) continue;
        return { typ, art: "auswahl", text: "X ist binomialverteilt mit n = " + n + " und p = " + kommaP(p) + ". Mit F(k) = P(X ≤ k) gilt:",
          frage: "Wie berechnet man die Wahrscheinlichkeit für „" + HW.wort(e) + " Treffer“?", n, p, e, ziel: richtig,
          optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })), rueck: Object.fromEntries(falsch),
          tipp: "Übersetze erst in eine Ungleichung für X. „mindestens“ und „mehr als“ berechnet man über das Gegenereignis.",
          weg: "„" + HW.wort(e) + "“ bedeutet " + HW.bedeutung(e, n) + ", also " + richtig + "." };
      }
    }
    if (typ === "kumuliert") {
      for (let v = 0; v < 200; v++) {
        const kx = WZ.wahl(rng, KONTEXTE), n = WZ.wahl(rng, [20, 25, 30, 40, 50, 60]), p = WZ.wahl(rng, kx.ps);
        const e = zufallsEreignis(rng, n, p); if (!e) continue;
        const wert = HW.wahrsch(e, n, p);
        if (wert < 0.03 || wert > 0.97) continue;
        const fehler = ablenker(falscheFormeln(e, n).map(([t, r]) => ({ wert: HW.werteAus(t, n, p), text: r })), wert, HW.toleranzP);
        const f = HW.formel(e, n);
        return { typ, art: "zahl", text: kx.satz(n, p) + " X ist die " + kx.x + ".", frage: "Berechne die Wahrscheinlichkeit für „" + HW.wort(e) + "“.", n, p, e, loesung: wert, fehler, tol: HW.toleranzP,
          tipp: "Übersetze in eine Ungleichung und nutze F(k) = P(X ≤ k) (am WTR: Binomial-CD).",
          weg: "P(" + HW.bedeutung(e, n) + ") = " + f.text + " ≈ " + WZ.fmtP(wert) };
      }
    }
    if (typ === "histo") {
      for (let v = 0; v < 100; v++) {
        const n = WZ.wahl(rng, [10, 12, 15, 20, 24]), p = WZ.wahl(rng, [0.2, 0.25, 0.3, 0.7, 0.75, 0.8]);
        const kandidaten = [[n, p, ""], [n, 1 - p, "Das ist das Spiegelbild: p und 1 − p sind vertauscht. Achte auf die Lage μ = n · p = " + WZ.fmt(n * p, 2) + "."],
          [n, 0.5, "Dieses Histogramm ist symmetrisch, es gehört zu p = 0,5. Gesucht ist μ = " + WZ.fmt(n * p, 2) + "."],
          [Math.round(n / 2), p, "Hier ist n kleiner: Das Histogramm liegt weiter links und ist schmaler. Gesucht ist μ = " + WZ.fmt(n * p, 2) + "."]];
        if (Math.round(n / 2) < 5) continue;
        const opt = mischen(rng, kandidaten.map(([nn, pp, r], i) => ({ id: "h" + i, n: nn, p: pp, rueck: r })));
        return { typ, art: "auswahl", text: "", frage: "Welches Histogramm gehört zur Binomialverteilung mit n = " + n + " und p = " + kommaP(p) + "?", n, p, ziel: "h0",
          optionen: opt.map((o, i) => ({ id: o.id, text: "(" + (i + 1) + ")", n: o.n, p: o.p })), nMax: n,
          rueck: Object.fromEntries(opt.filter((o) => o.id !== "h0").map((o) => [o.id, o.rueck])),
          tipp: "Die höchste Säule liegt bei oder neben μ = n · p. Achte auch darauf, ob das Histogramm symmetrisch ist.",
          weg: "μ = " + n + " · " + kommaP(p) + " = " + WZ.fmt(n * p, 2) + ". Die höchste Säule liegt bei k = " + HW.modus(n, p) + ", also bei oder neben μ." };
      }
    }
    if (typ === "deuten") {
      const [frage, richtig, falsch] = WZ.wahl(rng, HW.AUSSAGEN);
      return { typ, art: "auswahl", text: "", frage, ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })),
        rueck: Object.fromEntries(falsch), tipp: "μ = n · p gibt die Lage an, σ = √(n · p · (1 − p)) die Breite. F(k) addiert die Säulen von 0 bis k.", weg: richtig };
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  HW.runde = function (rng) {
    const gesehen = new Set();
    return HW.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = HW.aufgabe(typ, rng);
        const key = typ + "|" + a.text + a.frage;
        const k2 = typ === "formulierung" || typ === "kumuliert" ? typ + "|" + a.e.art : typ === "mu_sigma" ? "ms|" + a.groesse + a.text.slice(0, 20) : "";
        if (gesehen.has(key) || (k2 && gesehen.has(k2))) continue;
        gesehen.add(key); if (k2) gesehen.add(k2);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  HW.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. 0,185." };
    if (Math.abs(x - a.loesung) <= a.tol(a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= a.tol(f.wert)) return { status: "falsch", text: f.text };
    if (a.typ === "kumuliert" && (x < 0 || x > 1)) return { status: "falsch", text: "Eine Wahrscheinlichkeit liegt zwischen 0 und 1." };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Rechnung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = HW;
  else root.HW = HW;
})(typeof window !== "undefined" ? window : globalThis);
