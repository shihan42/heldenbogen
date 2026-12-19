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

/* Spezies: AP-Kosten und Grundwerte für abgeleitete Werte */
HB.SPECIES = {
  Mensch:  { ap: 0,  le: 5, sk: -5, zk: -5, gs: 8 },
  Elf:     { ap: 18, le: 2, sk: -4, zk: -6, gs: 8 },
  Halbelf: { ap: 0,  le: 5, sk: -4, zk: -6, gs: 8 },
  Zwerg:   { ap: 61, le: 8, sk: -4, zk: -4, gs: 6 },
  /* AP-Kosten: Pauschalwerte laut Konvertierungshilfe. Grundwerte (le, sk, zk, gs)
     sind geschätzt – bitte mit offiziellen Werten ersetzen, sobald vorhanden. */
  Ork:     { ap: 50, le: 7, sk: -6, zk: -3, gs: 8 },
  Goblin:  { ap: 25, le: 4, sk: -6, zk: -5, gs: 8 },
  Achaz:   { ap: 40, le: 6, sk: -5, zk: -4, gs: 8 },
  Halbork: { ap: 0,  le: 6, sk: -5, zk: -4, gs: 8 }
};

/* Talente: [Name, Probe, Steigerungsfaktor] nach Gruppen */
HB.TALENT_GROUPS = [
  ['Körper', [
    ['Fliegen', ['MU','IN','GE'], 'B'], ['Gaukeleien', ['MU','CH','FF'], 'A'],
    ['Klettern', ['MU','GE','KK'], 'B'], ['Körperbeherrschung', ['GE','GE','KO'], 'D'],
    ['Kraftakt', ['KO','KK','KK'], 'B'], ['Reiten', ['CH','GE','KK'], 'B'],
    ['Schwimmen', ['GE','KO','KK'], 'B'], ['Selbstbeherrschung', ['MU','MU','KO'], 'D'],
    ['Singen', ['KL','CH','KO'], 'A'], ['Sinnesschärfe', ['KL','IN','IN'], 'D'],
    ['Tanzen', ['KL','CH','GE'], 'A'], ['Taschendiebstahl', ['MU','FF','GE'], 'B'],
    ['Verbergen', ['MU','IN','GE'], 'C'], ['Zechen', ['KL','KO','KK'], 'A']
  ]],
  ['Gesellschaft', [
    ['Bekehren & Überzeugen', ['MU','KL','CH'], 'B'], ['Betören', ['MU','CH','CH'], 'B'],
    ['Einschüchtern', ['MU','IN','CH'], 'B'], ['Etikette', ['KL','IN','CH'], 'B'],
    ['Gassenwissen', ['KL','IN','CH'], 'C'], ['Menschenkenntnis', ['KL','IN','CH'], 'C'],
    ['Überreden', ['MU','IN','CH'], 'C'], ['Verkleiden', ['IN','CH','GE'], 'B'],
    ['Willenskraft', ['MU','IN','CH'], 'D']
  ]],
  ['Natur', [
    ['Fährtensuchen', ['MU','IN','GE'], 'C'], ['Fesseln', ['KL','FF','KK'], 'A'],
    ['Fischen & Angeln', ['FF','GE','KO'], 'A'], ['Orientierung', ['KL','IN','IN'], 'B'],
    ['Pflanzenkunde', ['KL','FF','KO'], 'C'], ['Tierkunde', ['MU','MU','CH'], 'C'],
    ['Wildnisleben', ['MU','GE','KO'], 'C']
  ]],
  ['Wissen', [
    ['Brett- & Glücksspiel', ['KL','KL','IN'], 'A'], ['Geographie', ['KL','KL','IN'], 'B'],
    ['Geschichtswissen', ['KL','KL','IN'], 'B'], ['Götter & Kulte', ['KL','KL','IN'], 'B'],
    ['Kriegskunst', ['MU','KL','IN'], 'B'], ['Magiekunde', ['KL','KL','IN'], 'C'],
    ['Mechanik', ['KL','KL','FF'], 'B'], ['Rechnen', ['KL','KL','IN'], 'A'],
    ['Rechtskunde', ['KL','KL','IN'], 'A'], ['Sagen & Legenden', ['KL','KL','IN'], 'B'],
    ['Sphärenkunde', ['KL','KL','IN'], 'B'], ['Sternkunde', ['KL','KL','IN'], 'A']
  ]],
  ['Handwerk', [
    ['Alchimie', ['MU','KL','FF'], 'C'], ['Boote & Schiffe', ['FF','GE','KK'], 'B'],
    ['Fahrzeuge', ['CH','FF','KO'], 'A'], ['Handel', ['KL','IN','CH'], 'B'],
    ['Heilkunde Gift', ['MU','KL','IN'], 'B'], ['Heilkunde Krankheiten', ['MU','IN','KO'], 'B'],
    ['Heilkunde Seele', ['IN','CH','KO'], 'B'], ['Heilkunde Wunden', ['KL','FF','FF'], 'D'],
    ['Holzbearbeitung', ['FF','GE','KK'], 'B'], ['Lebensmittelbearbeitung', ['IN','FF','FF'], 'A'],
    ['Lederbearbeitung', ['FF','GE','KO'], 'B'], ['Malen & Zeichnen', ['IN','FF','FF'], 'A'],
    ['Metallbearbeitung', ['FF','KO','KK'], 'C'], ['Musizieren', ['CH','FF','KO'], 'A'],
    ['Schlösserknacken', ['IN','FF','FF'], 'C'], ['Steinbearbeitung', ['FF','FF','KK'], 'A'],
    ['Stoffbearbeitung', ['KL','FF','FF'], 'A']
  ]]
];
HB.TALENTS = {};
HB.TALENT_GROUPS.forEach(([g, list]) => list.forEach(([n, p, f]) => { HB.TALENTS[n] = { probe: p, factor: f, group: g }; }));

/* Kampftechniken: [Name, Leiteigenschaft(en), Steigerungsfaktor, Fernkampf?] */
HB.COMBAT = [
  ['Armbrüste', ['FF'], 'B', true],
  ['Bögen', ['FF'], 'C', true],
  ['Dolche', ['GE'], 'B', false],
  ['Fechtwaffen', ['GE'], 'C', false],
  ['Hiebwaffen', ['KK'], 'C', false],
  ['Kettenwaffen', ['KK'], 'C', false],
  ['Lanzen', ['KK'], 'B', false],
  ['Raufen', ['GE', 'KK'], 'B', false],
  ['Schilde', ['KK'], 'C', false],
  ['Schwerter', ['GE', 'KK'], 'C', false],
  ['Stangenwaffen', ['GE', 'KK'], 'C', false],
  ['Wurfwaffen', ['FF'], 'B', true],
  ['Zweihandhiebwaffen', ['KK'], 'C', false],
  ['Zweihandschwerter', ['KK'], 'C', false]
];
HB.COMBAT_MAP = {};
HB.COMBAT.forEach(([n, lead, f, ranged]) => { HB.COMBAT_MAP[n] = { lead, factor: f, ranged }; });

/* Erfahrungsgrade (Heldenerschaffung) */
HB.EXPERIENCE = [
  ['Unerfahren', 900], ['Durchschnittlich', 1000], ['Erfahren', 1100],
  ['Kompetent', 1200], ['Meisterlich', 1400], ['Brillant', 1700], ['Legendär', 2100]
];
