/* Werkzeug 5: Daten und Modell – Zufallsgrößen, Erwartungswert, Standardabweichung (Kapitel VII.6)
   Reine Funktionen ohne Oberfläche (im Browser: window.DM, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const DM = {};

  /* ---------- Brüche (exakt rechnen) ---------- */
  const ggT = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const Q = DM.Q = (z, n = 1) => { if (n < 0) { z = -z; n = -n; } const g = ggT(z, n); return { z: z / g, n: n / g }; };
  Q.plus = (a, b) => Q(a.z * b.n + b.z * a.n, a.n * b.n);
  Q.minus = (a, b) => Q(a.z * b.n - b.z * a.n, a.n * b.n);
  Q.mal = (a, b) => Q(a.z * b.z, a.n * b.n);
  Q.wert = (a) => a.z / a.n;
  Q.gleich = (a, b) => a.z === b.z && a.n === b.n;
  Q.text = (a) => (a.n === 1 ? String(a.z) : (a.z < 0 ? "−" : "") + Math.abs(a.z) + "/" + a.n).replace(/^-/, "−");
  // Text lesen: „3“, „−1“, „0,25“, „1/6“, „25 %“ → Bruch oder null
  Q.lies = function (text) {
    if (text == null) return null;
    let s = String(text).trim().replace(/\s+/g, "").replace(/−/g, "-").replace(/€$/, "");
    if (!s) return null;
    let prozent = false; if (s.endsWith("%")) { prozent = true; s = s.slice(0, -1); }
    let q = null;
    const bruch = s.match(/^(-?\d+)\/(\d+)$/);
    if (bruch) { if (+bruch[2] === 0) return null; q = Q(+bruch[1], +bruch[2]); }
    else {
      const dez = s.match(/^(-?)(\d*)(?:[.,](\d+))?$/);
      if (!dez || (dez[2] === "" && !dez[3]) || (dez[3] && dez[3].length > 6)) return null;
      const nach = dez[3] || "", n = Math.pow(10, nach.length);
      q = Q((dez[1] ? -1 : 1) * (+(dez[2] || 0) * n + +(nach || 0)), n);
    }
    return prozent ? Q.mal(q, Q(1, 100)) : q;
  };

  /* ---------- Kenngrößen einer Verteilung ---------- */
  // vert: [{x: Q, p: Q}]
  DM.summeP = (vert) => vert.reduce((s, v) => Q.plus(s, v.p), Q(0));
  DM.mu = (vert) => vert.reduce((s, v) => Q.plus(s, Q.mal(v.x, v.p)), Q(0));
  DM.V = (vert) => { const m = DM.mu(vert); return vert.reduce((s, v) => { const d = Q.minus(v.x, m); return Q.plus(s, Q.mal(Q.mal(d, d), v.p)); }, Q(0)); };
  DM.sigma = (vert) => Math.sqrt(Q.wert(DM.V(vert)));

  /* ---------- Modelle (wie in der Präsentation) ---------- */
  const v = (paare) => paare.map(([x, z, n]) => ({ x: typeof x === "object" ? x : Q(x), p: Q(z, n) }));
  const augensumme = () => { const a = []; for (let s = 2; s <= 12; s++) a.push([s, 6 - Math.abs(7 - s), 36]); return v(a); };
  DM.modelle = [
    { id: "karteA", titel: "Kartenspiel a: Farbe tippen", einheit: "€", groesse: "Reingewinn",
      text: "Einsatz 1 €. Von drei Karten (eine rot, zwei schwarz) wird eine gezogen. Man tippt „schwarz“; bei richtigem Tipp werden 2 € ausgezahlt.",
      vert: v([[-1, 1, 3], [1, 2, 3]]) },
    { id: "karteB", titel: "Kartenspiel b: Karte tippen", einheit: "€", groesse: "Reingewinn",
      text: "Einsatz 1 €. Von drei Karten wird eine gezogen. Wer die Karte richtig tippt, bekommt 5 € ausgezahlt.",
      vert: v([[-1, 2, 3], [4, 1, 3]]) },
    { id: "gluecksspiel", titel: "Glücksspiel", einheit: "€", groesse: "Gewinn",
      text: "Ein Glücksspiel mit den Gewinnen −1 €, 0 €, 1 € und 4 €.",
      vert: v([[-1, 2, 3], [0, 1, 6], [1, 1, 10], [4, 1, 15]]) },
    { id: "augensumme", titel: "Augensumme zweier Würfel", einheit: "", groesse: "Augensumme",
      text: "Zwei Würfel werden geworfen. X ist die Augensumme.", vert: augensumme() },
    { id: "eigen", titel: "Eigenes Spiel", einheit: "€", groesse: "Gewinn",
      text: "Trage Werte und Wahrscheinlichkeiten ein. Die Wahrscheinlichkeiten müssen zusammen 1 ergeben.",
      vert: v([[-2, 1, 2], [1, 1, 3], [5, 1, 6]]) }
  ];
  DM.modell = (id) => DM.modelle.find((m) => m.id === id);

  /* ---------- Simulation ---------- */
  DM.ziehe = (vert, rng) => { let u = rng(), s = 0; for (let i = 0; i < vert.length; i++) { s += Q.wert(vert[i].p); if (u < s) return i; } return vert.length - 1; };
  DM.MAX = 10000;
  DM.messpunkt = (n) => n <= 100 || (n <= 1000 && n % 5 === 0) || n % 50 === 0;
  DM.neueReihe = (vert) => ({ n: 0, anz: vert.map(() => 0), summe: 0, quad: 0, verlauf: [] });
  DM.spiele = function (reihe, vert, k, rng) {
    k = Math.min(k, DM.MAX - reihe.n);
    for (let j = 0; j < k; j++) {
      const i = DM.ziehe(vert, rng), x = Q.wert(vert[i].x);
      reihe.anz[i]++; reihe.n++; reihe.summe += x; reihe.quad += x * x;
      if (DM.messpunkt(reihe.n)) reihe.verlauf.push([reihe.n, reihe.summe / reihe.n]);
    }
    return k;
  };
  DM.xquer = (r) => (r.n ? r.summe / r.n : NaN);
  DM.s = (r) => { if (!r.n) return NaN; const m = r.summe / r.n; return Math.sqrt(Math.max(0, r.quad / r.n - m * m)); };

  /* ---------- Übungsaufgaben ---------- */
  DM.REIHE = ["verteilung", "erwartung", "streuung", "fair", "deuten", "verteilung", "erwartung", "streuung", "fair", "deuten"];
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  DM.toleranz = (soll) => Math.max(0.0051, 0.0025 * Math.abs(soll));
  const unterscheidbar = (a, b) => Math.abs(a - b) > 2.2 * DM.toleranz(Math.max(Math.abs(a), Math.abs(b)));
  const ablenker = (liste, wert) => liste.filter((f, i) => unterscheidbar(f.wert, wert) && liste.slice(0, i).every((g) => unterscheidbar(f.wert, g.wert)));
  const geld = (x) => WZ.fmt(x, 2).replace("-", "−");
  const zahl = (x) => WZ.fmt(x, 4).replace("-", "−");
  const par = (q) => (q.z < 0 ? "(" + Q.text(q) + ")" : Q.text(q));
  const gl = (x) => (Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? " = " : " ≈ ");

  // zufällige Verteilung mit m Werten und Nenner n
  function zufallsVerteilung(rng, m, nenner, werte) {
    for (let v2 = 0; v2 < 100; v2++) {
      const xs = mischen(rng, werte).slice(0, m).sort((a, b) => a - b);
      const cut = mischen(rng, Array.from({ length: nenner - 1 }, (_, i) => i + 1)).slice(0, m - 1).sort((a, b) => a - b);
      const z = cut.map((c, i) => c - (i ? cut[i - 1] : 0)).concat(nenner - cut[m - 2]);
      if (z.some((k) => k < 1)) continue;
      return xs.map((x, i) => ({ x: Q(x), p: Q(z[i], nenner) }));
    }
    throw new Error("keine Verteilung");
  }
  DM.tabelle = (vert, kopf) => ({ kopf, x: vert.map((t) => Q.text(t.x)), p: vert.map((t) => Q.text(t.p)) });

  const WUERFELSPIELE = [
    { einsatz: 1, regeln: [[[6], 6], [[4, 5], 1], [[1, 2, 3], 0]], text: "Einsatz 1 €. Ein Würfel wird geworfen. Bei einer 6 werden 6 € ausgezahlt, bei 4 oder 5 bekommt man den Einsatz zurück, sonst nichts." },
    { einsatz: 2, regeln: [[[6], 8], [[5], 4], [[1, 2, 3, 4], 0]], text: "Einsatz 2 €. Ein Würfel wird geworfen. Bei einer 6 werden 8 € ausgezahlt, bei einer 5 werden 4 € ausgezahlt, sonst nichts." },
    { einsatz: 1, regeln: [[[1, 6], 3], [[2, 3, 4, 5], 0]], text: "Einsatz 1 €. Ein Würfel wird geworfen. Bei einer 1 oder 6 werden 3 € ausgezahlt, sonst nichts." },
    { einsatz: 1, regeln: [[[2, 4, 6], 2], [[1, 3, 5], 0]], text: "Einsatz 1 €. Ein Würfel wird geworfen. Bei einer geraden Augenzahl werden 2 € ausgezahlt, sonst nichts." }
  ];

  DM.AUSSAGEN = [
    ["Bei einem Glücksspiel ist der Erwartungswert des Gewinns μ = −0,30 €. Was bedeutet das?",
      "Auf lange Sicht verliert man im Mittel 30 Cent pro Spiel.",
      [["Man verliert bei jedem Spiel genau 30 Cent.", "Einzelne Spiele können gewonnen oder verloren werden. μ ist der Mittelwert auf lange Sicht."],
       ["In 30 % der Spiele verliert man.", "μ ist ein Geldbetrag, keine Wahrscheinlichkeit."]]],
    ["Wann heißt ein Glücksspiel fair?",
      "Wenn der Erwartungswert des Reingewinns 0 ist.",
      [["Wenn alle Ausgänge gleich wahrscheinlich sind.", "Entscheidend ist der Erwartungswert: Gewinne und Verluste gleichen sich auf lange Sicht aus."],
       ["Wenn man genauso oft gewinnt wie verliert.", "Es kommt auch auf die Höhe der Gewinne und Verluste an, nicht nur auf ihre Häufigkeit."]]],
    ["Muss der Erwartungswert ein möglicher Wert der Zufallsgröße sein?",
      "Nein. Beim Würfeln ist μ = 3,5, obwohl 3,5 nie fällt.",
      [["Ja, er ist der wahrscheinlichste Wert.", "Der Erwartungswert ist ein Mittelwert auf lange Sicht, nicht der häufigste Wert."],
       ["Ja, sonst könnte man ihn nicht erwarten.", "Beim Würfeln ist μ = 3,5. Dieser Wert fällt nie, ist aber der Mittelwert auf lange Sicht."]]],
    ["Zwei Spiele haben denselben Erwartungswert. Spiel A hat σ = 0,50 €, Spiel B hat σ = 3 €. Was gilt?",
      "Bei Spiel B schwanken die Gewinne stärker, es ist riskanter.",
      [["Spiel B ist auf lange Sicht günstiger.", "Auf lange Sicht zählt der Erwartungswert, und der ist gleich."],
       ["Spiel A ist unfair, weil σ kleiner ist.", "Ob ein Spiel fair ist, entscheidet der Erwartungswert, nicht σ."]]],
    ["Spiel b wird 1000-mal simuliert. Der mittlere Gewinn ist x̄ = 0,64 €, der Erwartungswert ist μ = 2/3 € ≈ 0,67 €. Was folgt?",
      "Das passt: x̄ ist ein Schätzwert für μ und liegt nahe daran.",
      [["Die Rechnung für μ muss falsch sein, weil x̄ nicht genau μ ist.", "Ein Mittelwert aus Daten schwankt zufällig um μ. Kleine Abweichungen sind normal."],
       ["Nach 10 000 Spielen ist x̄ garantiert genau 2/3.", "x̄ nähert sich μ an, ist aber in der Regel nicht genau gleich."]]],
    ["Was ist eine Zufallsgröße?",
      "Eine Zuordnung, die jedem Ergebnis eines Zufallsexperiments eine Zahl zuordnet.",
      [["Eine zufällig gewählte Zahl zwischen 0 und 1.", "Eine Zufallsgröße ordnet Ergebnissen Zahlen zu, z. B. jedem Spielausgang einen Gewinn."],
       ["Die Wahrscheinlichkeit eines Ergebnisses.", "Die Wahrscheinlichkeiten gehören zur Verteilung. Die Zufallsgröße liefert die Werte, z. B. Gewinne."]]],
    ["X ist ein Gewinn in €. Welche Einheit hat die Standardabweichung σ?",
      "€",
      [["€²", "€² ist die Einheit der Varianz V(X). σ ist die Wurzel daraus und hat wieder die Einheit €."],
       ["keine Einheit", "σ beschreibt eine Streuung der Gewinne und hat dieselbe Einheit wie X."]]]
  ];

  DM.aufgabe = function (typ, rng) {
    if (typ === "verteilung") {
      const art = WZ.wahl(rng, ["muenzen", "wuerfel2", "spiel", "spiel"]);
      if (art === "muenzen") {
        const n = WZ.wahl(rng, [2, 3]), k = ganz(rng, 0, n), anz = [1, n, n === 3 ? 3 : 1, 1][k], gesamt = Math.pow(2, n);
        const wert = anz / gesamt;
        return { typ, art: "zahl", text: n + " Münzen werden geworfen. X ist die Anzahl der Würfe mit „Kopf“.", frage: "Berechne P(X = " + k + ").",
          loesung: wert, fehler: ablenker([{ wert: 1 / (n + 1), text: "X kann " + (n + 1) + " Werte annehmen, aber sie sind nicht gleich wahrscheinlich. Zähle die Ergebnisse, z. B. KZ und ZK." },
            { wert: 1 / gesamt, text: "Das ist die Wahrscheinlichkeit eines einzelnen Ergebnisses. Es gibt aber " + anz + " Ergebnisse mit X = " + k + "." }], wert),
          tipp: "Schreibe alle " + gesamt + " gleich wahrscheinlichen Ergebnisse auf (z. B. KZ, ZK, …) und zähle die mit X = " + k + ".",
          weg: anz + " von " + gesamt + " gleich wahrscheinlichen Ergebnissen haben X = " + k + ": P(X = " + k + ") = " + Q.text(Q(anz, gesamt)) + gl(wert) + WZ.fmtP(wert) };
      }
      if (art === "wuerfel2") {
        const s = ganz(rng, 3, 11), anz = 6 - Math.abs(7 - s), wert = anz / 36;
        return { typ, art: "zahl", text: "Zwei Würfel werden geworfen. X ist die Augensumme.", frage: "Berechne P(X = " + s + ").", loesung: wert,
          fehler: ablenker([{ wert: 1 / 11, text: "Die 11 möglichen Augensummen sind nicht gleich wahrscheinlich. Zähle die passenden Paare unter den 36 Ergebnissen." },
            { wert: (anz % 2 ? (anz + 1) / 2 : anz / 2) / 36, text: "Achte auf die Reihenfolge: (1|2) und (2|1) sind verschiedene Ergebnisse." }], wert),
          tipp: "Es gibt 36 gleich wahrscheinliche Paare (erster Würfel | zweiter Würfel). Zähle die Paare mit Summe " + s + ".",
          weg: anz + " von 36 Paaren haben die Summe " + s + ": P(X = " + s + ") = " + Q.text(Q(anz, 36)) + gl(wert) + WZ.fmtP(wert) };
      }
      const sp = WZ.wahl(rng, WUERFELSPIELE);
      const werte = sp.regeln.map(([augen, aus]) => ({ x: aus - sp.einsatz, anz: augen.length }));
      const r = WZ.wahl(rng, werte), wert = r.anz / 6;
      const zusammen = werte.filter((w) => w.x === r.x).reduce((t, w) => t + w.anz, 0) / 6;
      return { typ, art: "zahl", text: sp.text + " X ist der Reingewinn (Auszahlung minus Einsatz).", frage: "Berechne P(X = " + geld(r.x) + " €).",
        loesung: zusammen, fehler: ablenker([{ wert: 1 / werte.length, text: "Die Werte von X sind nicht gleich wahrscheinlich. Zähle die passenden Augenzahlen." }], zusammen),
        tipp: "Überlege, bei welchen Augenzahlen der Reingewinn " + geld(r.x) + " € beträgt. Denke an den Einsatz.",
        weg: "Reingewinn " + geld(r.x) + " € bei " + r.anz + " von 6 Augenzahlen: P = " + Q.text(Q(r.anz, 6)) + gl(zusammen) + WZ.fmtP(zusammen) };
    }
    if (typ === "erwartung") {
      for (let v2 = 0; v2 < 100; v2++) {
        const vert = zufallsVerteilung(rng, ganz(rng, 3, 4), WZ.wahl(rng, [6, 10, 12, 20]), [-3, -2, -1, 0, 1, 2, 3, 5, 8, 10]);
        const mu = Q.wert(DM.mu(vert));
        if (Math.abs(mu) < 0.05) continue;
        const fehler = ablenker([
          { wert: vert.reduce((s, t) => s + Q.wert(t.x), 0) / vert.length, text: "Du hast nur die Werte gemittelt. Jeder Wert muss mit seiner Wahrscheinlichkeit gewichtet werden." },
          { wert: vert.reduce((s, t) => s + Math.abs(Q.wert(t.x)) * Q.wert(t.p), 0), text: "Achte auf die Vorzeichen: Verluste gehen negativ in die Summe ein." }
        ], mu);
        return { typ, art: "zahl", text: "Die Zufallsgröße X (Gewinn in €) hat die folgende Wahrscheinlichkeitsverteilung.", frage: "Berechne den Erwartungswert μ.",
          vert, loesung: mu, fehler, tipp: "μ = x₁ · P(X = x₁) + x₂ · P(X = x₂) + …",
          weg: "μ = " + vert.map((t) => par(t.x) + " · " + Q.text(t.p)).join(" + ") + " = " + Q.text(DM.mu(vert)) + gl(mu) + geld(mu) + " €" };
      }
    }
    if (typ === "streuung") {
      for (let v2 = 0; v2 < 100; v2++) {
        const vert = zufallsVerteilung(rng, ganz(rng, 2, 3), WZ.wahl(rng, [4, 5, 6, 10]), [-2, -1, 0, 1, 2, 3, 4, 6]);
        const V = DM.V(vert), sig = Math.sqrt(Q.wert(V)), mu = DM.mu(vert);
        if (sig < 0.3) continue;
        const fehler = ablenker([
          { wert: Q.wert(V), text: "Das ist die Varianz V(X). Die Standardabweichung ist die Wurzel daraus." },
          { wert: Math.sqrt(vert.reduce((s, t) => s + Q.wert(t.x) ** 2 * Q.wert(t.p), 0)), text: "Du hast die Abweichungen von 0 statt vom Erwartungswert μ = " + Q.text(mu) + " berechnet." },
          { wert: vert.reduce((s, t) => s + Math.abs(Q.wert(t.x) - Q.wert(mu)) * Q.wert(t.p), 0), text: "Die Abweichungen werden quadriert, gewichtet, addiert und erst am Ende wird die Wurzel gezogen." }
        ], sig);
        return { typ, art: "zahl", text: "Die Zufallsgröße X hat die folgende Wahrscheinlichkeitsverteilung.", frage: "Berechne die Standardabweichung σ.",
          vert, loesung: sig, fehler, tipp: "Erst μ berechnen. Dann V(X) = ∑ (xᵢ − μ)² · P(X = xᵢ) und σ = √V(X).",
          weg: "μ = " + Q.text(mu) + "; V(X) = " + vert.map((t) => "(" + Q.text(t.x) + " − " + par(mu) + ")² · " + Q.text(t.p)).join(" + ") + " = " + Q.text(V) + "; σ = √V(X)" + gl(sig) + zahl(WZ.runde(sig, 2)) };
      }
    }
    if (typ === "fair") {
      for (let v2 = 0; v2 < 300; v2++) {
        const nenner = WZ.wahl(rng, [6, 10, 12, 20]);
        const vert = zufallsVerteilung(rng, 3, nenner, [-2, -1, 0, 1, 2]);
        // höchster Wert wird zum unbekannten Hauptgewinn g; bei den anderen muss im Mittel Verlust entstehen
        const rest = vert.slice(0, 2), pg = vert[2].p;
        const muRest = rest.reduce((s, t) => Q.plus(s, Q.mal(t.x, t.p)), Q(0));
        if (Q.wert(muRest) >= 0) continue;
        const g = Q.mal(Q(-muRest.z, muRest.n), Q(pg.n, pg.z));
        if (Q.wert(g) <= Math.max(2, Q.wert(rest[1].x)) || Q.wert(g) > 30 || (g.n !== 1 && g.n !== 2 && g.n !== 4)) continue;
        const wert = Q.wert(g);
        const fehler = ablenker([
          { wert: Q.wert(Q.mal(Q(-muRest.z, muRest.n), Q(1, 1))), text: "Der Beitrag von g ist g · P(X = g). Teile noch durch diese Wahrscheinlichkeit." },
          { wert: -Q.wert(rest[0].x) * pg.n / pg.z, text: "Berücksichtige alle anderen Werte von X, nicht nur einen." }
        ], wert);
        return { typ, art: "zahl", text: "Bei einem Glücksspiel hat der Gewinn X (in €) die folgende Verteilung. Der Hauptgewinn g ist noch unbekannt.",
          frage: "Wie groß muss g sein, damit das Spiel fair ist?", vert: rest.concat([{ x: null, p: pg }]), loesung: wert, fehler,
          tipp: "Fair heißt μ = 0. Stelle die Gleichung " + rest.map((t) => par(t.x) + " · " + Q.text(t.p)).join(" + ") + " + g · " + Q.text(pg) + " = 0 auf und löse nach g.",
          weg: rest.map((t) => par(t.x) + " · " + Q.text(t.p)).join(" + ") + " + g · " + Q.text(pg) + " = 0 ⇒ g · " + Q.text(pg) + " = " + Q.text(Q(-muRest.z, muRest.n)) + " ⇒ g = " + geld(wert) + " €" };
      }
    }
    if (typ === "deuten") {
      const [frage, richtig, falsch] = WZ.wahl(rng, DM.AUSSAGEN);
      return { typ, art: "auswahl", text: "", frage, ziel: richtig,
        optionen: mischen(rng, [richtig].concat(falsch.map((f) => f[0]))).map((t) => ({ id: t, text: t })),
        rueck: Object.fromEntries(falsch), tipp: "Der Erwartungswert ist der Mittelwert auf lange Sicht. σ beschreibt, wie stark die Werte um μ schwanken.", weg: richtig };
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  DM.runde = function (rng) {
    const gesehen = new Set();
    return DM.REIHE.map((typ) => {
      for (let v2 = 0; v2 < 200; v2++) {
        const a = DM.aufgabe(typ, rng);
        const key = typ + "|" + a.text + a.frage + (a.vert ? a.vert.map((t) => (t.x ? Q.text(t.x) : "g") + ":" + Q.text(t.p)).join() : "");
        if (gesehen.has(key)) continue;
        gesehen.add(key);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  DM.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    const x = WZ.lies(String(eingabe == null ? "" : eingabe).replace(/€/g, ""));
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. −0,3 oder 1/6." };
    if (Math.abs(x - a.loesung) <= DM.toleranz(a.loesung)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (Math.abs(x - f.wert) <= DM.toleranz(f.wert)) return { status: "falsch", text: f.text };
    if (Math.abs(x + a.loesung) <= DM.toleranz(a.loesung) && Math.abs(a.loesung) > 0.01) return { status: "falsch", text: "Das Vorzeichen stimmt nicht." };
    return { status: "falsch", text: "Das stimmt noch nicht. Prüfe deine Rechnung." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = DM;
  else root.DM = DM;
})(typeof window !== "undefined" ? window : globalThis);
