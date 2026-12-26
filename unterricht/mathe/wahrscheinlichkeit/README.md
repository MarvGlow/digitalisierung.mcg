# Lernwerkzeuge Wahrscheinlichkeit (Mathematik Q2, Grundkurs)

Browser-Werkzeuge zur Präsentation „Schlüsselkonzept: Wahrscheinlichkeit“. Sie laufen ohne Installation auf iPads, Tablets und am Beamer.

## Aufbau

```
index.html                       Übersicht aller Werkzeuge
assets/wz.css                    gemeinsame Gestaltung
assets/wz.js                     gemeinsamer Kern (Zahlenformat, Eingaben)
assets/fonts/                    Schrift Inter (lokal, SIL Open Font License)
werkzeuge/<name>.html            ein Werkzeug
werkzeuge/<name>.logik.js        Rechenlogik und Aufgaben des Werkzeugs
werkzeuge/<name>.js              Oberfläche des Werkzeugs
```

## Veröffentlichen mit GitHub Pages

1. Den Ordner in ein GitHub-Repository hochladen.
2. Unter *Settings → Pages* als Quelle den Branch `main` und den Ordner `/ (root)` wählen.
3. Die Übersicht ist dann unter `https://<name>.github.io/<repository>/` erreichbar.

Alle Dateien liegen im Repository; es werden keine externen Dienste oder Schriften geladen.
