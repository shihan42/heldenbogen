#!/usr/bin/env python3
"""Export aus einem lokalen Abruf des DSA Regel-Wikis.

Liest alle HTML-Seiten eines Abruf-Ordners, ordnet sie über ihre Brotkrumen-
Navigation ein und schreibt zwei Arten von Ausgaben:

1. Privat (mit Regeltexten) – nach --private, Standard: private/wiki/
   Eine JSON-Datei pro Bereich mit allen Feldern, Tabellen und dem
   vollständigen Text jeder Seite. Der Ordner private/ steht in .gitignore:
   Die Regeltexte gehören Ulisses und gehören nicht ins Repo.

2. Öffentlich (ohne Regeltexte) – nach --public, Standard: js/
   Kataloge für die App mit Namen, Kategorien, AP-Kosten und Voraussetzungen.

Aufruf (aus dem Repo-Ordner):
    python3 tools/wiki_export.py --raw D:/Projects/tool_dsa_scraper/data/raw

Nur Python-Standardbibliothek, läuft unter Windows, macOS und Linux.
"""
import argparse
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROMAN = ['I', 'II', 'III', 'IV', 'V']
AP_WORD = r'Abenteuerpunk\w*'

# --------------------------------------------------------------------------
# Seiten lesen
# --------------------------------------------------------------------------
FIELD_RE = re.compile(r'^([A-ZÄÖÜ][\w\-/()äöüßÄÖÜ .]{1,40}?):\s*(.*)$')
# neuere Seiten: Seitentitel „Vorteil: Gutaussehend I-II | DSA Regel Wiki“
HEAD_RE = re.compile(r'^(.+?): (.+) \| DSA Regel[- ]Wiki$')
# Feldnamen ohne Doppelpunkt, die trotzdem ein Feld einleiten
BARE_LABELS = {'Belastung'}


def page_lines(text):
    """HTML → Textzeilen; Tabellenzellen beginnen mit '| '."""
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', text, flags=re.S | re.I)
    t = re.sub(r'<(br|/p|/div|/tr|/li|/h\d|/th|/dt|/dd)[^>]*>', '\n', t, flags=re.I)
    t = re.sub(r'<t[dh][^>]*>', '\n| ', t, flags=re.I)
    t = re.sub(r'<[^>]+>', '', t)
    t = html.unescape(t).replace('\ufeff', '').replace('\xa0', ' ')
    return [re.sub(r'\s+', ' ', l).strip() for l in t.split('\n') if l.strip()]


def parse_page(path):
    """Liefert Brotkrumen, Titel, Felder, Tabellenzellen und Text einer Wiki-Seite."""
    lines = page_lines(path.read_text(encoding='utf-8', errors='replace'))
    marks = [i for i, l in enumerate(lines) if l == '›']
    if not marks:
        return None
    start = next((i for i in range(marks[0] - 1, -1, -1) if lines[i] == 'DSA Regel-Wiki'), marks[0] - 1)
    crumbs = [l for l in lines[start + 1:marks[-1] + 1] if l != '›']
    body = lines[marks[-1] + 1:]
    end = next((i for i, l in enumerate(body) if l == 'Start' and i > 2), len(body))
    body = [l for l in body[:end] if l != 'Navigation überspringen']
    if not body:
        return None
    # body[0] ist die letzte Brotkrume; bei neueren Seiten folgt „Typ: Name | DSA Regel Wiki“
    title, rest = body[0], body[1:]
    if rest and (m := HEAD_RE.match(rest[0])):
        title, rest = m.group(2), rest[1:]
    if rest and rest[0] == title:  # doppelte Überschrift
        rest = rest[1:]

    fields, cells, text, pubs = {}, [], [], []
    key = None  # Feld, dessen Wert in den folgenden Zeilen steht
    for l in rest:
        if l.startswith('|'):
            cells.append(l[1:].strip())
            continue
        text.append(l)
        m = FIELD_RE.match(l)
        if m or l in BARE_LABELS:
            key, val = (m.group(1).strip(), m.group(2).strip()) if m else (l, '')
            if key.startswith('Publikation'):
                key = 'Publikation'
                continue
            fields[key] = (fields.get(key, '') + ' ' + val).strip() if val else fields.get(key, '')
            continue
        if key == 'Publikation':
            if 'Seite' in l:
                pubs.append(l)
            continue
        if key is not None:
            fields[key] = (fields[key] + ' ' + l).strip()
    return {
        'file': path.name, 'crumbs': crumbs, 'title': title,
        'fields': fields, 'cells': [c for c in cells if c], 'publications': pubs,
        'text': '\n'.join(text),
    }


# --------------------------------------------------------------------------
# Einordnung
# --------------------------------------------------------------------------
def slug(text):
    t = text.lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        t = t.replace(a, b)
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def area_of(p):
    """Bereich einer Seite = Dateiname im privaten Export."""
    c = p['crumbs']
    if not c:
        return 'ohne-einordnung'
    if c[0] == 'Vor- und Nachteile' and len(c) > 1:
        return {'Vorteile': 'vorteile', 'Vorteil': 'vorteile',
                'Nachteile': 'nachteile', 'Nachteil': 'nachteile'}.get(c[1], 'vor-und-nachteile')
    if c[0] == 'Rüstkammer' and len(c) > 1:
        return {'Waffen': 'waffen', 'Rüstung': 'ruestungen', 'Helme': 'ruestungen'}.get(c[1], 'ruestkammer')
    return slug(c[0])


# Sonderfertigkeiten: Wiki-Kategorie (genaueste Brotkrume) → Kurzname in der App.
# Nicht aufgeführte Kategorien landen nur im privaten Export.
SF_CATEGORIES = {
    'Allgemeine Sonderfertigkeiten': 'Allgemein',
    'Kampfsonderfertigkeiten': 'Kampf',
    'Kampfstilsonderfertigkeiten': 'Kampfstil',
    'Bewaffnete Kampfstile': 'Kampfstil',
    'Unbewaffnete Kampfstile': 'Kampfstil',
    'Erweiterte Kampfstilsonderfertigkeiten': 'Erw. Kampfstil',
    'Alle erw. Kampfsonderfertigkeiten': 'Erw. Kampfstil',
    'Talentstilsonderfertigkeiten': 'Talentstil',
    'Erweiterte Talentsonderfertigkeiten': 'Erw. Talentstil',
    'Schicksalspunkte-Sonderfertigkeit': 'Schicksal',
    'Prügel-Sonderfertigkeiten': 'Prügel',
    'Befehlssonderfertigkeiten': 'Befehl',
    'Magische Sonderfertigkeiten': 'Magisch',
    'Zauberzeichen': 'Zauberzeichen',
    'Traditionsartefakt-Sonderfertigkeiten': 'Traditionsartefakt',
    'Paktgeschenke': 'Paktgeschenk',
    'Paktgeschenke (Feen)': 'Paktgeschenk',
    'Paktgeschenke (Geister)': 'Paktgeschenk',
    'Elementarpakt': 'Paktgeschenk',
    'Dämonenpakt': 'Paktgeschenk',
    'Vampirische Gaben': 'Vampirische Gabe',
    'Lykanthropische Gaben': 'Lykanthropische Gabe',
    'Sikaryan-Raub-Sonderfertigkeiten': 'Sikaryan-Raub',
    'Karmale Sonderfertigkeiten': 'Karmal',
}


def sf_label(crumbs):
    for c in reversed(crumbs):
        if c in SF_CATEGORIES:
            return SF_CATEGORIES[c]
    for c in reversed(crumbs):  # z.B. „Allgemeine magische Sonderfertigkeit“
        low = c.lower()
        if 'magisch' in low:
            return 'Magisch'
        if 'karmal' in low:
            return 'Karmal'
    return None


def levels_in_title(title):
    m = re.search(r'\s+(I|II|III|IV|V)-(I|II|III|IV|V)$', title)
    if not m:
        return title, 0
    return title[:m.start()], ROMAN.index(m.group(2)) + 1


def parse_ap(text, n_levels):
    """AP-Werte je Stufe (Beträge, ohne Vorzeichen) oder None bei variablen Kosten."""
    t = re.sub(r'\s+', ' ', text).strip().rstrip('*').strip().replace('–', '-')
    t = re.sub(r'\((pro Stufe)\)', r'\1', t)
    if m := re.fullmatch(rf'-?(\d+) {AP_WORD}', t):
        return [int(m.group(1))] * max(1, n_levels)
    if m := re.fullmatch(rf'(?:Stufe [IV/]+: )?(-?\d+(?:/-?\d+)+) {AP_WORD}(?: pro Stufe)?', t):
        return [abs(int(x)) for x in m.group(1).split('/')]
    if m := re.fullmatch(rf'-?(\d+) {AP_WORD} pro Stufe', t):
        return [int(m.group(1))] * max(1, n_levels)
    return None


def req_for_level(req, level):
    """Aus 'Stufe I: KK 13; Stufe II: KK 15, …' den Teil einer Stufe."""
    parts = re.split(r'(?:^|[;,]\s*)Stufe (I|II|III|IV|V)\s*[:,]\s*', req)
    if len(parts) < 3:
        return req
    segs = {parts[i]: parts[i + 1].strip(' ;,') for i in range(1, len(parts) - 1, 2)}
    return segs.get(level, req)


def sf_catalog(pages):
    """Öffentlicher SF-Katalog: [Name, Kategorie, AP|null, Voraussetzungen, Hinweis?]."""
    out, seen = [], set()
    for p in pages:
        label = sf_label(p['crumbs'])
        ap_text = p['fields'].get('AP-Wert', '').strip()
        if not label or not ap_text:
            continue
        req = re.sub(r'\s+', ' ', p['fields'].get('Voraussetzungen', '')).strip()
        base, n = levels_in_title(p['title'])
        aps = parse_ap(ap_text, n)
        if aps and n and len(aps) == n:
            entries = [(f'{base} {ROMAN[i]}', aps[i], req_for_level(req, ROMAN[i])) for i in range(n)]
        elif aps and len(aps) == 1:
            entries = [(p['title'], aps[0], req)]
        else:
            entries = [(p['title'], None, req)]
        for name, ap, r in entries:
            key = (name.lower(), label)
            if key in seen:
                continue
            seen.add(key)
            row = [name, label, ap, r[:220]]
            if ap is None:
                row.append(re.sub(r'\s+', ' ', ap_text)[:140])
            out.append(row)
    out.sort(key=lambda r: (r[0].lower(), r[1]))
    return out


def trait_catalog(pages, label):
    """Vor-/Nachteile: [Name, Art, AP (Betrag, Stufen aufsummiert)|null, Voraussetzungen, Hinweis?]."""
    out, seen = [], set()
    for p in pages:
        f = p['fields']
        ap_text = f.get('AP-Wert', '').strip()
        if not ap_text:
            continue
        req = re.sub(r'\s+', ' ', f.get('Voraussetzung', f.get('Voraussetzungen', ''))).strip()
        if req.lower() in ('keine', 'keine.'):
            req = ''
        base, n = levels_in_title(p['title'])
        aps = parse_ap(ap_text, n)
        if aps and n and len(aps) == n:
            entries = [(f'{base} {ROMAN[i]}', sum(aps[:i + 1])) for i in range(n)]
        elif aps and len(aps) == 1:
            entries = [(p['title'], aps[0])]
        else:
            entries = [(p['title'], None)]
        for name, ap in entries:
            if name.lower() in seen:
                continue
            seen.add(name.lower())
            row = [name, label, ap, req[:220]]
            if ap is None:
                row.append(re.sub(r'\s+', ' ', ap_text)[:140])
            out.append(row)
    out.sort(key=lambda r: r[0].lower())
    return out


def write_js(path, var, rows, doc):
    body = json.dumps(rows, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[')
    path.write_text(
        f'/* {doc}\n   Erzeugt von tools/wiki_export.py aus dem DSA Regel-Wiki.\n'
        '   Nur Namen, Kategorien, Kosten und Voraussetzungen – keine Regeltexte. */\n'
        'window.HB = window.HB || {};\nHB.CATALOG = HB.CATALOG || {};\n'
        f'HB.CATALOG.{var} = {body};\n', encoding='utf-8')


# --------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--raw', required=True, help='Ordner mit den abgerufenen HTML-Seiten')
    ap.add_argument('--private', default='private/wiki', help='Ziel für den Export mit Regeltexten (nicht ins Repo!)')
    ap.add_argument('--public', default='js', help='Ziel für die Kataloge der App')
    ap.add_argument('--no-public', action='store_true', help='nur den privaten Export schreiben')
    ap.add_argument('--files', help='optional: Textdatei mit Dateinamen (eine pro Zeile), nur diese lesen')
    args = ap.parse_args()

    raw, priv, pub = Path(args.raw), Path(args.private), Path(args.public)
    if args.files:
        names = [l.strip() for l in Path(args.files).read_text(encoding='utf-8').splitlines() if l.strip()]
        files = [raw / n for n in names if (raw / n).is_file()]
    else:
        files = sorted(f for f in raw.glob('*.html'))
    if not files:
        sys.exit(f'Keine HTML-Dateien in {raw}')
    print(f'Lese {len(files)} Seiten aus {raw} …', file=sys.stderr)

    by_area = defaultdict(list)
    for i, f in enumerate(files, 1):
        try:
            p = parse_page(f)
        except Exception as e:  # eine kaputte Seite soll den Export nicht abbrechen
            print(f'  übersprungen: {f.name}: {e}', file=sys.stderr)
            continue
        if p:
            by_area[area_of(p)].append(p)
        if i % 1000 == 0:
            print(f'  {i} …', file=sys.stderr)

    priv.mkdir(parents=True, exist_ok=True)
    for area, pages in sorted(by_area.items()):
        (priv / f'{area}.json').write_text(json.dumps(pages, ensure_ascii=False, indent=1), encoding='utf-8')
    print('Privat:', ', '.join(f'{a} {len(p)}' for a, p in sorted(by_area.items())), file=sys.stderr)

    if not args.no_public:
        pub.mkdir(parents=True, exist_ok=True)
        sf = sf_catalog(by_area.get('sonderfertigkeiten', []))
        write_js(pub / 'catalog-sf.js', 'sf', sf,
                 'Sonderfertigkeiten: [Name, Kategorie, AP (null = variabel), Voraussetzungen, Hinweis zu variablen AP]')
        cats = Counter(r[1] for r in sf)
        print(f'Öffentlich: catalog-sf.js {len(sf)} Einträge – ' + ', '.join(f'{k} {v}' for k, v in cats.most_common()), file=sys.stderr)
        for area, var, label in (('vorteile', 'advantages', 'Vorteil'), ('nachteile', 'disadvantages', 'Nachteil')):
            rows = trait_catalog(by_area.get(area, []), label)
            if rows:  # leere Kataloge nicht schreiben, bis der Abruf vollständig ist
                write_js(pub / f'catalog-{area}.js', var, rows,
                         f'{label}e: [Name, Art, AP (Betrag, bei Stufen aufsummiert; null = variabel), Voraussetzungen, Hinweis]')
                print(f'Öffentlich: catalog-{area}.js {len(rows)} Einträge', file=sys.stderr)


if __name__ == '__main__':
    main()
