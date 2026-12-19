# Harshini Tax Studio

A responsive Indian income-tax planning workspace inspired by the supplied India ITR Copilot archive.

## Features

- Live old/new regime comparison for resident salaried individuals under 60, with ordinary income up to ₹50 lakh.
- AY 2026–27 slab rates, salary standard deductions, limited 80C and 80D inputs, section 87A rebate and marginal relief, and cess.
- Document readiness checklist saved in browser local storage.
- Manual source-to-source reconciliation with a ₹1 tolerance.
- Downloadable estimate and links to official tax guidance.

The calculator is a planning estimate. It excludes capital gains, business income, other deductions, and complex cases. Review actual filing figures with a qualified tax professional. No filing or document upload is performed. Calculator and ledger values remain in browser memory until the page is closed or refreshed.

## Run locally

    npm install
    npm run dev

## Verify and build

    npm test
    npm run build
    npm run preview

## Deploy

Import this repository into Vercel as a Vite project. The build command is `npm run build` and the output directory is `dist`. The included `vercel.json` provides these settings.

## Sources

The bundled `src/data/ay2026-27.json` comes from the supplied archive. The Income Tax Department provides [salaried individual guidance](https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1) and [AY 2026–27 ITR-2 FAQs](https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/itr-2/itr-2-faqs). Review the rules when updating the assessment year.

The original archive remains available in the local `source` directory and is excluded from Git and deployment.
