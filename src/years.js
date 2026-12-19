export const firstFinancialYear = 2024;
export const lastFinancialYear = 2100;
const suffix = year => String(year % 100).padStart(2, '0');
const yearRange = year => `${year}-${suffix(year + 1)}`;

// The assessment-year label follows the financial year by one year.
export const supportedYears = Array.from(
  { length: lastFinancialYear - firstFinancialYear + 1 },
  (_, i) => yearRange(firstFinancialYear + i + 1)
);
const financialYears = Object.fromEntries(supportedYears.map((year, i) =>
  [year, yearRange(firstFinancialYear + i)]
));
export function financialYearFor(year) {
  return Object.hasOwn(financialYears, year) ? financialYears[year] : undefined;
}
