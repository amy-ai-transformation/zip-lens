import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareEstimate, comparePeriods, combinedMoe, CPI, GEOGRAPHY_NOTE, METRICS, COMPARISON_VARS, VARIABLE_BATCH_SIZE } from '../scripts/build-five-year-comparison.mjs';
import { parseRows, moeProportion, moeSum, ratePercent, standardErrorFromMoe, confidenceInterval90, coefficientOfVariation, moeIndependentRatio, ACS_90_Z } from '../scripts/refresh-census.mjs';

test('comparison parsing preserves full estimate and MOE precision before calculations', () => {
  const variables = [
    'B01003_001','B01002_001','B19013_001','B19301_001','B17001_001','B17001_002',
    'B15003_001','B15003_022','B15003_023','B15003_024','B15003_025',
    'B25064_001','B25070_001','B25070_002','B25070_003','B25070_004','B25070_005','B25070_006','B25070_007','B25070_008','B25070_009','B25070_010','B25070_011',
    'B08013_001','B08303_001','B08201_001','B08201_002','B20002_001'
  ];
  const header = ['NAME', ...variables.flatMap(v => [v+'E',v+'M']), 'zip code tabulation area'];
  const values = Object.fromEntries(header.map(h => [h,'']));
  values.NAME = 'Test ZCTA';
  values['zip code tabulation area'] = '12345';
  values.B17001_001E = '3';
  values.B17001_001M = '0.3';
  values.B17001_002E = '1';
  values.B17001_002M = '0.2';
  values.B19013_001E = '1000.4';
  values.B19013_001M = '10.4';
  for (const k of ['B25070_002','B25070_003','B25070_004','B25070_005','B25070_006','B25070_007','B25070_008','B25070_009','B25070_010']) {
    values[k+'E'] = '10';
    values[k+'M'] = '1';
  }
  const rows = [header, header.map(h => values[h])];
  const precise = parseRows(rows,{round:false})['12345'];
  const rounded = parseRows(rows)['12345'];
  assert.equal(precise.inc,1000.4);
  assert.equal(precise.incM,10.4);
  assert.equal(precise.pov,100/3);
  assert.equal(rounded.pov,33.3);
  assert.equal(precise.rb,100*40/90);
  values.B17001_002M = '';
  const estimateWithoutMoe = parseRows([header,header.map(h=>values[h])],{round:false})['12345'];
  assert.equal(estimateWithoutMoe.pov,100/3);
  assert.equal(estimateWithoutMoe.povM,null);
});

test('Census API comparison batches stay within the 50-field request limit', () => {
  assert.ok(COMPARISON_VARS.length > VARIABLE_BATCH_SIZE);
  for (let i=0;i<COMPARISON_VARS.length;i+=VARIABLE_BATCH_SIZE) {
    const batch=COMPARISON_VARS.slice(i,i+VARIABLE_BATCH_SIZE);
    assert.ok(1 + 2*batch.length <= 50);
  }
});

test('Census-recommended R-CPI-U-RS adjustment converts 2019 dollars and MOEs to 2024 dollars', () => {
  assert.ok(Math.abs(CPI.factor - 1.23070782) < 1e-8);
  const metric = METRICS.find(m => m.key === 'inc');
  const result = compareEstimate(100, 10, 130, 12, metric);
  assert.ok(Math.abs(result.earlier - 123.070782) < 1e-6);
  assert.ok(Math.abs(result.earlierMoe - 12.3070782) < 1e-6);
  assert.ok(Math.abs(result.change - 6.929218) < 1e-6);
});

test('non-dollar percentage measures retain percentage-point changes', () => {
  const metric = METRICS.find(m => m.key === 'pov');
  const result = compareEstimate(20, 2, 17, 1, metric);
  assert.equal(result.change, -3);
  assert.equal(result.unit, 'percent');
  assert.equal(result.kind, 'percentage-points');
  assert.equal(result.significant, true);
});

test('combined 90 percent MOE uses root-sum-square and requires both MOEs', () => {
  assert.equal(combinedMoe(3,4),5);
  assert.equal(combinedMoe(3,null),null);
});

test('a point estimate shift is not called statistically different when it is within combined MOE', () => {
  const metric = METRICS.find(m => m.key === 'pov');
  const result = compareEstimate(20, 3, 22, 3, metric);
  assert.equal(result.change,2);
  assert.equal(result.changeMoe,Math.sqrt(18));
  assert.equal(result.significant,false);
  assert.equal(result.status,'not-statistically-different-at-90-percent');
});

test('missing estimate or MOE is never imputed', () => {
  const metric = METRICS.find(m => m.key === 'inc');
  const noMoe = compareEstimate(10,null,12,2,metric);
  assert.equal(noMoe.earlier,10 * CPI.factor);
  assert.equal(noMoe.later,12);
  assert.equal(noMoe.change,12 - 10 * CPI.factor);
  assert.equal(noMoe.changeMoe,null);
  assert.equal(noMoe.status,'uncertainty-unavailable');
  assert.equal(compareEstimate(null,2,12,2,metric).change,null);
});

test('ZCTA records keep explicit geography caveats and missing-period flags', () => {
  const result = comparePeriods({'12345':{pov:20,povM:2}}, {'12345':{pov:18,povM:2},'99999':{pov:10,povM:1}});
  assert.equal(result['12345'].geographyWarning,true);
  assert.equal(result['99999'].metrics.pov.status,'geography-not-returned-in-both-periods');
  assert.equal(result['99999'].metrics.pov.later,10);
  assert.equal(result['99999'].metrics.pov.earlier,null);
  assert.match(GEOGRAPHY_NOTE,/different ZCTA boundary vintages/);
});

test('comparison interface explains inflation adjustment, MOE and uncertainty in text', () => {
  const source = readFileSync(new URL('../src/comparison.js', import.meta.url), 'utf8');
  assert.match(source, /adjusted to 2024 dollars/);
  assert.match(source, /90% MOE of change/);
  assert.match(source, /√\(MOE₁² \+ MOE₂²\)/);
  assert.match(source, /different ZCTA boundary vintages|ZCTA boundaries can change/);
  assert.match(source, /population-control and weighting changes/);
  assert.match(source, /do not account for covariance between component estimates/);
  assert.match(source, /role="status"/);
  assert.match(source, /setAttribute\('tabindex','0'\)/);
  assert.match(source, /ACS five-year estimates, changes and 90% margins of error/);
});


test('derived proportion MOE follows the Census handbook formula and conservative fallback', () => {
  // When the subtraction term is non-negative, use the difference of squared terms.
  const standard = moeProportion(40, 4, 100, 5);
  const p = 0.4;
  assert.ok(Math.abs(standard - Math.sqrt(4 ** 2 - p ** 2 * 5 ** 2) / 100) < 1e-12);

  // When the subtraction term is negative, use the prescribed sum fallback.
  const fallback = moeProportion(90, 2, 100, 20);
  assert.ok(Math.abs(fallback - Math.sqrt(2 ** 2 + 0.9 ** 2 * 20 ** 2) / 100) < 1e-12);
});

test('derived proportion MOE rejects unusable denominators and missing inputs', () => {
  assert.equal(moeProportion(10, 1, 0, 1), null);
  assert.equal(moeProportion(10, null, 100, 1), null);
  assert.equal(moeProportion(null, 1, 100, 1), null);
  assert.equal(moeProportion(10, 1, 100, null), null);
});

test('ACS parser applies the intended universe and ratio formulas across derived measures', () => {
  const vars = [
    'B17001_001','B17001_002',
    'B15003_001','B15003_022','B15003_023','B15003_024','B15003_025',
    'B25070_001','B25070_002','B25070_003','B25070_004','B25070_005','B25070_006',
    'B25070_007','B25070_008','B25070_009','B25070_010','B25070_011',
    'B08013_001','B08303_001','B08201_001','B08201_002'
  ];
  const header = ['NAME', ...vars.flatMap(v => [v + 'E', v + 'M']), 'zip code tabulation area'];
  const values = Object.fromEntries(header.map(h => [h, '']));
  values.NAME = 'Formula Test ZCTA';
  values['zip code tabulation area'] = '54321';
  const put = (variable, estimate, moe) => {
    values[variable + 'E'] = String(estimate);
    values[variable + 'M'] = String(moe);
  };

  put('B17001_001', 100, 5);
  put('B17001_002', 20, 3);
  put('B15003_001', 200, 8);
  put('B15003_022', 10, 1);
  put('B15003_023', 5, 1);
  put('B15003_024', 3, 1);
  put('B15003_025', 2, 1);

  // Ten mutually exclusive rent-burden categories form the denominator;
  // categories 007–010 are the 30%+ numerator.
  for (const [v, e, m] of [
    ['B25070_002',10,1],['B25070_003',10,1],['B25070_004',10,1],
    ['B25070_005',10,1],['B25070_006',10,1],['B25070_007',10,1],
    ['B25070_008',10,1],['B25070_009',10,1],['B25070_010',10,1]
  ]) put(v,e,m);
  put('B25070_001', 100, 6);
  put('B25070_011', 10, 2);

  put('B08013_001', 12000, 300);
  put('B08303_001', 400, 20);
  put('B08201_001', 100, 5);
  put('B08201_002', 25, 3);

  const parsed = parseRows([header, header.map(h => values[h])], { round:false })['54321'];
  const eduMoe = Math.sqrt(1 ** 2 + 1 ** 2 + 1 ** 2 + 1 ** 2);
  const rentDenMoe = Math.sqrt(9);
  const rentNumMoe = Math.sqrt(4);
  assert.equal(parsed.pov, 20);
  assert.ok(Math.abs(parsed.povM - 100 * moeProportion(20, 3, 100, 5)) < 1e-12);
  assert.equal(parsed.ba, 10);
  assert.ok(Math.abs(parsed.baM - 100 * moeProportion(20, eduMoe, 200, 8)) < 1e-12);
  assert.equal(parsed.rb, 100 * 40 / 90);
  assert.ok(Math.abs(parsed.rbM - 100 * moeProportion(40, rentNumMoe, 90, rentDenMoe)) < 1e-12);
  assert.equal(parsed.com, 30);
  assert.ok(Math.abs(parsed.comM - Math.sqrt(300 ** 2 + 30 ** 2 * 20 ** 2) / 400) < 1e-12);
  assert.equal(parsed.nov, 25);
  assert.ok(Math.abs(parsed.novM - 100 * moeProportion(25, 3, 100, 5)) < 1e-12);
});

test('ACS parser leaves derived estimates unavailable for zero denominators', () => {
  const vars = ['B17001_001','B17001_002'];
  const header = ['NAME', ...vars.flatMap(v => [v + 'E', v + 'M']), 'zip code tabulation area'];
  const values = {
    NAME:'Zero denominator ZCTA',
    'zip code tabulation area':'00001',
    B17001_001E:'0', B17001_001M:'1',
    B17001_002E:'0', B17001_002M:'1'
  };
  const parsed = parseRows([header, header.map(h => values[h] ?? '')], { round:false })['00001'];
  assert.equal(parsed.pov, null);
  assert.equal(parsed.povM, null);
});


test('ACS statistical toolkit helpers calculate rates, standard errors, confidence intervals and CV', () => {
  assert.equal(ACS_90_Z, 1.645);
  assert.equal(ratePercent(25, 100), 25);
  assert.equal(ratePercent(0, 100), 0);
  assert.equal(ratePercent(1, 0), null);
  assert.equal(ratePercent(-1, 10), null);
  assert.equal(ratePercent(1, Infinity), null);

  assert.ok(Math.abs(standardErrorFromMoe(16.45) - 10) < 1e-12);
  assert.equal(standardErrorFromMoe(-1), null);
  assert.deepEqual(confidenceInterval90(50, 4), { lower:46, upper:54 });
  assert.equal(confidenceInterval90(50, null), null);

  assert.ok(Math.abs(coefficientOfVariation(100, 16.45) - 0.1) < 1e-12);
  assert.equal(coefficientOfVariation(0, 10), null);
  assert.equal(coefficientOfVariation(100, -1), null);
});

test('ACS MOE aggregation and independent-ratio helpers validate their inputs', () => {
  assert.equal(moeSum([3, 4]), 5);
  assert.equal(moeSum([]), null);
  assert.equal(moeSum([3, -1]), null);
  assert.equal(moeSum([3, NaN]), null);

  const expected = Math.sqrt(300 ** 2 + 30 ** 2 * 20 ** 2) / 400;
  assert.ok(Math.abs(moeIndependentRatio(12000, 300, 400, 20) - expected) < 1e-12);
  assert.equal(moeIndependentRatio(10, 1, 0, 2), null);
  assert.equal(moeIndependentRatio(10, null, 5, 2), null);
});


test('five-year comparison states that the dataset is unpublished without inventing estimates', () => {
  const source = readFileSync(new URL('../src/comparison.js', import.meta.url), 'utf8');
  assert.match(source, /Comparison dataset is not published yet/);
  assert.match(source, /No estimates have been invented/);
  assert.match(source, /separate Census download and review/);
  assert.match(source, /2015–2019 with 2020–2024/);
  assert.match(source, /R-CPI-U-RS inflation research series/);
  assert.match(source, /https:\/\/www\.bls\.gov\/cpi\/research-series\/r-cpi-u-rs-home\.htm/);
});
