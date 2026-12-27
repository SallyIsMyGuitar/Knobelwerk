# Knobelwerk

Interaktive Übungen finden, selbst bauen und teilen. Reine Browser-App ohne Server, Konto, Tracking oder externe Bibliotheken.

## Starten

`index.html` doppelklicken. Oder im Ordner `python3 -m http.server 8431` ausführen und http://localhost:8431 öffnen.
Damit Links und QR-Codes für andere funktionieren, den Ordner auf einen beliebigen Webserver mit HTTPS legen.

## Aufbau

- `js/core.js`: Helfer, Speicher (IndexedDB), Teilen-Links, Registrierung der Werkzeuge
- `js/player.js`: Rahmen um jede Übung, Ziehen und Antippen
- `js/types-*.js`: die Werkzeuge, nach Bereichen getrennt
- `js/editor.js`: Editor, entsteht aus der Feldbeschreibung `fields` des Werkzeugs
- `js/samples.js`, `js/samples2.js`, `js/samples3.js`: Beispielübungen, Fächer, Stufen
- `js/keywords.js`: Suchwörter für die Werkzeugsuche
- `js/app.js`: Seiten und Navigation
- `manifest.webmanifest`, `icons/`: Knobelwerk als App auf dem Home-Bildschirm
- `tests/`: automatischer Test im Browser

Neues Werkzeug: `addType('id', { name, group, desc, pic, fields, play(root, data, ctx) })` aufrufen. Der Editor ist dann schon da.
Für die Startseite außerdem ein Beispiel in `samples.js` ergänzen und passende Suchwörter in `keywords.js` eintragen.

## Testen

Die App selbst braucht keine Pakete, nur der Test:

```
npm ci
npx playwright install chromium
npm test
```

Geprüft werden alle Beispiele in drei Bildschirmgrößen, der Editor, Teilen-Links, Zahlenvergleich, gespeicherte Texte und Sicherung. Auf GitHub läuft der Test bei jedem Pull Request.
