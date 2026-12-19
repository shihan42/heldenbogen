#!/usr/bin/env python3
"""Erzeugt js/catalog-sf.js aus einem kompakten Export des DSA Regel-Wikis.

Eingabe: JSON mit {"sf": [[kategorie, titel, ap_text, voraussetzungen, kampftechniken, quelle], ...]}
Übernommen werden nur Name, Kategorie, AP-Kosten und Voraussetzungen – keine Regeltexte.

Aufruf: python3 tools/build_sf_catalog.py export.json > js/catalog-sf.js
"""
import json, re, sys

# Wiki-Kategorie -> Kurzname in der App; nicht aufgeführte Kategorien werden ausgelassen
CATEGORIES = {
    'Allgemeine Sonderfertigkeiten': 'Allgemein',
    'Kampfsonderfertigkeiten': 'Kampf',
    'Erweiterte Kampfstilsonderfertigkeiten': 'Erw. Kampf',
    'Alle erw. Kampfsonderfertigkeiten': 'Erw. Kampf',
    'Bewaffnete Kampfstile': 'Kampfstil',
    'Unbewaffnete Kampfstile': 'Kampfstil',
    'Schicksalspunkte-Sonderfertigkeit': 'Schicksal',
}
ROMAN = ['I', 'II', 'III', 'IV', 'V']
AP_WORD = r'Abenteuerpunk\w*'

def levels_in_title(title):
    m = re.search(r'\s+(I|II|III|IV|V)-(I|II|III|IV|V)$', title)
    if not m:
        return title, 0
    return title[:m.start()], ROMAN.index(m.group(2)) + 1

def parse_ap(text, n_levels):
    """Liefert eine Liste von AP-Werten (eine pro Stufe) oder None bei variablen Kosten."""
    t = text.strip()
    if m := re.fullmatch(rf'(\d+) {AP_WORD}', t):
        return [int(m.group(1))] * max(1, n_levels)
    if m := re.fullmatch(rf'(?:Stufe [IV/]+: )?(\d+(?:/\d+)+) {AP_WORD}(?: pro Stufe)?', t):
        return [int(x) for x in m.group(1).split('/')]
    if m := re.fullmatch(rf'(\d+) {AP_WORD} pro Stufe', t):
        return [int(m.group(1))] * max(1, n_levels)
    return None

def req_for_level(req, level):
    """Schneidet aus 'Stufe I: KK 13; Stufe II: KK 15, …' den Teil für eine Stufe heraus."""
    parts = re.split(r'(?:^|[;,]\s*)Stufe (I|II|III|IV|V)\s*[:,]\s*', req)
    if len(parts) < 3:
        return req
    segs = {parts[i]: parts[i + 1].strip(' ;,') for i in range(1, len(parts) - 1, 2)}
    return segs.get(level, req)

def main(path):
    data = json.load(open(path, encoding='utf-8'))
    out, seen = [], set()
    for cat, title, ap_text, req, _ct, _src in data['sf']:
        short = CATEGORIES.get(cat)
        if not short or not ap_text.strip():
            continue
        base, n = levels_in_title(title)
        aps = parse_ap(ap_text, n)
        req = re.sub(r'\s+', ' ', req).strip()
        if aps and n and len(aps) == n:
            entries = [(f'{base} {ROMAN[i]}', aps[i], req_for_level(req, ROMAN[i])) for i in range(n)]
        elif aps and len(aps) == 1:
            entries = [(title, aps[0], req)]
        else:
            entries = [(title, None, req)]
        for name, ap, req_l in entries:
            if name in seen:
                continue
            seen.add(name)
            row = [name, short, ap, req_l]
            if ap is None:
                row.append(re.sub(r'\s+', ' ', ap_text).strip()[:140])
            out.append(row)
    out.sort(key=lambda r: r[0].lower())
    print('/* Sonderfertigkeiten aus dem DSA Regel-Wiki – erzeugt von tools/build_sf_catalog.py.')
    print('   [Name, Kategorie, AP (null = variabel), Voraussetzungen, Hinweis zu variablen AP]')
    print('   Nur Namen, Kosten und Voraussetzungen; keine Regeltexte. */')
    print('window.HB = window.HB || {};')
    print('HB.CATALOG = HB.CATALOG || {};')
    print('HB.CATALOG.sf = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[') + ';')

if __name__ == '__main__':
    main(sys.argv[1])
