import test from 'node:test';
import assert from 'node:assert/strict';
import { compareTax, slabTax, financialYearFor, hasTaxRules, supportedYears } from './tax.js';

const estimate = (salary, other=0, deduction80c=0, deduction80d=0) =>
  compareTax({ salary, other, deduction80c, deduction80d });

test('slab boundaries and progressive rates', () => {
  assert.equal(slabTax(900000, [[400000,0],[800000,.05],[1200000,.1],[null,.3]]), 30000);
});
test('standard deduction and new regime rebate', () => {
  const r = estimate(1275000);
  assert.equal(r.new.taxable, 1200000);
  assert.equal(r.new.total, 0);
});
test('new regime marginal relief above rebate threshold', () => {
  const r = estimate(1300000);
  assert.equal(r.new.total, 26000);
});
test('old regime deductions and cess', () => {
  const r = estimate(1200000,25000,150000,25000);
  assert.equal(r.old.taxable, 1000000);
  assert.equal(r.old.total, 117000);
  assert.equal(r.new.total, 0);
});
test('deduction caps and zero income', () => {
  assert.equal(estimate(0).old.total, 0);
  assert.equal(estimate(1000000,0,999999,999999).old.deductions, 175000);
});
test('rejects unsupported amounts', () => {
  assert.throws(()=>estimate(-1));
  assert.throws(()=>estimate(5000001));
  assert.throws(()=>estimate(NaN));
});
test('assessment year changes the applicable slabs', () => {
  const inputs = { salary:1200000, other:0, deduction80c:0, deduction80d:0 };
  assert.equal(compareTax(inputs, '2025-26').new.total, 71500);
  assert.equal(compareTax(inputs, '2026-27').new.total, 0);
  assert.equal(compareTax({ ...inputs, salary:775000 }, '2025-26').new.total, 0);
  assert.throws(()=>compareTax(inputs, '2030-31'));
});
test('future financial year is available for planning without invented tax rules', () => {
  assert.ok(supportedYears.includes('2101-02'));
  assert.equal(financialYearFor('2101-02'), '2100-01');
  assert.equal(hasTaxRules('2101-02'), false);
  assert.throws(()=>compareTax({salary:0,other:0,deduction80c:0,deduction80d:0}, '2101-02'), /unavailable/);
});
test('every financial year through 2100-01 is selectable in order', () => {
  assert.equal(supportedYears.length, 77);
  for (let i = 0; i < supportedYears.length; i++) {
    const start = 2024 + i;
    const label = `${start}-${String((start + 1) % 100).padStart(2,'0')}`;
    assert.equal(financialYearFor(supportedYears[i]), label);
    if (i > 1) {
      assert.equal(hasTaxRules(supportedYears[i]), false);
      assert.throws(()=>compareTax({salary:0,other:0,deduction80c:0,deduction80d:0}, supportedYears[i]), /unavailable/);
    }
  }
  assert.equal(financialYearFor(supportedYears.at(-1)), '2100-01');
});
