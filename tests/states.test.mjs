import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data', 'states.json'), 'utf8'));
const ALL = data.states;
const S = Object.fromEntries(Object.entries(ALL).filter(([, s]) => !s.territory));
const TERR = Object.fromEntries(Object.entries(ALL).filter(([, s]) => s.territory));

test('state data covers the 50 states and DC with every field', () => {
  assert.equal(Object.keys(S).length, 51);
  assert.ok(S.DC && !S.PR && ALL.PR);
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
  for (const [k, s] of Object.entries(ALL)) {
    if (s.housingWage == null) continue;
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
  assert.match(t, /optgroup label="' \+ g\[0\]/);
  assert.match(t, /S\.territory\) return '<h4 class="statehead">/);
});

test('Puerto Rico and the four other territories have their own entries, sources and notes', () => {
  assert.deepEqual(Object.keys(TERR).sort(), ['AS', 'GU', 'MP', 'PR', 'VI']);
  const need = ['name', 'medicaidParents', 'medicaidAdults', 'snapGross', 'snapListed', 'minWage', 'housingWage', 'fmr2', 'tanfMax', 'tanfPct', 'ccdfMonthly', 'ccdfPctSmi', 'eitc', 'glance', 'src'];
  for (const [k, s] of Object.entries(TERR)) {
    for (const f of need) assert.ok(f in s, k + ' is missing ' + f);
    assert.ok(s.glance.length >= 5 && s.glance.every(r => r.length === 2 && r[0] && r[1].length > 40), k + ' glance notes');
    assert.ok(s.glance.some(r => /poverty guidelines are not defined/.test(r[1])), k + ' explains the poverty guidelines');
    assert.ok(s.src.length >= 5 && s.src.every(x => /^https:\/\//.test(x[1])), k + ' sources');
    assert.ok(!/\{n\}|\{N\}|\{runs\}/.test(JSON.stringify(s)), k + ' has an unfilled placeholder');
  }
});

test('territory figures match the official pages read in December 2026', () => {
  const T = TERR;
  // USDA: Puerto Rico, American Samoa and the Northern Mariana Islands have NAP block grants, not SNAP; Guam 165% and USVI 200% in the BBCE table, November 2026
  assert.equal(T.PR.snapGross, null); assert.equal(T.AS.snapGross, null); assert.equal(T.MP.snapGross, null);
  assert.equal(T.GU.snapGross, 165); assert.equal(T.VI.snapGross, 200); assert.ok(T.GU.snapListed && T.VI.snapListed);
  assert.match(T.PR.glance.map(r => r[1]).join(' '), /\$2,978,891,000/);
  // Department of Labor consolidated table, effective July 1, 2026
  assert.equal(T.PR.minWage, 10.5); assert.equal(T.GU.minWage, 9.25); assert.equal(T.VI.minWage, 10.5); assert.equal(T.MP.minWage, 7.25); assert.equal(T.AS.minWage, null);
  // NLIHC Out of Reach 2026, Puerto Rico
  assert.equal(T.PR.fmr2, 602); assert.equal(T.PR.housingWage, 11.57);
  // Medicaid.gov, Puerto Rico, April 1, 2026 to April 2027
  assert.deepEqual(T.PR.medicaidMonthly, [1835, 2489, 3142, 3795]);
  // Hacienda BI RI 26-01, Credito por Trabajo for tax year 2025
  assert.deepEqual(T.PR.localEitc.max, [1794, 4186, 6576, 7774]);
  assert.deepEqual(T.PR.localEitc.single, [31090, 37081, 44237, 47833]);
  assert.deepEqual(T.PR.localEitc.joint, [33490, 41861, 49027, 52623]);
  // Each phase-out end equals the start plus the maximum divided by the phase-out rate, as the bulletin prints them
  const start = [[19130, 21530], [21530, 26310], [25110, 29900], [25110, 29900]], rate = [0.15, 0.2692, 0.3438, 0.3421];
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs(start[i][0] + T.PR.localEitc.max[i] / rate[i] - T.PR.localEitc.single[i]) < 3, 'single ' + i);
    assert.ok(Math.abs(start[i][1] + T.PR.localEitc.max[i] / rate[i] - T.PR.localEitc.joint[i]) < 3, 'joint ' + i);
  }
});
