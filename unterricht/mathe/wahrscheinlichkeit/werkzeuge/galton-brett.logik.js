/* Werkzeug 6: Galton-Brett – Bernoulli-Ketten und Binomialverteilung (Kapitel VIII.1)
   Reine Funktionen ohne Oberfläche (im Browser: window.GB, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const GB = {};

  /* ---------- Binomialkoeffizient und Binomialverteilung ---------- */
  GB.fak = (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
  // n über k, exakt für die hier vorkommenden Größen (n ≤ 50)
  GB.nUeberK = function (n, k) {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
    return Math.round(c);
  };
  GB.pfadP = (n, p, k) => Math.pow(p, k) * Math.pow(1 - p, n - k);
  GB.B = (n, p, k) => GB.nUeberK(n, k) * GB.pfadP(n, p, k);
  GB.verteilung = (n, p) => Array.from({ length: n + 1 }, (_, k) => GB.B(n, p, k));
  GB.pascal = (n) => Array.from({ length: n + 1 }, (_, r) => Array.from({ length: r + 1 }, (_, j) => GB.nUeberK(r, j)));

  /* ---------- Simulation ---------- */
  // eine Kugel: Folge von Entscheidungen (1 = rechts/Treffer)
  GB.kugel = (n, p, rng) => Array.from({ length: n }, () => (rng() < p ? 1 : 0));
  GB.MAX = 10000;
  GB.neueReihe = (n) => ({ n: 0, anz: Array(n + 1).fill(0) });
  GB.zaehle = (reihe, weg) => { reihe.anz[weg.reduce((s, x) => s + x, 0)]++; reihe.n++; };

  /* ---------- Formatierung ---------- */
  const kommaP = (p) => WZ.fmt(p, 4);
  // Wahrscheinlichkeiten: auch sehr kleine Werte mit drei gültigen Ziffern
  GB.fmt = (x) => (x === 0 || x >= 0.001 ? WZ.fmtP(x) : WZ.fmt(x, Math.min(12, 2 - Math.floor(Math.log10(x)))));
  // „=“, wenn die angezeigte Dezimalzahl exakt ist, sonst „≈“
  GB.eq = (x) => (Math.abs(WZ.lies(GB.fmt(x)) - x) < 1e-15 + 1e-12 * x ? " = " : " ≈ ");
  const eq = GB.eq;
  GB.kommaP = kommaP;

  /* ---------- Übungsaufgaben ---------- */
  GB.REIHE = ["binko", "pfad", "bernoulli", "modell", "term", "binko", "pfad", "bernoulli", "modell", "term"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  GB.toleranz = (soll) => Math.max(0.00051, 0.005 * Math.abs(soll));
  const toleranzGanz = () => 0.01;
  const unterscheidbar = (a, b, tol) => Math.abs(a - b) > 2.2 * tol(Math.max(Math.abs(a), Math.abs(b)));
  const ablenker = (liste, wert, tol = GB.toleranz) => liste.filter((f, i) => unterscheidbar(f.wert, wert, tol) && liste.slice(0, i).every((g) => unterscheidbar(f.wert, g.wert, tol)));
  const P_WERTE = [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.7, 0.75, 0.8, 0.9];

  const KONTEXTE = [
    { satz: (n, p) => "Eine Biathletin trifft mit der Wahrscheinlichkeit " + kommaP(p) + ". Sie schießt " + n + "-mal.", t: "Treffer", nt: "Fehlschuss", x: "Anzahl der Treffer", ps: [0.7, 0.75, 0.8, 0.9] },
    { satz: (n, p) => "Ein Basketballspieler verwandelt Freiwürfe mit der Wahrscheinlichkeit " + kommaP(p) + ". Er wirft " + n + "-mal.", t: "Korb", nt: "kein Korb", x: "Anzahl der Körbe", ps: [0.6, 0.7, 0.75, 0.8] },
    { satz: (n, p) => "Ein Samenkorn keimt mit der Wahrscheinlichkeit " + kommaP(p) + ". Es werden " + n + " Körner gesät.", t: "keimt", nt: "keimt nicht", x: "Anzahl der gekeimten Körner", ps: [0.6, 0.7, 0.8, 0.9] },
    { satz: (n, p) => "Ein Bauteil ist mit der Wahrscheinlichkeit " + kommaP(p) + " defekt. Es werden " + n + " Bauteile geprüft.", t: "defekt", nt: "in Ordnung", x: "Anzahl der defekten Bauteile", ps: [0.1, 0.2, 0.25, 0.3] },
    { satz: (n, p) => "Ein Glücksrad bleibt mit der Wahrscheinlichkeit " + kommaP(p) + " auf Rot stehen. Es wird " + n + "-mal gedreht.", t: "Rot", nt: "nicht Rot", x: "Anzahl der Ergebnisse „Rot“", ps: [0.1, 0.2, 0.25, 0.3, 0.4, 0.6] }
  ];

  // „Binomialverteilt oder nicht?“: [Situation, richtig, [[falsch, Rückmeldung], …]]
  GB.MODELLE = [
    ["Ein Würfel wird 10-mal geworfen. X ist die Anzahl der Sechsen.",
      "Ja, mit n = 10 und p = 1/6.",
      [["Ja, mit n = 6 und p = 1/10.", "n ist die Anzahl der Würfe, p die Wahrscheinlichkeit für eine Sechs bei einem Wurf."],
       ["Nein, weil ein Würfel sechs Ergebnisse hat.", "Für X zählt nur „Sechs“ (Treffer) oder „keine Sechs“ (Niete). Das ist ein Bernoulli-Experiment."]]],
    ["Aus einer Urne mit 3 roten und 2 blauen Kugeln wird 3-mal ohne Zurücklegen gezogen. X ist die Anzahl roter Kugeln.",
      "Nein, weil sich p von Zug zu Zug ändert.",
      [["Ja, mit n = 3 und p = 3/5.", "Ohne Zurücklegen ändert sich der Inhalt der Urne. Die Züge sind nicht unabhängig, p bleibt nicht gleich."],
       ["Ja, mit n = 5 und p = 3/5.", "Ohne Zurücklegen ändert sich p. Außerdem wäre n die Anzahl der Züge, also 3."]]],
    ["Aus derselben Urne (3 rote, 2 blaue Kugeln) wird 3-mal mit Zurücklegen gezogen. X ist die Anzahl roter Kugeln.",
      "Ja, mit n = 3 und p = 3/5.",
      [["Nein, weil es zwei Farben gibt.", "Zwei Ausgänge (rot oder nicht rot) sind gerade die Voraussetzung für ein Bernoulli-Experiment."],
       ["Ja, mit n = 3 und p = 2/5.", "Treffer ist hier „rot“. Die Wahrscheinlichkeit für Rot beträgt 3/5."]]],
    ["Eine Münze wird so lange geworfen, bis zum ersten Mal „Kopf“ fällt. X ist die Anzahl der Würfe.",
      "Nein, weil die Anzahl der Durchführungen nicht von vornherein feststeht.",
      [["Ja, mit p = 0,5.", "Bei einer Bernoulli-Kette steht die Länge n vorher fest. Hier hängt sie vom Zufall ab."],
       ["Ja, mit n = 2 und p = 0,5.", "Die Anzahl der Würfe ist nicht festgelegt, sie ist hier gerade die Zufallsgröße."]]],
    ["30 % der Bevölkerung tragen eine Brille. 20 zufällig ausgewählte Personen werden befragt. X ist die Anzahl der Brillenträger.",
      "Näherungsweise ja, mit n = 20 und p = 0,3.",
      [["Nein, weil niemand doppelt befragt wird.", "Bei einer sehr großen Grundgesamtheit ändert sich p durch eine Auswahl von 20 Personen praktisch nicht."],
       ["Ja, mit n = 30 und p = 0,2.", "n ist die Anzahl der befragten Personen, p der Anteil der Brillenträger."]]],
    ["Ein Glücksrad hat die Felder Rot, Blau und Grün (je ein Drittel). Es wird 8-mal gedreht. X ist die Anzahl der Ergebnisse „Rot“.",
      "Ja, mit n = 8 und p = 1/3.",
      [["Nein, weil es drei Farben gibt.", "Für X zählt nur „Rot“ oder „nicht Rot“. Das sind zwei Ausgänge."],
       ["Ja, mit n = 3 und p = 1/8.", "n ist die Anzahl der Drehungen, p die Wahrscheinlichkeit für Rot."]]],
    ["Eine Klausur besteht aus 10 Multiple-Choice-Fragen mit je 4 Antworten, von denen eine richtig ist. Jemand rät bei allen Fragen. X ist die Anzahl richtiger Antworten.",
      "Ja, mit n = 10 und p = 1/4.",
      [["Ja, mit n = 4 und p = 1/10.", "n ist die Anzahl der Fragen, p die Wahrscheinlichkeit, eine Frage richtig zu raten."],
       ["Nein, weil es vier Antwortmöglichkeiten gibt.", "Für X zählt nur „richtig“ oder „falsch“. Das sind zwei Ausgänge."]]]
  ];

  GB.aufgabe = function (typ, rng) {
    if (typ === "binko") {
      const n = ganz(rng, 4, 10), k = ganz(rng, 1, n - 1), wert = GB.nUeberK(n, k);
      const fehler = ablenker([
        { wert: GB.fak(n) / GB.fak(k), text: "Im Nenner fehlt noch (n − k)! = " + (n - k) + "!." },
        { wert: GB.nUeberK(n - 1, k), text: "Das ist ein Eintrag aus der Zeile darüber im Pascal-Dreieck. Die Zeilen beginnen bei n = 0." },
        { wert: n * k, text: "n über k ist nicht n · k. Nutze n! / (k! · (n − k)!) oder das Pascal-Dreieck." }
      ], wert, toleranzGanz);
      return { typ, art: "zahl", ganz: true, text: "", frage: "Berechne den Binomialkoeffizienten (" + n + " über " + k + ").", n, k, loesung: wert, fehler,
        tipp: "(n über k) = n! / (k! · (n − k)!). Am WTR: nCr. Oder im Pascal-Dreieck in Zeile " + n + " an Stelle " + k + " nachsehen (Zählung ab 0).",
        weg: "(" + n + " über " + k + ") = " + n + "! / (" + k + "! · " + (n - k) + "!) = " + GB.fak(n) + " / (" + GB.fak(k) + " · " + GB.fak(n - k) + ") = " + wert };
    }
    if (typ === "pfad") {
      const kx = WZ.wahl(rng, KONTEXTE), n = ganz(rng, 3, 6), p = WZ.wahl(rng, kx.ps);
      const folge = Array.from({ length: n }, () => (rng() < 0.5 ? 1 : 0));
      if (folge.every((x) => x === folge[0])) folge[ganz(rng, 0, n - 1)] ^= 1;
      const k = folge.reduce((s, x) => s + x, 0), wert = GB.pfadP(n, p, k);
      const fehler = ablenker([
        { wert: GB.B(n, p, k), text: "Das ist die Wahrscheinlichkeit für irgendeine Reihenfolge mit " + k + " " + kx.t + ". Gefragt ist genau diese eine Reihenfolge." },
        { wert: Math.pow(p, k), text: "Auch jede Niete hat eine Wahrscheinlichkeit: Multipliziere noch (1 − p) für jede Niete." },
        { wert: GB.pfadP(n, 1 - p, k), text: "p und 1 − p sind vertauscht." }
      ], wert);
      const zeichen = folge.map((x) => (x ? "T" : "N")).join(" ");
      return { typ, art: "zahl", text: kx.satz(n, p), frage: "Berechne die Wahrscheinlichkeit für genau die Reihenfolge " + zeichen + " (T = " + kx.t + ", N = " + kx.nt + ").",
        n, p, folge, loesung: wert, fehler,
        tipp: "Pfadregel: Multipliziere entlang des Pfades p für jeden Treffer und 1 − p für jede Niete.",
        weg: folge.map((x) => kommaP(x ? p : 1 - p)).join(" · ") + " = " + kommaP(p) + "^" + k + " · " + kommaP(1 - p) + "^" + (n - k) + eq(wert) + GB.fmt(wert) };
    }
    if (typ === "bernoulli") {
      for (let v = 0; v < 100; v++) {
        const kx = WZ.wahl(rng, KONTEXTE), n = ganz(rng, 5, 12), p = WZ.wahl(rng, kx.ps), k = ganz(rng, 1, n - 1);
        const wert = GB.B(n, p, k);
        if (wert < 0.01) continue;
        const fehler = ablenker([
          { wert: GB.pfadP(n, p, k), text: "Das ist die Wahrscheinlichkeit für einen einzigen Pfad. Es gibt (" + n + " über " + k + ") = " + GB.nUeberK(n, k) + " Pfade mit genau " + k + " Treffern." },
          { wert: GB.B(n, 1 - p, k), text: "p und 1 − p sind vertauscht: p gehört zu den " + k + " Treffern." },
          { wert: GB.nUeberK(n, k) * Math.pow(p, k), text: "Es fehlt der Faktor (1 − p)^" + (n - k) + " für die Nieten." }
        ], wert);
        return { typ, art: "zahl", text: kx.satz(n, p) + " X ist die " + kx.x + ".", frage: "Berechne P(X = " + k + ").", n, p, k, loesung: wert, fehler,
          tipp: "P(X = k) = (n über k) · p^k · (1 − p)^(n − k). Am WTR: Binomial-PD.",
          weg: "P(X = " + k + ") = (" + n + " über " + k + ") · " + kommaP(p) + "^" + k + " · " + kommaP(1 - p) + "^" + (n - k) + " = " + GB.nUeberK(n, k) + " · " + kommaP(p) + "^" + k + " · " + kommaP(1 - p) + "^" + (n - k) + eq(wert) + GB.fmt(wert) };
      }
    }
    if (typ === "modell") {
      const [frage, richtig, falsch] = WZ.wahl(rng, GB.MODELLE);
      return { typ, art: "auswahl", text: frage, frage: "Ist X binomialverteilt?", ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })),
        rueck: Object.fromEntries(falsch), tipp: "Prüfe: genau zwei Ausgänge? feste Anzahl n? p bleibt gleich und die Durchführungen sind unabhängig?", weg: richtig };
    }
    if (typ === "term") {
      for (let v = 0; v < 100; v++) {
        const art = WZ.wahl(rng, ["gleich", "gleich", "hoechstens1", "mindestens1"]);
        // „höchstens ein Treffer“ nur bei kleinem p, sonst sind die Werte winzig
        const n = ganz(rng, 5, 10), p = WZ.wahl(rng, art === "hoechstens1" ? [0.1, 0.2, 0.25, 0.3] : P_WERTE), q = 1 - p;
        const glied = (k) => "(" + n + " über " + k + ") · " + kommaP(p) + "^" + k + " · " + kommaP(q) + "^" + (n - k);
        let term, ziel, k;
        if (art === "gleich") {
          k = ganz(rng, 2, n - 2); if (k * 2 === n) continue;
          // nur deutlich verschiedene Werte für P(X = k) und P(X ≤ k)
          let unter = 0; for (let j = 0; j < k; j++) unter += GB.B(n, p, j);
          if (GB.B(n, p, k) < 0.05 || unter < 0.01) continue;
          if (Math.abs(GB.B(n, p, k) - GB.B(n, p, 1)) < 0.005 || Math.abs(GB.B(n, p, k) - GB.B(n, p, n - k)) < 0.005) continue;
          term = glied(k); ziel = "P(X = " + k + ")";
        }
        else if (art === "hoechstens1") { term = glied(0) + " + " + glied(1); ziel = "P(X ≤ 1)"; }
        else { term = "1 − " + kommaP(q) + "^" + n; ziel = "P(X ≥ 1)"; }
        const kandidaten = art === "gleich"
          ? [[ziel, ""], ["P(X = " + (n - k) + ")", "Der Exponent von p zählt die Treffer: Hier sind es " + k + "."], ["P(X ≤ " + k + ")", "Der Term besteht aus einem einzigen Summanden, also gehört er zu genau einem Wert von X."], ["P(X = 1)", "Der Term gehört zu einem einzelnen Wert von X: Lies k am Exponenten von p ab."]]
          : art === "hoechstens1"
            ? [[ziel, ""], ["P(X = 1)", "Es werden zwei Summanden addiert: k = 0 und k = 1."], ["P(X ≥ 1)", "Die Summanden gehören zu k = 0 und k = 1, also „höchstens ein Treffer“."], ["P(X = 0)", "Es werden zwei Summanden addiert: k = 0 und k = 1."]]
            : [[ziel, ""], ["P(X = 0)", kommaP(q) + "^" + n + " allein wäre P(X = 0). 1 minus diesen Wert ist das Gegenereignis „mindestens ein Treffer“."], ["P(X ≤ 1)", "1 − P(X = 0) ist das Gegenereignis von „kein Treffer“, also „mindestens ein Treffer“."], ["P(X = " + n + ")", "Alle Treffer hätte die Wahrscheinlichkeit " + kommaP(p) + "^" + n + "."]];
        if (new Set(kandidaten.map((x) => x[0])).size < 4) continue;
        return { typ, art: "auswahl", text: "X ist binomialverteilt mit n = " + n + " und p = " + kommaP(p) + ". Gegeben ist der Term", term,
          frage: "Welche Wahrscheinlichkeit berechnet der Term?", ziel,
          optionen: mischen(rng, kandidaten).map(([t]) => ({ id: t, text: t })),
          rueck: Object.fromEntries(kandidaten.slice(1)), tipp: "Der Exponent von p gibt die Anzahl der Treffer an. Mehrere Summanden gehören zu mehreren Werten von X.",
          weg: "Der Term berechnet " + ziel + "." };
      }
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  GB.runde = function (rng) {
    const gesehen = new Set();
    return GB.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = GB.aufgabe(typ, rng);
        const key = typ + "|" + a.text + a.frage + (a.term || "");
        const k2 = typ === "modell" ? a.text : typ === "term" ? "term|" + a.ziel.replace(/\d+\)$/, "") : "";
        if (gesehen.has(key) || (k2 && gesehen.has(k2))) continue;
        gesehen.add(key); if (k2) gesehen.add(k2);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  GB.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: a.ganz ? "Bitte gib eine ganze Zahl ein." : "Bitte gib eine Zahl ein, z. B. 0,073." };
    const tol = a.ganz ? toleranzGanz : GB.toleranz;
    if (Math.abs(x - a.loesung) <= tol(a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= tol(f.wert)) return { status: "falsch", text: f.text };
    if (!a.ganz && (x < 0 || x > 1)) return { status: "falsch", text: "Eine Wahrscheinlichkeit liegt zwischen 0 und 1." };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Rechnung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = GB;
  else root.GB = GB;
})(typeof window !== "undefined" ? window : globalThis);
