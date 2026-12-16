/* Werkzeug 8: n, p oder k gesucht – Probleme lösen mit der Binomialverteilung (Kapitel VIII.5)
   Reine Funktionen ohne Oberfläche (im Browser: window.NK, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const NK = {};

  /* ---------- Binomialverteilung ---------- */
  const LNF = [0]; for (let i = 1; i <= 2000; i++) LNF[i] = LNF[i - 1] + Math.log(i);
  NK.B = function (n, p, k) {
    if (k < 0 || k > n) return 0;
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === n ? 1 : 0;
    return Math.exp(LNF[n] - LNF[k] - LNF[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
  };
  NK.F = (n, p, k) => { if (k < 0) return 0; if (k >= n) return 1; let s = 0; for (let j = 0; j <= k; j++) s += NK.B(n, p, j); return Math.min(1, s); };
  NK.mindestens = (n, p, k) => Math.max(0, 1 - NK.F(n, p, k - 1)); // P(X ≥ k)

  /* ---------- n gesucht: P(X ≥ 1) = 1 − (1 − p)^n ≥ S ---------- */
  NK.nGrenze = (p, S) => Math.log(1 - S) / Math.log(1 - p);           // n ≥ dieser Wert
  NK.nMin = (p, S) => { let n = Math.ceil(NK.nGrenze(p, S) - 1e-9); while (1 - Math.pow(1 - p, n) < S - 1e-12) n++; while (n > 1 && 1 - Math.pow(1 - p, n - 1) >= S - 1e-12) n--; return Math.max(1, n); };

  /* ---------- p gesucht ---------- */
  // keinmal: P(X = 0) = (1 − p)^n ≥ S  ⇒  p ≤ 1 − S^(1/n)
  NK.pMaxKein = (n, S) => 1 - Math.pow(S, 1 / n);
  // mindestens einmal: 1 − (1 − p)^n ≥ S  ⇒  p ≥ 1 − (1 − S)^(1/n)
  NK.pMinEin = (n, S) => 1 - Math.pow(1 - S, 1 / n);

  /* ---------- k gesucht ---------- */
  // rechts: kleinstes k mit P(X ≥ k) < α   ·   links: kleinstes k mit P(X ≤ k) ≥ β
  NK.kRechts = (n, p, a) => { for (let k = 0; k <= n + 1; k++) if (NK.mindestens(n, p, k) < a) return k; return n + 1; };
  NK.kLinks = (n, p, b) => { for (let k = 0; k <= n; k++) if (NK.F(n, p, k) >= b - 1e-12) return k; return n; };

  /* ---------- Übungsaufgaben ---------- */
  NK.REIHE = ["n", "p", "k", "ansatz", "deuten", "n", "p", "k", "ansatz", "deuten"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  const kp = (x) => WZ.fmt(x, 4);
  const pr = (x) => WZ.fmtProzent(x, Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? 0 : 1);
  NK.kp = kp; NK.pr = pr;
  NK.toleranzP = (soll) => Math.max(0.0000051, 0.005 * Math.abs(soll));

  const N_KONTEXTE = [
    { satz: (p, S) => pr(p) + " aller Bakterien einer Kultur sind vom Typ X. Wie viele Bakterien muss eine Probe mindestens enthalten, damit sie mit mindestens " + pr(S) + " Wahrscheinlichkeit mindestens ein X-Bakterium enthält?", ps: [0.02, 0.05, 0.1], einheit: "Bakterien" },
    { satz: (p, S) => "Bei einem Glücksrad gewinnt man mit " + pr(p) + " Wahrscheinlichkeit. Wie oft muss man mindestens drehen, um mit mindestens " + pr(S) + " Wahrscheinlichkeit mindestens einmal zu gewinnen?", ps: [0.1, 0.15, 0.2, 0.25], einheit: "Drehungen" },
    { satz: (p, S) => "Ein Basketballspieler trifft von der Mittellinie mit " + pr(p) + " Wahrscheinlichkeit. Wie viele Würfe braucht er mindestens, um mit mindestens " + pr(S) + " Wahrscheinlichkeit mindestens einmal zu treffen?", ps: [0.05, 0.08, 0.1], einheit: "Würfe" },
    { satz: (p, S) => pr(p) + " der Überraschungseier enthalten eine Sonderfigur. Wie viele Eier muss man mindestens kaufen, um mit mindestens " + pr(S) + " Wahrscheinlichkeit mindestens eine Sonderfigur zu bekommen?", ps: [0.04, 0.1, 0.14], einheit: "Eier" }
  ];
  const P_KONTEXTE = [
    { art: "kein", satz: (n, S) => "Eine Lieferung von " + n + " Flaschen soll mit mindestens " + pr(S) + " Wahrscheinlichkeit keine fehlerhafte Flasche enthalten. Wie groß darf die Fehlerquote p höchstens sein?" },
    { art: "kein", satz: (n, S) => "Ein Router soll an " + n + " Tagen mit mindestens " + pr(S) + " Wahrscheinlichkeit an keinem Tag ausfallen. Wie groß darf die Ausfallwahrscheinlichkeit p pro Tag höchstens sein?" },
    { art: "ein", satz: (n, S) => "Bei " + n + " Versuchen soll mit mindestens " + pr(S) + " Wahrscheinlichkeit mindestens ein Treffer gelingen. Wie groß muss die Trefferwahrscheinlichkeit p mindestens sein?" }
  ];

  // „Welche Größe ist gesucht?“ und weitere Deutungsfragen
  NK.AUSSAGEN = [
    ["Bei der Rechnung 0,95ⁿ ≤ 0,01 ⇒ n ≥ ln(0,01) / ln(0,95) dreht sich das Ungleichheitszeichen um. Warum?",
      "Weil ln(0,95) negativ ist und man durch eine negative Zahl teilt.",
      [["Weil man logarithmiert hat.", "Logarithmieren allein ändert das Zeichen nicht. Entscheidend ist das Teilen durch ln(0,95) < 0."],
       ["Weil 0,01 kleiner als 0,95 ist.", "Entscheidend ist, dass man durch ln(0,95) teilt, und das ist negativ."]]],
    ["Die Rechnung ergibt n ≥ 89,8. Wie viele Bakterien muss die Probe mindestens enthalten?",
      "90, denn n muss eine ganze Zahl sein und mindestens 89,8 betragen.",
      [["89, weil man 89,8 rundet.", "Mit 89 wäre die Bedingung n ≥ 89,8 nicht erfüllt. Man muss aufrunden."],
       ["89,8", "Die Anzahl der Bakterien ist eine ganze Zahl."]]],
    ["Wie wahrscheinlich ist „mindestens ein Treffer“ in einer Bernoulli-Kette der Länge n?",
      "1 − (1 − p)ⁿ, über das Gegenereignis „kein Treffer“.",
      [["n · p", "n · p ist der Erwartungswert, keine Wahrscheinlichkeit. Nutze das Gegenereignis „kein Treffer“."],
       ["1 − pⁿ", "pⁿ wäre „lauter Treffer“. Das Gegenereignis von „mindestens ein Treffer“ ist „kein Treffer“: (1 − p)ⁿ."]]],
    ["Ein Hersteller garantiert: „Mit mindestens 95 % Wahrscheinlichkeit ist in einer Packung mit 50 Teilen kein defektes Teil.“ Welche Größe wird gesucht, wenn man die erlaubte Fehlerquote bestimmen will?",
      "p",
      [["n", "n = 50 ist gegeben. Gesucht ist die Wahrscheinlichkeit für ein defektes Teil."],
       ["k", "k = 0 ist durch „kein defektes Teil“ festgelegt. Gesucht ist die Fehlerquote p."]]],
    ["Ein Kino überbucht Vorstellungen. Wie viele Plätze muss es haben, damit mit mindestens 95 % Wahrscheinlichkeit alle Besucher mit Karte einen Platz bekommen? Welche Größe wird gesucht?",
      "k",
      [["n", "n ist die Anzahl verkaufter Karten und gegeben. Gesucht ist eine Anzahl k mit P(X ≤ k) ≥ 0,95."],
       ["p", "p ist die Wahrscheinlichkeit, dass ein Käufer erscheint, und gegeben. Gesucht ist die Grenze k."]]],
    ["Sam soll beweisen, dass er besonders oft eine Sechs würfelt. Leni glaubt ihm ab k Sechsen bei 20 Würfen, wenn P(X ≥ k) < 10 % ist. Warum betrachtet sie P(X ≥ k) mit p = 1/6?",
      "Sie berechnet, wie wahrscheinlich so viele Sechsen allein durch Zufall bei einem normalen Würfel sind.",
      [["Weil Sam mit p = 1/6 würfelt, wenn er die Wahrheit sagt.", "Wenn Sam recht hätte, wäre p größer als 1/6. Mit p = 1/6 prüft man, ob das Ergebnis auch ohne besonderes Können plausibel ist."],
       ["Weil P(X ≥ k) immer kleiner als 10 % ist.", "P(X ≥ k) wird erst für große k klein. Gesucht ist das kleinste k, ab dem es unter 10 % liegt."]]],
    ["Man sucht das kleinste n mit 1 − 0,9ⁿ ≥ 0,95. Was bedeutet „systematisches Probieren“?",
      "Man berechnet 1 − 0,9ⁿ für n = 27, 28, 29, … (z. B. mit dem WTR) bis die Bedingung erstmals erfüllt ist.",
      [["Man setzt zufällige Werte für n ein, bis einer passt.", "Systematisch heißt: der Reihe nach, damit man das kleinste n findet."],
       ["Man rundet das Ergebnis der Rechnung ab.", "Beim Probieren rechnet man die Werte nacheinander aus und sucht den ersten, der die Bedingung erfüllt."]]]
  ];

  NK.aufgabe = function (typ, rng) {
    if (typ === "n") {
      for (let v = 0; v < 100; v++) {
        const kx = WZ.wahl(rng, N_KONTEXTE), p = WZ.wahl(rng, kx.ps), S = WZ.wahl(rng, [0.9, 0.95, 0.99]);
        const g = NK.nGrenze(p, S), n = NK.nMin(p, S);
        if (Math.abs(g - Math.round(g)) < 0.02 || n > 300) continue;
        const fehler = [
          { wert: Math.floor(g), text: "n ≥ " + WZ.fmt(g, 2) + " muss erfüllt sein. Mit " + Math.floor(g) + " ist die Wahrscheinlichkeit noch zu klein: Aufrunden!" },
          { wert: Math.ceil(Math.log(S) / Math.log(1 - p)), text: "Das Gegenereignis „kein Treffer“ muss höchstens 1 − " + kp(S) + " = " + kp(1 - S) + " wahrscheinlich sein, also (1 − p)ⁿ ≤ " + kp(1 - S) + "." },
          { wert: Math.ceil(Math.log(1 - S) / Math.log(p)), text: "Für „kein Treffer“ braucht man 1 − p = " + kp(1 - p) + ", nicht p." }
        ].filter((f, i, a) => f.wert !== n && f.wert > 0 && a.slice(0, i).every((h) => h.wert !== f.wert));
        return { typ, art: "zahl", ganz: true, text: kx.satz(p, S), frage: "Bestimme die kleinste Anzahl n.", p, S, loesung: n, fehler,
          tipp: "Ansatz: P(X ≥ 1) = 1 − (1 − p)ⁿ ≥ " + kp(S) + ". Forme nach (1 − p)ⁿ um und logarithmiere (Zeichen dreht sich um).",
          weg: "1 − " + kp(1 - p) + "ⁿ ≥ " + kp(S) + " ⇒ " + kp(1 - p) + "ⁿ ≤ " + kp(1 - S) + " ⇒ n ≥ ln(" + kp(1 - S) + ") / ln(" + kp(1 - p) + ") ≈ " + WZ.fmt(g, 2) + ", also n = " + n + " " + kx.einheit + "." };
      }
    }
    if (typ === "p") {
      for (let v = 0; v < 100; v++) {
        const kx = WZ.wahl(rng, P_KONTEXTE), n = WZ.wahl(rng, kx.art === "kein" ? [10, 20, 30, 50, 100] : [5, 10, 20, 30]), S = WZ.wahl(rng, [0.9, 0.95, 0.99]);
        const wert = kx.art === "kein" ? NK.pMaxKein(n, S) : NK.pMinEin(n, S);
        const fehler = (kx.art === "kein"
          ? [{ wert: Math.pow(S, 1 / n), text: "Das ist 1 − p. Gesucht ist p = 1 − " + kp(S) + "^(1/" + n + ")." },
             { wert: (1 - S) / n, text: "Das ist nur eine grobe Näherung. Rechne exakt: (1 − p)^" + n + " ≥ " + kp(S) + "." },
             { wert: 1 - Math.pow(S, n), text: "Beim Auflösen nach 1 − p zieht man die " + n + "-te Wurzel, man potenziert nicht mit " + n + "." }]
          : [{ wert: Math.pow(1 - S, 1 / n), text: "Das ist 1 − p. Gesucht ist p = 1 − " + kp(1 - S) + "^(1/" + n + ")." },
             { wert: S / n, text: "Wahrscheinlichkeiten addieren sich hier nicht einfach. Nutze das Gegenereignis: (1 − p)^" + n + " ≤ " + kp(1 - S) + "." }]
        ).filter((f, i, liste) => Math.abs(f.wert - wert) > 2.2 * NK.toleranzP(Math.max(f.wert, wert)) && f.wert > 0 && f.wert < 1 &&
          liste.slice(0, i).every((g) => Math.abs(f.wert - g.wert) > 2.2 * NK.toleranzP(Math.max(f.wert, g.wert))));
        const weg = kx.art === "kein"
          ? "(1 − p)^" + n + " ≥ " + kp(S) + " ⇒ 1 − p ≥ " + kp(S) + "^(1/" + n + ") ≈ " + WZ.fmt(Math.pow(S, 1 / n), 5) + " ⇒ p ≤ " + WZ.fmtP(wert)
          : "1 − (1 − p)^" + n + " ≥ " + kp(S) + " ⇒ (1 − p)^" + n + " ≤ " + kp(1 - S) + " ⇒ 1 − p ≤ " + kp(1 - S) + "^(1/" + n + ") ≈ " + WZ.fmt(Math.pow(1 - S, 1 / n), 5) + " ⇒ p ≥ " + WZ.fmtP(wert);
        return { typ, art: "zahl", text: kx.satz(n, S), frage: "Bestimme p auf drei gültige Ziffern genau.", n, S, pArt: kx.art, loesung: wert, fehler, tol: NK.toleranzP,
          tipp: kx.art === "kein" ? "Ansatz: P(X = 0) = (1 − p)^" + n + " ≥ " + kp(S) + ". Ziehe die " + n + "-te Wurzel." : "Ansatz: 1 − (1 − p)^" + n + " ≥ " + kp(S) + ". Forme nach (1 − p)^" + n + " um und ziehe die " + n + "-te Wurzel.",
          weg };
      }
    }
    if (typ === "k") {
      for (let v = 0; v < 200; v++) {
        const art = WZ.wahl(rng, ["rechts", "links"]);
        if (art === "rechts") {
          const n = WZ.wahl(rng, [20, 30, 40, 50]), p = WZ.wahl(rng, [1 / 6, 0.1, 0.2, 0.25, 0.5]), a = WZ.wahl(rng, [0.05, 0.1]);
          const k = NK.kRechts(n, p, a);
          if (k > n || NK.mindestens(n, p, k - 1) < a + 0.004 || a - NK.mindestens(n, p, k) < 0.002) continue;
          const pText = Math.abs(p - 1 / 6) < 1e-9 ? "1/6" : kp(p);
          const wer = Math.abs(p - 1 / 6) < 1e-9 ? "Sam behauptet, er könne besonders oft eine Sechs würfeln. Er würfelt " + n + "-mal."
            : Math.abs(p - 0.5) < 1e-9 ? "Mia behauptet, sie könne den Ausgang eines Münzwurfs vorhersagen. Sie tippt bei " + n + " Würfen."
            : "Ein Schüler behauptet, er könne bei einem Glücksrad mit Gewinnwahrscheinlichkeit " + pText + " öfter gewinnen als andere. Er dreht " + n + "-mal.";
          return { typ, art: "zahl", ganz: true, kArt: art, n, p, a, loesung: k,
            text: wer + " Man glaubt der Behauptung erst ab k Erfolgen, wenn so viele Erfolge durch Zufall (p = " + pText + ") mit weniger als " + pr(a) + " Wahrscheinlichkeit auftreten.",
            frage: "Bestimme das kleinste k mit P(X ≥ k) < " + kp(a) + ".", fehler: [],
            tipp: "Berechne P(X ≥ k) = 1 − F(k − 1) systematisch für k in der Nähe von μ = " + WZ.fmt(n * p, 2) + " und darüber.",
            weg: "P(X ≥ " + (k - 1) + ") ≈ " + WZ.fmtP(NK.mindestens(n, p, k - 1)) + " ≥ " + kp(a) + ", aber P(X ≥ " + k + ") ≈ " + WZ.fmtP(NK.mindestens(n, p, k)) + " < " + kp(a) + ": k = " + k + "." };
        }
        const n = WZ.wahl(rng, [40, 50, 60, 80, 100]), p = WZ.wahl(rng, [0.7, 0.8, 0.85, 0.9]), b = WZ.wahl(rng, [0.9, 0.95, 0.99]);
        const k = NK.kLinks(n, p, b);
        if (k >= n || NK.F(n, p, k) - b < 0.002 || b - NK.F(n, p, k - 1) < 0.002) continue;
        const kontext = WZ.wahl(rng, [
          "Ein Kino verkauft " + n + " Karten für eine Vorstellung. Erfahrungsgemäß erscheint jeder Käufer mit " + pr(p) + " Wahrscheinlichkeit.",
          "Ein Busunternehmen hat " + n + " Reservierungen. Jeder Fahrgast erscheint mit " + pr(p) + " Wahrscheinlichkeit."
        ]);
        return { typ, art: "zahl", ganz: true, kArt: art, n, p, b, loesung: k, fehler: [],
          text: kontext + " Wie viele Plätze werden mindestens benötigt, damit mit mindestens " + pr(b) + " Wahrscheinlichkeit alle Erschienenen einen Platz bekommen?",
          frage: "Bestimme das kleinste k mit P(X ≤ k) ≥ " + kp(b) + ".",
          tipp: "Berechne F(k) = P(X ≤ k) systematisch für k ab μ = " + WZ.fmt(n * p, 2) + " aufwärts.",
          weg: "F(" + (k - 1) + ") ≈ " + WZ.fmtP(NK.F(n, p, k - 1)) + " < " + kp(b) + ", aber F(" + k + ") ≈ " + WZ.fmtP(NK.F(n, p, k)) + " ≥ " + kp(b) + ": k = " + k + " Plätze." };
      }
    }
    if (typ === "ansatz") {
      const art = WZ.wahl(rng, ["n", "pkein", "pein"]);
      if (art === "n") {
        const kx = WZ.wahl(rng, N_KONTEXTE), p = WZ.wahl(rng, kx.ps), S = WZ.wahl(rng, [0.9, 0.95, 0.99]), q = kp(1 - p);
        const richtig = "1 − " + q + "ⁿ ≥ " + kp(S);
        const falsch = [[q + "ⁿ ≥ " + kp(S), "Das wäre „kein Treffer“ mit mindestens " + pr(S) + ". Gefordert ist mindestens ein Treffer."],
          ["1 − " + kp(p) + "ⁿ ≥ " + kp(S), kp(p) + "ⁿ wäre „lauter Treffer“. Das Gegenereignis von „mindestens ein“ ist „kein Treffer“ mit " + q + "ⁿ."],
          ["n · " + kp(p) + " ≥ " + kp(S), "n · p ist der Erwartungswert, keine Wahrscheinlichkeit."]];
        return { typ, art: "auswahl", text: kx.satz(p, S), frage: "Welcher Ansatz führt zur Lösung?", ziel: richtig,
          optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })), rueck: Object.fromEntries(falsch),
          tipp: "„mindestens ein Treffer“: Gegenereignis „kein Treffer“ hat die Wahrscheinlichkeit (1 − p)ⁿ.", weg: richtig };
      }
      const kx = WZ.wahl(rng, P_KONTEXTE.filter((k) => k.art === (art === "pkein" ? "kein" : "ein")));
      const n = WZ.wahl(rng, [10, 20, 30, 50]), S = WZ.wahl(rng, [0.9, 0.95, 0.99]);
      const richtig = art === "pkein" ? "(1 − p)^" + n + " ≥ " + kp(S) : "1 − (1 − p)^" + n + " ≥ " + kp(S);
      const falsch = art === "pkein"
        ? [["p^" + n + " ≥ " + kp(S), "p^" + n + " wäre „lauter Fehler“. Gefordert ist „kein Fehler“: (1 − p)^" + n + "."],
           ["1 − (1 − p)^" + n + " ≥ " + kp(S), "Das wäre „mindestens ein Fehler“. Gefordert ist „kein Fehler“."],
           ["(1 − p)^" + n + " ≤ " + kp(S), "„mit mindestens " + pr(S) + "“ bedeutet ≥ " + kp(S) + "."]]
        : [["(1 − p)^" + n + " ≥ " + kp(S), "Das wäre „kein Treffer“ mit mindestens " + pr(S) + "."],
           ["1 − p^" + n + " ≥ " + kp(S), "p^" + n + " wäre „lauter Treffer“. Das Gegenereignis von „mindestens ein Treffer“ ist „kein Treffer“: (1 − p)^" + n + "."],
           ["n · p ≥ " + kp(S), "n · p ist der Erwartungswert, keine Wahrscheinlichkeit."]];
      return { typ, art: "auswahl", text: kx.satz(n, S), frage: "Welcher Ansatz führt zur Lösung?", ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })), rueck: Object.fromEntries(falsch),
        tipp: "Übersetze erst das Ereignis („kein“ oder „mindestens ein“) und dann „mit mindestens …“ in ≥.", weg: richtig };
    }
    if (typ === "deuten") {
      const [frage, richtig, falsch] = WZ.wahl(rng, NK.AUSSAGEN);
      return { typ, art: "auswahl", text: "", frage, ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })), rueck: Object.fromEntries(falsch),
        tipp: "Kläre zuerst: Was ist gegeben, was ist gesucht? Dann das Ereignis übersetzen und gegebenenfalls das Gegenereignis nutzen.", weg: richtig };
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  NK.runde = function (rng) {
    const gesehen = new Set();
    return NK.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = NK.aufgabe(typ, rng);
        const key = typ + "|" + a.text + a.frage;
        const k2 = typ === "k" ? "k|" + a.kArt : typ === "p" ? "p|" + a.pArt : "";
        if (gesehen.has(key) || (k2 && gesehen.has(k2))) continue;
        gesehen.add(key); if (k2) gesehen.add(k2);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  NK.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: a.ganz ? "Bitte gib eine ganze Zahl ein." : "Bitte gib eine Zahl ein, z. B. 0,00256 oder 0,256 %." };
    if (a.ganz) {
      if (!Number.isInteger(x)) return { status: "falsch", text: "Gesucht ist eine ganze Zahl. Überlege, ob du auf- oder abrunden musst." };
      if (x === a.loesung) return { status: "ok", text: "" };
      for (const f of a.fehler) if (x === f.wert) return { status: "falsch", text: f.text };
      if (a.typ === "n") {
        const P = 1 - Math.pow(1 - a.p, x);
        return { status: "falsch", text: x < a.loesung ? "Mit n = " + x + " ist P(X ≥ 1) ≈ " + WZ.fmtP(P) + ", das ist noch zu wenig." : "Mit n = " + x + " klappt es, aber es geht auch mit weniger." };
      }
      if (a.kArt === "rechts") {
        const P = NK.mindestens(a.n, a.p, x);
        return { status: "falsch", text: x < a.loesung ? "P(X ≥ " + x + ") ≈ " + WZ.fmtP(P) + " ist noch nicht kleiner als " + kp(a.a) + "." : "P(X ≥ " + x + ") ≈ " + WZ.fmtP(P) + " ist zwar kleiner als " + kp(a.a) + ", aber ein kleineres k reicht schon." };
      }
      const P = NK.F(a.n, a.p, x);
      return { status: "falsch", text: x < a.loesung ? "F(" + x + ") ≈ " + WZ.fmtP(P) + " ist noch kleiner als " + kp(a.b) + "." : "F(" + x + ") ≈ " + WZ.fmtP(P) + " reicht, aber es geht auch mit weniger Plätzen." };
    }
    if (Math.abs(x - a.loesung) <= a.tol(a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= a.tol(f.wert)) return { status: "falsch", text: f.text };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Umformung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = NK;
  else root.NK = NK;
})(typeof window !== "undefined" ? window : globalThis);
