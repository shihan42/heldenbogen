/* ==========================================================================
   Regeln: Kostentabelle, AP-Bilanz, abgeleitete Werte, Proben
   ========================================================================== */
window.HB = window.HB || {};

HB.FACTOR = { A: 1, B: 2, C: 3, D: 4, E: 15 };

/* Kosten, um von (v-1) auf v zu steigern.
   Fertigkeiten/Kampftechniken/LeP: bis 12 der Grundwert, danach +Grundwert je Stufe.
   Eigenschaften (E): bis 14 je 15 AP, danach +15 je Stufe. */
HB.stepCost = (v, factor) => {
  const base = HB.FACTOR[factor];
  if (factor === 'E') return v <= 14 ? base : base * (v - 13);
  return v <= 12 ? base : base * (v - 11);
};
/* Summe der Kosten von `from` (exklusiv) bis `to` (inklusiv) */
HB.rangeCost = (from, to, factor) => {
  let s = 0;
  for (let v = from + 1; v <= to; v++) s += HB.stepCost(v, factor);
  return s;
};

/* Runden: x,5 wird aufgerundet (Beispiel im Regel-Wiki: GE 15 / 2 = 8) */
HB.round = x => Math.round(x);

/* ---------- Spezies (offiziell oder eigene im freien Modus) ---------- */
HB.speciesOf = h => (h.species === HB.CUSTOM_SPECIES ? h.customSpecies : HB.SPECIES[h.species]) || HB.SPECIES.Mensch;

/* Grenzen für Werte: im freien Modus 0–99 ohne Regelbezug */
HB.limits = (h, kind) => (h.freeMode ? [0, 99] : { attrs: [8, 25], talents: [0, 25], combat: [6, 25], lepBought: [0, 50] }[kind]);

/* Eigener Wert im freien Modus, sonst null */
HB.override = (h, key) => (h.freeMode && h.overrides[key] != null ? h.overrides[key] : null);

/* ---------- AP-Bilanz ---------- */
HB.apBreakdown = h => {
  const sp = HB.speciesOf(h);
  const attrs = HB.ATTRS.reduce((s, a) => s + HB.rangeCost(8, h.attrs[a], 'E'), 0);
  const talents = Object.entries(h.talents).reduce((s, [n, fw]) => {
    const t = HB.TALENTS[n]; return s + (t ? HB.rangeCost(0, fw, t.factor) : 0);
  }, 0);
  const combat = Object.entries(h.combat).reduce((s, [n, v]) => {
    const c = HB.COMBAT_MAP[n]; return s + (c ? HB.rangeCost(6, v, c.factor) : 0);
  }, 0);
  const lep = HB.rangeCost(0, h.lepBought || 0, 'D');
  const adv = h.advantages.reduce((s, x) => s + (+x.ap || 0), 0);
  const dis = h.disadvantages.reduce((s, x) => s + (+x.ap || 0), 0);
  const sf = h.sf.reduce((s, x) => s + (+x.ap || 0), 0);
  const rows = [
    ['Spezies', sp.ap], ['Eigenschaften', attrs], ['Talente', talents], ['Kampftechniken', combat],
    ['Zugekaufte LeP', lep], ['Vorteile', adv], ['Nachteile', -dis], ['Sonderfertigkeiten', sf]
  ];
  const spent = rows.reduce((s, r) => s + r[1], 0);
  return { rows, spent, free: h.apTotal - spent, adv, dis };
};

/* ---------- abgeleitete Werte ---------- */
HB.derived = h => {
  const a = h.attrs, sp = HB.speciesOf(h);
  const lep = sp.le + 2 * a.KO + (h.lepBought || 0);
  const list = [
    { key: 'LeP', name: 'Lebensenergie', value: lep, formula: `${sp.le} (Spezies) + 2 × KO${h.lepBought ? ' + ' + h.lepBought + ' gekauft' : ''}` },
    { key: 'SK', name: 'Seelenkraft', value: sp.sk + HB.round((a.MU + a.KL + a.IN) / 6), formula: `${sp.sk} + (MU+KL+IN)/6` },
    { key: 'ZK', name: 'Zähigkeit', value: sp.zk + HB.round((a.KO + a.KO + a.KK) / 6), formula: `${sp.zk} + (KO+KO+KK)/6` },
    { key: 'AW', name: 'Ausweichen', value: HB.round(a.GE / 2), formula: 'GE / 2' },
    { key: 'INI', name: 'Initiative', value: HB.round((a.MU + a.GE) / 2), formula: '(MU + GE) / 2' },
    { key: 'GS', name: 'Geschwindigkeit', value: sp.gs, formula: 'Spezies' },
    { key: 'SchiP', name: 'Schicksalspunkte', value: 3, formula: 'Grundwert' }
  ];
  /* Im freien Modus ersetzt ein eigener Wert den berechneten */
  return list.map(d => {
    const o = HB.override(h, d.key);
    return o == null ? d : Object.assign({}, d, { computed: d.value, value: o, overridden: true });
  });
};
HB.derivedValue = (h, key) => HB.derived(h).find(d => d.key === key).value;
HB.schipMax = h => HB.derivedValue(h, 'SchiP');
HB.maxLep = h => HB.derivedValue(h, 'LeP');

/* Eigenschaftsbonus: je volle 3 Punkte über 8 */
HB.bonus = v => Math.max(0, Math.floor((v - 8) / 3));

HB.combatValues = (h, name) => {
  const c = HB.COMBAT_MAP[name], ktw = h.combat[name] ?? 6, a = h.attrs;
  if (!c) return null;
  let v;
  if (c.ranged) v = { ktw, at: null, pa: null, fk: ktw + HB.bonus(a.FF) };
  else {
    /* Bei zwei Leiteigenschaften zählt die höhere */
    const lead = Math.max(...c.lead.map(x => a[x]));
    v = { ktw, at: ktw + HB.bonus(a[c.at]), pa: c.noParry ? null : Math.ceil(ktw / 2) + HB.bonus(lead), fk: null };
  }
  /* Freier Modus: eigene AT/PA/FK-Werte, auch eine Parade, wo die Regeln keine vorsehen */
  const o = h.freeMode && h.combatOverrides[name];
  if (o) ['at', 'pa', 'fk'].forEach(k => {
    if (o[k] != null && !(c.ranged && k !== 'fk') && !(!c.ranged && k === 'fk')) { v['calc_' + k] = v[k]; v[k] = o[k]; }
  });
  return v;
};

/* Höchstwerte: Fertigkeit max. höchste Probeneigenschaft + 2, Kampftechnik Leiteigenschaft + 2 */
HB.talentMax = (h, n) => Math.max(...HB.TALENTS[n].probe.map(x => h.attrs[x])) + 2;
HB.combatMax = (h, n) => Math.max(...HB.COMBAT_MAP[n].lead.map(x => h.attrs[x])) + 2;

/* ---------- Proben ---------- */
HB.d20 = () => 1 + Math.floor(Math.random() * 20);

HB.attrCheck = (h, k, mod = 0) => {
  const v = h.attrs[k] + mod, r = HB.d20();
  const ok = r === 1 || (r !== 20 && r <= v);
  const text = r === 1 ? 'Eine 1 – möglicher kritischer Erfolg.'
    : r === 20 ? 'Eine 20 – möglicher Patzer.'
    : ok ? `${r} gegen ${v}: geschafft.` : `${r} gegen ${v}: um ${r - v} verfehlt.`;
  return { title: `${HB.ATTR_NAMES[k]} (${h.attrs[k]}${HB.fmtMod(mod)})`, dice: [r], ok, text };
};

HB.qs = fp => Math.max(1, Math.min(6, Math.ceil(fp / 3)));

HB.talentCheck = (h, n, mod = 0) => {
  const t = HB.TALENTS[n], fw = h.talents[n] || 0;
  const rolls = t.probe.map(() => HB.d20());
  const ones = rolls.filter(r => r === 1).length, twenties = rolls.filter(r => r === 20).length;
  let fp = fw;
  rolls.forEach((r, i) => { fp -= Math.max(0, r - (h.attrs[t.probe[i]] + mod)); });
  let ok, text;
  if (twenties >= 2) { ok = false; text = 'Zwei Zwanziger: Patzer!'; }
  else if (ones >= 2) { ok = true; text = `Zwei Einsen: kritischer Erfolg, QS ${HB.qs(Math.max(fp, 0))}.`; }
  else if (fp >= 0) { ok = true; text = `Gelungen mit QS ${HB.qs(fp)}, ${fp} FP übrig.`; }
  else { ok = false; text = `Misslungen, es fehl${fp === -1 ? 't 1 Punkt' : 'en ' + -fp + ' Punkte'}.`; }
  return { title: `${n} (FW ${fw}${HB.fmtMod(mod)})`, dice: rolls, ok, text };
};

HB.combatCheck = (h, n, kind) => {
  const v = HB.combatValues(h, n)[kind], r = HB.d20();
  if (v == null) return { title: `${n}`, dice: [], ok: false, text: 'Mit dieser Kampftechnik ist das nicht möglich.' };
  const ok = r === 1 || (r !== 20 && r <= v);
  const label = { at: 'Attacke', pa: 'Parade', fk: 'Fernkampf' }[kind];
  const text = r === 1 ? 'Eine 1 – möglicher kritischer Treffer.' : r === 20 ? 'Eine 20 – möglicher Patzer.'
    : ok ? `${r} gegen ${v}: gelungen.` : `${r} gegen ${v}: misslungen.`;
  return { title: `${label} ${n} (${v})`, dice: [r], ok, text };
};

/* Würfelausdruck wie "2W6+4" auswerten */
HB.rollDamage = expr => {
  const m = /^(\d*)\s*[wWdD]\s*(\d+)\s*([+-]\s*\d+)?$/.exec(String(expr).trim());
  if (!m) return null;
  const n = +(m[1] || 1), s = +m[2], add = +(m[3] || '0').replace(/\s/g, '');
  const dice = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * s));
  return { dice, total: dice.reduce((a, b) => a + b, 0) + add };
};

HB.fmtMod = m => (m ? (m > 0 ? ' +' + m : ' –' + -m) : '');
