/* Werkzeug 2: Mengendiagramme – Ereignisse verknüpfen (Kapitel VII.2)
   Reine Funktionen ohne Oberfläche (im Browser: window.MD, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const MD = {};

  /* ---------- Ergebnismengen und Ereignisse ---------- */
  const bis = (n) => Array.from({ length: n }, (_, i) => i + 1);
  const PRIM = [2, 3, 5, 7, 11, 13, 17, 19];
  // pos: „Die Zahl ist …“, neg: verneinte Form
  MD.raeume = {
    wuerfel: {
      titel: "Würfel", S: bis(6), wort: "Augenzahl",
      ereignisse: [
        { id: "gerade", text: "gerade Augenzahl", pos: "gerade", neg: "ungerade", f: (x) => x % 2 === 0 },
        { id: "gr3", text: "Augenzahl größer als 3", pos: "größer als 3", neg: "höchstens 3", f: (x) => x > 3 },
        { id: "prim", text: "Primzahl", pos: "eine Primzahl", neg: "keine Primzahl", f: (x) => PRIM.includes(x) },
        { id: "h2", text: "Augenzahl höchstens 2", pos: "höchstens 2", neg: "größer als 2", f: (x) => x <= 2 },
        { id: "d3", text: "durch 3 teilbar", pos: "durch 3 teilbar", neg: "nicht durch 3 teilbar", f: (x) => x % 3 === 0 },
        { id: "m5", text: "Augenzahl mindestens 5", pos: "mindestens 5", neg: "kleiner als 5", f: (x) => x >= 5 }
      ]
    },
    rad: {
      titel: "Glücksrad 1–20", S: bis(20), wort: "Zahl",
      ereignisse: [
        { id: "gerade", text: "gerade Zahl", pos: "gerade", neg: "ungerade", f: (x) => x % 2 === 0 },
        { id: "gr10", text: "Zahl größer als 10", pos: "größer als 10", neg: "höchstens 10", f: (x) => x > 10 },
        { id: "prim", text: "Primzahl", pos: "eine Primzahl", neg: "keine Primzahl", f: (x) => PRIM.includes(x) },
        { id: "d3", text: "durch 3 teilbar", pos: "durch 3 teilbar", neg: "nicht durch 3 teilbar", f: (x) => x % 3 === 0 },
        { id: "d5", text: "durch 5 teilbar", pos: "durch 5 teilbar", neg: "nicht durch 5 teilbar", f: (x) => x % 5 === 0 },
        { id: "h8", text: "Zahl höchstens 8", pos: "höchstens 8", neg: "größer als 8", f: (x) => x <= 8 },
        { id: "quad", text: "Quadratzahl", pos: "eine Quadratzahl", neg: "keine Quadratzahl", f: (x) => [1, 4, 9, 16].includes(x) }
      ]
    }
  };

  /* ---------- Verknüpfungen ---------- */
  // Bereiche des Mengendiagramms: a = nur A, b = nur B, ab = A und B, o = außerhalb
  MD.ops = [
    { id: "A", sym: "A", bereiche: ["a", "ab"], wort: "A tritt ein", sprech: "" },
    { id: "B", sym: "B", bereiche: ["b", "ab"], wort: "B tritt ein", sprech: "" },
    { id: "nA", sym: "Ā", bereiche: ["b", "o"], wort: "A tritt nicht ein", sprech: "Gegenereignis von A" },
    { id: "nB", sym: "B̄", bereiche: ["a", "o"], wort: "B tritt nicht ein", sprech: "Gegenereignis von B" },
    { id: "AuB", sym: "A ∩ B", bereiche: ["ab"], wort: "A und B treten ein", sprech: "A geschnitten B" },
    { id: "AoB", sym: "A ∪ B", bereiche: ["a", "b", "ab"], wort: "A oder B (oder beide)", sprech: "A vereinigt B" },
    { id: "AnB", sym: "A \\ B", bereiche: ["a"], wort: "A, aber nicht B", sprech: "A ohne B" },
    { id: "nAB", sym: "B \\ A", bereiche: ["b"], wort: "B, aber nicht A", sprech: "B ohne A" },
    { id: "nAnB", sym: "Ā ∩ B̄", bereiche: ["o"], wort: "weder A noch B", sprech: "" }
  ];
  MD.op = (id) => MD.ops.find((o) => o.id === id);

  MD.bereich = (inA, inB) => (inA && inB ? "ab" : inA ? "a" : inB ? "b" : "o");

  // Alle Zahlen mit Bereich; Menge eines verknüpften Ereignisses
  MD.lage = function (raum, eA, eB) {
    return raum.S.map((x) => ({ x, bereich: MD.bereich(eA.f(x), eB.f(x)) }));
  };
  MD.menge = function (raum, eA, eB, opId) {
    const op = MD.op(opId);
    return MD.lage(raum, eA, eB).filter((l) => op.bereiche.includes(l.bereich)).map((l) => l.x);
  };

  /* ---------- Geometrie des Mengendiagramms (viewBox 560 × 380) ---------- */
  const G = MD.GEO = {
    rahmen: { x: 10, y: 10, w: 540, h: 360 },
    A: { x: 210, y: 190 }, B: { x: 350, y: 190 }, r: 125,
    labels: { S: { x: 34, y: 44 }, A: { x: 112, y: 76 }, B: { x: 448, y: 76 } },
    pfade: {
      ab: "M280,86.44 A125,125 0 0 1 280,293.56 A125,125 0 0 1 280,86.44 Z",
      a: "M280,86.44 A125,125 0 1 0 280,293.56 A125,125 0 0 1 280,86.44 Z",
      b: "M280,86.44 A125,125 0 1 1 280,293.56 A125,125 0 0 0 280,86.44 Z",
      o: "M10,10 H550 V370 H10 Z M280,86.44 A125,125 0 1 0 280,293.56 A125,125 0 1 0 280,86.44 Z"
    },
    anker: { a: [146, 190], b: [414, 190], ab: [280, 190] },
    chip: 17
  };
  const dist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);
  MD.bereichVon = (x, y) => MD.bereich(dist(x, y, G.A.x, G.A.y) < G.r, dist(x, y, G.B.x, G.B.y) < G.r);
  const frei = (x, y) =>
    x >= 31 && x <= 529 && y >= 31 && y <= 349 &&
    Math.abs(dist(x, y, G.A.x, G.A.y) - G.r) >= 21 && Math.abs(dist(x, y, G.B.x, G.B.y) - G.r) >= 21 &&
    Object.values(G.labels).every((l) => dist(x, y, l.x, l.y) >= 36);
  // mögliche Plätze, nach Vorrang geordnet
  const kandidaten = (() => {
    const k = { a: [], b: [], ab: [], o: [] };
    // innen: Wabengitter um den Ankerpunkt (Spaltenabstand 42, Zeilenabstand 36)
    for (const b of ["a", "b", "ab"]) {
      const [ax, ay] = G.anker[b];
      for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) {
        const x = ax + c * 42 + (Math.abs(r) % 2) * 21, y = ay + r * 36;
        if (frei(x, y) && MD.bereichVon(x, y) === b) k[b].push([x, y]);
      }
      // waagerechte Nachbarn zuerst, damit kleine Gruppen in Reihen stehen
      const d = (p) => Math.hypot(p[0] - ax, (p[1] - ay) * 1.3);
      k[b].sort((p, q) => d(p) - d(q) || p[1] - q[1] || p[0] - q[0]);
    }
    // außen: untere Reihe, dann obere Reihe (jeweils von der Mitte aus), dann seitlich
    const xs = []; for (let j = 0; j < 6; j++) xs.push(259 - 42 * j, 301 + 42 * j);
    for (const y of [343, 37]) for (const x of xs) if (frei(x, y) && MD.bereichVon(x, y) === "o") k.o.push([x, y]);
    for (let y = 109; y <= 271; y += 36) for (const x of [37, 523]) if (frei(x, y) && MD.bereichVon(x, y) === "o") k.o.push([x, y]);
    return k;
  })();
  // feste, symmetrische Anordnungen für die schmale Schnittfläche
  const LINSE = {
    1: [[280, 190]],
    2: [[280, 170], [280, 210]],
    3: [[280, 150], [280, 190], [280, 230]],
    4: [[259, 170], [301, 170], [259, 210], [301, 210]],
    5: [[259, 150], [301, 150], [280, 190], [259, 230], [301, 230]]
  };
  // Plätze für alle Zahlen: [{x, bereich, px, py}]
  MD.plaetze = function (lage) {
    const out = [];
    for (const b of ["a", "b", "ab", "o"]) {
      const zahlen = lage.filter((l) => l.bereich === b).map((l) => l.x);
      const gewaehlt = b === "ab" && LINSE[zahlen.length] ? LINSE[zahlen.length] : kandidaten[b].slice(0, zahlen.length);
      if (gewaehlt.length < zahlen.length) throw new Error("zu wenig Platz in Fläche " + b);
      gewaehlt.sort((p, q) => (Math.round(p[1] / 20) - Math.round(q[1] / 20)) || p[0] - q[0]);
      zahlen.forEach((x, i) => out.push({ x, bereich: b, px: gewaehlt[i][0], py: gewaehlt[i][1] }));
    }
    return out;
  };

  /* ---------- Brüche ---------- */
  const ggT = (a, b) => (b ? ggT(b, a % b) : Math.abs(a));
  MD.kuerze = (z, n) => { const g = ggT(z, n) || 1; return [z / g, n / g]; };
  MD.bruchText = (z, n) => { const [a, b] = MD.kuerze(z, n); return b === 1 ? String(a) : a + "/" + b; };

  MD.mengeText = (liste) => "{" + (liste.length ? " " + liste.join("; ") + " " : "") + "}";

  // Rechnung zu einer Verknüpfung (HTML)
  MD.rechnung = function (raum, eA, eB, opId) {
    const op = MD.op(opId), M = MD.menge(raum, eA, eB, opId), n = raum.S.length;
    const nA = MD.menge(raum, eA, eB, "A").length, nB = MD.menge(raum, eA, eB, "B").length, nAB = MD.menge(raum, eA, eB, "AuB").length;
    const br = (z) => '<span class="bruch"><span>' + z + "</span><span>" + n + "</span></span>";
    const gekuerzt = (z) => { const [a, b] = MD.kuerze(z, n); return b === n || b === 1 ? "" : " = " + '<span class="bruch"><span>' + a + "</span><span>" + b + "</span></span>"; };
    const dez = WZ.fmtP(M.length / n), exakt = Math.abs(WZ.lies(dez) - M.length / n) < 1e-12;
    let html = "P(" + op.sym + ") = " + br(M.length) + gekuerzt(M.length) + (exakt ? " = " : " ≈ ") + dez;
    let zusatz = "";
    if (opId === "AoB") zusatz = "P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = " + br(nA) + " + " + br(nB) + " − " + br(nAB) + " = " + br(nA + nB - nAB);
    if (opId === "nA") zusatz = "P(Ā) = 1 − P(A) = 1 − " + br(nA) + " = " + br(n - nA);
    if (opId === "nB") zusatz = "P(B̄) = 1 − P(B) = 1 − " + br(nB) + " = " + br(n - nB);
    if (opId === "nAnB") zusatz = "P(Ā ∩ B̄) = 1 − P(A ∪ B) = 1 − " + br(nA + nB - nAB) + " = " + br(n - nA - nB + nAB);
    return { menge: M, wert: M.length / n, html, zusatz };
  };

  /* ---------- Übungsaufgaben ---------- */
  MD.REIHE = ["sprache", "flaeche", "menge", "sprache", "wahrsch", "flaeche", "gegen", "menge", "wahrsch", "gegen"];

  // typische Verwechslungen beim Übersetzen von Sprache in Zeichen
  const VERWECHSLUNG = {
    AuB: [["AoB", "„und“ bedeutet: beide treten ein. Das Zeichen dafür ist ∩, nicht ∪."], ["AnB", "A \\ B schließt B gerade aus. „und“ verlangt, dass auch B eintritt."], ["nAnB", "Hier werden beide verneint. Gefragt ist, dass beide eintreten."]],
    AoB: [["AuB", "„oder“ heißt: mindestens eins tritt ein. Das Zeichen dafür ist ∪, nicht ∩."], ["nAnB", "Das wäre „weder … noch“."], ["AnB", "Bei „oder“ darf auch nur B oder beides eintreten."]],
    nA: [["A", "Das „nicht“ fehlt: Gesucht ist das Gegenereignis Ā."], ["nB", "Das Gegenereignis gehört zu A, nicht zu B."], ["nAnB", "Hier ist nur A verneint, über B wird nichts gesagt."]],
    nB: [["B", "Das „nicht“ fehlt: Gesucht ist das Gegenereignis B̄."], ["nA", "Das Gegenereignis gehört zu B, nicht zu A."], ["nAnB", "Hier ist nur B verneint, über A wird nichts gesagt."]],
    AnB: [["AuB", "„aber nicht B“: Die Ergebnisse von B werden herausgenommen."], ["nAB", "Die Rollen sind vertauscht: A soll eintreten, B nicht."], ["nA", "A soll eintreten, B nicht."]],
    nAB: [["AuB", "„aber nicht A“: Die Ergebnisse von A werden herausgenommen."], ["AnB", "Die Rollen sind vertauscht: B soll eintreten, A nicht."], ["nB", "B soll eintreten, A nicht."]],
    nAnB: [["nA", "„weder … noch“ verneint beide Ereignisse."], ["AoB", "„weder … noch“ ist das Gegenteil von „A oder B“."], ["AuB", "„weder … noch“: Keins der beiden tritt ein."]]
  };

  MD.satz = function (raum, eA, eB, opId) {
    const W = "Die " + raum.wort + " ist ";
    switch (opId) {
      case "AuB": return W + eA.pos + " und " + eB.pos + ".";
      case "AoB": return W + eA.pos + " oder " + eB.pos + " (oder beides).";
      case "nA": return W + eA.neg + ".";
      case "nB": return W + eB.neg + ".";
      case "AnB": return W + eA.pos + ", aber " + eB.neg + ".";
      case "nAB": return W + eB.pos + ", aber " + eA.neg + ".";
      case "nAnB": return W + "weder " + eA.pos + " noch " + eB.pos + ".";
    }
    return "";
  };

  // Gegenereignisse in Worten: [Ereignis, richtig, falsche Angebote mit Rückmeldung]
  const GEGEN = [
    ["Bei zwei Würfen fällt keine 6.", "Bei zwei Würfen fällt mindestens eine 6.", [["Bei zwei Würfen fallen zwei Sechsen.", "Auch genau eine 6 gehört zum Gegenereignis."], ["Bei zwei Würfen fällt genau eine 6.", "Auch zwei Sechsen gehören zum Gegenereignis."]], "zweimaliges Würfeln"],
    ["Die Augenzahl ist mindestens 3.", "Die Augenzahl ist höchstens 2.", [["Die Augenzahl ist höchstens 3.", "Die 3 gehört schon zu „mindestens 3“; das Gegenereignis endet bei 2."], ["Die Augenzahl ist kleiner als 2.", "Dann fehlt die 2 im Gegenereignis."]], "Würfelwurf"],
    ["Die Augenzahl ist größer als 4.", "Die Augenzahl ist höchstens 4.", [["Die Augenzahl ist kleiner als 4.", "Dann fehlt die 4: Sie ist nicht größer als 4."], ["Die Augenzahl ist mindestens 4.", "Die 5 und 6 gehören zum Ereignis selbst."]], "Würfelwurf"],
    ["Bei drei Würfen fällt mindestens eine 6.", "Bei drei Würfen fällt keine 6.", [["Bei drei Würfen fällt genau eine 6.", "Das Gegenteil von „mindestens eine“ ist „keine“."], ["Bei drei Würfen fallen nur Sechsen.", "Das Gegenteil von „mindestens eine“ ist „keine“."]], "dreimaliges Würfeln"],
    ["Bei vier Münzwürfen fällt höchstens einmal Kopf.", "Bei vier Münzwürfen fällt mindestens zweimal Kopf.", [["Bei vier Münzwürfen fällt mindestens einmal Kopf.", "Einmal Kopf gehört schon zu „höchstens einmal“."], ["Bei vier Münzwürfen fällt keinmal Kopf.", "„keinmal“ ist ein Teil von „höchstens einmal“, nicht sein Gegenteil."]], "vier Münzwürfe"],
    ["Alle fünf Schüsse treffen.", "Mindestens ein Schuss trifft nicht.", [["Kein Schuss trifft.", "Schon ein Fehlschuss genügt für das Gegenereignis."], ["Genau ein Schuss trifft nicht.", "Auch zwei oder mehr Fehlschüsse gehören zum Gegenereignis."]], "fünf Schüsse"],
    ["Beide Kinder sind Mädchen.", "Mindestens ein Kind ist ein Junge.", [["Beide Kinder sind Jungen.", "Auch ein Junge und ein Mädchen gehören zum Gegenereignis."], ["Genau ein Kind ist ein Junge.", "Auch zwei Jungen gehören zum Gegenereignis."]], "zwei Kinder"]
  ];
  MD.GEGEN = GEGEN;

  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // zwei Ereignisse, deren vier Bereiche nicht leer sind (damit jede Verknüpfung sinnvoll ist)
  function paar(rng, raum) {
    for (let v = 0; v < 100; v++) {
      const [eA, eB] = mischen(rng, raum.ereignisse).slice(0, 2);
      const b = new Set(MD.lage(raum, eA, eB).map((l) => l.bereich));
      if (b.size === 4) return [eA, eB];
    }
    throw new Error("kein passendes Ereignispaar");
  }

  const ZWEISTELLIG = ["AuB", "AoB", "AnB", "nAB", "nAnB"];

  MD.aufgabe = function (typ, rng) {
    const raum = MD.raeume[rng() < 0.5 ? "wuerfel" : "rad"];
    const [eA, eB] = paar(rng, raum);
    const basis = { typ, raumId: raum.S.length === 6 ? "wuerfel" : "rad", raum, eA, eB, legende: "A: " + eA.text + " · B: " + eB.text };

    if (typ === "sprache") {
      const opId = WZ.wahl(rng, ["AuB", "AoB", "nA", "AnB", "nAB", "nAnB", "nB"]);
      const falsch = VERWECHSLUNG[opId];
      const optionen = mischen(rng, [opId].concat(falsch.map((f) => f[0])));
      return Object.assign(basis, {
        art: "auswahl", ziel: opId, optionen: optionen.map((id) => ({ id, text: MD.op(id).sym })),
        frage: "Welche Schreibweise passt zu diesem Ereignis?", satz: MD.satz(raum, eA, eB, opId),
        rueck: Object.fromEntries(falsch), tipp: "Achte auf die Signalwörter: „und“ → ∩, „oder“ → ∪, „nicht“ → Querstrich, „aber nicht“ → \\.",
        weg: MD.satz(raum, eA, eB, opId).replace(/\.$/, "") + ": " + MD.op(opId).sym + " (" + MD.op(opId).wort + ")"
      });
    }
    if (typ === "flaeche") {
      const opId = WZ.wahl(rng, ZWEISTELLIG.concat(["nA", "nB"]));
      return Object.assign(basis, {
        art: "flaeche", ziel: opId, loesung: MD.op(opId).bereiche.slice().sort(),
        frage: "Tippe alle Flächen an, die zu " + MD.op(opId).sym + " gehören.", satz: "",
        tipp: "Überlege für jede der vier Flächen: Liegt sie in A? Liegt sie in B? Passt das zur Verknüpfung?",
        weg: MD.op(opId).sym + " bedeutet: " + MD.op(opId).wort + "."
      });
    }
    if (typ === "menge") {
      const opId = WZ.wahl(rng, ZWEISTELLIG);
      const M = MD.menge(raum, eA, eB, opId);
      return Object.assign(basis, {
        art: "menge", ziel: opId, loesung: M,
        frage: "Tippe alle Ergebnisse an, die zu " + MD.op(opId).sym + " gehören.", satz: "",
        tipp: "Gehe die Zahlen der Reihe nach durch und prüfe für jede: " + MD.op(opId).wort + "?",
        weg: MD.op(opId).sym + " = " + MD.mengeText(M)
      });
    }
    if (typ === "wahrsch") {
      const opId = WZ.wahl(rng, ["AoB", "nA", "nAnB", "AoB"]);
      const n = raum.S.length, nA = MD.menge(raum, eA, eB, "A").length, nB = MD.menge(raum, eA, eB, "B").length, nAB = MD.menge(raum, eA, eB, "AuB").length;
      const M = MD.menge(raum, eA, eB, opId), wert = M.length / n;
      const fehler = [];
      if (opId === "AoB") {
        fehler.push({ wert: (nA + nB) / n, text: "Die Ergebnisse in A ∩ B wurden doppelt gezählt. Ziehe P(A ∩ B) einmal ab." });
        fehler.push({ wert: nAB / n, text: "Das ist P(A ∩ B). Gefragt ist „A oder B“." });
      }
      if (opId === "nA") fehler.push({ wert: nA / n, text: "Das ist P(A). Gefragt ist das Gegenereignis: 1 − P(A)." });
      if (opId === "nAnB") {
        fehler.push({ wert: (nA + nB - nAB) / n, text: "Das ist P(A ∪ B). „weder … noch“ ist das Gegenereignis davon." });
        fehler.push({ wert: 1 - nAB / n, text: "Das ist 1 − P(A ∩ B), also „nicht beide“. Gefragt ist „keins von beiden“." });
      }
      // nur Ablenker, die sich von der Lösung und voneinander unterscheiden
      const ablenker = fehler.filter((f, i) => !WZ.nahe(f.wert, wert, 0.01) && fehler.slice(0, i).every((g) => !WZ.nahe(f.wert, g.wert, 0.01)));
      fehler.length = 0; fehler.push(...ablenker);
      const sym = MD.op(opId).sym;
      const weg = opId === "AoB"
        ? "P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = " + nA + "/" + n + " + " + nB + "/" + n + " − " + nAB + "/" + n + " = " + MD.bruchText(M.length, n)
        : opId === "nA" ? "P(Ā) = 1 − P(A) = 1 − " + nA + "/" + n + " = " + MD.bruchText(M.length, n)
        : "P(Ā ∩ B̄) = 1 − P(A ∪ B) = 1 − " + (nA + nB - nAB) + "/" + n + " = " + MD.bruchText(M.length, n);
      return Object.assign(basis, {
        art: "zahl", ziel: opId, loesung: wert, fehler,
        frage: "Berechne P(" + sym + ").", satz: raum.titel + ": Jedes Ergebnis ist gleich wahrscheinlich.",
        tipp: opId === "AoB" ? "Nutze P(A ∪ B) = P(A) + P(B) − P(A ∩ B) oder zähle die Ergebnisse von A ∪ B." : "Nutze das Gegenereignis oder zähle die passenden Ergebnisse.",
        weg
      });
    }
    if (typ === "gegen") {
      const [ereignis, richtig, falsch, kontext] = WZ.wahl(rng, GEGEN);
      const optionen = mischen(rng, [richtig].concat(falsch.map((f) => f[0])));
      return Object.assign(basis, {
        art: "auswahl", ziel: richtig, optionen: optionen.map((t) => ({ id: t, text: t })),
        frage: "Welches Ereignis ist das Gegenereignis?", satz: "„" + ereignis + "“", kontext,
        rueck: Object.fromEntries(falsch), tipp: "Das Gegenereignis enthält genau alle Ergebnisse, die nicht zum Ereignis gehören – keins doppelt, keins fehlt.",
        weg: "Gegenereignis von „" + ereignis.replace(/\.$/, "") + "“: „" + richtig.replace(/\.$/, "") + "“.", legende: ""
      });
    }
    throw new Error("Unbekannter Typ " + typ);
  };

  // eine Runde aus zehn verschiedenen Aufgaben
  MD.runde = function (rng) {
    const gesehen = new Set();
    return MD.REIHE.map((typ) => {
      for (let v = 0; v < 200; v++) {
        const a = MD.aufgabe(typ, rng);
        const key = typ === "gegen" ? "gegen|" + a.ziel : [typ, a.ziel, a.raumId, a.eA.id, a.eB.id].join("|");
        const gegen = typ === "gegen" ? "" : [a.ziel, a.raumId, a.eA.id, a.eB.id].join("|");
        if (gesehen.has(key) || (gegen && gesehen.has("ev|" + gegen))) continue;
        gesehen.add(key); if (gegen) gesehen.add("ev|" + gegen);
        return a;
      }
      throw new Error("keine neue Aufgabe gefunden");
    });
  };

  // Antwort prüfen: { status: 'ok' | 'falsch' | 'ungueltig', text }
  MD.pruefe = function (a, eingabe) {
    if (a.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      if (eingabe === a.ziel) return { status: "ok", text: "" };
      return { status: "falsch", text: a.rueck[eingabe] || "Das passt nicht." };
    }
    if (a.art === "flaeche" || a.art === "menge") {
      const ist = Array.from(eingabe || []).sort((x, y) => (typeof x === "number" ? x - y : x < y ? -1 : 1));
      if (!ist.length) return { status: "ungueltig", text: a.art === "flaeche" ? "Tippe mindestens eine Fläche an." : "Tippe mindestens ein Ergebnis an." };
      const soll = a.loesung.slice().sort((x, y) => (typeof x === "number" ? x - y : x < y ? -1 : 1));
      const fehlt = soll.filter((x) => !ist.includes(x)), zuviel = ist.filter((x) => !soll.includes(x));
      if (!fehlt.length && !zuviel.length) return { status: "ok", text: "" };
      if (a.art === "menge") {
        const teile = [];
        if (fehlt.length) teile.push(fehlt.length === 1 ? "Ein Ergebnis fehlt noch." : fehlt.length + " Ergebnisse fehlen noch.");
        if (zuviel.length) teile.push(zuviel.length === 1 ? "Ein markiertes Ergebnis gehört nicht dazu." : zuviel.length + " markierte Ergebnisse gehören nicht dazu.");
        return { status: "falsch", text: teile.join(" "), fehlt, zuviel };
      }
      const teile = [];
      if (fehlt.length) teile.push("Es fehlt noch eine Fläche.");
      if (zuviel.length) teile.push("Mindestens eine markierte Fläche gehört nicht dazu.");
      return { status: "falsch", text: teile.join(" "), fehlt, zuviel };
    }
    const x = WZ.lies(eingabe);
    if (!isFinite(x)) return { status: "ungueltig", text: "Bitte gib eine Zahl ein, z. B. 2/3 oder 0,667 oder 66,7 %." };
    if (x < 0 || x > 1) return { status: "falsch", text: "Eine Wahrscheinlichkeit liegt immer zwischen 0 und 1." };
    if (WZ.nahe(x, a.loesung, 0.01)) return { status: "ok", text: "" };
    for (const f of a.fehler) if (WZ.nahe(x, f.wert, 0.01)) return { status: "falsch", text: f.text };
    return { status: "falsch", text: "Das stimmt noch nicht. Zähle die passenden Ergebnisse noch einmal." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MD;
  else root.MD = MD;
})(typeof window !== "undefined" ? window : globalThis);
