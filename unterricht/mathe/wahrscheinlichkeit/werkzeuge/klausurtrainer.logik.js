/* Werkzeug 9: Klausurtrainer – Abituraufgaben Stochastik im Format der NRW-Abiturprüfung
   (Prüfungsteil A ohne Hilfsmittel, Prüfungsteil B mit einfachem WTR)
   Reine Funktionen ohne Oberfläche (im Browser: window.KT, in Node: require). */
(function (root) {
  "use strict";
  const WZ = root.WZ || (typeof require !== "undefined" ? require("../assets/wz.js") : null);
  const KT = {};

  /* ---------- Rechnen ---------- */
  const LNF = [0]; for (let i = 1; i <= 1000; i++) LNF[i] = LNF[i - 1] + Math.log(i);
  KT.nk = (n, k) => (k < 0 || k > n ? 0 : Math.round(Math.exp(LNF[n] - LNF[k] - LNF[n - k])));
  KT.B = (n, p, k) => (k < 0 || k > n ? 0 : Math.exp(LNF[n] - LNF[k] - LNF[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p)));
  KT.F = (n, p, k) => { if (k < 0) return 0; if (k >= n) return 1; let s = 0; for (let j = 0; j <= k; j++) s += KT.B(n, p, j); return Math.min(1, s); };
  const ggT = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const Q = KT.Q = (z, n = 1) => { if (n < 0) { z = -z; n = -n; } const g = ggT(z, n); return { z: z / g, n: n / g }; };
  Q.plus = (a, b) => Q(a.z * b.n + b.z * a.n, a.n * b.n);
  Q.mal = (a, b) => Q(a.z * b.z, a.n * b.n);
  Q.minus = (a, b) => Q(a.z * b.n - b.z * a.n, a.n * b.n);
  Q.wert = (a) => a.z / a.n;
  Q.text = (a) => (a.n === 1 ? String(a.z) : (a.z < 0 ? "−" : "") + Math.abs(a.z) + "/" + a.n).replace(/^-/, "−");

  /* ---------- Formatierung ---------- */
  const mischen = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wahl = (rng, l) => l[Math.floor(rng() * l.length)];
  const ganz = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  const kp = (x) => WZ.fmt(x, 4).replace("-", "−");
  const pr = (x) => WZ.fmtProzent(x, Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? 0 : 1);
  const eur = (x) => WZ.fmt(x, 2).replace("-", "−") + " €";
  const wp = (x) => (x > 0 && x < 0.001 ? WZ.fmt(x, Math.min(10, 2 - Math.floor(Math.log10(x)))) : WZ.fmtP(x));
  KT.kp = kp; KT.pr = pr;
  const bruchHTML = (q) => (q.n === 1 ? Q.text(q) : (q.z < 0 ? "−" : "") + `<span class="bruch"><span>${Math.abs(q.z)}</span><span>${q.n}</span></span>`);
  KT.bruchHTML = bruchHTML;
  const summeHTML = (a, b, n, p) => `<span class="summe"><span class="sg"><small>${b}</small>∑<small>i = ${a}</small></span> (${n} über i) · ${kp(p)}<sup>i</sup> · ${kp(1 - p)}<sup>${n} − i</sup></span>`;

  // Bewertungsarten: zahl (automatisch), auswahl (automatisch), selbst (Selbsteinschätzung mit Erwartungshorizont)
  const tolP = (s) => Math.max(0.00051, 0.005 * Math.abs(s));       // Wahrscheinlichkeit auf drei gültige Ziffern
  const tolGeld = (s) => Math.max(0.0051, 0.0025 * Math.abs(s));    // Beträge und Kennzahlen auf zwei Nachkommastellen
  const tolExakt = (s) => Math.max(0.0005, 0.002 * Math.abs(s));     // ohne Hilfsmittel: Bruch oder auf drei Stellen gerundete Dezimalzahl
  KT.tol = { P: tolP, Geld: tolGeld, exakt: tolExakt, ganz: () => 0 };

  /* =====================================================================
     Prüfungsteil B: Aufgaben mit Hilfsmitteln (einfacher WTR), 15 Punkte
     ===================================================================== */
  const VORLAGEN_B = {
    qualitaet(rng) {
      const p = wahl(rng, [0.04, 0.05, 0.06, 0.08]), n = wahl(rng, [50, 80, 100]), s = wahl(rng, [0.95, 0.98]), f = wahl(rng, [0.02, 0.03, 0.05]), S = wahl(rng, [0.9, 0.95, 0.99]);
      // Plural, Singular, Adjektiv, Adjektiv (Plural), jedes, ein fehlerhaftes, ein einwandfreies, ein aussortiertes, Pronomen
      const ding = wahl(rng, [["Displays", "Display", "fehlerhaft", "fehlerhafte", "jedes Display", "ein fehlerhaftes Display", "ein einwandfreies Display", "Ein aussortiertes Display", "es"],
        ["Akkus", "Akku", "defekt", "defekte", "jeder Akku", "ein defekter Akku", "ein einwandfreier Akku", "Ein aussortierter Akku", "er"]]);
      const mu = n * p, k = Math.round(mu), m = Math.round(mu) + 2;
      const a = Math.max(1, Math.round(mu) - 2), b = Math.round(mu) + 1;
      let nMin = Math.ceil(Math.log(1 - S) / Math.log(1 - p) - 1e-9); while (1 - (1 - p) ** nMin < S) nMin++;
      const aus = p * s + (1 - p) * f, bayes = (p * s) / aus;
      return {
        titel: "Produktion und Prüfgerät", punkte: 15,
        kontext: `Ein Unternehmen stellt ${ding[0]} für Smartphones her. Erfahrungsgemäß sind ${pr(p)} der ${ding[0]} ${ding[2]}. Die ${ding[0]} werden in Kartons zu je ${n} Stück verpackt. Die Anzahl der ${ding[3]}n ${ding[0]} in einem Karton wird im Folgenden als binomialverteilt angenommen.`,
        teile: [
          { op: "Bestimmen", text: `Bestimmen Sie die Wahrscheinlichkeit dafür, dass ein Karton genau ${k} ${ding[3]} ${ding[0]} enthält.`, punkte: 2, art: "zahl", loesung: KT.B(n, p, k), tol: "P",
            erwartung: `X: Anzahl ${ding[3]}r ${ding[0]}, X ~ B(${n}; ${kp(p)}). P(X = ${k}) ≈ ${wp(KT.B(n, p, k))} (WTR: Binomial-PD).`, fehler: [{ wert: KT.F(n, p, k), text: "Das ist P(X ≤ " + k + "). Gefragt ist genau " + k + "." }] },
          { op: "Bestimmen", text: `Bestimmen Sie die Wahrscheinlichkeit dafür, dass ein Karton mehr als ${m} ${ding[3]} ${ding[0]} enthält.`, punkte: 2, art: "zahl", loesung: 1 - KT.F(n, p, m), tol: "P",
            erwartung: `P(X > ${m}) = P(X ≥ ${m + 1}) = 1 − P(X ≤ ${m}) ≈ ${wp(1 - KT.F(n, p, m))}`, fehler: [{ wert: 1 - KT.F(n, p, m - 1), text: "Das ist P(X ≥ " + m + "). „mehr als " + m + "“ beginnt bei " + (m + 1) + "." }, { wert: KT.F(n, p, m), text: "Das ist P(X ≤ " + m + "), das Gegenereignis." }] },
          { op: "Angeben", text: `Geben Sie im Sachzusammenhang ein Ereignis an, dessen Wahrscheinlichkeit mit dem folgenden Term berechnet werden kann: ${summeHTML(a, b, n, p)}`, punkte: 2, art: "auswahl",
            optionen: [[`In einem Karton sind mindestens ${a} und höchstens ${b} ${ding[0]} ${ding[2]}.`, ""],
              [`In einem Karton sind mehr als ${a} und weniger als ${b} ${ding[0]} ${ding[2]}.`, `Die Summe beginnt bei i = ${a} und endet bei i = ${b}: Beide Grenzen gehören dazu.`],
              [`In einem Karton sind höchstens ${b} ${ding[0]} ${ding[2]}.`, `Dann müsste die Summe bei i = 0 beginnen.`],
              [`In einem Karton sind mindestens ${a} und höchstens ${b} ${ding[0]} in Ordnung.`, `p = ${kp(p)} gehört zu „${ding[2]}“; i zählt die ${ding[3]}n ${ding[0]}.`]],
            erwartung: `„Mindestens ${a} und höchstens ${b} ${ding[0]} in einem Karton sind ${ding[2]}.“` },
          { op: "Ermitteln", text: `Ermitteln Sie, wie viele ${ding[0]} man der Produktion mindestens zufällig entnehmen muss, damit mit einer Wahrscheinlichkeit von mindestens ${pr(S)} mindestens ${ding[5]} darunter ist.`, punkte: 3, art: "zahl", ganz: true, loesung: nMin, tol: "ganz",
            erwartung: `1 − ${kp(1 - p)}ⁿ ≥ ${kp(S)} ⇔ ${kp(1 - p)}ⁿ ≤ ${kp(1 - S)} ⇔ n ≥ ln(${kp(1 - S)}) / ln(${kp(1 - p)}) ≈ ${WZ.fmt(Math.log(1 - S) / Math.log(1 - p), 2)}. Man muss mindestens ${nMin} ${ding[0]} entnehmen.`,
            fehler: [{ wert: nMin - 1, text: "Mit " + (nMin - 1) + " ist die Bedingung noch nicht erfüllt: aufrunden." }] },
          { op: "Bestimmen", text: `Vor dem Verpacken wird ${ding[4]} von einem Prüfgerät getestet. ${ding[5].replace(/^ein/, "Ein")} wird mit einer Wahrscheinlichkeit von ${pr(s)} aussortiert, ${ding[6]} wird mit einer Wahrscheinlichkeit von ${pr(f)} fälschlicherweise aussortiert. Bestimmen Sie die Wahrscheinlichkeit dafür, dass ${ding[8] === "es" ? "ein zufällig ausgewähltes" : "ein zufällig ausgewählter"} ${ding[1]} aussortiert wird.`, punkte: 2, art: "zahl", loesung: aus, tol: "P",
            erwartung: `P(aussortiert) = ${kp(p)} · ${kp(s)} + ${kp(1 - p)} · ${kp(f)} = ${wp(aus)} (Baumdiagramm, Pfadregeln).`, fehler: [{ wert: p * s, text: "Es fehlt der Pfad der einwandfreien, aber fälschlich aussortierten Teile." }] },
          { op: "Berechnen", text: `${ding[8] === "es" ? "Ein" : "Ein"} ${ding[1]} wurde aussortiert. Berechnen Sie die Wahrscheinlichkeit dafür, dass ${ding[8]} tatsächlich ${ding[2]} ist.`, punkte: 2, art: "zahl", loesung: bayes, tol: "P",
            erwartung: `P<sub>aussortiert</sub>(${ding[2]}) = (${kp(p)} · ${kp(s)}) / ${wp(aus)} ≈ ${wp(bayes)}`, fehler: [{ wert: s, text: "Das ist P(aussortiert | " + ding[2] + "). Gesucht ist die umgekehrte bedingte Wahrscheinlichkeit." }] },
          { op: "Beurteilen", text: `Beurteilen Sie die Aussage: „${ding[7]} ist fast sicher ${ding[2]}.“`, punkte: 2, art: "auswahl",
            optionen: bayes < 0.9
              ? [[`Die Aussage ist falsch: Nur etwa ${pr(Math.round(bayes * 100) / 100)} der aussortierten ${ding[0]} sind ${ding[2]}, weil es viel mehr einwandfreie ${ding[0]} gibt, von denen einige fälschlich aussortiert werden.`, ""],
                 [`Die Aussage ist richtig, weil das Prüfgerät ${pr(s)} der ${ding[3]}n ${ding[0]} erkennt.`, `${pr(s)} ist P(aussortiert | ${ding[2]}). Für die Aussage zählt P(${ding[2]} | aussortiert) ≈ ${wp(bayes)}.`],
                 [`Die Aussage ist richtig, weil nur ${pr(f)} der einwandfreien ${ding[0]} aussortiert werden.`, `Weil es sehr viele einwandfreie ${ding[0]} gibt, stammen trotzdem viele aussortierte von ihnen: P(${ding[2]} | aussortiert) ≈ ${wp(bayes)}.`]]
              : [[`Die Aussage ist vertretbar: Etwa ${pr(Math.round(bayes * 100) / 100)} der aussortierten ${ding[0]} sind tatsächlich ${ding[2]}.`, ""],
                 [`Die Aussage ist falsch, weil nur ${pr(p)} aller ${ding[0]} ${ding[2]} sind.`, `Entscheidend ist der Anteil unter den aussortierten: P(${ding[2]} | aussortiert) ≈ ${wp(bayes)}.`],
                 [`Die Aussage ist falsch, weil auch einwandfreie ${ding[0]} aussortiert werden.`, `Das passiert, aber selten: P(${ding[2]} | aussortiert) ≈ ${wp(bayes)}.`]],
            erwartung: `Maßgeblich ist das Ergebnis aus der vorigen Teilaufgabe: P(${ding[2]} | aussortiert) ≈ ${wp(bayes)}.` }
        ]
      };
    },

    gluecksrad(rng) {
      for (let v = 0; v < 100; v++) {
        const felder = wahl(rng, [8, 10, 12]), h = 1, kl = wahl(rng, [2, 3]), e = wahl(rng, [1, 2]);
        const A = wahl(rng, [5, 6, 8, 10]) * e, K = e + wahl(rng, [1, 2]);
        const vert = [{ x: Q(A - e), p: Q(h, felder) }, { x: Q(K - e), p: Q(kl, felder) }, { x: Q(-e), p: Q(felder - h - kl, felder) }];
        const mu = vert.reduce((s, t) => Q.plus(s, Q.mal(t.x, t.p)), Q(0)), muW = Q.wert(mu);
        if (muW >= -0.01 || muW < -1) continue;
        const V = vert.reduce((s, t) => s + (Q.wert(t.x) - muW) ** 2 * Q.wert(t.p), 0), sig = Math.sqrt(V);
        // fairer Hauptgewinn: Auszahlung A' mit E = 0
        const rest = Q.plus(Q.mal(vert[1].x, vert[1].p), Q.mal(vert[2].x, vert[2].p));
        const Afair = Q.wert(Q.mal(Q(-rest.z, rest.n), Q(felder, h))) + e;
        if (Math.abs(Afair * 100 - Math.round(Afair * 100)) > 1e-6) continue;
        const N = wahl(rng, [100, 150, 200]), ph = h / felder, kMind = Math.round(N * ph) + ganz(rng, 2, 4);
        let kPreis = 0; while (KT.F(N, ph, kPreis) < 0.95) kPreis++;
        const pGew = Q.wert(vert[0].p) + Q.wert(vert[1].p);
        return {
          titel: "Glücksrad beim Schulfest", punkte: 15,
          kontext: `Beim Schulfest bietet ein Mathematikkurs ein Glücksspiel an. Ein Glücksrad hat ${felder} gleich große Felder: ${h} Feld „Hauptgewinn“, ${kl} Felder „Kleingewinn“, die übrigen Felder sind Nieten. Ein Spiel kostet ${eur(e)} Einsatz. Beim Hauptgewinn werden ${eur(A)} ausgezahlt, beim Kleingewinn ${eur(K)}, bei einer Niete nichts. Die Zufallsgröße X gibt den Reingewinn (Auszahlung minus Einsatz) eines Spielers bei einem Spiel an.`,
          teile: [
            { op: "Bestimmen", text: `Bestimmen Sie die Wahrscheinlichkeit dafür, dass ein Spieler bei einem Spiel einen positiven Reingewinn erzielt.`, punkte: 2, art: "zahl", loesung: pGew, tol: "P",
              erwartung: `P(X > 0) = P(Hauptgewinn) + P(Kleingewinn) = ${Q.text(vert[0].p)} + ${Q.text(vert[1].p)} = ${Q.text(Q.plus(vert[0].p, vert[1].p))} ≈ ${wp(pGew)}`, fehler: [] },
            { op: "Berechnen", text: `Berechnen Sie den Erwartungswert von X.`, punkte: 2, art: "zahl", loesung: muW, tol: "Geld",
              erwartung: `E(X) = ${vert.map((t) => (t.x.z < 0 ? "(" + Q.text(t.x) + ")" : Q.text(t.x)) + " · " + Q.text(t.p)).join(" + ")} = ${Q.text(mu)} ≈ ${eur(muW)}`,
              fehler: [{ wert: (A * h + K * kl) / felder, text: "Das ist die mittlere Auszahlung. X ist der Reingewinn: Der Einsatz muss abgezogen werden." }] },
            { op: "Interpretieren", text: `Interpretieren Sie den Erwartungswert im Sachzusammenhang.`, punkte: 1, art: "auswahl",
              optionen: [[`Auf lange Sicht verliert ein Spieler im Mittel etwa ${eur(-muW)} pro Spiel; der Kurs nimmt im Mittel so viel pro Spiel ein.`, ""],
                [`Bei jedem Spiel verliert der Spieler genau ${eur(-muW)}.`, "Der Erwartungswert ist ein Mittelwert auf lange Sicht, kein Ergebnis eines einzelnen Spiels."],
                [`Mit einer Wahrscheinlichkeit von ${WZ.fmt(-muW * 100, 0)} % verliert der Spieler.`, "Der Erwartungswert ist ein Geldbetrag, keine Wahrscheinlichkeit."]],
              erwartung: `Im Mittel verliert ein Spieler auf lange Sicht ${eur(-muW)} pro Spiel.` },
            { op: "Ermitteln", text: `Ermitteln Sie, welcher Betrag beim Hauptgewinn ausgezahlt werden müsste, damit das Spiel fair ist (die übrigen Regeln bleiben unverändert).`, punkte: 3, art: "zahl", loesung: Afair, tol: "Geld",
              erwartung: `Fair heißt E(X) = 0: (a − ${e}) · ${Q.text(vert[0].p)} + ${Q.text(vert[1].x)} · ${Q.text(vert[1].p)} + (${Q.text(vert[2].x)}) · ${Q.text(vert[2].p)} = 0 ⇒ a = ${eur(Afair)}`,
              fehler: [{ wert: Afair - e, text: "Das ist der faire Reingewinn. Gefragt ist der ausgezahlte Betrag, also inklusive Einsatz." }] },
            { op: "Berechnen", text: `Berechnen Sie die Standardabweichung von X.`, punkte: 2, art: "zahl", loesung: sig, tol: "Geld",
              erwartung: `V(X) = ${vert.map((t) => "(" + Q.text(t.x) + " − (" + Q.text(mu) + "))² · " + Q.text(t.p)).join(" + ")} ≈ ${WZ.fmt(V, 4)}; σ = √V(X) ≈ ${eur(sig)}`,
              fehler: [{ wert: V, text: "Das ist die Varianz V(X). σ ist die Wurzel daraus." }] },
            { op: "Bestimmen", text: `Am Schulfest wird das Glücksrad ${N}-mal gedreht. Bestimmen Sie die Wahrscheinlichkeit dafür, dass mindestens ${kMind}-mal der Hauptgewinn fällt.`, punkte: 2, art: "zahl", loesung: 1 - KT.F(N, ph, kMind - 1), tol: "P",
              erwartung: `Y: Anzahl Hauptgewinne, Y ~ B(${N}; ${Q.text(Q(h, felder))}). P(Y ≥ ${kMind}) = 1 − P(Y ≤ ${kMind - 1}) ≈ ${wp(1 - KT.F(N, ph, kMind - 1))}`,
              fehler: [{ wert: 1 - KT.F(N, ph, kMind), text: "Das ist P(Y > " + kMind + "). „mindestens " + kMind + "“ schließt " + kMind + " ein." }] },
            { op: "Ermitteln", text: `Für jeden Hauptgewinn wird ein Sachpreis bereitgelegt. Ermitteln Sie, wie viele Sachpreise mindestens bereitliegen müssen, damit sie bei ${N} Spielen mit einer Wahrscheinlichkeit von mindestens 95 % ausreichen.`, punkte: 3, art: "zahl", ganz: true, loesung: kPreis, tol: "ganz",
              erwartung: `Gesucht ist das kleinste k mit P(Y ≤ k) ≥ 0,95: P(Y ≤ ${kPreis - 1}) ≈ ${wp(KT.F(N, ph, kPreis - 1))}, P(Y ≤ ${kPreis}) ≈ ${wp(KT.F(N, ph, kPreis))}. Also ${kPreis} Preise.`,
              fehler: [{ wert: kPreis - 1, text: "Mit " + (kPreis - 1) + " Preisen ist P(Y ≤ " + (kPreis - 1) + ") ≈ " + wp(KT.F(N, ph, kPreis - 1)) + " < 0,95." }] }
          ]
        };
      }
      throw new Error("keine Glücksrad-Aufgabe");
    },

    puenktlich(rng) {
      for (let v = 0; v < 100; v++) {
        const p = wahl(rng, [0.8, 0.85, 0.9]);
        const werte = [0, 1, 2, 3, 4, 5, 6], anz = [ganz(rng, 9, 13), ganz(rng, 2, 4), ganz(rng, 1, 3), ganz(rng, 1, 2), ganz(rng, 0, 2), ganz(rng, 0, 1), 0];
        const nTage = anz.reduce((s, x) => s + x, 0);
        if (nTage !== 20) { anz[0] += 20 - nTage; if (anz[0] < 8 || anz[0] > 15) continue; }
        const daten = werte.flatMap((x, i) => Array(anz[i]).fill(x));
        const xq = daten.reduce((s, x) => s + x, 0) / 20, s2 = daten.reduce((s, x) => s + (x - xq) ** 2, 0) / 20, sd = Math.sqrt(s2);
        const puenktl = anz[0], pStich = KT.F(20, p, puenktl);
        const n = wahl(rng, [100, 200]); if (Math.abs(n * p - Math.round(n * p)) > 1e-9) continue;
        const mu = n * p, pMu = KT.B(n, p, mu), dTage = wahl(rng, [5, 10]), Sx = 0.9, pMin = Math.pow(Sx, 1 / dTage);
        // drei Histogramme für n = 20: richtiges p, gespiegeltes p und kleinere Länge
        const hist = mischen(rng, [{ id: "h0", n: 20, p }, { id: "h1", n: 20, p: Math.round((1 - p) * 100) / 100 }, { id: "h2", n: 20, p: Math.round((p - 0.25) * 100) / 100 }]);
        return {
          titel: "Pünktlichkeit einer Buslinie", punkte: 15,
          kontext: `Ein Verkehrsbetrieb gibt an, dass ${pr(p)} der Busse einer Linie pünktlich sind. Eine Schülerin notiert an 20 Schultagen, wie viele Minuten ihr Bus zu spät kommt (0 bedeutet pünktlich).`,
          material: { tabelle: { kopf: ["Verspätung in min"].concat(werte.map(String)), zeilen: [["Anzahl der Tage"].concat(anz.map(String))] } },
          teile: [
            { op: "Berechnen", text: `Berechnen Sie den Mittelwert der Verspätungen.`, punkte: 2, art: "zahl", loesung: xq, tol: "Geld",
              erwartung: `x̄ = (${werte.map((x, i) => anz[i] + " · " + x).join(" + ")}) / 20 = ${WZ.fmt(xq, 2)} min`, fehler: [{ wert: werte.reduce((s, x) => s + x, 0) / 7, text: "Die Werte müssen mit ihren Anzahlen gewichtet werden." }] },
            { op: "Berechnen", text: `Berechnen Sie die empirische Standardabweichung der Verspätungen.`, punkte: 2, art: "zahl", loesung: sd, tol: "Geld",
              erwartung: `s² = 1/20 · ∑ Anzahl · (xᵢ − ${WZ.fmt(xq, 2)})² ≈ ${WZ.fmt(s2, 4)}, s ≈ ${WZ.fmt(sd, 2)} min (WTR: σx)`, fehler: [{ wert: s2, text: "Das ist die Varianz s². Die Standardabweichung ist die Wurzel daraus." }, { wert: Math.sqrt(s2 * 20 / 19), text: "Das ist sx mit n − 1 im Nenner. Gesucht ist s mit 1/n (am WTR: σx)." }] },
            { op: "Stellung nehmen", text: `An ${puenktl} der 20 Tage war der Bus pünktlich. Die Schülerin folgert: „Die Angabe ${pr(p)} ist falsch, da nur ${pr(puenktl / 20)} meiner Busse pünktlich waren.“ Nehmen Sie Stellung.`, punkte: 3, art: "auswahl",
              optionen: pStich > 0.05
                ? [[`Die Folgerung ist nicht gerechtfertigt: 20 Tage sind eine kleine Stichprobe. Bei p = ${kp(p)} treten höchstens ${puenktl} pünktliche Busse mit etwa ${wp(pStich)} Wahrscheinlichkeit auf; das ist nicht ungewöhnlich.`, ""],
                   [`Die Folgerung ist richtig, weil ${pr(puenktl / 20)} von ${pr(p)} abweicht.`, `Relative Häufigkeiten schwanken; bei nur 20 Tagen sind Abweichungen normal. P(X ≤ ${puenktl}) ≈ ${wp(pStich)}.`],
                   [`Die Folgerung ist richtig, weil der Mittelwert der Verspätungen größer als 0 ist.`, `Der Mittelwert der Verspätungen sagt nichts darüber, ob der Anteil pünktlicher Busse ${pr(p)} beträgt.`]]
                : [[`Die Zweifel sind berechtigt: Bei p = ${kp(p)} treten höchstens ${puenktl} pünktliche Busse nur mit etwa ${wp(pStich)} Wahrscheinlichkeit auf. Beweisen lässt sich die Falschheit mit einer Stichprobe aber nicht.`, ""],
                   [`Die Folgerung ist bewiesen, weil ${pr(puenktl / 20)} von ${pr(p)} abweicht.`, "Eine Stichprobe kann Zweifel begründen, aber nichts beweisen."],
                   [`Die Folgerung ist unbegründet, weil Stichproben immer schwanken.`, `Hier ist das Ergebnis bei p = ${kp(p)} recht unwahrscheinlich: P(X ≤ ${puenktl}) ≈ ${wp(pStich)}.`]],
              erwartung: `X: Anzahl pünktlicher Busse an 20 Tagen, X ~ B(20; ${kp(p)}): P(X ≤ ${puenktl}) ≈ ${wp(pStich)}. Eine Stichprobe liefert nur einen Schätzwert.` },
            { op: "Bestimmen", text: `Im Laufe eines Monats fahren auf der Linie ${n} Busse. Bestimmen Sie den Erwartungswert der Anzahl pünktlicher Busse.`, punkte: 1, art: "zahl", loesung: mu, tol: "Geld",
              erwartung: `μ = n · p = ${n} · ${kp(p)} = ${WZ.fmt(mu, 2)}`, fehler: [] },
            { op: "Bestimmen", text: `Bestimmen Sie die Wahrscheinlichkeit dafür, dass genau ${WZ.fmt(mu, 0)} der ${n} Busse pünktlich sind, und deuten Sie das Ergebnis in Bezug auf den Erwartungswert.`, punkte: 2, art: "zahl", loesung: pMu, tol: "P",
              erwartung: `P(X = ${WZ.fmt(mu, 0)}) ≈ ${wp(pMu)}. Obwohl ${WZ.fmt(mu, 0)} der Erwartungswert ist, tritt genau dieser Wert nur selten ein.`, fehler: [{ wert: KT.F(n, p, mu), text: "Das ist P(X ≤ " + mu + "). Gesucht ist genau " + mu + "." }] },
            { op: "Entscheiden", text: `Entscheiden Sie, welches der Säulendiagramme die Wahrscheinlichkeitsverteilung der Anzahl pünktlicher Busse an 20 Tagen (p = ${kp(p)}) darstellt.`, punkte: 2, art: "auswahl", histogramme: hist,
              optionen: hist.map((h, i) => [`Abbildung ${i + 1}`, h.id === "h0" ? "" : h.p < 0.5 ? `Hier liegt die höchste Säule bei ${Math.round(h.n * h.p)}. Erwartet wird sie bei μ = 20 · ${kp(p)} = ${WZ.fmt(20 * p, 0)}.` : `Hier liegt die höchste Säule zu weit links: Erwartet wird sie bei μ = 20 · ${kp(p)} = ${WZ.fmt(20 * p, 0)}.`, h.id]),
              erwartung: `Die höchste Säule muss bei bzw. neben μ = 20 · ${kp(p)} = ${WZ.fmt(20 * p, 0)} liegen.` },
            { op: "Ermitteln", text: `Ermitteln Sie, wie groß der Anteil pünktlicher Busse mindestens sein müsste, damit der Bus an ${dTage} aufeinanderfolgenden Schultagen mit einer Wahrscheinlichkeit von mindestens 90 % jedes Mal pünktlich ist.`, punkte: 3, art: "zahl", loesung: pMin, tol: "P",
              erwartung: `p<sup>${dTage}</sup> ≥ 0,9 ⇔ p ≥ 0,9<sup>1/${dTage}</sup> ≈ ${wp(pMin)}, also mindestens etwa ${WZ.fmtProzent(pMin, 1)}.`, fehler: [{ wert: 1 - pMin, text: "Das ist 1 − p, der Anteil unpünktlicher Busse." }, { wert: Math.pow(0.9, dTage), text: "Beim Auflösen zieht man die " + dTage + "-te Wurzel." }] }
          ]
        };
      }
      throw new Error("keine Pünktlichkeits-Aufgabe");
    },

    schnelltest(rng) {
      const k = wahl(rng, [0.01, 0.02, 0.05]), se = wahl(rng, [0.9, 0.95, 0.98]), sp = wahl(rng, [0.95, 0.97, 0.99]);
      const pos = k * se + (1 - k) * (1 - sp), ppv = (k * se) / pos;
      const n = 50, kPos = Math.max(2, Math.round(n * pos) + 1);
      let nMin = 1; while (1 - (1 - pos) ** nMin < 0.95) nMin++;
      return {
        titel: "Schnelltest", punkte: 15,
        kontext: `Ein Schnelltest soll eine Infektion nachweisen. ${pr(k)} der getesteten Personen sind infiziert. Bei Infizierten zeigt der Test mit einer Wahrscheinlichkeit von ${pr(se)} ein positives Ergebnis, bei Nicht-Infizierten mit einer Wahrscheinlichkeit von ${pr(sp)} ein negatives Ergebnis.`,
        teile: [
          { op: "Bestimmen", text: `Bestimmen Sie die Wahrscheinlichkeit dafür, dass der Test bei einer zufällig ausgewählten Person positiv ausfällt.`, punkte: 2, art: "zahl", loesung: pos, tol: "P",
            erwartung: `P(T) = ${kp(k)} · ${kp(se)} + ${kp(1 - k)} · ${kp(1 - sp)} = ${wp(pos)}`, fehler: [{ wert: k * se, text: "Es fehlen die falsch positiven Ergebnisse bei Nicht-Infizierten." }] },
          { op: "Berechnen", text: `Berechnen Sie die Wahrscheinlichkeit dafür, dass eine positiv getestete Person tatsächlich infiziert ist.`, punkte: 2, art: "zahl", loesung: ppv, tol: "P",
            erwartung: `P<sub>T</sub>(I) = (${kp(k)} · ${kp(se)}) / ${wp(pos)} ≈ ${wp(ppv)}`, fehler: [{ wert: se, text: "Das ist P(positiv | infiziert). Gesucht ist P(infiziert | positiv)." }] },
          { op: "Beurteilen", text: `Beurteilen Sie anhand Ihres Ergebnisses, ob ein positives Testergebnis allein als Nachweis einer Infektion ausreicht.`, punkte: 2, art: "auswahl",
            optionen: ppv < 0.9
              ? [[`Nein: Nur etwa ${pr(Math.round(ppv * 100) / 100)} der positiv Getesteten sind infiziert. Weil es viel mehr Nicht-Infizierte gibt, sind viele positive Ergebnisse falsch positiv.`, ""],
                 [`Ja, denn der Test erkennt ${pr(se)} der Infizierten.`, `${pr(se)} ist P(positiv | infiziert). Für die Frage zählt P(infiziert | positiv) ≈ ${wp(ppv)}.`],
                 [`Ja, denn falsch positive Ergebnisse treten nur mit ${pr(1 - sp)} auf.`, `Bei sehr vielen Nicht-Infizierten ergeben ${pr(1 - sp)} viele falsch positive Ergebnisse.`]]
              : [[`Weitgehend ja: Etwa ${pr(Math.round(ppv * 100) / 100)} der positiv Getesteten sind tatsächlich infiziert.`, ""],
                 [`Nein, denn der Test ist nicht fehlerfrei.`, `Kein Test ist fehlerfrei; entscheidend ist P(infiziert | positiv) ≈ ${wp(ppv)}.`],
                 [`Nein, denn nur ${pr(k)} der Personen sind infiziert.`, `Entscheidend ist der Anteil unter den positiv Getesteten: ≈ ${wp(ppv)}.`]],
            erwartung: `Maßgeblich ist P(infiziert | positiv) ≈ ${wp(ppv)}.` },
          { op: "Untersuchen", text: `Untersuchen Sie, ob die Ereignisse „Person ist infiziert“ und „Test ist positiv“ stochastisch unabhängig sind.`, punkte: 2, art: "auswahl",
            optionen: [[`Sie sind abhängig, denn P(positiv | infiziert) = ${kp(se)} ist nicht gleich P(positiv) ≈ ${wp(pos)}.`, ""],
              [`Sie sind unabhängig, denn jede Person wird unabhängig getestet.`, "Stochastische Unabhängigkeit wird über die Wahrscheinlichkeiten geprüft: Gilt P(positiv | infiziert) = P(positiv)?"],
              [`Sie sind unabhängig, denn P(infiziert) ist klein.`, `Entscheidend ist der Vergleich P(positiv | infiziert) = ${kp(se)} mit P(positiv) ≈ ${wp(pos)}.`]],
            erwartung: `P(positiv | infiziert) = ${kp(se)} ≠ P(positiv) ≈ ${wp(pos)}: abhängig (gewollt bei einem Test).` },
          { op: "Bestimmen", text: `Es werden ${n} zufällig ausgewählte Personen getestet. Bestimmen Sie die Wahrscheinlichkeit dafür, dass mindestens ${kPos} Tests positiv ausfallen.`, punkte: 2, art: "zahl", loesung: 1 - KT.F(n, pos, kPos - 1), tol: "P",
            erwartung: `Y ~ B(${n}; ${wp(pos)}): P(Y ≥ ${kPos}) = 1 − P(Y ≤ ${kPos - 1}) ≈ ${wp(1 - KT.F(n, pos, kPos - 1))}`, fehler: [{ wert: 1 - KT.F(n, pos, kPos), text: "Das ist P(Y > " + kPos + "). „mindestens " + kPos + "“ schließt " + kPos + " ein." }] },
          { op: "Angeben", text: `Geben Sie ein Ereignis an, dessen Wahrscheinlichkeit mit dem Term 1 − (1 − ${wp(pos)})<sup>${n}</sup> berechnet werden kann.`, punkte: 2, art: "auswahl",
            optionen: [[`Mindestens einer der ${n} Tests fällt positiv aus.`, ""],
              [`Keiner der ${n} Tests fällt positiv aus.`, `Das ist (1 − ${wp(pos)})<sup>${n}</sup> selbst; „1 −“ liefert das Gegenereignis.`],
              [`Alle ${n} Tests fallen positiv aus.`, `Das wäre ${wp(pos)}<sup>${n}</sup>.`]],
            erwartung: `Gegenereignis zu „kein Test positiv“: „mindestens ein Test positiv“.` },
          { op: "Ermitteln", text: `Ermitteln Sie, wie viele Personen mindestens getestet werden müssen, damit mit einer Wahrscheinlichkeit von mindestens 95 % mindestens ein Test positiv ausfällt.`, punkte: 3, art: "zahl", ganz: true, loesung: nMin, tol: "ganz",
            erwartung: `1 − (1 − ${wp(pos)})ⁿ ≥ 0,95 ⇔ n ≥ ln(0,05) / ln(${wp(1 - pos)}) ≈ ${WZ.fmt(Math.log(0.05) / Math.log(1 - pos), 2)}, also n = ${nMin}.`, fehler: [{ wert: nMin - 1, text: "Mit " + (nMin - 1) + " ist die Bedingung noch nicht erfüllt: aufrunden." }] }
        ]
      };
    }
  };

  /* =====================================================================
     Prüfungsteil A: Aufgaben ohne Hilfsmittel, 5 Punkte
     ===================================================================== */
  const VORLAGEN_A = {
    wuerfel(rng) {
      const z = wahl(rng, [1, 6]), anz = 36, p = Q(25, 36);
      const fehler = mischen(rng, ["mu", "summe", "wert"]);
      const muW = 25, gruende = {
        mu: ["Höchste Säule nicht bei μ = 25", "mu"],
        summe: ["Säulen ergeben zusammen mehr als 1", "summe"],
        wert: ["Säule bei 37, obwohl X ≤ 36", "wert"]
      };
      const opt = [gruende.mu, gruende.summe, gruende.wert];
      return {
        titel: "Zwei Würfel", punkte: 5,
        kontext: `Zwei Würfel werden gemeinsam geworfen.`,
        teile: [
          { op: "Begründen", text: `Begründen Sie, dass die Wahrscheinlichkeit dafür, dass dabei keine „${z}“ auftritt, ${bruchHTML(p)} beträgt.`, punkte: 2, art: "selbst",
            erwartung: `Ein Würfel zeigt mit Wahrscheinlichkeit 5/6 keine „${z}“. Die beiden Würfel sind unabhängig, also P = 5/6 · 5/6 = 25/36.`,
            kriterien: ["Wahrscheinlichkeit 5/6 für einen Würfel angegeben", "Multiplikation (Pfadregel/Unabhängigkeit) begründet"] },
          { op: "Begründen", text: `Die beiden Würfel werden 36-mal gemeinsam geworfen. X zählt die Würfe, bei denen keine „${z}“ auftritt; X ist binomialverteilt. Die Abbildungen zeigen Säulendiagramme, die nicht zur Verteilung von X gehören. Begründen Sie für jede Abbildung, warum sie nicht passt.`, punkte: 3, art: "mehrfach",
            abbildungen: fehler.map((f, i) => ({ nr: i + 1, fehler: f })), optionen: opt,
            erwartung: `Verschobene Spitze: Die höchste Säule muss bei bzw. neben μ = 36 · 25/36 = 25 liegen. Zu hohe Säulen: Die Säulenhöhen ergeben zusammen mehr als 1, die Summe aller Wahrscheinlichkeiten muss aber 1 sein. Säule bei 37: X kann höchstens 36 sein, also ist P(X = 37) = 0.` }
        ]
      };
    },

    vierfeld(rng) {
      for (let v = 0; v < 100; v++) {
        const N = wahl(rng, [100, 200]), a = ganz(rng, 2, 9) * (N / 20), mitA = a + ganz(rng, 1, 6) * (N / 20);
        const b = ganz(rng, 2, 8) * (N / 20); if (mitA + b >= N) continue;
        const nA = mitA, nAB = a, nB = a + b, nAnB = nA - nAB, nnAB = b, nnAnB = N - nA - b;
        if (nnAnB <= 0) continue;
        const unab = nAB * N === nA * nB;
        // [Merkmal 1 (Singular, Plural), Kürzel, Merkmal 2 (Singular, Plural), Kürzel]
        const kx = wahl(rng, [["ein Tablet nutzt", "ein Tablet nutzen", "T", "ein Instrument spielt", "ein Instrument spielen", "I", "kein Instrument spielen"],
          ["im Sportverein ist", "im Sportverein sind", "V", "mit dem Rad zur Schule fährt", "mit dem Rad zur Schule fahren", "R", "nicht mit dem Rad zur Schule fahren"]]);
        return {
          titel: "Vierfeldertafel", punkte: 5,
          kontext: `In einer Befragung von ${N} Jugendlichen wurde erhoben, wer ${kx[0]} (${kx[2]}) und wer ${kx[3]} (${kx[5]}). Die Vierfeldertafel ist unvollständig.`,
          material: { vierfeld: { zeilen: [kx[2], kx[2] + "̄"], spalten: [kx[5], kx[5] + "̄"], werte: [[nAB, null], [nnAB, nnAnB]], summenZ: [nA, null], summenS: [nB, null], N } },
          teile: [
            { op: "Bestimmen", text: `Bestimmen Sie die Anzahl der befragten Jugendlichen, die ${kx[1]}, aber ${kx[6]}.`, punkte: 1, art: "zahl", ganz: true, loesung: nAnB, tol: "ganz",
              erwartung: `${nA} − ${nAB} = ${nAnB}` },
            { op: "Berechnen", text: `Eine zufällig ausgewählte befragte Person gehört zu ${kx[5]}. Berechnen Sie die Wahrscheinlichkeit dafür, dass sie auch zu ${kx[2]} gehört.`, punkte: 2, art: "zahl", loesung: nAB / nB, tol: "exakt",
              erwartung: `P<sub>${kx[5]}</sub>(${kx[2]}) = ${nAB}/${nB} = ${Q.text(Q(nAB, nB))}`, fehler: [{ wert: nAB / nA, text: "Das ist P(" + kx[5] + " | " + kx[2] + "). Die Bedingung ist hier " + kx[5] + "." }, { wert: nAB / N, text: "Das ist P(" + kx[2] + " ∩ " + kx[5] + "). Bezugsgröße ist nur die Gruppe " + kx[5] + "." }] },
            { op: "Untersuchen", text: `Untersuchen Sie, ob die Merkmale ${kx[2]} und ${kx[5]} stochastisch unabhängig sind.`, punkte: 2, art: "auswahl",
              optionen: (() => {
                const pS = Q(nAB, N), pP = Q(nA * nB, N * N), pSum = Q.plus(Q(nA, N), Q(nB, N));
                return unab
                  ? [[`Unabhängig, denn P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(pS)} = P(${kx[2]}) · P(${kx[5]}).`, ""],
                     [`Abhängig, denn P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(pS)}, aber P(${kx[2]}) + P(${kx[5]}) = ${Q.text(pSum)}.`, "Für die Unabhängigkeit vergleicht man mit dem Produkt P(A) · P(B), nicht mit der Summe."],
                     [`Abhängig, denn ${nAB} ≠ ${nB}.`, "Verglichen werden Wahrscheinlichkeiten, nicht Anzahlen in verschiedenen Bezugsgruppen."]]
                  : [[`Abhängig, denn P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(pS)}, aber P(${kx[2]}) · P(${kx[5]}) = ${Q.text(pP)}.`, ""],
                     [`Unabhängig, denn P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(pS)} = P(${kx[2]}) · P(${kx[5]}).`, `Rechne nach: P(${kx[2]}) · P(${kx[5]}) = ${Q.text(Q(nA, N))} · ${Q.text(Q(nB, N))} = ${Q.text(pP)}.`],
                     [`Abhängig, denn P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(pS)}, aber P(${kx[2]}) + P(${kx[5]}) = ${Q.text(pSum)}.`, "Das Ergebnis stimmt, die Begründung nicht: Man vergleicht mit dem Produkt P(A) · P(B), nicht mit der Summe."],
                     [`Unabhängig, denn die Befragten haben unabhängig voneinander geantwortet.`, "Stochastische Unabhängigkeit prüft man mit P(A ∩ B) = P(A) · P(B)."]];
              })(),
              erwartung: `P(${kx[2]} ∩ ${kx[5]}) = ${Q.text(Q(nAB, N))}, P(${kx[2]}) · P(${kx[5]}) = ${Q.text(Q(nA, N))} · ${Q.text(Q(nB, N))} = ${Q.text(Q(nA * nB, N * N))}: ${unab ? "gleich, also unabhängig" : "verschieden, also abhängig"}.` }
          ]
        };
      }
      throw new Error("keine Vierfeldertafel");
    },

    binomterm(rng) {
      const n = wahl(rng, [3, 4]), p = wahl(rng, [Q(1, 2), Q(1, 3)]), q = Q.minus(Q(1), p), k = 1;
      const pk = Q.mal(Q(KT.nk(n, k)), Q.mal(Q(p.z ** k, p.n ** k), Q(q.z ** (n - k), q.n ** (n - k))));
      const N = wahl(rng, [10, 20]), pT = wahl(rng, [0.2, 0.3]);
      return {
        titel: "Bernoulli-Kette", punkte: 5,
        kontext: `Ein Glücksrad zeigt mit der Wahrscheinlichkeit ${Q.text(p)} „Gewinn“. Es wird ${n}-mal gedreht. X ist die Anzahl der Gewinne.`,
        teile: [
          { op: "Berechnen", text: `Berechnen Sie die Wahrscheinlichkeit dafür, dass genau einmal „Gewinn“ erscheint.`, punkte: 2, art: "zahl", loesung: Q.wert(pk), tol: "exakt",
            erwartung: `P(X = 1) = ${n} · ${Q.text(p)} · (${Q.text(q)})<sup>${n - 1}</sup> = ${Q.text(pk)}`,
            fehler: [{ wert: Q.wert(p) * Q.wert(q) ** (n - 1), text: "Das ist die Wahrscheinlichkeit für einen einzigen Pfad. Es gibt " + n + " Pfade mit genau einem Gewinn." }] },
          { op: "Angeben", text: `Für ein anderes Glücksrad mit Gewinnwahrscheinlichkeit ${kp(pT)} wird ${N}-mal gedreht. Geben Sie ein Ereignis an, dessen Wahrscheinlichkeit mit dem Term 1 − ${kp(1 - pT)}<sup>${N}</sup> − ${N} · ${kp(pT)} · ${kp(1 - pT)}<sup>${N - 1}</sup> berechnet werden kann.`, punkte: 3, art: "auswahl",
            optionen: [[`Es erscheint mindestens zweimal „Gewinn“.`, ""],
              [`Es erscheint höchstens einmal „Gewinn“.`, "Das wären die beiden abgezogenen Summanden P(X = 0) + P(X = 1). Mit „1 −“ entsteht das Gegenereignis."],
              [`Es erscheint genau zweimal „Gewinn“.`, "Abgezogen werden P(X = 0) und P(X = 1). Übrig bleibt alles ab 2."],
              [`Es erscheint mindestens einmal „Gewinn“.`, "Dann würde nur P(X = 0) abgezogen."]],
            erwartung: `1 − P(X = 0) − P(X = 1) = P(X ≥ 2): „mindestens zweimal Gewinn“.` }
        ]
      };
    },

    spiel(rng) {
      for (let v = 0; v < 100; v++) {
        const nen = wahl(rng, [4, 5, 6, 10]), z1 = ganz(rng, 1, 2), z2 = ganz(rng, 1, 2); if (z1 + z2 >= nen) continue;
        const g1 = ganz(rng, 2, 5), g2 = 1, verlust = -wahl(rng, [1, 2]);
        const vert = [{ x: Q(g1), p: Q(z1, nen) }, { x: Q(g2), p: Q(z2, nen) }, { x: Q(verlust), p: Q(nen - z1 - z2, nen) }];
        const mu = vert.reduce((s, t) => Q.plus(s, Q.mal(t.x, t.p)), Q(0));
        if (mu.z >= 0) continue;
        const rest = Q.plus(Q.mal(vert[1].x, vert[1].p), Q.mal(vert[2].x, vert[2].p));
        const gFair = Q.mal(Q(-rest.z, rest.n), Q(vert[0].p.n, vert[0].p.z));
        if (Q.wert(gFair) <= g1 || gFair.n > 4) continue;
        return {
          titel: "Glücksspiel", punkte: 5,
          kontext: `Bei einem Glücksspiel gibt die Zufallsgröße X den Reingewinn eines Spielers in Euro an. Die Tabelle zeigt die Wahrscheinlichkeitsverteilung von X.`,
          material: { verteilung: vert },
          teile: [
            { op: "Berechnen", text: `Berechnen Sie den Erwartungswert von X.`, punkte: 2, art: "zahl", loesung: Q.wert(mu), tol: "exakt",
              erwartung: `E(X) = ${vert.map((t) => (t.x.z < 0 ? "(" + Q.text(t.x) + ")" : Q.text(t.x)) + " · " + Q.text(t.p)).join(" + ")} = ${Q.text(mu)}`,
              fehler: [{ wert: (g1 + g2 + verlust) / 3, text: "Die Werte müssen mit ihren Wahrscheinlichkeiten gewichtet werden." }] },
            { op: "Ermitteln", text: `Der höchste Gewinn soll so verändert werden, dass das Spiel fair ist. Ermitteln Sie den neuen Wert des höchsten Gewinns.`, punkte: 3, art: "zahl", loesung: Q.wert(gFair), tol: "exakt",
              erwartung: `g · ${Q.text(vert[0].p)} + ${Q.text(vert[1].x)} · ${Q.text(vert[1].p)} + (${Q.text(vert[2].x)}) · ${Q.text(vert[2].p)} = 0 ⇒ g = ${Q.text(gFair)}`,
              fehler: [] }
          ]
        };
      }
      throw new Error("kein Glücksspiel");
    }
  };

  KT.VORLAGEN = { A: VORLAGEN_A, B: VORLAGEN_B };

  // Aufgabe erzeugen; Teile bekommen Buchstaben, Optionen werden gemischt
  KT.aufgabe = function (teil, name, rng) {
    const a = KT.VORLAGEN[teil][name](rng);
    a.teil = teil; a.name = name;
    a.teile.forEach((t, i) => {
      t.buchstabe = String.fromCharCode(97 + i);
      if (t.art === "auswahl") {
        const opts = t.optionen.map(([text, rueck, id], j) => ({ id: id || "o" + j, text, rueck, richtig: j === 0 || id === "h0" }));
        if (t.histogramme) opts.forEach((o) => (o.richtig = o.id === "h0"));
        t.optionen = t.histogramme ? opts : mischen(rng, opts);
        t.ziel = t.optionen.find((o) => o.richtig).id;
      }
      if (!t.fehler) t.fehler = [];
      // Ablenker, die von der Lösung oder voneinander nicht klar unterscheidbar sind, entfallen
      const tol = KT.tol[t.tol || "P"], weit = (x, y) => (t.ganz ? x !== y : Math.abs(x - y) > 2.2 * Math.max(tol(x), tol(y)));
      t.fehler = t.fehler.filter((f, j) => isFinite(f.wert) && weit(f.wert, t.loesung) && t.fehler.slice(0, j).every((g) => weit(f.wert, g.wert)));
    });
    a.punkte = a.teile.reduce((s, t) => s + t.punkte, 0);
    return a;
  };
  KT.namen = (teil) => Object.keys(KT.VORLAGEN[teil]);

  // Antwort prüfen → { status, punkte, text }
  KT.pruefe = function (t, eingabe) {
    if (t.art === "auswahl") {
      if (eingabe == null) return { status: "ungueltig", text: "Bitte wähle eine Antwort." };
      const o = t.optionen.find((x) => x.id === eingabe);
      return eingabe === t.ziel ? { status: "ok", punkte: t.punkte, text: "" } : { status: "falsch", punkte: 0, text: (o && o.rueck) || "Das passt nicht." };
    }
    if (t.art === "mehrfach") {
      if (!eingabe || eingabe.some((x) => x == null)) return { status: "ungueltig", text: "Bitte ordne jeder Abbildung einen Grund zu." };
      const richtig = t.abbildungen.filter((ab, i) => eingabe[i] === ab.fehler).length;
      return { status: richtig === t.abbildungen.length ? "ok" : richtig ? "teil" : "falsch", punkte: richtig, text: richtig + " von " + t.abbildungen.length + " Zuordnungen stimmen." };
    }
    if (t.art === "selbst") return { status: "selbst", text: "" };
    const x = WZ.lies(String(eingabe == null ? "" : eingabe).replace(/€|min/g, ""));
    if (!isFinite(x)) return { status: "ungueltig", text: t.ganz ? "Bitte gib eine ganze Zahl ein." : "Bitte gib eine Zahl ein (Dezimalzahl oder Bruch)." };
    const tol = KT.tol[t.tol || "P"];
    if (t.ganz ? x === t.loesung : Math.abs(x - t.loesung) <= tol(t.loesung)) return { status: "ok", punkte: t.punkte, text: "" };
    for (const f of t.fehler) if (t.ganz ? x === f.wert : Math.abs(x - f.wert) <= tol(f.wert)) return { status: "falsch", punkte: 0, text: f.text };
    return { status: "falsch", punkte: 0, text: "Das stimmt nicht." };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = KT;
  else root.KT = KT;
})(typeof window !== "undefined" ? window : globalThis);
