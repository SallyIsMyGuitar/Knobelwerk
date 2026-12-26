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
- `js/app.js`: Seiten und Navigation

Neues Werkzeug: `addType('id', { name, group, desc, pic, fields, play(root, data, ctx) })` aufrufen. Der Editor ist dann schon da.
Für die Startseite außerdem ein Beispiel in `samples.js` ergänzen.
