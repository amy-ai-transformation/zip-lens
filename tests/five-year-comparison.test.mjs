import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareEstimate, comparePeriods, combinedMoe, CPI, GEOGRAPHY_NOTE, METRICS, COMPARISON_VARS, VARIABLE_BATCH_SIZE } from '../scripts/build-five-year-comparison.mjs';
import { parseRows } from '../scripts/refresh-census.mjs';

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
