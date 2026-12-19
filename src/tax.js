import rules from './data/ay2026-27.json' with { type: 'json' };

export const assessmentYear = rules.assessment_year;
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
export function compareTax({ salary, other, deduction80c, deduction80d }) {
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
