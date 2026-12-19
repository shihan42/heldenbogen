/* ==========================================================================
   Speicher: mehrere Helden im localStorage, Import/Export als JSON
   ========================================================================== */
window.HB = window.HB || {};

HB.STORAGE_KEY = 'heldenbogen-v1';
HB.FORMAT = 'heldenbogen';
HB.FORMAT_VERSION = 1;

HB.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* Leerer Held mit allen Feldern */
HB.blankHero = (name = 'Neuer Held') => ({
  id: HB.uid(),
  name, epithet: '', species: 'Mensch', culture: '', profession: '',
  apTotal: 1100,
  attrs: Object.fromEntries(HB.ATTRS.map(a => [a, 8])),
  talents: {},
  combat: Object.fromEntries(HB.COMBAT.map(([n]) => [n, 6])),
  lepBought: 0, lepCurrent: null, schip: 3,
  freeMode: false,
  overrides: {},          /* eigene abgeleitete Werte im freien Modus: { LeP: 50, … } */
  combatOverrides: {},    /* eigene AT/PA/FK je Kampftechnik: { Raufen: { at: 12 } } */
  customSpecies: { name: 'Eigene Spezies', ap: 0, le: 5, sk: -5, zk: -5, gs: 8 },
  advantages: [], disadvantages: [], sf: [],
  weapons: [], inventory: [],
  notes: '', log: [],
  updated: Date.now()
});

/* Fehlende Felder ergänzen, unbekannte Typen bereinigen (für Import und ältere Stände) */
HB.normalize = raw => {
  const h = Object.assign(HB.blankHero(), raw || {});
  h.id = typeof h.id === 'string' && h.id ? h.id : HB.uid();
  h.name = String(h.name || 'Unbenannt').slice(0, 80);
  ['epithet', 'culture', 'profession', 'notes'].forEach(k => { h[k] = String(h[k] ?? ''); });
  if (!HB.SPECIES[h.species] && h.species !== HB.CUSTOM_SPECIES) h.species = 'Mensch';
  h.freeMode = !!h.freeMode;
  const numOrNull = v => (v === null || v === '' || v === undefined || !Number.isFinite(+v) ? null : Math.round(+v));
  h.overrides = Object.fromEntries(['LeP', 'SK', 'ZK', 'AW', 'INI', 'GS', 'SchiP']
    .map(k => [k, numOrNull(raw?.overrides?.[k])]).filter(([, v]) => v !== null));
  h.combatOverrides = Object.fromEntries(Object.entries(raw?.combatOverrides || {})
    .filter(([n, o]) => HB.COMBAT_MAP[n] && o && typeof o === 'object')
    .map(([n, o]) => [n, Object.fromEntries(['at', 'pa', 'fk'].map(k => [k, numOrNull(o[k])]).filter(([, v]) => v !== null))])
    .filter(([, o]) => Object.keys(o).length));
  const cs = raw?.customSpecies || {};
  h.customSpecies = { name: String(cs.name || 'Eigene Spezies').slice(0, 40), ap: numOrNull(cs.ap) ?? 0, le: numOrNull(cs.le) ?? 5, sk: numOrNull(cs.sk) ?? -5, zk: numOrNull(cs.zk) ?? -5, gs: numOrNull(cs.gs) ?? 8 };
  h.apTotal = Math.max(0, +h.apTotal || 0);
  const n0 = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  h.attrs = Object.fromEntries(HB.ATTRS.map(a => [a, clamp(n0(raw?.attrs?.[a], 8), 0, 99)]));
  h.talents = Object.fromEntries(Object.entries(h.talents || {})
    .filter(([n]) => HB.TALENTS[n]).map(([n, v]) => [n, clamp(n0(v, 0), 0, 99)]));
  h.combat = Object.fromEntries(HB.COMBAT.map(([n]) => [n, clamp(n0(raw?.combat?.[n], 6), 0, 99)]));
  h.lepBought = clamp(n0(h.lepBought, 0), 0, 99);
  h.lepCurrent = h.lepCurrent == null ? null : Math.max(0, +h.lepCurrent || 0);
  h.schip = clamp(Number.isFinite(+h.schip) ? +h.schip : 3, 0, 99);
  const list = (arr, map) => (Array.isArray(arr) ? arr : []).filter(x => x && typeof x === 'object').map(map);
  const named = x => ({ id: x.id || HB.uid(), name: String(x.name || ''), ap: +x.ap || 0, note: String(x.note || '') });
  h.advantages = list(h.advantages, named);
  h.disadvantages = list(h.disadvantages, named);
  h.sf = list(h.sf, named);
  h.weapons = list(h.weapons, x => ({ id: x.id || HB.uid(), name: String(x.name || ''), technique: HB.COMBAT_MAP[x.technique] ? x.technique : 'Raufen', tp: String(x.tp || '1W6'), atMod: +x.atMod || 0, paMod: +x.paMod || 0, rw: String(x.rw || '') }));
  h.inventory = list(h.inventory, x => ({ id: x.id || HB.uid(), name: String(x.name || ''), kind: String(x.kind || ''), weight: +x.weight || 0, count: Math.max(1, +x.count || 1) }));
  h.log = list(h.log, x => ({ t: String(x.t || ''), d: (Array.isArray(x.d) ? x.d : []).map(Number), ok: !!x.ok, x: String(x.x || ''), at: String(x.at || '') })).slice(0, 100);
  h.updated = +h.updated || Date.now();
  return h;
};
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

/* Beispielheld aus der Konvertierungshilfe */
HB.sampleHero = () => HB.normalize({
  name: 'Gralkrim, Sohn des Galkrim', epithet: 'der Kühne',
  species: 'Zwerg', culture: 'Ambosszwerge', profession: 'Krieger',
  apTotal: 1235,
  attrs: { MU: 14, KL: 10, IN: 11, CH: 11, FF: 12, GE: 13, KO: 15, KK: 15 },
  talents: { 'Einschüchtern': 6, 'Körperbeherrschung': 5, 'Kraftakt': 9, 'Lebensmittelbearbeitung': 6, 'Metallbearbeitung': 6, 'Selbstbeherrschung': 6, 'Sinnesschärfe': 4, 'Zechen': 10, 'Kriegskunst': 4, 'Orientierung': 4, 'Handel': 3 },
  combat: { 'Zweihandhiebwaffen': 12, 'Armbrüste': 10, 'Raufen': 8 },
  lepBought: 5,
  advantages: [{ name: 'Dunkelsicht I', ap: 10 }, { name: 'Zäher Hund', ap: 20 }],
  disadvantages: [{ name: 'Schlechte Eigenschaft (Goldgier)', ap: 5 }],
  sf: [{ name: 'Wuchtschlag I', ap: 15 }, { name: 'Wuchtschlag II', ap: 20 }, { name: 'Belastungsgewöhnung I', ap: 25 }, { name: 'Fertigkeitsspezialisierung Lebensmittelbearbeitung (Brauen)', ap: 1 }],
  weapons: [
    { name: 'Felsspalter', technique: 'Zweihandhiebwaffen', tp: '2W6+2', atMod: 0, paMod: -2, rw: 'mittel' },
    { name: 'Schwere Armbrust', technique: 'Armbrüste', tp: '2W6+6', rw: 'weit' },
    { name: 'Wurmspieß (Werte eines Speers)', technique: 'Stangenwaffen', tp: '1W6+4', rw: 'lang' }
  ],
  inventory: [
    { name: 'Kettenrüstung', kind: 'Rüstung, RS 4', weight: 6, count: 1 },
    { name: 'Felsspalter', kind: 'Waffe', weight: 3.5, count: 1 },
    { name: 'Schwere Armbrust', kind: 'Waffe', weight: 3, count: 1 },
    { name: 'Bolzen', kind: 'Munition', weight: 0.05, count: 20 },
    { name: 'Branntweinflasche', kind: 'Proviant', weight: 0.5, count: 1 }
  ],
  notes: 'Beispielheld nach der Konvertierungshilfe. Werte teils ergänzt.'
});

/* ---------- laden / speichern ---------- */
HB.state = { heroes: [], activeId: null };

HB.load = () => {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(HB.STORAGE_KEY) || 'null'); } catch (e) { data = null; }
  if (data && Array.isArray(data.heroes) && data.heroes.length) {
    HB.state.heroes = data.heroes.map(HB.normalize);
    HB.state.activeId = HB.state.heroes.some(h => h.id === data.activeId) ? data.activeId : HB.state.heroes[0].id;
  } else {
    const s = HB.sampleHero();
    HB.state.heroes = [s];
    HB.state.activeId = s.id;
  }
};

HB.save = () => {
  const h = HB.hero(); if (h) h.updated = Date.now();
  try {
    localStorage.setItem(HB.STORAGE_KEY, JSON.stringify(HB.state));
    return true;
  } catch (e) { return false; }
};

HB.hero = () => HB.state.heroes.find(h => h.id === HB.state.activeId) || HB.state.heroes[0];

/* ---------- Export / Import ---------- */
HB.exportJson = heroes => JSON.stringify({ format: HB.FORMAT, version: HB.FORMAT_VERSION, exported: new Date().toISOString(), heroes }, null, 2);

/* Gibt die Liste importierter Helden zurück; wirft bei ungültiger Datei */
HB.importJson = text => {
  const data = JSON.parse(text);
  let list;
  if (data && data.format === HB.FORMAT && Array.isArray(data.heroes)) list = data.heroes;
  else if (data && data.attrs) list = [data]; /* einzelner Held */
  else throw new Error('Keine Heldenbogen-Datei.');
  const ids = new Set(HB.state.heroes.map(h => h.id));
  return list.map(raw => {
    const h = HB.normalize(raw);
    if (ids.has(h.id)) h.id = HB.uid(); /* nie überschreiben, immer als Kopie */
    ids.add(h.id);
    return h;
  });
};

HB.fileName = name => (String(name).normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'held') + '.json';
