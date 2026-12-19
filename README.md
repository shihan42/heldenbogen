# Heldenbogen

**Live:** https://shihan42.github.io/heldenbogen/

Eine Webapp zum Verwalten von Helden nach den Regeln von DSA5, im Pergament-Stil. Ohne Framework und ohne Build-Schritt: reines HTML, CSS und JavaScript.

## Starten

`index.html` per Doppelklick im Browser öffnen – fertig.

Für die Entwicklung empfiehlt sich trotzdem ein kleiner lokaler Server, z. B.:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

Zum Veröffentlichen genügt jeder statische Webspace. Dieses Repo wird über GitHub Pages direkt aus dem Branch `main` (Ordner `/`) ausgeliefert; `.nojekyll` sorgt dafür, dass die Dateien unverändert bleiben.

## Funktionen

- Mehrere Helden anlegen, wechseln, duplizieren, löschen
- Stammdaten: Name, Beiname, Spezies, Kultur, Profession, AP-Konto (inkl. Umrechnung DSA4 → DSA5 im Verhältnis 10 : 1)
- Eigenschaften, Talente (alle 59), Kampftechniken (alle 21, inkl. Erweiterungsbände) und zugekaufte LeP steigern – die AP-Kosten werden automatisch nach der Kostentabelle berechnet
- Abgeleitete Werte (LeP, SK, ZK, AW, INI, GS) und AT/PA/FK werden aus den Eigenschaften berechnet
- Vorteile, Nachteile und Sonderfertigkeiten mit eigenen AP-Kosten; Warnung über 80 AP
- Auswahlliste mit rund 1.370 Sonderfertigkeiten aus dem Regel-Wiki – profane, magische und karmale (Name, Kategorie, AP je Stufe, Voraussetzungen)
- Waffen mit TP und Modifikatoren, Inventar mit Traglast
- Proben würfeln: Eigenschaft (1W20), Talent (3W20 mit Qualitätsstufe), Attacke/Parade/Fernkampf, Schaden
- Würfelprotokoll und Notizen pro Held
- Export und Import als JSON-Datei
- **Freier Modus** pro Held (Bereich „Held“): Regelprüfung aus, Werte direkt eintippen ohne Grenzen, eigene Werte für LeP, SK, ZK, AW, INI, GS, Schicksalspunkte und AT/PA/FK, eigene Spezies. Die AP-Bilanz läuft nur zur Information mit

## Daten

Alles wird im `localStorage` des Browsers gespeichert (Schlüssel `heldenbogen-v1`). Daten sind damit an Browser und Gerät gebunden – regelmäßig exportieren.

Exportformat:

```json
{
  "format": "heldenbogen",
  "version": 1,
  "exported": "2026-12-19T12:00:00.000Z",
  "heroes": [ { "id": "…", "name": "…", "attrs": { "MU": 14, … }, … } ]
}
```

Importierte Helden werden immer zusätzlich angelegt, nie überschrieben. Unbekannte oder fehlende Felder werden beim Laden ergänzt (`HB.normalize` in `js/store.js`).

## Aufbau

```
index.html          Grundgerüst (Seitenleiste, Hauptbereich, Toast, Dialog)
css/pergament.css   Design-System „Pergament“ (unverändert übernehmen/aktualisieren)
css/app.css         App-Layout und Ergänzungen
js/data.js          Regeldaten: Spezies, Talente, Kampftechniken, Erfahrungsgrade
js/rules.js         Kostentabelle, AP-Bilanz, abgeleitete Werte, Proben
js/store.js         Heldenmodell, Speichern/Laden, Import/Export
js/views.js         Eine Funktion pro Bereich (view_uebersicht, view_talente …), liefert HTML
js/app.js           Routing über #hash, Rendern, Klick- und Eingabe-Ereignisse
```

Alle Skripte hängen sich an das globale Objekt `HB`. Die Reihenfolge der `<script>`-Tags in `index.html` ist wichtig.

### Einen neuen Bereich hinzufügen

1. In `js/views.js` einen Eintrag in `HB.VIEWS` ergänzen: `['zauber', 'Zauber', '<path d="…"/>']`
2. Eine Funktion `HB.view_zauber = h => \`…\`` schreiben, die HTML zurückgibt
3. Aktionen über `data-act="…"`-Attribute auslösen und in `js/app.js` im `switch` behandeln

Texte aus Heldendaten immer durch `esc()` schicken.

### Regeln anpassen

- Kostentabelle: `HB.stepCost` in `js/rules.js`
- Talente/Steigerungsfaktoren/Proben: `HB.TALENT_GROUPS` in `js/data.js`
- Spezies-Grundwerte: `HB.SPECIES` in `js/data.js`

## Datenquelle

Probe, Steigerungsfaktor, Gruppe und Belastung der Talente, Leiteigenschaft und Steigerungsfaktor der Kampftechniken sowie die Spezieswerte und Rechenformeln sind mit dem offiziellen [DSA Regel-Wiki](https://dsa.ulisses-regelwiki.de/) abgeglichen (Stand Dezember 2026). Das Repo enthält nur Zahlen und Kürzel, keine Regeltexte.

### Daten aus dem Regel-Wiki exportieren

`tools/wiki_export.py` liest einen lokalen Abruf des [DSA Regel-Wikis](https://dsa.ulisses-regelwiki.de/) (ein Ordner mit HTML-Seiten) und ordnet jede Seite über ihre Brotkrumen-Navigation ein:

```bash
python3 tools/wiki_export.py --raw D:/Projects/tool_dsa_scraper/data/raw
```

Ausgaben:

| Ziel | Inhalt | im Repo? |
|---|---|---|
| `private/wiki/*.json` | Alle Seiten je Bereich (Sonderfertigkeiten, Vorteile, Waffen, Bestiarium …) mit Feldern, Tabellen, Quellen und vollständigem Text | **nein** – `private/` steht in `.gitignore` |
| `js/catalog-*.js` | Kataloge für die App: Namen, Kategorien, AP-Kosten, Voraussetzungen | ja |

Die Regeltexte gehören Ulisses Spiele und bleiben deshalb lokal. Optionen: `--private` und `--public` ändern die Zielordner, `--no-public` schreibt nur den privaten Export, `--files liste.txt` liest nur die genannten Dateien.

Vor- und Nachteile kommen als `catalog-vorteile.js` / `catalog-nachteile.js` dazu, sobald der Abruf sie enthält; die App bindet sie dann in `index.html` ein.

## Noch nicht enthalten

Zauber, Liturgien, AsP/KaP, Rüstung/Belastung als Regelmechanik, Sprachen und Schriften, Spezialisierungen als eigene Werte, Voraussetzungsprüfung für Sonderfertigkeiten.

## Hinweis

Fan-Projekt, nicht offiziell. „Das Schwarze Auge“ ist eine Marke von Ulisses Spiele. Regeltexte und Grafiken des Verlags sind nicht enthalten.

## Arbeitsweise

Änderungen entstehen in eigenen Branches. Beim Push legt der Workflow `.github/workflows/auto-pr.yml` automatisch einen Pull Request gegen `main` an; Titel und Beschreibung stammen aus der ersten Commit-Nachricht des Branches. Gemergt wird von Hand. Jeder Merge in `main` aktualisiert die GitHub-Pages-Seite.

Baut ein Branch auf einem anderen auf, dessen PR noch offen ist, stellt der Workflow den neuen PR gegen diesen Branch (gestapelte PRs). Dann zuerst den unteren PR mergen und seinen Branch löschen – GitHub stellt den oberen PR daraufhin automatisch auf `main` um.
