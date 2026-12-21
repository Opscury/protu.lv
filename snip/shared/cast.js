// Everyone who can sit in the chair. Hair groups are described in hair.js.
// Texts are always { en, lv }.

export const CAST = {
  gunars: {
    name: { en: 'Gunārs', lv: 'Gunārs' },
    wish: { en: 'Just a trim. I have a job interview tomorrow.', lv: 'Tikai galiņus. Man rīt darba intervija.' },
    skin: '#f0b592', cape: '#2b4bd6', shades: ['#7d2c0d', '#a53f12', '#c4521a', '#dd6a26', '#ee8538'],
    head: { rx: 122, ry: 160 }, nose: 'big', brow: 9,
    hair: [
      { at: 'back', n: 420, len: [470, 560], wave: [7, 2.2] },
      { at: 'cap', n: 760, len: [430, 520], part: 0.12, lift: 0.35, wave: [6, 2.4] },
      { at: 'beard', n: 460, len: [170, 250], wave: [6, 2.6] },
      { at: 'stache', n: 130, len: [70, 95], wave: [2, 1] },
    ],
  },
  biruta: {
    name: { en: 'Biruta', lv: 'Biruta' },
    wish: { en: 'Same as always. Same as in 1974.', lv: 'Kā vienmēr. Kā 1974. gadā.' },
    skin: '#f3c3a8', cape: '#e2543f', shades: ['#66508c', '#8069a8', '#9a84c1', '#b4a1d6', '#cfc0e8'],
    head: { rx: 118, ry: 146 }, nose: 'small', glasses: '#15242b', lips: '#c22f4a', earrings: '#f7d25c', wrinkles: true, brow: 4,
    hair: [
      { at: 'halo', n: 520, len: [120, 160], wave: [15, 5] },
      { at: 'cap', n: 900, len: [120, 170], stand: 0.9, wave: [16, 5] },
    ],
  },
  santa: {
    name: { en: 'Santa', lv: 'Ziemassvētku vecītis' },
    wish: { en: 'Quick tidy-up, please. I’m working tonight.', lv: 'Tikai mazliet sakārtot. Man šonakt darbs.' },
    skin: '#f2ae96', cape: '#c9252d', shades: ['#a9b4bd', '#c6cfd5', '#dde3e6', '#eef1f1', '#ffffff'],
    head: { rx: 130, ry: 156 }, nose: 'big', blush: '#e4705f', wrinkles: true, brow: 12,
    hair: [
      { at: 'back', n: 380, len: [330, 400], wave: [10, 3] },
      { at: 'cap', n: 620, len: [280, 350], part: 0, lift: 0.4, wave: [10, 3] },
      { at: 'beard', n: 760, len: [330, 440], wave: [12, 3.4] },
      { at: 'stache', n: 220, len: [120, 160], wave: [5, 1.4] },
    ],
  },
  maija: {
    name: { en: 'Maija', lv: 'Maija' },
    wish: { en: 'Baa.', lv: 'Bē.' },
    species: 'sheep',
    skin: '#3b3238', cape: '#f0a51f', shades: ['#c9b896', '#ddcfb0', '#ece1c8', '#f7efdd', '#fffaf0'],
    head: { rx: 92, ry: 150 },
    hair: [
      { at: 'halo', n: 900, len: [120, 190], wave: [19, 6], full: true },
      { at: 'cap', n: 800, len: [90, 140], stand: 1, wave: [18, 6] },
    ],
  },
  kaspars: {
    name: { en: 'Kaspars', lv: 'Kaspars' },
    wish: { en: 'Do not touch the fringe. I mean it.', lv: 'Čolku neaiztikt. Es nopietni.' },
    skin: '#efc6ad', cape: '#d9367c', shades: ['#0d0e14', '#171923', '#222634', '#2f3548', '#454d68'],
    head: { rx: 112, ry: 158 }, nose: 'thin', liner: true, brow: 6,
    hair: [
      { at: 'back', n: 480, len: [520, 610], wave: [2, 1] },
      { at: 'cap', n: 760, len: [440, 560], part: -0.45, lift: 0.2, wave: [2, 1] },
      { at: 'fringe', n: 300, len: [190, 240], sweep: 0.75, wave: [2, 1] },
    ],
  },
  ojars: {
    name: { en: 'Professor Ojārs', lv: 'Profesors Ojārs' },
    wish: { en: 'Leave the top exactly as it is.', lv: 'Augšu atstājiet tieši tādu, kāda tā ir.' },
    skin: '#eeb99c', cape: '#5a3fb5', shades: ['#7f8a90', '#9ba6ab', '#b8c1c4', '#d3d9da', '#eceeec'],
    head: { rx: 124, ry: 172 }, nose: 'big', glasses: '#8a5a22', wrinkles: true, brow: 14, bald: true,
    hair: [
      { at: 'sides', n: 760, len: [170, 260], wave: [12, 2.6] },
      { at: 'top', n: 9, len: [150, 210], wave: [10, 1.4] },
      { at: 'stache', n: 200, len: [85, 120], wave: [4, 1.4] },
    ],
  },
  zile: {
    name: { en: 'Zīle', lv: 'Zīle' },
    wish: { en: 'I would like to see where I am going.', lv: 'Gribētu redzēt, kur eju.' },
    species: 'cow',
    skin: '#b9632f', cape: '#1f8f86', shades: ['#8a3d12', '#a9501a', '#c56a29', '#db843c', '#eda259'],
    head: { rx: 128, ry: 168 },
    hair: [
      { at: 'halo', n: 520, len: [170, 260], wave: [9, 2.4], droop: true },
      { at: 'cap', n: 520, len: [220, 300], part: 0, lift: 0.3, wave: [9, 2.2] },
      { at: 'fringe', n: 620, len: [220, 330], sweep: 0, wave: [10, 2.2] },
    ],
  },
  elza: {
    name: { en: 'Elza', lv: 'Elza' },
    wish: { en: 'Round. Please keep it round.', lv: 'Apaļus. Lūdzu, lai paliek apaļi.' },
    skin: '#8d5637', cape: '#f0c02e', shades: ['#1d1113', '#2c1a1b', '#3d2524', '#52322d', '#6d463b'],
    head: { rx: 114, ry: 148 }, nose: 'small', lips: '#7f2436', earrings: '#f2433d', brow: 7,
    hair: [
      { at: 'halo', n: 900, len: [190, 235], wave: [17, 8] },
      { at: 'cap', n: 900, len: [170, 225], stand: 1, wave: [17, 8] },
    ],
  },
  rudis: {
    name: { en: 'Rūdis', lv: 'Rūdis' },
    wish: { en: 'Business in front. Nobody touches the back.', lv: 'Priekšā lietišķi. Aizmuguri neviens neaiztiek.' },
    skin: '#e9a883', cape: '#3aa655', shades: ['#5c3a14', '#7a5120', '#99692c', '#b7853d', '#d4a457'],
    head: { rx: 124, ry: 152 }, nose: 'big', brow: 10, chain: '#f7d25c',
    hair: [
      { at: 'back', n: 760, len: [400, 480], wave: [10, 2.8], spread: 0.6 },
      { at: 'cap', n: 760, len: [80, 115], stand: 0.75, wave: [3, 1.5] },
      { at: 'stache', n: 260, len: [110, 150], wave: [3, 1.2] },
    ],
  },
  dace: {
    name: { en: 'Dace', lv: 'Dace' },
    wish: { en: 'I want to be a completely new person.', lv: 'Gribu būt pavisam cits cilvēks.' },
    skin: '#f6cdb3', cape: '#0f7f9c', shades: ['#a8741f', '#c6922f', '#deb04a', '#efca6b', '#f9e296'],
    head: { rx: 112, ry: 150 }, nose: 'thin', lips: '#d8485a', freckles: true, brow: 5,
    hair: [
      { at: 'back', n: 520, len: [560, 640], wave: [9, 2.6] },
      { at: 'cap', n: 820, len: [500, 600], part: 0, lift: 0.3, wave: [8, 2.6] },
      { at: 'fringe', n: 340, len: [105, 125], sweep: 0, wave: [2, 1] },
    ],
  },
};

const ROTATION = ['gunars', 'biruta', 'kaspars', 'maija', 'dace', 'ojars', 'zile', 'elza', 'rudis'];
const FIRST_DAY = Date.UTC(2026, 11, 22);
// Days that belong to someone in particular (month-day).
const BOOKED = { '12-24': 'santa', '12-31': 'dace' };

/** @param {string} day YYYY-MM-DD */
export function customerFor(day) {
  const booked = BOOKED[day.slice(5)];
  if (booked) return booked;
  const n = Math.round((Date.parse(day + 'T00:00:00Z') - FIRST_DAY) / 864e5);
  return ROTATION[((n % ROTATION.length) + ROTATION.length) % ROTATION.length];
}

// What the customer says after a snip. Picked by snip number, so everyone sees the same line.
export const LINES = {
  some: [
    { en: 'Was that a lot? It felt like a lot.', lv: 'Vai tas bija daudz? Izklausījās, ka daudz.' },
    { en: 'How many of you are there?', lv: 'Cik jūsu tur vispār ir?' },
    { en: 'You have done this before, yes?', lv: 'Jūs taču to neesat darījuši pirmoreiz?' },
    { en: 'Could I see a mirror?', lv: 'Vai var redzēt spoguli?' },
    { en: 'I heard a snip. Whose was that?', lv: 'Dzirdēju šķēres. Kurš tas bija?' },
    { en: 'Is it even? Tell me it’s even.', lv: 'Vai ir vienādi? Sakiet, ka ir vienādi.' },
  ],
  worse: [
    { en: 'My neck is cold.', lv: 'Man salst kakls.' },
    { en: 'I own hats. It’s fine.', lv: 'Man ir cepures. Viss kārtībā.' },
    { en: 'Is the first barber still here?', lv: 'Vai pirmais frizieris vēl ir uz vietas?' },
    { en: 'We talked about this.', lv: 'Mēs taču par to runājām.' },
    { en: 'It grows back. It grows back.', lv: 'Ataugs. Ataugs. Ataugs.' },
    { en: 'Who gave that one scissors?', lv: 'Kurš tam iedeva šķēres?' },
  ],
  animal: {
    sheep: [{ en: 'Baa?', lv: 'Bē?' }, { en: 'Baa!', lv: 'Bē!' }, { en: '…baa.', lv: '…bē.' }],
    cow: [{ en: 'Moo?', lv: 'Mū?' }, { en: 'I can see a wall. Nice.', lv: 'Redzu sienu. Jauki.' }, { en: 'Moo. Go on.', lv: 'Mū. Turpiniet.' }],
  },
};

export function lineFor(id, n, left) {
  const c = CAST[id];
  if (!n) return c.wish;
  const list = c.species ? LINES.animal[c.species] : left > 0.72 ? LINES.some : LINES.worse;
  return list[n % list.length];
}
