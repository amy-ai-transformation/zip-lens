import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareEstimate, comparePeriods, combinedMoe, CPI, GEOGRAPHY_NOTE, METRICS } from '../scripts/build-five-year-comparison.mjs';

test('CPI adjustment converts 2019 dollars and MOEs to 2024 dollars', () => {
  assert.ok(Math.abs(CPI.factor - 1.2269916333) < 1e-9);
  const metric = METRICS.find(m => m.key === 'inc');
  const result = compareEstimate(100, 10, 130, 12, metric);
  assert.ok(Math.abs(result.earlier - 122.6991633) < 1e-6);
  assert.ok(Math.abs(result.earlierMoe - 12.2699163) < 1e-6);
  assert.ok(Math.abs(result.change - 7.3008367) < 1e-6);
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
  assert.match(source, /role="status"/);
  assert.match(source, /setAttribute\('tabindex','0'\)/);
  assert.match(source, /ACS five-year estimates, changes and 90% margins of error/);
});
