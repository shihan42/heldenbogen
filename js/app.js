/* ==========================================================================
   App: Navigation, Rendern, Ereignisse
   ========================================================================== */
(() => {
const $ = id => document.getElementById(id);
HB.ui = { talentQuery: '', onlyLearned: false, mod: 0 };

/* ---------- Routing über den Hash (#talente usw.) ---------- */
const currentView = () => {
  const v = location.hash.slice(1);
  return HB.VIEWS.some(x => x[0] === v) ? v : 'uebersicht';
};

/* ---------- Rendern mit Fokus-Erhalt ---------- */
const render = () => {
  const h = HB.hero(), view = currentView();
  const a = document.activeElement;
  const fkey = a && a.dataset ? a.dataset.fkey : null;
  const sel = a && typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null;
  HB.renderSide(h, view);
  $('main').innerHTML = `<section class="hb-view">${HB['view_' + view](h)}</section>`;
  if (fkey) {
    const el = document.querySelector(`[data-fkey="${CSS.escape(fkey)}"]`);
    if (el && !el.disabled) {
      el.focus({ preventScroll: true });
      if (sel && typeof el.setSelectionRange === 'function') try { el.setSelectionRange(sel[0], sel[1]); } catch (e) {}
    }
  }
  document.title = `${h.name.split(',')[0]} · Heldenbogen`;
};

/* Nur berechnete Zellen aktualisieren (beim Tippen in Tabellen) */
const refreshComputed = () => {
  const h = HB.hero();
  HB.renderSide(h, currentView());
  const tpl = document.createElement('template');
  tpl.innerHTML = HB['view_' + currentView()](h);
  document.querySelectorAll('#main [data-calc]').forEach(el => {
    const t = tpl.content.querySelector(`[data-calc="${CSS.escape(el.dataset.calc)}"]`);
    if (t) { el.className = t.className; el.innerHTML = t.innerHTML; }
  });
};

let saveTimer;
const persist = (delay = 0) => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (!HB.save()) toastMsg('Speichern fehlgeschlagen', 'Der Browser erlaubt keinen lokalen Speicher. Exportiere deine Helden.', false); }, delay);
};
const commit = () => { persist(); render(); };

/* Neu rendern, ohne einen laufenden Klick zu verschlucken: Ist gerade eine
   Maus/ein Finger gedrückt (z.B. Fokuswechsel von einem Feld auf einen Knopf),
   wird erst nach dem Klick gerendert. Bei Tastatur erst nach dem Fokuswechsel. */
let pointerDown = false, renderPending = false;
addEventListener('pointerdown', () => { pointerDown = true; }, true);
addEventListener('pointerup', () => {
  pointerDown = false;
  if (renderPending) { renderPending = false; setTimeout(render, 0); }
}, true);
/* setTimeout: erst nachdem der Fokus (z.B. per Tab) im nächsten Feld angekommen ist */
const renderSoon = () => { if (pointerDown) renderPending = true; else setTimeout(render, 0); };

/* ---------- Werte setzen ---------- */
const getPath = (h, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), h);
const setPath = (h, path, val) => {
  const keys = path.split('.'); const last = keys.pop();
  const obj = keys.reduce((o, k) => o[k], h); obj[last] = val;
};
const setValue = (path, raw) => {
  const h = HB.hero(), [lo, hi] = HB.limits(h, path.split('.')[0]);
  const next = Math.min(hi, Math.max(lo, Math.round(raw)));
  if (path.startsWith('talents.') && next === 0) delete h.talents[path.slice(8)];
  else setPath(h, path, next);
  if (h.lepCurrent != null) h.lepCurrent = Math.min(h.lepCurrent, HB.maxLep(h));
};
const step = (path, d) => {
  const h = HB.hero(), lo = HB.limits(h, path.split('.')[0])[0];
  setValue(path, +(getPath(h, path) ?? lo) + d);
  commit();
};

/* ---------- Würfeln ---------- */
let toastTimer;
const toastMsg = (title, text, ok, dice = []) => {
  const t = $('toast');
  t.className = 'pg-box pg-toast ' + (ok ? 'pg-box--success' : 'pg-box--danger');
  t.innerHTML = `<button class="pg-btn pg-btn--ghost pg-toast__close" data-act="toast-x" aria-label="Schließen">×</button>
    <h3 class="pg-box__title">${HB.esc(title)}</h3>
    ${dice.length ? `<div class="pg-toast__row">${dice.map(d => `<span class="pg-seal ${ok ? 'pg-seal--success' : ''}">${d}</span>`).join('')}</div>` : ''}
    <p style="margin:0">${HB.esc(text)}</p>`;
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
};
const logRoll = r => {
  const h = HB.hero();
  h.log.unshift({ t: r.title, d: r.dice, ok: r.ok, x: r.text, at: new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) });
  h.log = h.log.slice(0, 100);
  toastMsg(r.title, r.text, r.ok, r.dice);
  persist(); render();
};

/* ---------- Dialog statt confirm() ---------- */
const ask = (title, text, okLabel = 'OK') => new Promise(resolve => {
  const d = $('dialog');
  $('dialog-title').textContent = title; $('dialog-text').textContent = text; $('dialog-ok').textContent = okLabel;
  d.returnValue = '';
  d.onclose = () => resolve(d.returnValue === 'ok');
  if (typeof d.showModal === 'function') d.showModal(); else resolve(true);
});

/* ---------- Export ---------- */
const download = async (name, text) => {
  try {
    const dl = window.claude && typeof window.claude.use === 'function'
      ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 3000))])
      : null;
    if (dl) { await dl.save({ filename: name, data: text }); return true; }
  } catch (e) { /* weiter zum Browser-Download */ }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (e) { return false; }
};
const doExport = async heroes => {
  const text = HB.exportJson(heroes);
  const name = heroes.length === 1 ? HB.fileName(heroes[0].name.split(',')[0]) : 'heldenbogen-alle.json';
  /* Fallback zum Kopieren immer anbieten: manche Umgebungen blockieren Downloads stumm */
  $('export-text').value = text; $('export-fallback').hidden = false;
  const ok = await download(name, text);
  toastMsg(ok ? 'Export gestartet' : 'Download blockiert', ok ? `${name} – falls nichts ankommt, den Text unten kopieren.` : 'Kopiere den Text unten und speichere ihn als .json-Datei.', ok);
};
const doImport = text => {
  try {
    const list = HB.importJson(text);
    HB.state.heroes.push(...list);
    HB.state.activeId = list[0].id;
    persist(); render();
    toastMsg('Import erfolgreich', `${list.length} ${list.length === 1 ? 'Held' : 'Helden'} hinzugefügt.`, true);
  } catch (e) {
    toastMsg('Import fehlgeschlagen', e instanceof SyntaxError ? 'Die Datei ist kein gültiges JSON.' : e.message, false);
  }
};

/* ---------- Klicks ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const h = HB.hero(), act = b.dataset.act;
  switch (act) {
    case 'inc': return step(b.dataset.path, 1);
    case 'dec': return step(b.dataset.path, -1);
    case 'roll-attr': return logRoll(HB.attrCheck(h, b.dataset.k, HB.ui.mod));
    case 'roll-tal': return logRoll(HB.talentCheck(h, b.dataset.n, HB.ui.mod));
    case 'roll-cb': return logRoll(HB.combatCheck(h, b.dataset.n, b.dataset.k));
    case 'roll-w': {
      const w = h.weapons.find(x => x.id === b.dataset.id); if (!w) return;
      if (b.dataset.k === 'tp') {
        const r = HB.rollDamage(w.tp);
        if (!r) return toastMsg('Ungültige TP', `„${w.tp}“ – Format wie 1W6+4 verwenden.`, false);
        return logRoll({ title: `Schaden ${w.name}`, dice: r.dice, ok: true, text: `${r.total} Trefferpunkte (${w.tp}).` });
      }
      const v = HB.combatValues(h, w.technique);
      const kind = v.fk != null ? 'fk' : b.dataset.k;
      if (kind === 'pa' && v.pa == null) return toastMsg('Keine Parade', `Mit ${w.technique} ist keine Parade möglich.`, false);
      const target = (kind === 'pa' ? v.pa + w.paMod : (v.fk ?? v.at) + w.atMod);
      const r = HB.d20(), ok = r === 1 || (r !== 20 && r <= target);
      const label = { at: 'Attacke', pa: 'Parade', fk: 'Fernkampf' }[kind];
      return logRoll({ title: `${label} ${w.name} (${target})`, dice: [r], ok, text: r === 1 ? 'Eine 1 – möglicher kritischer Treffer.' : r === 20 ? 'Eine 20 – möglicher Patzer.' : ok ? `${r} gegen ${target}: gelungen.` : `${r} gegen ${target}: misslungen.` });
    }
    case 'lep': {
      const max = HB.maxLep(h), cur = h.lepCurrent ?? max;
      h.lepCurrent = b.dataset.n === 'full' ? max : Math.max(0, Math.min(max, cur + +b.dataset.n));
      return commit();
    }
    case 'schip-use': h.schip = Math.max(0, h.schip - 1); return commit();
    case 'schip-reset': h.schip = HB.schipMax(h); return commit();
    case 'toast-x': $('toast').hidden = true; return;
    case 'set-ap': h.apTotal = +b.dataset.ap; return commit();
    case 'convert': {
      const v = +$('conv-ap').value;
      if (!(v > 0)) return toastMsg('Keine Zahl', 'Bitte die DSA4-AP eintragen.', false);
      h.apTotal = Math.round(v / 10);
      toastMsg('Umgerechnet', `${HB.thou(v)} DSA4-AP ÷ 10 = ${HB.thou(h.apTotal)} AP.`, true);
      return commit();
    }
    case 'add-item': {
      const list = b.dataset.list;
      const blank = { weapons: { name: 'Neue Waffe', technique: 'Raufen', tp: '1W6', atMod: 0, paMod: 0, rw: '' }, inventory: { name: '', kind: '', weight: 0, count: 1 } }[list] || { name: '', ap: 0, note: '' };
      const item = Object.assign({ id: HB.uid() }, blank);
      h[list].push(item); commit();
      const f = document.querySelector(`[data-list="${list}"][data-id="${item.id}"][data-key="name"]`);
      if (f) { f.focus(); f.select(); }
      return;
    }
    case 'del-item': {
      const list = b.dataset.list, i = h[list].findIndex(x => x.id === b.dataset.id);
      if (i >= 0) h[list].splice(i, 1);
      return commit();
    }
    case 'pick-add': return pickAdd(b.dataset.list);
    case 'log-clear':
      if (await ask('Protokoll leeren?', `Alle ${h.log.length} Einträge von ${h.name} werden gelöscht.`, 'Leeren')) { h.log = []; commit(); }
      return;
    case 'hero-new': {
      const n = HB.blankHero('Neuer Held');
      HB.state.heroes.push(n); HB.state.activeId = n.id; persist();
      location.hash = '#held'; render();
      setTimeout(() => { const f = $('f-name'); if (f) { f.focus(); f.select(); } }, 0);
      return;
    }
    case 'hero-dup': {
      const c = HB.normalize(JSON.parse(JSON.stringify(h))); c.id = HB.uid(); c.name = h.name + ' (Kopie)';
      HB.state.heroes.push(c); HB.state.activeId = c.id; return commit();
    }
    case 'hero-del':
      if (!(await ask(`${h.name} löschen?`, 'Der Held wird aus diesem Browser entfernt. Das lässt sich nicht rückgängig machen – exportiere ihn vorher, wenn du ihn behalten willst.', 'Löschen'))) return;
      HB.state.heroes = HB.state.heroes.filter(x => x.id !== h.id);
      if (!HB.state.heroes.length) HB.state.heroes.push(HB.blankHero());
      HB.state.activeId = HB.state.heroes[0].id;
      location.hash = '#uebersicht'; return commit();
    case 'add-sample': {
      const s = HB.sampleHero(); HB.state.heroes.push(s); HB.state.activeId = s.id;
      location.hash = '#uebersicht'; return commit();
    }
    case 'export-one': return doExport([h]);
    case 'export-all': return doExport(HB.state.heroes);
    case 'copy-export':
      try { await navigator.clipboard.writeText($('export-text').value); toastMsg('Kopiert', 'Der JSON-Text ist in der Zwischenablage.', true); }
      catch (err) { $('export-text').select(); toastMsg('Bitte manuell kopieren', 'Text ist markiert – Strg/Cmd + C.', false); }
      return;
    case 'import-text': return doImport($('import-text').value);
  }
});

/* ---------- Auswahllisten ---------- */
const pickAdd = list => {
  const inp = $('pick-' + list); if (!inp) return;
  const h = HB.hero(), name = inp.value.trim();
  if (!name) { inp.focus(); return; }
  const r = HB.catalogFind(list, name);
  if (h[list].some(x => x.name.trim().toLowerCase() === (r ? r[0] : name).toLowerCase())) {
    inp.select(); /* nächste Eingabe ersetzt den Text */
    return toastMsg('Schon vorhanden', `„${r ? r[0] : name}“ steht bereits in der Liste.`, false);
  }
  h[list].push({ id: HB.uid(), name: r ? r[0] : name, ap: r && r[2] != null ? r[2] : 0, note: '' });
  if (r && r[2] == null) toastMsg('AP bitte eintragen', `${r[0]}: ${r[4] || 'Kosten hängen von der Wahl ab.'}`, true);
  else if (!r) toastMsg('Eigener Eintrag', `„${name}“ steht nicht in der Liste – AP bitte selbst eintragen.`, true);
  inp.value = '';
  commit();
  const again = $('pick-' + list); if (again) again.focus();
};
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.pick) { e.preventDefault(); pickAdd(e.target.dataset.pick); }
});

/* ---------- Eingaben ---------- */
const NUM_KEYS = new Set(['ap', 'atMod', 'paMod', 'weight', 'count']);
document.addEventListener('input', e => {
  const t = e.target, h = HB.hero();
  if (t.id === 'tal-q') { HB.ui.talentQuery = t.value; return render(); }
  if (t.dataset.field) {
    const k = t.dataset.field;
    if (k === 'species') return;
    h[k] = k === 'apTotal' ? Math.max(0, Math.round(+t.value || 0)) : t.value;
    persist(400);
    if (k === 'name' || k === 'apTotal' || k === 'profession') HB.renderSide(h, currentView());
    return;
  }
  /* Freier Modus: Wert direkt im Stepper eingetippt */
  if (t.dataset.path && t.tagName === 'INPUT') {
    if (t.value === '' || !Number.isFinite(+t.value)) return;
    setValue(t.dataset.path, +t.value);
    persist(400); return refreshComputed();
  }
  /* Freier Modus: eigene abgeleitete Werte und Kampfwerte; leer = berechnet */
  const num = v => (v === '' || !Number.isFinite(+v) ? null : Math.round(+v));
  if (t.dataset.ovr) {
    const v = num(t.value);
    if (v == null) delete h.overrides[t.dataset.ovr]; else h.overrides[t.dataset.ovr] = v;
    if (h.lepCurrent != null) h.lepCurrent = Math.min(h.lepCurrent, HB.maxLep(h));
    persist(400); return refreshComputed();
  }
  if (t.dataset.covr) {
    const o = h.combatOverrides[t.dataset.covr] = h.combatOverrides[t.dataset.covr] || {};
    const v = num(t.value);
    if (v == null) delete o[t.dataset.k]; else o[t.dataset.k] = v;
    if (!Object.keys(o).length) delete h.combatOverrides[t.dataset.covr];
    persist(400); return refreshComputed();
  }
  if (t.dataset.cs) {
    const k = t.dataset.cs;
    h.customSpecies[k] = k === 'name' ? t.value.slice(0, 40) : (num(t.value) ?? 0);
    persist(400); return refreshComputed();
  }
  if (t.dataset.list && t.tagName !== 'SELECT') {
    const item = h[t.dataset.list].find(x => x.id === t.dataset.id); if (!item) return;
    const k = t.dataset.key;
    item[k] = NUM_KEYS.has(k) ? (k === 'count' ? Math.max(1, Math.round(+t.value || 1)) : +t.value || 0) : t.value;
    persist(400); refreshComputed();
  }
});
document.addEventListener('change', e => {
  const t = e.target, h = HB.hero();
  if (t.id === 'hero-select') { HB.state.activeId = t.value; persist(); return render(); }
  if (t.id === 'tal-only') { HB.ui.onlyLearned = t.checked; return render(); }
  if (t.id === 'tal-mod') { HB.ui.mod = +t.value; return; }
  if (t.id === 'import-file' && t.files[0]) {
    const f = t.files[0];
    if (f.size > 5e6) return toastMsg('Datei zu groß', 'Heldendateien sind normalerweise nur wenige KB groß.', false);
    f.text().then(doImport).finally(() => { t.value = ''; });
    return;
  }
  if (t.dataset.field === 'species') { h.species = t.value; return commit(); }
  if (t.id === 'f-freeMode') { h.freeMode = t.checked; return commit(); }
  /* Nach dem Verlassen eines Feldes alles neu zeichnen (Grenzen, Kosten, Knöpfe) */
  if ((t.dataset.path && t.tagName === 'INPUT') || t.dataset.ovr || t.dataset.covr || t.dataset.cs) { persist(); return renderSoon(); }
  if (t.dataset.list && t.tagName === 'SELECT') {
    const item = h[t.dataset.list].find(x => x.id === t.dataset.id);
    if (item) { item[t.dataset.key] = t.value; commit(); }
  }
});

/* In anderem Tab geänderte Daten übernehmen */
addEventListener('storage', e => { if (e.key === HB.STORAGE_KEY) { HB.load(); render(); } });
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

HB.load();
render();
})();
