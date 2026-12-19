import rules from './data/ay2026-27.json' with { type: 'json' };

export const assessmentYear = rules.assessment_year;
export const supportedYears = ['2026-27', '2025-26', '2101-02'];
const financialYears = { '2026-27':'2025-26', '2025-26':'2024-25', '2101-02':'2100-01' };
export function financialYearFor(year) { return financialYears[year]; }
export function hasTaxRules(year) { return Object.hasOwn(yearRules, year); }
const yearRules = {
  '2026-27': rules,
  '2025-26': {
    ...rules,
    assessment_year: '2025-26',
    financial_year: '2024-25',
    new_regime: {
      standard_deduction_salary: 75000,
      slabs: [[300000,0],[700000,.05],[1000000,.10],[1200000,.15],[1500000,.20],[null,.30]],
      rebate_87a: { income_threshold: 700000, max_rebate: 20000, marginal_relief: true }
    }
  }
};
export function getYearRules(year) {
  if (year === '2101-02') throw new Error('Tax rules are unavailable for FY 2100-01.');
  if (!Object.hasOwn(yearRules, year)) throw new Error('Unsupported assessment year.');
  return yearRules[year];
}
const round10 = n => Math.round(Math.floor(n) / 10) * 10;
export function slabTax(income, slabs) {
  let tax = 0, previous = 0;
  for (const [ceiling, rate] of slabs) {
    const top = Math.min(income, ceiling ?? Infinity);
    tax += Math.max(0, top - previous) * rate;
    if (ceiling === null || income <= ceiling) break;
    previous = ceiling;
  }
  return tax;
}

// Resident salaried individuals below 60, ordinary slab-rate income only.
export function compareTax({ salary, other, deduction80c, deduction80d }, year = assessmentYear) {
  const rules = getYearRules(year);
  const values = [salary, other, deduction80c, deduction80d];
  if (values.some(n => !Number.isFinite(n) || n < 0)) throw new Error('Enter non-negative amounts.');
  if (salary + other > 5000000) throw new Error('This estimator supports gross income up to ₹50 lakh.');
  function calculate(regime) {
    const config = rules[regime];
    const isOld = regime === 'old_regime';
    const standard = Math.min(salary, config.standard_deduction_salary);
    const deductions = isOld ? Math.min(deduction80c, 150000) + Math.min(deduction80d, 25000) : 0;
    const taxable = round10(Math.max(0, salary + other - standard - deductions));
    const beforeRebate = slabTax(taxable, isOld ? config.slabs_below_60 : config.slabs);
    const rebateConfig = config.rebate_87a;
    let rebate = 0;
    if (taxable <= rebateConfig.income_threshold) rebate = Math.min(beforeRebate, rebateConfig.max_rebate);
    else if (rebateConfig.marginal_relief) rebate = Math.max(0, beforeRebate - (taxable - rebateConfig.income_threshold));
    const tax = beforeRebate - rebate;
    const cess = tax * rules.cess;
    return { taxable, standard, deductions, beforeRebate, rebate, cess, total: round10(tax + cess) };
  }
  return { old: calculate('old_regime'), new: calculate('new_regime') };
}
