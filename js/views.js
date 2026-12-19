/* ==========================================================================
   Ansichten: jede Funktion liefert das HTML eines Bereichs für den aktiven Helden.
   Alle Texte aus Heldendaten laufen durch esc().
   ========================================================================== */
window.HB = window.HB || {};

const esc = HB.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = HB.num = n => String(Math.round(n * 100) / 100).replace('.', ',');
const thou = HB.thou = n => (n < 0 ? '–' : '') + Math.abs(n).toLocaleString('de-DE');

HB.VIEWS = [
  ['uebersicht', 'Übersicht', '<path d="M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z"/>'],
  ['held', 'Held', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'],
  ['eigenschaften', 'Eigenschaften', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8v8M8 12h8"/>'],
  ['talente', 'Talente', '<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h6"/>'],
  ['kampf', 'Kampf', '<path d="M5 19l9-9M14 4l6 6-3 1-4-4zM3 21l2-2M15 15l4 4M19 15l-4 4"/>'],
  ['vorteile', 'Vorteile & SF', '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'],
  ['inventar', 'Inventar', '<path d="M6 8h12l-1 13H7z"/><path d="M9 8a3 3 0 0 1 6 0"/>'],
  ['protokoll', 'Protokoll', '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>'],
  ['notizen', 'Notizen', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'],
  ['daten', 'Daten', '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>']
];

/* ---------- Hilfsbausteine ---------- */
const banner = (title, sub) => `<header class="pg-banner"><h1 class="pg-banner__title">${esc(title)}</h1>${sub ? `<p class="pg-banner__sub">${esc(sub)}</p>` : ''}</header>`;

/* Stepper für einen Zahlenwert unter `path` (z.B. "attrs.MU").
   Grenzen kommen aus HB.limits; im freien Modus ist der Wert ein Zahlenfeld.
   `middle` ersetzt die Wertanzeige (z.B. durch einen Würfelknopf). */
const stepper = (h, path, value, { label, factor, middle }) => {
  const [min, max] = HB.limits(h, path.split('.')[0]);
  const up = value < max ? HB.stepCost(value + 1, factor) : null;
  const shown = h.freeMode
    ? `<input type="number" inputmode="numeric" min="${min}" max="${max}" value="${value}" data-path="${esc(path)}" data-fkey="val:${esc(path)}" aria-label="${esc(label)}">`
    : (middle || `<output aria-label="${esc(label)}">${value}</output>`);
  return `<span class="pg-stepper">
    <button type="button" data-act="dec" data-path="${esc(path)}" data-fkey="dec:${esc(path)}" aria-label="${esc(label)} senken" ${value <= min ? 'disabled' : ''}>−</button>
    ${shown}
    <button type="button" data-act="inc" data-path="${esc(path)}" data-fkey="inc:${esc(path)}" aria-label="${esc(label)} steigern${up && !h.freeMode ? ` für ${up} AP` : ''}" ${value >= max ? 'disabled' : ''}>+</button>
  </span>`;
};
const nextCost = (h, value, kind, factor) => {
  const max = HB.limits(h, kind)[1];
  return value < max ? `<span class="pg-stepper__cost">nächste: ${HB.stepCost(value + 1, factor)} AP</span>` : '<span class="pg-stepper__cost">Maximum</span>';
};
/* Warnzeichen nur mit Regelprüfung */
const overMax = (h, value, max) => (!h.freeMode && value > max ? ` <span class="hb-warn" title="Höchstwert ${max}">!</span>` : '');
/* Feld für einen eigenen Wert im freien Modus; leer = berechneter Wert */
const ownField = (attrs, calc, label) => `<input class="pg-input hb-own" type="number" inputmode="numeric" ${attrs} placeholder="${calc}" aria-label="${esc(label)}: eigener Wert, leer = ${calc}">`;

const statTiles = h => `<div class="pg-stats hb-4">${HB.ATTRS.map(k =>
  `<button class="pg-stat" data-act="roll-attr" data-k="${k}" data-fkey="roll:${k}" aria-label="${HB.ATTR_NAMES[k]} ${h.attrs[k]}, Probe würfeln"><span class="pg-stat__label">${k}</span><span class="pg-stat__value">${h.attrs[k]}</span><small>${HB.ATTR_NAMES[k]}</small></button>`).join('')}</div>`;

const modSelect = id => `<label class="pg-field" style="flex:0 1 180px">
  <span class="pg-field__label">Modifikator</span>
  <select class="pg-select" id="${id}" data-fkey="${id}">
    ${[3, 2, 1, 0, -1, -2, -3, -4, -5].map(m => `<option value="${m}" ${m === HB.ui.mod ? 'selected' : ''}>${m > 0 ? '+' + m + ' leichter' : m < 0 ? '–' + -m + ' schwerer' : '±0'}</option>`).join('')}
  </select>
</label>`;

const logList = (h, n) => h.log.length
  ? h.log.slice(0, n).map(r => `<li><span>${esc(r.t)}</span><span class="${r.ok ? 'ok' : 'no'}">${r.ok ? 'gelungen' : 'misslungen'}</span></li>`).join('')
  : '<li><span class="hb-empty">Noch nichts gewürfelt.</span></li>';

const subtitle = h => [h.epithet && `„${h.epithet}“`, h.species === HB.CUSTOM_SPECIES ? h.customSpecies.name : h.species, h.culture, h.profession].filter(Boolean).join(' · ');

/* ---------- Seitenleiste ---------- */
HB.renderSide = (h, view) => {
  const sel = document.getElementById('hero-select');
  sel.innerHTML = HB.state.heroes.map(x => `<option value="${esc(x.id)}" ${x.id === h.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  document.getElementById('hero-card').innerHTML =
    `<span class="pg-seal">${esc((h.name.trim()[0] || '?').toUpperCase())}</span><div><span class="pg-sidebar__name">${esc(h.name.split(',')[0])}</span><span class="pg-sidebar__meta">${esc([h.species === HB.CUSTOM_SPECIES ? h.customSpecies.name : h.species, h.profession].filter(Boolean).join(' · '))}</span>${h.freeMode ? '<span class="pg-badge hb-free">Freier Modus</span>' : ''}</div>`;
  document.getElementById('nav').innerHTML = HB.VIEWS.map(([id, label, icon]) =>
    `<a class="pg-nav__item" href="#${id}" ${id === view ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}${id === 'protokoll' && h.log.length ? `<span class="pg-nav__count">${h.log.length}</span>` : ''}</a>`).join('');
  const ap = HB.apBreakdown(h);
  document.getElementById('ap-box').innerHTML =
    `<div><small>AP</small><b>${thou(h.apTotal)}</b></div><div><small>AUSGEG.</small><b>${thou(ap.spent)}</b></div><div><small>FREI</small><b class="${h.freeMode ? 'off' : ap.free < 0 ? 'neg' : ''}">${thou(ap.free)}</b></div>`;
};

/* ---------- Übersicht ---------- */
HB.view_uebersicht = h => {
  const max = HB.maxLep(h), cur = h.lepCurrent ?? max;
  const ap = HB.apBreakdown(h);
  const maxBar = Math.max(1, ...ap.rows.map(r => Math.abs(r[1])));
  const main = h.weapons[0];
  const mv = main && HB.combatValues(h, main.technique);
  const d = HB.derived(h);
  return `${banner(h.name, subtitle(h))}
  <div class="pg-grid">
    <div class="pg-panel pg-span-8"><h3 class="pg-h3">Eigenschaften</h3>${statTiles(h)}</div>
    <div class="pg-panel pg-span-4">
      <h3 class="pg-h3">Lebensenergie</h3>
      <div class="hb-big"><b>${cur}</b><span class="pg-small">von ${max} LeP</span></div>
      <div class="pg-meter" role="meter" aria-label="Lebensenergie" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${cur}"><i class="pg-meter__fill" style="width:${Math.min(100, 100 * cur / max)}%"></i></div>
      <div class="hb-row">
        ${[-5, -1, 1].map(n => `<button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="lep" data-n="${n}" data-fkey="lep${n}">${n > 0 ? '+' + n : '−' + -n}</button>`).join('')}
        <button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="lep" data-n="full" data-fkey="lepfull">Voll</button>
      </div>
    </div>
    <div class="pg-panel pg-span-4">
      <h3 class="pg-h3">Schicksalspunkte</h3>
      <div class="hb-sp"><span class="pg-seal pg-seal--lg">${h.schip}</span>
        <div><button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="schip-use" data-fkey="schip-use" ${h.schip ? '' : 'disabled'}>Einsetzen</button>
        <button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="schip-reset" data-fkey="schip-reset">Auffrischen</button></div></div>
    </div>
    <div class="pg-panel pg-span-4">
      <h3 class="pg-h3">${main ? esc(main.name) : 'Kampfwerte'}</h3>
      <div class="pg-stats hb-4">
        ${mv ? (mv.fk != null ? `<div class="pg-stat"><span class="pg-stat__label">FK</span><span class="pg-stat__value">${mv.fk}</span></div>`
          : `<div class="pg-stat"><span class="pg-stat__label">AT</span><span class="pg-stat__value">${mv.at + main.atMod}</span></div><div class="pg-stat"><span class="pg-stat__label">PA</span><span class="pg-stat__value">${mv.pa == null ? '–' : mv.pa + main.paMod}</span></div>`) : ''}
        <div class="pg-stat"><span class="pg-stat__label">AW</span><span class="pg-stat__value">${d[3].value}</span></div>
        <div class="pg-stat"><span class="pg-stat__label">INI</span><span class="pg-stat__value">${d[4].value}</span></div>
      </div>
      ${main ? `<p class="pg-small" style="margin:var(--space-2) 0 0">TP ${esc(main.tp)} · <a href="#kampf" class="pg-link">alle Waffen</a></p>` : '<p class="pg-small"><a href="#kampf" class="pg-link">Waffe anlegen</a></p>'}
    </div>
    <div class="pg-panel pg-span-4">
      <h3 class="pg-h3">Letzte Würfe</h3>
      <ul class="hb-log">${logList(h, 4)}</ul>
      <a href="#protokoll" class="pg-link pg-small">Ganzes Protokoll</a>
    </div>
    <div class="pg-panel pg-span-6">
      <h3 class="pg-h3">AP-Bilanz</h3>
      <div class="pg-bars">${ap.rows.filter(r => r[1]).map(([n, v]) => `<div class="pg-bar"><span>${n}</span><span><i class="pg-bar__fill${v < 0 ? ' pg-bar__fill--neg' : ''}" style="width:${100 * Math.abs(v) / maxBar}%"></i></span><span>${thou(v)}</span></div>`).join('')}</div>
      <p style="margin:var(--space-3) 0 0"><strong>${thou(ap.free)} AP frei</strong> <span class="hb-muted">von ${thou(h.apTotal)}</span>${ap.free < 0 && !h.freeMode ? ' <span class="hb-warn">– zu viel ausgegeben</span>' : ''}${h.freeMode ? ' <span class="hb-muted">– nur zur Info, freier Modus</span>' : ''}</p>
    </div>
    <div class="pg-panel pg-span-6">
      <h3 class="pg-h3">Vorteile, Nachteile, Sonderfertigkeiten</h3>
      <div class="hb-tags">
        ${h.advantages.map(x => `<span class="pg-badge">${esc(x.name)}</span>`).join('')}
        ${h.disadvantages.map(x => `<span class="pg-badge pg-badge--danger">${esc(x.name)}</span>`).join('')}
        ${h.sf.map(x => `<span class="pg-badge pg-badge--accent">${esc(x.name)}</span>`).join('')}
        ${!h.advantages.length && !h.disadvantages.length && !h.sf.length ? '<span class="hb-empty">Noch nichts eingetragen.</span>' : ''}
      </div>
    </div>
  </div>`;
};

/* ---------- Eigene Spezies ---------- */
const customSpecies = h => {
  const cs = h.customSpecies;
  const f = (k, label, type = 'number', title = '') => `<label class="pg-field" ${title ? `title="${title}"` : ''}><span class="pg-field__label">${label}</span>
    <input class="pg-input" ${type === 'number' ? 'type="number" inputmode="numeric"' : 'autocomplete="off"'} data-cs="${k}" data-fkey="cs:${k}" value="${esc(cs[k])}"></label>`;
  return `<div class="pg-panel" style="margin:0 0 var(--space-4)">
    <h3 class="pg-panel__title">Eigene Spezies</h3>
    ${f('name', 'Name', 'text')}
    <div class="hb-cs">${f('ap', 'AP', 'number', 'AP-Kosten der Spezies')}${f('le', 'LE', 'number', 'Lebensenergie-Grundwert')}${f('sk', 'SK', 'number', 'Seelenkraft-Grundwert')}${f('zk', 'ZK', 'number', 'Zähigkeit-Grundwert')}${f('gs', 'GS', 'number', 'Geschwindigkeit')}</div>
    <p class="pg-small" style="margin:0">Grundwerte: LE, SK und ZK fließen in die abgeleiteten Werte ein, GS wird direkt übernommen.</p>
  </div>`;
};

/* ---------- Held (Stammdaten) ---------- */
HB.view_held = h => {
  const field = (key, label, extra = '') => `<label class="pg-field"><span class="pg-field__label">${label}</span><input class="pg-input" id="f-${key}" data-field="${key}" value="${esc(h[key])}" ${extra}></label>`;
  return `${banner('Held', 'Stammdaten und Abenteuerpunkte')}
  <div class="pg-grid">
    <div class="pg-span-6">
      ${field('name', 'Name', 'maxlength="80" autocomplete="off"')}
      ${field('epithet', 'Beiname', 'autocomplete="off"')}
      <label class="pg-field"><span class="pg-field__label">Spezies</span>
        <select class="pg-select" id="f-species" data-field="species">${Object.entries(HB.SPECIES).map(([n, s]) => `<option value="${n}" ${n === h.species ? 'selected' : ''}>${n} (${s.ap} AP)</option>`).join('')}
          ${h.freeMode || h.species === HB.CUSTOM_SPECIES ? `<option value="${HB.CUSTOM_SPECIES}" ${h.species === HB.CUSTOM_SPECIES ? 'selected' : ''}>Eigene Spezies …</option>` : ''}</select>
        <span class="pg-field__hint">${h.species === HB.CUSTOM_SPECIES ? 'Werte der eigenen Spezies unten festlegen.' : `Eigenschaftsänderungen: ${esc(HB.SPECIES[h.species].mods)}. Sie verschieben nur die Höchstwerte bei der Erschaffung; die AP-Kosten werden automatisch abgezogen.`}</span></label>
      ${h.species === HB.CUSTOM_SPECIES ? customSpecies(h) : ''}
      ${field('culture', 'Kultur', 'autocomplete="off"')}
      ${field('profession', 'Profession', 'autocomplete="off"')}
    </div>
    <div class="pg-span-6">
      <label class="pg-field"><span class="pg-field__label">Abenteuerpunkte gesamt</span>
        <input class="pg-input" id="f-apTotal" data-field="apTotal" type="number" min="0" step="1" inputmode="numeric" value="${h.apTotal}"></label>
      <p class="pg-small" style="margin-top:0">Startwert nach Erfahrungsgrad:</p>
      <div class="hb-tags">${HB.EXPERIENCE.map(([n, ap]) => `<button class="pg-badge" style="cursor:pointer" data-act="set-ap" data-ap="${ap}">${n} · ${thou(ap)}</button>`).join('')}</div>
      <aside class="pg-box">
        <h3 class="pg-box__title">Konvertierung von DSA4</h3>
        <p>Teile die bisher erspielten DSA4-Abenteuerpunkte durch 10 und trage das Ergebnis als Gesamt-AP ein.</p>
        <div class="hb-row">
          <input class="pg-input" id="conv-ap" type="number" min="0" inputmode="numeric" placeholder="DSA4-AP, z.B. 12345" style="flex:1 1 160px">
          <button class="pg-btn pg-btn--secondary" data-act="convert">Übernehmen</button>
        </div>
      </aside>
      <section class="pg-panel hb-group">
        <h3 class="pg-panel__title">Freier Modus</h3>
        <label class="pg-check"><input type="checkbox" id="f-freeMode" data-fkey="f-freeMode" ${h.freeMode ? 'checked' : ''}> Regelprüfung aus, freie Bearbeitung</label>
        <p class="pg-small" style="margin:var(--space-2) 0 0">Für Hausregeln und Sonderfälle: Alle Werte lassen sich direkt eintippen, ohne Mindest- und Höchstwerte. Warnungen zu Höchstwerten und AP-Grenzen entfallen. Abgeleitete Werte, AT, PA und FK lassen sich mit eigenen Werten überschreiben, und eine eigene Spezies ist wählbar. Die AP-Bilanz läuft nur noch zur Information mit. Ausschalten stellt die Regelprüfung wieder her; eingetragene Werte bleiben erhalten.</p>
      </section>
      <div class="hb-row">
        <button class="pg-btn pg-btn--ghost" data-act="hero-dup">Held duplizieren</button>
        <button class="pg-btn pg-btn--ghost" data-act="hero-del" style="color:var(--danger-600)">Held löschen</button>
      </div>
    </div>
  </div>`;
};

/* ---------- Eigenschaften ---------- */
HB.view_eigenschaften = h => {
  const sum = HB.ATTRS.reduce((s, a) => s + h.attrs[a], 0);
  return `${banner('Eigenschaften', h.freeMode ? 'Freier Modus: Werte direkt eintragen, ohne Grenzen' : 'Steigern mit + und −, auf die Zahl tippen zum Würfeln')}
  <div class="hb-attrs">${HB.ATTRS.map(k => `<div class="hb-attr">
      <span class="pg-stat__label">${k}</span>
      ${stepper(h, 'attrs.' + k, h.attrs[k], { label: HB.ATTR_NAMES[k], factor: 'E',
        middle: `<button class="pg-stat__value" data-act="roll-attr" data-k="${k}" data-fkey="roll:${k}" aria-label="${HB.ATTR_NAMES[k]} ${h.attrs[k]} würfeln">${h.attrs[k]}</button>` })}
      <small class="hb-muted">${HB.ATTR_NAMES[k]}</small>
      ${h.freeMode ? `<button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="roll-attr" data-k="${k}" data-fkey="roll:${k}">Würfeln</button>` : nextCost(h, h.attrs[k], 'attrs', 'E')}
    </div>`).join('')}</div>
  <p class="pg-small">Summe der Eigenschaftspunkte: <strong>${sum}</strong>. Bis 14 kostet jeder Punkt 15 AP, danach je Stufe 15 AP mehr.</p>
  <div class="pg-grid" style="margin-top:var(--space-4)">
    <div class="pg-span-8">
      <h3 class="pg-table-title">Abgeleitete Werte</h3>
      <div class="pg-table-wrap"><table class="pg-table">
        <thead><tr><th>Wert</th><th>Wert</th>${h.freeMode ? '<th>Eigener Wert</th>' : ''}<th class="hb-hide-sm">Berechnung</th></tr></thead>
        <tbody>${HB.derived(h).map(d => `<tr><td class="pg-table__text">${d.name}</td><td data-calc="dv:${d.key}">${d.value}${d.overridden ? '<sup title="eigener Wert">*</sup>' : ''}</td>
          ${h.freeMode ? `<td class="hb-num">${ownField(`data-ovr="${d.key}" data-fkey="ovr:${d.key}" value="${h.overrides[d.key] ?? ''}"`, d.computed ?? d.value, d.name)}</td>` : ''}
          <td class="pg-table__text pg-small hb-hide-sm">${esc(d.formula)}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
    <div class="pg-span-4">
      <h3 class="pg-table-title">Lebenspunkte zukaufen</h3>
      ${stepper(h, 'lepBought', h.lepBought, { label: 'Zugekaufte LeP', factor: 'D' })}
      ${nextCost(h, h.lepBought, 'lepBought', 'D')}
      <aside class="pg-box">
        <h3 class="pg-box__title">Aus alt mach neu</h3>
        <p>Seelenkraft und Zähigkeit ersetzen die alte Magieresistenz. Abweichende Werte sind normal.</p>
      </aside>
    </div>
  </div>`;
};

/* ---------- Talente ---------- */
HB.view_talente = h => {
  const q = HB.ui.talentQuery.trim().toLowerCase();
  const only = HB.ui.onlyLearned;
  const groups = HB.TALENT_GROUPS.map(([g, list]) => {
    const rows = list.filter(([n]) => (!q || n.toLowerCase().includes(q)) && (!only || (h.talents[n] || 0) > 0));
    if (!rows.length) return '';
    return `<div class="hb-group"><h3 class="pg-table-title">${g}</h3><div class="pg-table-wrap"><table class="pg-table">
      <thead><tr><th>Talent</th><th class="hb-hide-sm">Probe</th><th class="hb-hide-sm">StF</th><th class="hb-hide-sm" title="Belastung wirkt sich aus">BE</th><th>FW</th><th></th></tr></thead>
      <tbody>${rows.map(([n, p, f, be]) => {
        const fw = h.talents[n] || 0, max = HB.talentMax(h, n);
        return `<tr><td class="pg-table__text">${esc(n)}${overMax(h, fw, max)}</td>
          <td class="hb-hide-sm">${p.join('/')}</td><td class="hb-hide-sm">${f}</td><td class="hb-hide-sm">${be}</td>
          <td>${stepper(h, 'talents.' + n, fw, { label: n, factor: f })}${nextCost(h, fw, 'talents', f)}</td>
          <td><button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="roll-tal" data-n="${esc(n)}" data-fkey="rt:${esc(n)}">Probe</button></td></tr>`;
      }).join('')}</tbody></table></div></div>`;
  }).join('');
  const total = Object.values(h.talents).filter(v => v > 0).length;
  return `${banner('Talente', 'Drei W20 gegen drei Eigenschaften, Überschuss zahlt der Fertigkeitswert')}
  <div class="hb-row" style="margin:0">
    <label class="pg-field" style="flex:1 1 220px"><span class="pg-field__label">Talent suchen</span>
      <input class="pg-input" id="tal-q" type="search" data-fkey="tal-q" value="${esc(HB.ui.talentQuery)}" placeholder="z.B. Zechen" autocomplete="off"></label>
    ${modSelect('tal-mod')}
    <label class="pg-check" style="margin-top:22px"><input type="checkbox" id="tal-only" data-fkey="tal-only" ${only ? 'checked' : ''}> Nur gelernte (${total})</label>
  </div>
  <p class="pg-small" style="margin:var(--space-2) 0 0">Ein <span class="hb-warn">!</span> markiert Werte über dem Höchstwert (höchste Probeneigenschaft + 2). BE: ob Belastung die Probe erschwert (evtl = je nach Situation).</p>
  ${groups || '<p class="hb-empty">Kein Talent gefunden.</p>'}`;
};

/* ---------- Kampf ---------- */
HB.view_kampf = h => {
  const roll = (n, k, v, label) => `<button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="roll-cb" data-n="${n}" data-k="${k}" aria-label="${label} ${n} würfeln">${v}</button>`;
  const row = ([n, lead, f, ranged]) => {
    const c = HB.COMBAT_MAP[n], v = HB.combatValues(h, n), max = HB.combatMax(h, n);
    const o = h.combatOverrides[n] || {};
    /* Im freien Modus unter jedem Wert ein Feld für einen eigenen Wert */
    const own = k => (h.freeMode ? `<div style="margin-top:4px">${ownField(`data-covr="${n}" data-k="${k}" data-fkey="covr:${n}:${k}" value="${o[k] ?? ''}"`, v['calc_' + k] ?? v[k] ?? '–', `${k.toUpperCase()} ${n}`)}</div>` : '');
    const cell = (k, label) => (v[k] == null ? '<span title="keine Parade möglich">–</span>' : roll(n, k, v[k], label));
    return `<tr><td class="pg-table__text">${n}${c.ext ? '<sup title="aus einem Erweiterungsband">*</sup>' : ''}${overMax(h, v.ktw, max)}</td>
      ${ranged ? '' : `<td class="hb-hide-sm">${lead.join('/')}</td>`}<td class="hb-hide-sm">${f}</td>
      <td>${stepper(h, 'combat.' + n, v.ktw, { label: n, factor: f })}${nextCost(h, v.ktw, 'combat', f)}</td>
      ${ranged ? `<td>${cell('fk', 'Fernkampf')}${own('fk')}</td>`
        : `<td>${cell('at', 'Attacke')}${own('at')}</td><td>${cell('pa', 'Parade')}${own('pa')}</td>`}</tr>`;
  };
  const melee = HB.COMBAT.filter(c => !c[3]).map(row).join('');
  const ranged = HB.COMBAT.filter(c => c[3]).map(row).join('');
  const weapons = h.weapons.map(w => {
    const v = HB.combatValues(h, w.technique);
    const at = v.fk != null ? v.fk + w.atMod : v.at + w.atMod;
    const pa = v.pa == null ? '–' : v.pa + w.paMod;
    const inp = (k, val, extra = '') => `<input class="pg-input" data-list="weapons" data-id="${esc(w.id)}" data-key="${k}" data-fkey="w:${esc(w.id)}:${k}" value="${esc(val)}" ${extra}>`;
    return `<tr>
      <td class="pg-table__text" style="min-width:160px">${inp('name', w.name, 'aria-label="Waffenname"')}</td>
      <td style="min-width:150px"><select class="pg-select" data-list="weapons" data-id="${esc(w.id)}" data-key="technique" aria-label="Kampftechnik">${HB.COMBAT.map(([n]) => `<option ${n === w.technique ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
      <td style="min-width:90px">${inp('tp', w.tp, 'aria-label="Trefferpunkte"')}</td>
      <td style="min-width:64px">${inp('atMod', w.atMod, 'type="number" aria-label="AT-Modifikator"')}</td>
      <td style="min-width:64px">${inp('paMod', w.paMod, 'type="number" aria-label="PA-Modifikator"')}</td>
      <td data-calc="wat:${esc(w.id)}">${at}</td><td data-calc="wpa:${esc(w.id)}">${pa}</td>
      <td style="white-space:nowrap">
        <button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="roll-w" data-id="${esc(w.id)}" data-k="at">${v.fk != null ? 'FK' : 'AT'}</button>
        ${v.pa != null ? `<button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="roll-w" data-id="${esc(w.id)}" data-k="pa">PA</button>` : ''}
        <button class="pg-btn pg-btn--primary pg-btn--sm" data-act="roll-w" data-id="${esc(w.id)}" data-k="tp">TP</button>
        <button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="del-item" data-list="weapons" data-id="${esc(w.id)}" aria-label="Waffe entfernen">×</button>
      </td></tr>`;
  }).join('');
  return `${banner('Kampf', 'Kampftechniken steigern, Waffen pflegen, Attacke und Parade würfeln')}
  <h3 class="pg-table-title">Waffen</h3>
  <div class="pg-table-wrap"><table class="pg-table">
    <thead><tr><th>Waffe</th><th>Technik</th><th>TP</th><th>AT-Mod</th><th>PA-Mod</th><th>AT/FK</th><th>PA</th><th></th></tr></thead>
    <tbody>${weapons || '<tr><td colspan="8" class="pg-table__text hb-empty">Noch keine Waffe.</td></tr>'}</tbody>
  </table></div>
  <div class="hb-row"><button class="pg-btn pg-btn--secondary" data-act="add-item" data-list="weapons">Waffe hinzufügen</button></div>
  <div class="pg-grid hb-group">
    <div>
      <h3 class="pg-table-title">Nahkampftechniken</h3>
      <div class="pg-table-wrap"><table class="pg-table">
        <thead><tr><th>Kampftechnik</th><th class="hb-hide-sm">Leiteig.</th><th class="hb-hide-sm">StF</th><th>KtW</th><th>AT</th><th>PA</th></tr></thead>
        <tbody>${melee}</tbody>
      </table></div>
    </div>
    <div>
      <h3 class="pg-table-title">Fernkampftechniken</h3>
      <div class="pg-table-wrap"><table class="pg-table">
        <thead><tr><th>Kampftechnik</th><th class="hb-hide-sm">StF</th><th>KtW</th><th>FK</th></tr></thead>
        <tbody>${ranged}</tbody>
      </table></div>
    </div>
  </div>
  <p class="pg-small">AT = KtW + 1 je 3 volle Punkte MU über 8 (bei Peitschen FF). PA = KtW/2 aufgerundet + 1 je 3 volle Punkte der Leiteigenschaft über 8, bei zwei Leiteigenschaften zählt die höhere. FK = KtW + 1 je 3 volle Punkte FF über 8. Mit Ketten- und Peitschenwaffen ist keine Parade möglich. * aus einem Erweiterungsband. Auf einen Wert tippen zum Würfeln.</p>`;
};

/* ---------- Vorteile, Nachteile, SF ---------- */
/* ---------- Auswahllisten aus dem Regel-Wiki ---------- */
/* Katalogeintrag: [Name, Kategorie, AP (null = variabel), Voraussetzungen, Hinweis] */
HB.catalogFind = (list, name) => {
  const n = String(name || '').trim().toLowerCase();
  return n ? (HB.CATALOG?.[list] || []).find(r => r[0].toLowerCase() === n) : undefined;
};
const picker = (list, label) => (HB.CATALOG?.[list] ? `<div class="hb-pick">
    <label class="hb-sr" for="pick-${list}">${label} aus der Liste wählen</label>
    <input class="pg-input" id="pick-${list}" list="dl-${list}" data-pick="${list}" data-fkey="pick-${list}" placeholder="${label} suchen – ${HB.CATALOG[list].length} Einträge …" autocomplete="off">
    <button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="pick-add" data-list="${list}">Übernehmen</button>
    <datalist id="dl-${list}">${HB.CATALOG[list].map(r => `<option value="${esc(r[0])}">${esc(r[1])} · ${r[2] == null ? 'AP variabel' : r[2] + ' AP'}</option>`).join('')}</datalist>
  </div>` : '');
/* Infozeile unter einem Eintrag, wenn er in der Liste steht */
const catalogInfo = (list, x) => {
  const r = HB.catalogFind(list, x.name);
  if (!r) return '';
  const diff = r[2] != null && +x.ap !== r[2] ? ` · <span class="hb-warn">laut Liste ${r[2]} AP</span>` : '';
  return `<span class="hb-req" data-calc="req:${esc(x.id)}">${esc(r[1])}${r[3] ? ` · Voraussetzung: ${esc(r[3])}` : ''}${r[4] ? ` · ${esc(r[4])}` : ''}${diff}</span>`;
};

HB.view_vorteile = h => {
  const ap = HB.apBreakdown(h);
  const block = (list, title, hint, limitRule, span = 6) => {
    const limit = h.freeMode ? 0 : limitRule;
    const sum = h[list].reduce((s, x) => s + (+x.ap || 0), 0);
    return `<div class="pg-span-${span}">
      <h3 class="pg-table-title">${title}</h3>
      ${picker(list, title)}
      <div class="pg-table-wrap"><table class="pg-table">
        <thead><tr><th>Name</th><th>AP</th><th></th></tr></thead>
        <tbody>${h[list].map(x => `<tr>
          <td class="pg-table__text"><input class="pg-input" data-list="${list}" data-id="${esc(x.id)}" data-key="name" data-fkey="${list}:${esc(x.id)}:name" value="${esc(x.name)}" aria-label="Name">${catalogInfo(list, x)}</td>
          <td class="hb-num"><input class="pg-input" type="number" min="0" data-list="${list}" data-id="${esc(x.id)}" data-key="ap" data-fkey="${list}:${esc(x.id)}:ap" value="${x.ap}" aria-label="AP"></td>
          <td><button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="del-item" data-list="${list}" data-id="${esc(x.id)}" aria-label="Entfernen">×</button></td></tr>`).join('') || `<tr><td colspan="3" class="pg-table__text hb-empty">Keine.</td></tr>`}</tbody>
        <tfoot><tr><td class="pg-table__text"><strong>Summe</strong></td><td data-calc="sum:${list}" class="${limit && sum > limit ? 'hb-warn' : ''}">${sum}</td><td></td></tr></tfoot>
      </table></div>
      <div class="hb-row"><button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="add-item" data-list="${list}">Eigenen Eintrag hinzufügen</button></div>
      <p class="pg-small" data-calc="hint:${list}">${hint}${limit && sum > limit ? ` <span class="hb-warn">Über der Grenze von ${limit} AP.</span>` : ''}</p>
    </div>`;
  };
  return `${banner('Vorteile & Sonderfertigkeiten', 'AP-Kosten werden in die Bilanz eingerechnet')}
  <div class="pg-grid">
    ${block('advantages', 'Vorteile', 'Höchstens 80 AP in Vorteile.', 80)}
    ${block('disadvantages', 'Nachteile', 'AP als positive Zahl eintragen – sie werden gutgeschrieben. Höchstens 80 AP.', 80)}
    ${block('sf', 'Sonderfertigkeiten', 'Liste: profane, magische und karmale SF aus dem DSA Regel-Wiki; die Kategorie steht in den Vorschlägen. Voraussetzungen werden angezeigt, aber nicht geprüft.', 0, 12)}
  </div>
  <p class="pg-small" data-calc="free">Aktuell ${thou(ap.free)} AP frei.</p>`;
};

/* ---------- Inventar ---------- */
HB.view_inventar = h => {
  const total = h.inventory.reduce((s, x) => s + x.weight * x.count, 0);
  const inp = (x, k, extra) => `<input class="pg-input" data-list="inventory" data-id="${esc(x.id)}" data-key="${k}" data-fkey="i:${esc(x.id)}:${k}" value="${esc(x[k])}" ${extra}>`;
  return `${banner('Inventar', 'Ausrüstung, Proviant und Traglast')}
  <div class="pg-table-wrap"><table class="pg-table">
    <thead><tr><th>Gegenstand</th><th>Art</th><th>Anzahl</th><th>Gewicht (Stein)</th><th>Summe</th><th></th></tr></thead>
    <tbody>${h.inventory.map(x => `<tr>
      <td class="pg-table__text" style="min-width:160px">${inp(x, 'name', 'aria-label="Gegenstand"')}</td>
      <td class="pg-table__text" style="min-width:120px">${inp(x, 'kind', 'aria-label="Art"')}</td>
      <td class="hb-num">${inp(x, 'count', 'type="number" min="1" aria-label="Anzahl"')}</td>
      <td class="hb-num">${inp(x, 'weight', 'type="number" min="0" step="0.05" aria-label="Gewicht"')}</td>
      <td data-calc="isum:${esc(x.id)}">${num(x.weight * x.count)}</td>
      <td><button class="pg-btn pg-btn--ghost pg-btn--sm" data-act="del-item" data-list="inventory" data-id="${esc(x.id)}" aria-label="Entfernen">×</button></td></tr>`).join('') || '<tr><td colspan="6" class="pg-table__text hb-empty">Leer.</td></tr>'}</tbody>
    <tfoot><tr><td class="pg-table__text"><strong>Traglast</strong></td><td></td><td></td><td></td><td data-calc="itotal"><strong>${num(total)} Stein</strong></td><td></td></tr></tfoot>
  </table></div>
  <div class="hb-row"><button class="pg-btn pg-btn--secondary" data-act="add-item" data-list="inventory">Gegenstand hinzufügen</button></div>`;
};

/* ---------- Protokoll ---------- */
HB.view_protokoll = h => `${banner('Würfelprotokoll', 'Die letzten 100 Proben dieses Helden')}
  ${h.log.length ? `<div class="pg-table-wrap"><table class="pg-table">
    <thead><tr><th>Probe</th><th>Würfe</th><th>Ergebnis</th><th>Zeit</th></tr></thead>
    <tbody>${h.log.map(r => `<tr><td class="pg-table__text">${esc(r.t)}</td><td>${esc(r.d.join(' · '))}</td><td class="pg-table__text"><span class="${r.ok ? 'ok' : 'no'}">${r.ok ? 'gelungen' : 'misslungen'}</span> – ${esc(r.x)}</td><td>${esc(r.at)}</td></tr>`).join('')}</tbody>
  </table></div>
  <div class="hb-row"><button class="pg-btn pg-btn--ghost" data-act="log-clear">Protokoll leeren</button></div>` : '<p class="hb-empty">Noch keine Probe gewürfelt.</p>'}`;

/* ---------- Notizen ---------- */
HB.view_notizen = h => `${banner('Notizen', 'Was der Held nicht vergessen sollte')}
  <label class="pg-field" style="max-width:820px"><span class="pg-field__label">Notizen</span>
    <textarea class="pg-textarea" id="notes" data-field="notes" placeholder="Schulden beim Wirt, Namen, Hinweise …">${esc(h.notes)}</textarea>
    <span class="pg-field__hint">Wird automatisch gespeichert.</span></label>`;

/* ---------- Daten: Import / Export ---------- */
HB.view_daten = h => `${banner('Daten', 'Helden sichern, übertragen und wiederherstellen')}
  <div class="pg-grid">
    <div class="pg-panel pg-span-6">
      <h3 class="pg-h3">Exportieren</h3>
      <p>Speichert Helden als JSON-Datei. Damit kannst du sie sichern oder auf ein anderes Gerät mitnehmen.</p>
      <div class="hb-row">
        <button class="pg-btn pg-btn--primary" data-act="export-one">${esc(h.name.split(',')[0])} exportieren</button>
        <button class="pg-btn pg-btn--secondary" data-act="export-all">Alle Helden (${HB.state.heroes.length}) exportieren</button>
      </div>
      <div id="export-fallback" hidden>
        <p class="pg-small">Kommt kein Download an? Dann den Text kopieren und als .json-Datei speichern:</p>
        <textarea class="pg-textarea" id="export-text" rows="8" readonly></textarea>
        <div class="hb-row"><button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="copy-export">Kopieren</button></div>
      </div>
    </div>
    <div class="pg-panel pg-span-6">
      <h3 class="pg-h3">Importieren</h3>
      <p>Importierte Helden werden immer zusätzlich angelegt, nichts wird überschrieben.</p>
      <label class="pg-field"><span class="pg-field__label">Datei wählen</span>
        <input class="pg-input" type="file" id="import-file" accept=".json,application/json"></label>
      <details>
        <summary class="pg-small" style="cursor:pointer">Oder JSON einfügen</summary>
        <textarea class="pg-textarea" id="import-text" rows="6" placeholder='{"format":"heldenbogen", …}'></textarea>
        <div class="hb-row"><button class="pg-btn pg-btn--secondary pg-btn--sm" data-act="import-text">Importieren</button></div>
      </details>
    </div>
    <div class="pg-span-6">
      <h3 class="pg-table-title">Kostentabelle (AP je Schritt)</h3>
      <div class="pg-table-wrap"><table class="pg-table">
        <thead><tr><th>Wert</th><th>A</th><th>B</th><th>C</th><th>D</th><th>Eig.</th></tr></thead>
        <tbody>${[[1, 12, 'bis 12'], [13], [14], [15], [16], [17], [18]].map(([v, , lbl]) => `<tr><td class="pg-table__text">${lbl || v}</td>${['A', 'B', 'C', 'D'].map(f => `<td>${HB.stepCost(v === 1 ? 12 : v, f)}</td>`).join('')}<td>${v === 1 ? '15' : HB.stepCost(v, 'E')}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="pg-small">Eigenschaften kosten bis 14 je 15 AP. Talente starten bei 0, Kampftechniken bei 6.</p>
    </div>
    <div class="pg-panel pg-span-6">
      <h3 class="pg-h3">Speicher</h3>
      <p>Alle Helden liegen nur in diesem Browser (localStorage). Wer Browserdaten löscht, verliert sie – exportiere regelmäßig.</p>
      <div class="hb-row"><button class="pg-btn pg-btn--ghost" data-act="add-sample">Beispielhelden Gralkrim hinzufügen</button></div>
    </div>
  </div>`;
