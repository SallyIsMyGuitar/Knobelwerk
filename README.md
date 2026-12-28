# Knobelwerk

Interaktive Übungen für den Unterricht finden, selbst bauen und per Link teilen. Läuft komplett im Browser, ohne Konto, Server und Tracking.

**[Knobelwerk öffnen](https://sallyismyguitar.github.io/Knobelwerk/)**

![Startseite mit einer Aufgabe aus Rechenstäbchen, die zusammen zehn ergeben sollen](docs/startseite.png)

## Was drin ist

95 Werkzeuge mit je einer fertigen Beispielübung:

| Bereich | Anzahl | Zum Beispiel |
|---|---:|---|
| Zuordnen | 5 | Paare verbinden, In Gruppen sortieren, Bild beschriften |
| Ordnen und Schätzen | 3 | Zahlenstrahl, Reihenfolge, Schätzfrage |
| Fragen beantworten | 12 | Auswahlquiz, Lernkarten, Kopfrechnen |
| Schreiben | 12 | Lückentext, Tabelle ausfüllen, Satz bauen |
| Rätseln und Spielen | 18 | Kreuzworträtsel, Memo, Wortsuche |
| Hören und Sprechen | 4 | Diktat, Aufnahme, Dialog |
| Darstellen und Erkunden | 14 | Zeitleiste, Diagramm, Rundgang in 360 Grad |
| Lernwege bauen | 5 | Lernbuch, Entscheidungsweg, Türchenkalender |
| Rechnen und Zeichnen | 5 | Brüche färben, Uhr stellen, Graph einstellen |
| Im Klassenzimmer | 17 | Namen ziehen, Sitzplan, Arbeitszeit |

Karten lassen sich ziehen, antippen oder mit der Tastatur bewegen. Richtig und falsch zeigt Knobelwerk mit Zeichen und Text, nicht nur mit Farbe.

![Sortierübung nach dem Prüfen: Neun von zwölf Wörtern liegen richtig, drei sind noch offen](docs/uebung.png)

## So geht es

1. Unter **Übung erstellen** ein Werkzeug wählen. Die Suche kennt auch Begriffe wie „Vokabeln“ oder „Karteikarten“.
2. Inhalte eintragen. Die Vorschau zeigt die Übung sofort.
3. Speichern und über **Teilen** weitergeben: als Link, QR-Code, Einbettung für eine Webseite oder Lernplattform oder als Datei.

Mehrere Übungen lassen sich zu einer Sammlung zusammenfassen und gemeinsam teilen.

![Editor mit den Eingabefeldern links und der spielbaren Vorschau rechts](docs/editor.png)

## Gut zu wissen

- **Speicherort:** Übungen, Lernstand und eingegebene Texte liegen nur in diesem Browser auf diesem Gerät. Unter **Meine Übungen** gibt es eine Sicherung als Datei. Speichere sie, bevor du Browserdaten löschst oder das Gerät wechselst.
- **iPad und iPhone:** Knobelwerk in Safari über „Teilen“ zum Home-Bildschirm hinzufügen und von dort starten. Sonst kann Safari die Daten nach längerer Pause löschen. Speichere vorher eine Sicherung und lies sie dort wieder ein.
- **Links enthalten alles:** Der ganze Inhalt steckt im Link, auch die Lösungen. Für Prüfungen ist das nicht geeignet, und Namen von Schülerinnen und Schülern gehören nicht in geteilte Übungen.
- **Große Übungen:** Mit eigenen Bildern oder Tönen wird eine Übung oft zu groß für einen Link. Gib sie dann als Datei weiter.
- **Andere Anbieter:** Daten fließen nur, wenn eine Übung verlinkte Bilder, Dateien oder Webseiten enthält, wenn du ein YouTube-Video startest oder wenn der Browser Vorlesen und Spracherkennung über seinen Anbieter abwickelt.

## Selbst betreiben

Es gibt nichts zu installieren und nichts zu bauen.

- **Ausprobieren:** `index.html` doppelklicken.
- **Lokaler Server:** `python3 -m http.server 8431` im Ordner ausführen, dann http://localhost:8431 öffnen.
- **Für andere:** Den Ordner auf einen Webserver mit HTTPS legen. Erst dann funktionieren Links, QR-Codes und Einbettungen auf anderen Geräten.

Dieses Repository veröffentlicht den Branch `main` mit `.github/workflows/deploy.yml` über GitHub Pages (Settings → Pages → Source: GitHub Actions).

Jeder Deploy bekommt eine Versionsnummer, sie steht im Fuß der Seite: `2026.12.28` für den ersten des Tages, danach `2026.12.28-a`, `2026.12.28-b` und so weiter. Ohne Deploy steht dort `Entwicklung`.

## Mitentwickeln

Reines HTML, CSS und JavaScript ohne Framework und ohne Laufzeitabhängigkeiten.

| Datei | Inhalt |
|---|---|
| `js/core.js` | Helfer, Speicher (IndexedDB), Teilen-Links, Registrierung der Werkzeuge |
| `js/player.js` | Rahmen um jede Übung: Prüfen, Ergebnis, Ziehen und Antippen |
| `js/types-*.js` | die Werkzeuge, nach Bereichen getrennt |
| `js/editor.js` | Editor, entsteht aus der Feldbeschreibung `fields` des Werkzeugs |
| `js/app.js` | Seiten, Navigation, Teilen, Sammlungen, Sicherung |
| `js/samples*.js` | Beispielübungen, Fächer, Stufen |
| `js/keywords.js` | Suchwörter für die Werkzeugsuche |
| `js/qr.js` | QR-Codes |
| `css/style.css` | Gestaltung und Bewegung |
| `tests/` | automatische Tests im Browser |

### Neues Werkzeug

```js
addType('kennung', {
  name: 'Name', group: 'fragen', desc: 'Ein Satz dazu.',
  pic: '6,5,68,9,9',                        // Piktogramm aus Stäbchen: x,y,Breite,Höhe,Farbe
  fields: [{ k: 'q', type: 'text', label: 'Frage', req: true }],
  play(root, data, ctx) { /* Übung in root aufbauen, ctx.check(...) meldet das Ergebnis */ },
});
```

Der Editor ist damit schon da. Dazu gehören noch ein Beispiel in `js/samples*.js`, Suchwörter in `js/keywords.js` und eine Spielanleitung für die Tests in `tests/e2e/hilfe/spielen.js`.

Bestehende Feldnamen und die Ausgabe von `checkApp` nicht ändern: Daraus entstehen die Kennungen geteilter Übungen. Sonst passen gespeicherte Lernstände nicht mehr.

### Testen

Nur die Tests brauchen Pakete:

```sh
npm ci
npx playwright install chromium
npm test                 # Schnelltest
npm run e2e:chromium     # alle Werkzeuge durchspielen, dauert einige Minuten
```

Bei jedem Pull Request laufen die Tests zusätzlich in Firefox, WebKit und mit Handy- und Tablet-Profilen. Einzelheiten stehen in [tests/README.md](tests/README.md), die Ergebnisse je Werkzeug in [TESTBERICHT.md](TESTBERICHT.md).
