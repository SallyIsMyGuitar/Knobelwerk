# Tests

Die App selbst braucht keine Installation. Node.js 22 und die Pakete aus `package.json` sind nur zum Testen nötig.

```bash
npm ci
npx playwright install          # Chromium, Firefox und WebKit
npm test                        # schnelle Prüfungen, rund 30 Sekunden
npm run e2e:chromium            # alles in Chromium, rund 5 Minuten
npm run e2e                     # alle sechs Browserprofile
```

Einzelne Bereiche oder Werkzeuge:

```bash
npx playwright test --project=chromium sammlungen
npx playwright test --project=chromium werkzeuge -g "\[memo\]"
npx playwright test --project=chromium --headed -g "Regression"
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `knobelwerk.test.js` | Schnelle Prüfungen mit `node:test` |
| `e2e/werkzeuge.spec.js` | Jedes Werkzeug aus `TYPES`: spielen, neu starten, merken, teilen, einbetten, erstellen, bearbeiten |
| `e2e/sammlungen.spec.js` | Sammlungen, Lernwege, Teilen-Links, alte Links |
| `e2e/speicher.spec.js` | IndexedDB, localStorage, Sicherung, Import, beschädigte Daten |
| `e2e/editor.spec.js` | Pflichtfelder, Zahlengrenzen, Listen, Vorschau, Medien, ungespeicherte Änderungen |
| `e2e/bedienung.spec.js` | Ziehen, Tastatur, Vollbild, Zufall, Sprache, Mikrofon, Aufräumen |
| `e2e/regression.spec.js` | Bestätigte Fehler: Datenverlust, gleichnamige Übungen, Brüche, Punkte, Überbreite bei langen Inhalten |
| `e2e/sicherheit.spec.js` | Fremde und beschädigte Eingaben: Import, localStorage, eingebettete Übungen, `h()`, dazu gültige alte Eingaben |
| `e2e/darstellung.spec.js` | Acht Breiten von 320 bis 1920 px, axe nach WCAG 2.2 AA, Kontraste, 200 % Schrift |
| `e2e/hilfe/spielen.js` | Spielanleitung für jedes Werkzeug |
| `e2e/hilfe/formular.js` | Füllt den Editor mit den Daten einer Übung |
| `fixtures/alte-links.json` | Links, Sammlung und Sicherung aus der ersten Fassung der App |
| `bericht.js` | Baut die Werkzeugtabelle für `TESTBERICHT.md` |

Jede Prüfung läuft in einem eigenen, leeren Browserprofil und scheitert, sobald ein Fehler in der Browserkonsole steht. Wiederholungen sind abgeschaltet, damit wackelige Tests auffallen.

## Neues Werkzeug

Die Tests lesen die Werkzeuge aus `TYPES`. Ein neues Werkzeug fällt daher durch, bis es drei Dinge hat: eine Beispielübung, einen Eintrag in `e2e/hilfe/spielen.js` und die neue Gesamtzahl in `werkzeuge.spec.js`.

Merkt es sich Eingaben (`ctx.keep`, `ctx.writer`), nennt es in `keeps` zu jedem Schlüssel die Form, zum Beispiel `keeps: { 'p#': Keep.text }`. Die Raute steht für eine Nummer. Was nicht zur Form passt oder dort fehlt, verwirft die App beim Einlesen und beim Öffnen. Dazu gehört ein gültiges Beispiel in `GOOD` in `sicherheit.spec.js`.

`spielen.js` kennt drei Arten: `check` hat den Knopf „Lösung prüfen“, `game` endet von selbst mit einem Ergebnis, `use` hat keine Lösung.

## Alte Daten

Geteilte Übungen erkennt die App an einem Schlüssel aus ihrem Inhalt. Neue Felder in vorhandenen Werkzeugen oder eine andere Ausgabe von `checkApp` ändern diesen Schlüssel, und der Lernstand geht verloren. Strengere Regeln gehören deshalb in `editorProblem` (`js/editor.js`). In geteilten Sammlungen kommen die Sammlung und die Nummer bei mehrfachem Inhalt dazu (`colKeys` in `js/core.js`). `sammlungen.spec.js` und `regression.spec.js` prüfen das mit den Links aus `alte-links.json`.

## GitHub Actions

`.github/workflows/test.yml` startet alle Tests bei Pull Requests und bei Pushes auf `main`, für jedes Browserprofil einen eigenen Lauf. Berichte und Aufzeichnungen fehlgeschlagener Tests liegen 14 Tage lang als Artefakt am Lauf.
