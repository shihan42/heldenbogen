/* ==========================================================================
   Regeldaten (DSA5-Grundregelwerk, profane Helden)
   Alles hier ist reine Daten – Korrekturen und Ergänzungen einfach eintragen.
   Steigerungsfaktoren: A–E (siehe rules.js für die Kostentabelle).
   ========================================================================== */
window.HB = window.HB || {};

HB.ATTRS = ['MU', 'KL', 'IN', 'CH', 'FF', 'GE', 'KO', 'KK'];
HB.ATTR_NAMES = {
  MU: 'Mut', KL: 'Klugheit', IN: 'Intuition', CH: 'Charisma',
  FF: 'Fingerfertigkeit', GE: 'Gewandtheit', KO: 'Konstitution', KK: 'Körperkraft'
};

/* Spezies: AP-Kosten, Grundwerte für abgeleitete Werte, Eigenschaftsänderungen (nur Anzeige)
   Quelle: DSA Regel-Wiki, Bereich Spezies */
HB.SPECIES = {
  Mensch:    { ap: 0,  le: 5, sk: -5, zk: -5, gs: 8, mods: 'eine Eigenschaft nach Wahl +1' },
  Elf:       { ap: 18, le: 2, sk: -4, zk: -6, gs: 8, mods: 'IN und GE +1; KL oder KK –2' },
  Halbelf:   { ap: 0,  le: 5, sk: -4, zk: -6, gs: 8, mods: 'eine Eigenschaft nach Wahl +1' },
  Zwerg:     { ap: 61, le: 8, sk: -4, zk: -4, gs: 6, mods: 'KO und KK +1; CH oder GE –2' },
  Ork:       { ap: 18, le: 8, sk: -6, zk: -4, gs: 8, mods: 'MU und KO +1; KL oder CH –1' },
  Halbork:   { ap: 1,  le: 6, sk: -6, zk: -5, gs: 8, mods: 'KO +1; CH –1' },
  Goblin:    { ap: 5,  le: 3, sk: -6, zk: -5, gs: 8, mods: 'FF und GE +1; MU oder KL –1' },
  Achaz:     { ap: 25, le: 5, sk: -4, zk: -5, gs: 8, mods: 'IN und KO +1; MU oder KK –1' },
  Holberker: { ap: 1,  le: 6, sk: -6, zk: -5, gs: 8, mods: 'KO +1; KL –1' },
  Nachtalb:  { ap: 18, le: 2, sk: -4, zk: -6, gs: 8, mods: 'IN und GE +1; KL oder KK –2' }
};

/* Platzhalter für eine selbst definierte Spezies (nur im freien Modus wählbar) */
HB.CUSTOM_SPECIES = 'Eigene';

/* Talente: [Name, Probe, Steigerungsfaktor, Belastung (ja/nein/evtl)] nach Gruppen
   Quelle: DSA Regel-Wiki, Talentseiten */
HB.TALENT_GROUPS = [
  ['Körper', [
    ['Fliegen', ['MU','IN','GE'], 'B', 'ja'], ['Gaukeleien', ['MU','CH','FF'], 'A', 'ja'],
    ['Klettern', ['MU','GE','KK'], 'B', 'ja'], ['Körperbeherrschung', ['GE','GE','KO'], 'D', 'ja'],
    ['Kraftakt', ['KO','KK','KK'], 'B', 'ja'], ['Reiten', ['CH','GE','KK'], 'B', 'ja'],
    ['Schwimmen', ['GE','KO','KK'], 'B', 'ja'], ['Selbstbeherrschung', ['MU','MU','KO'], 'D', 'nein'],
    ['Singen', ['KL','CH','KO'], 'A', 'evtl'], ['Sinnesschärfe', ['KL','IN','IN'], 'D', 'evtl'],
    ['Tanzen', ['KL','CH','GE'], 'A', 'ja'], ['Taschendiebstahl', ['MU','FF','GE'], 'B', 'ja'],
    ['Verbergen', ['MU','IN','GE'], 'C', 'ja'], ['Zechen', ['KL','KO','KK'], 'A', 'nein']
  ]],
  ['Gesellschaft', [
    ['Bekehren & Überzeugen', ['MU','KL','CH'], 'B', 'nein'], ['Betören', ['MU','CH','CH'], 'B', 'evtl'],
    ['Einschüchtern', ['MU','IN','CH'], 'B', 'nein'], ['Etikette', ['KL','IN','CH'], 'B', 'nein'],
    ['Gassenwissen', ['KL','IN','CH'], 'C', 'evtl'], ['Menschenkenntnis', ['KL','IN','CH'], 'C', 'nein'],
    ['Überreden', ['MU','IN','CH'], 'C', 'nein'], ['Verkleiden', ['IN','CH','GE'], 'B', 'ja'],
    ['Willenskraft', ['MU','IN','CH'], 'D', 'nein']
  ]],
  ['Natur', [
    ['Fährtensuchen', ['MU','IN','GE'], 'C', 'ja'], ['Fesseln', ['KL','FF','KK'], 'A', 'evtl'],
    ['Fischen & Angeln', ['FF','GE','KO'], 'A', 'evtl'], ['Orientierung', ['KL','IN','IN'], 'B', 'nein'],
    ['Pflanzenkunde', ['KL','FF','KO'], 'C', 'evtl'], ['Tierkunde', ['MU','MU','CH'], 'C', 'ja'],
    ['Wildnisleben', ['MU','GE','KO'], 'C', 'ja']
  ]],
  ['Wissen', [
    ['Brett- & Glücksspiel', ['KL','KL','IN'], 'A', 'nein'], ['Geographie', ['KL','KL','IN'], 'B', 'nein'],
    ['Geschichtswissen', ['KL','KL','IN'], 'B', 'nein'], ['Götter & Kulte', ['KL','KL','IN'], 'B', 'nein'],
    ['Kriegskunst', ['MU','KL','IN'], 'B', 'nein'], ['Magiekunde', ['KL','KL','IN'], 'C', 'nein'],
    ['Mechanik', ['KL','KL','FF'], 'B', 'nein'], ['Rechnen', ['KL','KL','IN'], 'A', 'nein'],
    ['Rechtskunde', ['KL','KL','IN'], 'A', 'nein'], ['Sagen & Legenden', ['KL','KL','IN'], 'B', 'nein'],
    ['Sphärenkunde', ['KL','KL','IN'], 'B', 'nein'], ['Sternkunde', ['KL','KL','IN'], 'A', 'nein']
  ]],
  ['Handwerk', [
    ['Alchimie', ['MU','KL','FF'], 'C', 'ja'], ['Boote & Schiffe', ['FF','GE','KK'], 'B', 'ja'],
    ['Fahrzeuge', ['CH','FF','KO'], 'A', 'ja'], ['Handel', ['KL','IN','CH'], 'B', 'nein'],
    ['Heilkunde Gift', ['MU','KL','IN'], 'B', 'ja'], ['Heilkunde Krankheiten', ['MU','IN','KO'], 'B', 'ja'],
    ['Heilkunde Seele', ['IN','CH','KO'], 'B', 'nein'], ['Heilkunde Wunden', ['KL','FF','FF'], 'D', 'ja'],
    ['Holzbearbeitung', ['FF','GE','KK'], 'B', 'ja'], ['Lebensmittelbearbeitung', ['IN','FF','FF'], 'A', 'ja'],
    ['Lederbearbeitung', ['FF','GE','KO'], 'B', 'ja'], ['Malen & Zeichnen', ['IN','FF','FF'], 'A', 'ja'],
    ['Metallbearbeitung', ['FF','KO','KK'], 'C', 'ja'], ['Musizieren', ['CH','FF','KO'], 'A', 'ja'],
    ['Schlösserknacken', ['IN','FF','FF'], 'C', 'ja'], ['Steinbearbeitung', ['FF','FF','KK'], 'A', 'ja'],
    ['Stoffbearbeitung', ['KL','FF','FF'], 'A', 'ja']
  ]]
];
HB.TALENTS = {};
HB.TALENT_GROUPS.forEach(([g, list]) => list.forEach(([n, p, f, be]) => { HB.TALENTS[n] = { probe: p, factor: f, group: g, be }; }));

/* Kampftechniken: [Name, Leiteigenschaft(en), Steigerungsfaktor, Fernkampf?, Optionen]
   Optionen: at = Eigenschaft für den AT-Bonus (Standard MU), noParry = keine Parade möglich,
             ext = aus einem Erweiterungsband statt dem Grundregelwerk
   Quelle: DSA Regel-Wiki, Kampftechniken; Leiteigenschaften laut Kodex der Helden */
HB.COMBAT = [
  ['Armbrüste', ['FF'], 'B', true],
  ['Blasrohre', ['FF'], 'B', true, { ext: true }],
  ['Bögen', ['FF'], 'C', true],
  ['Diskusse', ['FF'], 'C', true, { ext: true }],
  ['Dolche', ['GE'], 'B', false],
  ['Fächer', ['GE'], 'C', false, { ext: true }],
  ['Fechtwaffen', ['GE'], 'C', false],
  ['Feuerspeien', ['FF'], 'B', true, { ext: true }],
  ['Hiebwaffen', ['KK'], 'C', false],
  ['Kettenwaffen', ['KK'], 'C', false, { noParry: true }],
  ['Lanzen', ['KK'], 'B', false],
  ['Peitschen', ['FF'], 'B', false, { at: 'FF', noParry: true, ext: true }],
  ['Raufen', ['GE', 'KK'], 'B', false],
  ['Schilde', ['KK'], 'C', false],
  ['Schleudern', ['FF'], 'B', true, { ext: true }],
  ['Schwerter', ['GE', 'KK'], 'C', false],
  ['Spießwaffen', ['KK'], 'C', false, { ext: true }],
  ['Stangenwaffen', ['GE', 'KK'], 'C', false],
  ['Wurfwaffen', ['FF'], 'B', true],
  ['Zweihandhiebwaffen', ['KK'], 'C', false],
  ['Zweihandschwerter', ['KK'], 'C', false]
];
HB.COMBAT_MAP = {};
HB.COMBAT.forEach(([n, lead, f, ranged, o = {}]) => {
  HB.COMBAT_MAP[n] = { lead, factor: f, ranged, at: o.at || 'MU', noParry: !!o.noParry, ext: !!o.ext };
});

/* Erfahrungsgrade (Heldenerschaffung) */
HB.EXPERIENCE = [
  ['Unerfahren', 900], ['Durchschnittlich', 1000], ['Erfahren', 1100],
  ['Kompetent', 1200], ['Meisterlich', 1400], ['Brillant', 1700], ['Legendär', 2100]
];
