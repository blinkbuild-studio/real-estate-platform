// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to update the website. No other file needs changing.
// ─────────────────────────────────────────────────────────────
export const PROJECT = {
  whatsapp: '917000561601', // booking number from the brochure; must be active on WhatsApp
  phones: ['7000561601', '9827065788', '8770016114'],
  address: 'Kumar Pura, Chiklod Road, Jinsi, Jhangirabad, Bhopal (M.P.)',
  mapQuery: 'Kumar Pura, Chiklod Road, Jinsi, Jhangirabad, Bhopal, Madhya Pradesh',
  instagram: 'https://www.instagram.com/_ss_construction_bpl',
  rera: '', // ← add the MP RERA registration number here
};
// Prices and availability below are SAMPLES. Put the real ones in, then set SAMPLE to false to remove every "Sample" tag.
export const SAMPLE = true;
const RATE = 3200, FLOOR_STEP = 25; // rupees per sq ft, and extra per sq ft for each higher floor
export const priceOf = (floor, flat, area) => Math.round(area * (RATE + (floor - 1) * FLOOR_STEP) / 1000) * 1000;
// one row per floor, flats F-1 to F-5: a = available, b = booked, s = sold
const GRID = { 4: 'aabaa', 3: 'asaab', 2: 'baasa', 1: 'sabas' };
export const statusOf = (floor, flat) => ({ a: 'available', b: 'booked', s: 'sold' })[GRID[floor][flat - 1]];
export const FACING = { 1: 'South and east', 2: 'South', 3: 'South and west', 4: 'West', 5: 'North, east and west' };

export const SPECS = [
  ['Structure', ['Quality-controlled RCC frame structure', 'Steel: Goel Steel / Raipur', 'Red bricks', 'Cement: ACC / Birla / Mycem / JK / UltraTech']],
  ['Tiles and plaster', ['Double-coat sand-faced plaster on external walls, single coat inside', 'Double-charge vitrified floor tiles, 600 × 600 mm', 'Designer ceramic tiles, 12" × 18", up to lintel level in bathrooms', 'Granite and green marble on stairs', 'Kota or blocks in the porch area', 'Tiled balconies, mosaic tiles on the terrace']],
  ['Doors and windows', ['ISI waterproof flush doors with mica on both sides', 'Heavy-quality S.S. hardware', 'Powder-coated aluminium 3-track windows with fly mesh, or UPVC', 'MS designer grills, 10 mm bars, for safety', 'MS designer railing on front balconies']],
  ['Electrical', ['Anchor modular switches and ISI-mark Anchor MCBs', 'Concealed copper wiring', 'AC point in the master bedroom of each flat', 'Separate line for an inverter in each flat', 'Separate MCB box for each flat']],
  ['Plumbing and sanitation', ['Hot and cold mixer with shower in each toilet', 'ISI-mark CPVC / UPVC pipes (Plasto or Flowkem)', 'ISI bathroom fittings', 'Pipeline to fill the overhead tank from the underground tank']],
  ['Water and common areas', ['5,000 litre underground water tank', '1,000 litre overhead tank for each unit', 'Ground-floor parking with Kota or block flooring', 'Entrance and exit gates in MS pipes and grills']],
];
export const INCLUDED = [['lift', 'Lift', 'Serves every floor, next to the staircase'], ['car', 'Covered parking', 'On the ground floor, below the flats'], ['gate', 'Gated entry', 'Separate entrance and exit gates'], ['water', '1,000 L tank per flat', 'Plus a 5,000 L underground tank'], ['bolt', 'Inverter-ready', 'Separate inverter line in each flat'], ['balcony', 'Balcony in every flat', 'With a designer railing at the front']];
export const NEARBY = [['Sachin Medical Store', 'Beside the site'], ['Shri Hardaul Baba Shiv-Hanuman Mandir', 'On the approach from Chiklod Road'], ['Ram Mandir, Kumar Pura', 'Next lane'], ['Farhan Masjid', 'Chiklod Road'], ['Indian Oil petrol pump', 'Chiklod Road'], ['Safety Car Driving School', 'Chiklod Road, towards Jhangirabad'], ['Jinsi Square', 'Along Chiklod Road']];
