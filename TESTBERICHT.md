# Testbericht

Stand: 28. Dezember 2026, zuletzt geprüft Commit `0a1a1c0`. Die Abschnitte ab „Gefundene und behobene Fehler“ beschreiben die erste Runde vom 27. Dezember, die Nachbesserungen stehen direkt darunter.

## Zusammenfassung

Alle 95 Werkzeuge sind erhalten, lassen sich erstellen, speichern, teilen und bis zum Ergebnis spielen. Der bestätigte Fehler mit `checkApp` ist behoben, dazu die unten aufgeführten Fehler. Im Abschlusslauf bestanden alle ausgeführten Prüfungen in sechs Browserprofilen. 89 Werkzeuge sind vollständig getestet, 6 teilweise, weil sie ein Mikrofon, eine Stimme oder einen fremden Dienst brauchen.

Vorhandene Übungen, Sammlungen, Sicherungen und Links bleiben gültig. Die App braucht weiterhin weder Installation noch Build und startet direkt über `index.html`.

Was Automatik nicht beweisen kann, steht unter „Nicht durchführbare Tests“. Vor dem Einsatz im Unterricht lohnt sich dort ein kurzer Versuch auf einem echten iPad.

## Ergebnisse je Browser

| Lauf | Bestanden | Fehlgeschlagen | Ausgelassen |
|---|---|---|---|
| chromium | 535 | 0 | 0 |
| firefox | 532 | 0 | 3 |
| webkit | 531 | 0 | 4 |
| android | 511 | 0 | 24 |
| ipad | 509 | 0 | 26 |
| iphone | 509 | 0 | 26 |

Der Lauf ist unter [GitHub Actions (Commit `0a1a1c0`)](https://github.com/SallyIsMyGuitar/Knobelwerk/actions/runs/52340148874) einsehbar. Dazu kommen 20 schnelle Prüfungen in `tests/knobelwerk.test.js`, alle bestanden.

| Profil | Umgebung |
|---|---|
| chromium, firefox, webkit | Desktop, Playwright 1.63 unter Linux |
| android | Chromium als Pixel 7 mit Touch |
| ipad, iphone | WebKit als iPad (7. Generation) und iPhone 13 mit Touch |

WebKit unter Linux steht Safari nahe, ist aber nicht Safari auf iPadOS.

Ausgelassen wurden nur diese Prüfungen:

- **Aufnahme und Lautstärke außerhalb von Chromium (Desktop):** Nur dort gibt es ein künstliches Mikrofon.
- **Acht Breiten, Editor nach axe und 200 % Schrift auf den Geräteprofilen:** Sie laufen in den drei Desktop-Browsern. Auf den Geräten wird stattdessen jede Beispielübung in der echten Gerätebreite gemessen.
- **Unlesbare Zahl im Zahlenfeld in WebKit (Desktop, iPad, iPhone):** Dieser Browser nimmt die Eingabe gar nicht erst an.
- **Vorrat beim Sortieren auf dem Handy:** Diese eine Breite wird nur in Chromium (Desktop) gemessen.
- **Vollbild auf den Profilen ipad und iphone:** WebKit bietet die Funktion dort nicht an, die App blendet den Knopf aus.

## Alle 95 Werkzeuge

✅ vollständig getestet und bestanden, 🟡 teilweise getestet, ❌ Fehler festgestellt, ⚪ nicht getestet

✅ heißt: In allen sechs Profilen hat ein Test das Werkzeug bis zum Ergebnis gespielt, mit richtiger, teilweise richtiger und falscher Lösung, soweit es eine Lösung gibt. Er hat neu gestartet, den Lernstand geprüft, die Übung als Link und eingebettet geöffnet und sie im Editor erstellt, gespeichert, neu geladen und bearbeitet. In der Browserkonsole stand kein Fehler. Breiten und Barrierefreiheit wurden ebenfalls für jedes Werkzeug gemessen. Ziehen, Tastatur, Zufall und Vollbild sind an ausgewählten Werkzeugen geprüft, die dieselben Bausteine verwenden (siehe „Funktionstests“).

🟡 heißt: Dieselben Tests bestanden, aber ein Gerät oder ein fremder Dienst war dabei ersetzt.

Die Zahlen nennen die bestandenen Prüfungen je Profil.

Stand der 95 Werkzeuge: ✅ 89, 🟡 6

| Nr. | Werkzeug | Kennung | Status | chromium | firefox | webkit | android | ipad | iphone | Einschränkung |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Paare verbinden | `pairs` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 2 | In Gruppen sortieren | `groups` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 3 | Bild beschriften | `imagemap` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 4 | Tabelle ordnen | `matchtable` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 5 | Bild aufdecken | `uncover` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 6 | Zahlenstrahl | `timeline` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 7 | Reihenfolge | `order` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 8 | Schätzfrage | `estimate` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 9 | Auswahlquiz | `quiz` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 10 | Antwortquiz | `typequiz` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 11 | Film und Ton mit Fragen | `film` | 🟡 | 5 | 5 | 5 | 5 | 5 | 5 | YouTube-Zeitsteuerung nicht mit echtem Film |
| 12 | Gipfelquiz | `climb` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 13 | Bootsrennen | `race` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 14 | Karten beantworten | `cards` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 15 | Lückentext | `cloze` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 16 | Tabelle ausfüllen | `filltable` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 17 | Kreuzworträtsel | `crossword` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 18 | Wortsuche | `search` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 19 | Stelle finden | `spot` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 20 | Wort erraten | `guess` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 21 | Memo | `memo` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 22 | Richtig oder falsch | `truefalse` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 23 | Kopfrechnen | `sums` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 24 | Lernkarten | `flip` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 25 | Auflösen | `reveal` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 26 | Kernaussagen | `essence` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 27 | Typentest | `typetest` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 28 | Fragebogen | `survey` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 29 | Wörter markieren | `mark` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 30 | Mitschrift | `notes` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 31 | Arbeitsprotokoll | `protocol` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 32 | Freier Text | `essay` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 33 | Textbauplan | `blueprint` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 34 | Diktat | `dictation` | 🟡 | 3 | 3 | 3 | 3 | 3 | 3 | Sprachausgabe nur simuliert |
| 35 | Aufnahme | `record` | 🟡 | 3 | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | Mikrofon nur künstlich |
| 36 | Sprich die Antwort | `speakup` | 🟡 | 5 | 5 | 5 | 5 | 5 | 5 | Spracherkennung nur mit getippter Antwort |
| 37 | Aufklapptext | `folds` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 38 | Infowand | `wall` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 39 | Bilderschau | `gallery` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 40 | Bildwand | `collage` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 41 | Vorher und nachher | `compare` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 42 | Bild im Wandel | `morph` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 43 | Infopunkte | `info` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 44 | Zeitleiste | `history` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 45 | Diagramm | `chart` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 46 | Rundgang | `tour` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 47 | Webseite einbetten | `embed` | 🟡 | 3 | 3 | 3 | 3 | 3 | 3 | fremde Seite durch Platzhalter ersetzt |
| 48 | QR-Code | `qrcode` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 49 | Folien mit Aufgaben | `slides` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 50 | Lernbuch | `book` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 51 | Entscheidungsweg | `branch` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 52 | Lernlandkarte | `map` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 53 | Türchenkalender | `doors` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 54 | Namen ziehen | `picker` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 55 | Zufallsmischer | `mixer` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 56 | Gruppen bilden | `teams` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 57 | Sitzplan | `seats` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 58 | Arbeitszeit | `timer` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 59 | Arbeitsphasen | `phase` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 60 | Tagesplan | `plan` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 61 | Lautstärke | `noise` | 🟡 | 3 | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | 2, 1 ausgelassen | Mikrofon nur künstlich |
| 62 | Würfel | `dice` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 63 | Punktetafel | `scores` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 64 | Abstimmung | `poll` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 65 | Zielscheibe | `target` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 66 | Pinnwand | `pins` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 67 | Platzdeckchen | `placemat` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 68 | Turnierplan | `bracket` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 69 | Zeichentafel | `sketch` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 70 | Urkunde | `award` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 71 | Brüche färben | `fraction` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 72 | Uhr stellen | `clock` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 73 | Punkte eintragen | `plot` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 74 | Graph einstellen | `graph` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 75 | Rechenbild | `pixels` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 76 | Buchstabensalat | `anagram` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 77 | Satz bauen | `sentence` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 78 | Von A bis Z | `abc` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 79 | Was bin ich? | `hints` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 80 | Bildpuzzle | `jigsaw` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 81 | Kantenpuzzle | `edges` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 82 | Schatztruhe | `chest` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 83 | Bingo | `bingo` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 84 | Stabpfad | `trail` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 85 | Punktewand | `wallquiz` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 86 | Landgewinn | `land` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 87 | Blätterfang | `leaves` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 88 | Höhlengang | `cave` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 89 | Wortschloss | `wordlock` | ✅ | 5 | 5 | 5 | 5 | 5 | 5 |  |
| 90 | Tipptraining | `typing` | ✅ | 4 | 4 | 4 | 4 | 4 | 4 |  |
| 91 | Auswendig lernen | `fade` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 92 | Quatschgeschichte | `silly` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 93 | Wortwolke | `cloud` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 94 | Dialog | `dialog` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |
| 95 | Legefläche | `table` | ✅ | 3 | 3 | 3 | 3 | 3 | 3 |  |

## Nachbesserungen vom 28. Dezember

| Bereich | Fehler und Ursache | Korrektur |
|---|---|---|
| Tabellen, Listen, Markierungen | `cleanData` kürzte auf 60 Zeilen, 20 Spalten und 300 Einträge, der Editor ließ mehr zu | `cleanData` kürzt nie. Die Knöpfe enden an denselben Grenzen und nennen den Grund. Zu Großes aus Dateien und Links bleibt vollständig, der Editor speichert es erst nach dem Aufteilen |
| Listen | Halb ausgefüllte Einträge, etwa ein Punkt ohne Namen oder eine Tondatei ohne Text, verschwanden beim Speichern | Meldung am fehlenden Feld. Nur ganz leere Einträge entfallen |
| Rechenbild, Legefläche, lange Texte | Bilder über 12 × 10 Felder wurden beim Bearbeiten beschnitten, ab dem 81. Teil fehlten Teile, Aufgabentexte endeten beim Teilen nach 20 000 Zeichen | Raster wächst mit, Meldung ab 81 Teilen, keine Kürzung mehr |
| Geteilte Sammlungen | Die Kennung bestand nur aus dem Inhalt der Übung. Gleiche Übungen teilten sich Lernstand und Texte, auch über Sammlungen hinweg | Kennung aus Sammlung, Inhalt und Vorkommen (`colKeys`). Neue Links enthalten die Kennung der Sammlung. Alter Lernstand und alte Texte ziehen einmal um |
| Lernwege | Dieselbe Übung zweimal im Lernbuch teilte sich die Eingaben | Jede weitere bekommt eine eigene Nummer |
| Brüche färben | 1,5/3 mit 2 Feldern ließ sich speichern, die Meldung war allgemein | Prüfung je Feld mit konkreter Meldung und passendem Vorschlag. Nenner bis 48 |
| Punkte eintragen | Leere Felder zählten als 0, Werte wurden gerundet und begrenzt | Nur ausdrücklich eingegebene ganze Zahlen auf den Achsen, mit Meldung. (0\|0) bleibt gültig |
| Überbreite | Lange Wörter in Titel, Aufgabe und Inhalt verbreiterten die Seite | Wörter brechen um, Tabellen scrollen in ihrem Kasten. Kein globales `overflow-x: hidden` |

Die Dauertests dafür stehen in `tests/e2e/regression.spec.js` (46 Tests). Mit dem alten Code schlagen 33 davon fehl.

Verbleibend: Eigene Übungen behalten ihre id als Kennung. Liegt dieselbe eigene Übung in zwei eigenen Sammlungen, gilt ihr Lernstand in beiden. Ändert eine Lehrkraft den Inhalt einer Übung und teilt neu, beginnt der Lernstand dieser Übung im neuen Link von vorn. Ältere Links mit krummem, aber lösbarem Bruch bleiben spielbar.

Geändert: `css/style.css`, `js/app.js`, `js/core.js`, `js/editor.js`, `js/player.js`, `js/types-lernen.js`, `js/types-mathe.js`, `js/types-spielen2.js`, `tests/README.md`, `tests/e2e/darstellung.spec.js`, `tests/e2e/regression.spec.js`.

## Gefundene und behobene Fehler

### Sammlungen, Links und Adressen

| Fehler | Ursache | Korrektur |
|---|---|---|
| Folien mit Aufgaben, Lernbuch, Entscheidungsweg, Lernlandkarte und Türchenkalender wurden in geteilten Sammlungen abgelehnt, außer an erster Stelle | `map` gab den Index als Kennzeichen für Verschachtelung weiter | `x.a.map(a => checkApp(a))`. Die übrigen Aufrufe von `checkApp` sind in Ordnung, Lernwege in Lernwegen bleiben verboten |
| Aufgabenstellung und Rückmeldung über 2000 Zeichen gingen beim Teilen verloren | Kürzung in `checkApp` | Grenze auf 20 000 Zeichen angehoben |
| Adressen wie `#/app/constructor` oder ungerade Blattnummern brachten die App durcheinander | Nachschlagen in Objekten mit Prototyp, Index nicht ganzzahlig | Speicher ohne Prototyp, Index gerundet |
| In sehr alten Browsern scheiterte das Teilen ohne Erklärung | Komprimierung wurde vorausgesetzt | Verständliche Meldung, Weitergabe als Datei bleibt möglich |

### Editor

| Fehler | Ursache | Korrektur |
|---|---|---|
| Nicht spielbare Übungen ließen sich speichern: Werte neben der Zahlenachse, Achse oder Regler ohne Ende, Antworten nur aus „\|“, Diktat nur aus Satzzeichen, Text ohne Wörter, Adressen ohne https, zu viele Einträge, zu große Tabellen, unpassende Zahlen | Diese Fälle prüfte niemand, zu lange Listen wurden still gekürzt | Neue Funktion `editorProblem` mit Meldung am Feld. Sie gilt nur im Editor, damit alte Übungen spielbar bleiben |
| Eine unlesbare Zahl wurde still verworfen | Leeres und ungültiges Feld wurden gleich behandelt | Meldung „braucht eine Zahl“ |
| Nach Verschieben oder Löschen eines Eintrags war der Tastaturfokus weg | Liste wird neu gezeichnet | Fokus bleibt in der Liste, auch beim Sammlungseditor |

### Speicher, Import und Export

| Fehler | Ursache | Korrektur |
|---|---|---|
| Dieselbe Sicherung zweimal eingelesen verdoppelte alles | Kein Vergleich mit vorhandenen Übungen | `importFile` erkennt Gleiches |
| Beschädigte Dateien führten zum Abbruch ohne klare Meldung | Aufbau wurde vorausgesetzt | Lesbares wird übernommen, Fehlerhaftes gezählt und gemeldet |
| Ein beschädigter Eintrag legte „Meine Übungen“ lahm | Alle Einträge galten als gültig | Er wird ausgeblendet und gemeldet, aber nicht gelöscht |
| Die Sicherung enthielt keinen Lernstand | `done` fehlte in der Datei | Lernstand wird gesichert und wiederhergestellt, ältere Sicherungen bleiben lesbar |
| Voller oder gesperrter Speicher blieb unbemerkt, die App meldete „Gespeichert“ | Fehler wurde nicht ausgewertet | Eigene Meldungen |

### Spiele

| Werkzeug | Fehler und Ursache | Korrektur |
|---|---|---|
| Höhlengang | In 5000 simulierten Höhlen führte der Weg bei rund 15 % zwingend durch einen falschen Ausgang | Falsche Ausgänge liegen in Sackgassen, danach 0 Fälle |
| Memo | Kam eine Karte in mehreren Paaren vor, wurden passende Karten abgelehnt | Jede passende Karte zählt, jedes Paar genau einmal |
| Kopfrechnen | Bei der letzten Aufgabe fehlte die Lösung | Lösung steht im Ergebnis |
| Sprich die Antwort | 1,5 und 15 galten als gleich, weil das Komma entfernt wurde | Komma zwischen Ziffern bleibt |
| Karten mit Ton | Die Eingabetaste auf „Anhören“ drehte die Karte um oder wählte sie aus, weil sich das Ereignis fortpflanzte | Nur die Karte selbst reagiert |
| Punktetafel | Dezimalzahlen wie 0,30000000000000004 | Runden, deutsches Komma |
| Namen ziehen | „Alle zurücklegen“ während des Ziehens brachte den Topf durcheinander | Ziehung wird vorher beendet |
| Zeichentafel | Ein zweiter Finger oder der Handballen zeichnete mit | Nur der erste Finger zählt |
| Bildpuzzle | Fertiges Puzzle ließ sich noch anfassen, weil ein leeres Sperrkennzeichen als „nicht gesperrt“ galt | Prüfung auf Vorhandensein |
| Lernbuch | Abschluss wurde mehrfach gemeldet | Meldung nur einmal |
| Rundgang | Ohne WebGL fehlten die Punkte | Flaches Bild mit allen Punkten |
| Lautstärke | Kurze Geräusche wurden überhört, weil nur 21 von 100 ms gemessen wurden | Messfenster 170 ms, dauerhafte Lautstärke wird wie bisher angezeigt |
| Kreuzworträtsel | Sehr viele Wörter ließen die Seite stehen | Zeitgrenze für die Suche nach der besten Anordnung |
| Türchenkalender | Vorlesehilfen sagten nicht, dass ein Türchen noch zu ist | Hinweis im Namen des Türchens |

### Darstellung und Barrierefreiheit

| Fehler | Ursache | Korrektur |
|---|---|---|
| Seitliches Scrollen bei 320 bis 390 px, unter anderem auf der Startseite, im Sammlungseditor, bei Höhlengang, Zielscheibe und in den Editoren mit Tabellen | Raster mit fester Mindestbreite, lange Wörter | Raster dürfen schrumpfen, Wörter umbrechen |
| Knöpfe zum Sortieren und Löschen waren 34 px hoch | Kleine Knopfgröße | 44 px |
| Ränder von Eingabefeldern und Antworten waren zu blass | Kontrast unter 3:1 | Neue Randfarbe, sonst unverändertes Aussehen |
| Nach „Nächste Frage“ begann die Tastaturbedienung wieder oben auf der Seite | Das Element mit dem Fokus verschwand | Fokus springt zur neuen Frage |
| Meldungen lagen hinter Dialogen und im Vollbild unsichtbar | Meldung hing immer an der Seite | Sie zieht in das oberste Fenster um |
| Vorlesehilfen lasen Lücken, Ablagen und Kartenpunkte unvollständig vor | Fehlende Rollen, Name passte nicht zum Text | Rollen und Namen ergänzt |

### Aufräumen

Zeitgeber und Listener werden beim Neustart und beim Wechsel der Übung entfernt (`ctx.cleanup` in `js/player.js`). Ein Test wechselt durch alle Übungen und zählt nach.

## Funktionstests

| Bereich | Geprüft |
|---|---|
| Editor | Leere Übung, Pflichtfelder, Zahlengrenzen bei jedem Werkzeug mit Zahlenfeld, Dezimalzahlen, Umlaute, Unicode, Listen, Tabellen, 100 Einträge, Medien, Vorschau, Entwürfe |
| Speicher | IndexedDB, localStorage, Neuladen, zwei Fenster, voller und gesperrter Speicher, beschädigte Daten |
| Import und Export | Sicherung, einzelne Übung, doppelte, beschädigte und fremde Dateien |
| Links und Sammlungen | Links, Einbettung, QR-Code, Links zu allen Werkzeugen aus der ersten Fassung, gelöschte Übungen in Sammlungen |
| Bedienung | Ziehen, Antippen, Tastatur ohne Ziehen, Vollbild, Zufall, Zeitlimit |
| Medien | Sprachausgabe, Aufnahme, verweigertes Mikrofon, YouTube und fremde Seiten erst nach Klick |

**Gegenprobe:** Mit dem alten Code schlugen 47 von 91 dieser bereichsübergreifenden Tests fehl, darunter die Regressionstests für alle fünf Werkzeuge aus dem Auftrag.

## Mobile Tests

Alle Werkzeuge wurden auf den Profilen Pixel 7, iPad und iPhone 13 mit simulierten Berührungen gespielt. Außerdem wurden alle Beispiele und alle Editoren in Chromium, Firefox und WebKit bei 320, 375, 390, 768, 1024, 1280, 1440 und 1920 px vermessen: keine Überbreite, keine abgeschnittenen Bedienelemente, keine Ziele unter 24 px. Wortsuche, Kreuzworträtsel und Rechenbild liegen bei 320 px mit 24 bis 26 px knapp über dieser Grenze.

## Offene Probleme

- Die automatische Prüfung nach WCAG 2.2 AA findet keine Verstöße mehr. Sie erfasst aber nur einen Teil der Kriterien und ersetzt keinen Versuch mit VoiceOver.
- Verdeckte Memokarten und das Kantenpuzzle weichen mit Absicht von der Regel ab, dass der sichtbare Text im Namen steht. Sonst verriete die Memokarte ihren Inhalt.
- Aus der Design-Critique sind weitere Punkte zur Oberfläche offen. Sie gehören nicht zu diesem Auftrag.

## Nicht durchführbare Tests

| Funktion | Warum | So prüfst du es |
|---|---|---|
| Mikrofonaufnahme und Lautstärke auf iPad und iPhone | Simulierte Geräte haben kein Mikrofon | Beispiel „Aufnahme“ und „Lautstärke“ auf einem iPad starten |
| Spracherkennung | Braucht Mikrofon und je nach Browser einen Dienst des Herstellers | „Sprich die Antwort“ auf einem iPad. **Datenschutz:** Stimmen von Schülerinnen und Schülern können dabei an den Hersteller gehen |
| Klang der Sprachausgabe | Stimmen kommen vom Gerät, geprüft sind Text und Sprache | Diktat auf einem iPad anhören |
| YouTube mit Zeitsteuerung | Kein Zugriff auf YouTube in der Testumgebung | Film mit Fragen und echter Adresse |
| Fremde Webseiten | Ob eine Seite das Einbetten erlaubt, entscheidet ihr Betreiber | Jeweilige Adresse ausprobieren |
| Echtes Safari, Jamf-Vorgaben, VoiceOver | Nur auf echten Geräten möglich | Ein verwaltetes Schul-iPad |

## Geänderte Dateien

- **App:** `css/style.css`, `js/app.js`, `js/core.js`, `js/editor.js`, `js/player.js`, `js/types-fragen.js`, `js/types-klasse.js`, `js/types-lernen.js`, `js/types-mathe.js`, `js/types-schreiben.js`, `js/types-spielen.js`, `js/types-spielen2.js`, `js/types-wege.js`, `js/types-zeigen.js`, `js/types-zuordnen.js`
- **Tests:** `tests/README.md`, `tests/bericht.js`, `tests/e2e/bedienung.spec.js`, `tests/e2e/darstellung.spec.js`, `tests/e2e/editor.spec.js`, `tests/e2e/hilfe/basis.js`, `tests/e2e/hilfe/formular.js`, `tests/e2e/hilfe/register.js`, `tests/e2e/hilfe/spielen.js`, `tests/e2e/sammlungen.spec.js`, `tests/e2e/speicher.spec.js`, `tests/e2e/werkzeuge.spec.js`, `tests/fixtures/alte-links.json`, `tests/server.js`
- **Einrichtung:** `.github/workflows/test.yml`, `.gitignore`, `package-lock.json`, `package.json`, `playwright.config.js`, `TESTBERICHT.md`

## Empfehlungen

1. Vor jedem Zusammenführen den Lauf in GitHub Actions abwarten.
2. Bei vorhandenen Werkzeugen keine Datenfelder hinzufügen, sonst passt der Lernstand geteilter Übungen nicht mehr. Näheres in `tests/README.md`.
3. Die Punkte aus „Nicht durchführbare Tests“ einmal je Schuljahr auf einem Schul-iPad durchgehen.
4. Regelmäßig eine Sicherung anlegen. Safari kann Daten von Webseiten löschen, die länger nicht besucht wurden.
