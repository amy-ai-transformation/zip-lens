import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data', 'states.json'), 'utf8'));
const S = data.states;

test('state data covers the 50 states and DC with every field', () => {
  assert.equal(Object.keys(S).length, 51);
  assert.ok(S.DC && !S.PR);
  const need = ['name', 'medicaidParents', 'medicaidAdults', 'snapGross', 'snapListed', 'minWage', 'housingWage', 'fmr2', 'tanfMax', 'tanfPct', 'ccdfMonthly', 'ccdfPctSmi'];
  for (const [k, s] of Object.entries(S)) for (const f of need) assert.ok(s[f] !== undefined && s[f] !== null, k + ' is missing ' + f);
});

test('state figures match the sources that were read in December 2026', () => {
  // KFF Medicaid adults, January 2026
  assert.equal(S.FL.medicaidParents, 0.26); assert.equal(S.TX.medicaidParents, 0.15); assert.equal(S.CA.medicaidParents, 1.38);
  assert.equal(S.GA.medicaidParents, 1.0); assert.equal(S.WI.medicaidAdults, 1.0); assert.equal(S.AL.medicaidAdults, 0);
  // USDA broad-based categorical eligibility: 42 jurisdictions listed, 9 not
  assert.equal(Object.values(S).filter(s => s.snapListed).length, 42);
  assert.deepEqual(Object.keys(S).filter(k => !S[k].snapListed).sort(), ['ID', 'IN', 'KS', 'MO', 'MS', 'SD', 'TN', 'UT', 'WY']);
  assert.equal(S.CA.snapGross, 200); assert.equal(S.OH.snapGross, 130); assert.equal(S.IL.snapGross, 165); assert.equal(S.NJ.snapGross, 185);
  // NCCP TANF maximum, family of three
  assert.equal(S.MN.tanfMax, 1430); assert.equal(S.AR.tanfMax, 204); assert.equal(S.FL.tanfMax, 303); assert.equal(S.DC.tanfMax, 803);
  // Department of Labor, updated July 1, 2026; Florida is $15.00 from September 30, 2026
  assert.equal(S.CA.minWage, 16.9); assert.equal(S.WA.minWage, 17.13); assert.equal(S.TX.minWage, 7.25); assert.equal(S.DC.minWage, 18.4);
  assert.equal(S.FL.minWage, 15); assert.match(S.FL.minWageNote, /September 30, 2026/);
  // NLIHC Out of Reach 2026
  assert.equal(S.CA.housingWage, 52.79); assert.equal(S.WV.housingWage, 19.23); assert.equal(S.FL.fmr2, 1973);
  // ACF CCDF family of three, as printed
  assert.equal(S.ME.ccdfMonthly, 9163); assert.equal(S.OH.ccdfMonthly, 3004); assert.equal(S.NV.ccdfMonthly, 2756);
  // Tax Policy Center state EITC
  assert.equal(S.DC.eitc.rate, 100); assert.equal(S.CA.eitc.rate, 47); assert.equal(S.FL.eitc, null); assert.equal(S.OH.eitc.refundable, false);
  assert.equal(Object.values(S).filter(s => s.eitc).length, 33);
});

test('housing wages agree with rents by the 30 percent of income rule', () => {
  for (const [k, s] of Object.entries(S)) {
    const calc = s.fmr2 * 12 / 0.3 / 2080;
    assert.ok(Math.abs(calc - s.housingWage) < 0.03, k + ' wage ' + s.housingWage + ' vs ' + calc.toFixed(2));
  }
});

test('poverty guidelines for Alaska and Hawaii are higher than the 48 states', () => {
  for (let i = 0; i < 6; i++) { assert.ok(data.fpl.AK[i] > data.fpl['48'][i]); assert.ok(data.fpl.HI[i] > data.fpl['48'][i]); }
  assert.equal(data.fpl.AK[2], 34150); assert.equal(data.fpl.HI[2], 31420);
});

test('the page template uses the state data and offers a state selector', () => {
  const t = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  assert.match(t, /const STATES = __STATES__/);
  assert.match(t, /id="cliffstateSel"/);
  assert.match(t, /Puerto Rico and the other territories use different program rules/);
});
