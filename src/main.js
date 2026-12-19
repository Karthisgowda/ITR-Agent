import './style.css';
import { icon } from './icons.js';
import { compareTax, assessmentYear, supportedYears, financialYearFor, hasTaxRules } from './tax.js';

const app = document.querySelector('#app');
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nav = [
  ['overview','grid','Overview'], ['calculator','calc','Tax calculator'],
  ['checklist','list','Document checklist'], ['ledger','layers','Reconciliation'],
  ['assistant','spark','AI preparation'], ['resources','book','Resources']
];
let view = 'overview';
let selectedYear = assessmentYear;
try {
  const savedYear = localStorage.getItem('harshini-year');
  if (supportedYears.includes(savedYear)) selectedYear = savedYear;
} catch {}
let values = { salary: 1200000, other: 25000, deduction80c: 150000, deduction80d: 25000 };
const yearSessions = {};
const checklist = [
  ['Form 16', 'Salary and tax deducted by your employer'],
  ['AIS / TIS', 'Annual information and transaction summary'],
  ['Form 26AS', 'Tax credits and tax deducted at source'],
  ['Bank interest certificates', 'Savings and fixed-deposit interest'],
  ['Investment proofs', 'Eligible 80C investments and payments'],
  ['Health insurance receipts', 'Premiums for eligible 80D claims'],
  ['Broker capital gains statement', 'If you sold shares or mutual funds'],
  ['Home loan certificate', 'If you claim eligible housing deductions']
];
function checklistKey(year) { return year === '2026-27' ? 'harshini-checklist' : 'harshini-checklist-' + year; }
function loadChecklist(year) {
  try { return new Set(JSON.parse(localStorage.getItem(checklistKey(year)) || '[]')); }
  catch { return new Set(); }
}
let checked = loadChecklist(selectedYear);
let ledger = [];
const art = `<svg class="hero-art" viewBox="0 0 240 160" aria-hidden="true">
  <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e0dcff"/></linearGradient></defs>
  <circle cx="127" cy="80" r="66" fill="#fff" opacity=".09"/><circle cx="127" cy="80" r="53" fill="none" stroke="#fff" opacity=".16"/>
  <g transform="translate(67 21) rotate(-11 48 60)"><rect x="4" y="5" width="89" height="116" rx="9" fill="#9083e9"/><rect width="89" height="116" rx="9" fill="url(#paper)"/>
  <rect x="12" y="15" width="30" height="6" rx="3" fill="#7567d5"/><rect x="12" y="29" width="63" height="3" rx="1.5" fill="#b4aaf1"/>
  <rect x="12" y="39" width="48" height="3" rx="1.5" fill="#b4aaf1"/>
  <rect x="13" y="75" width="10" height="23" rx="2" fill="#aa9ef5"/><rect x="29" y="63" width="10" height="35" rx="2" fill="#8272e3"/><rect x="45" y="54" width="10" height="44" rx="2" fill="#6553cb"/><rect x="61" y="69" width="10" height="29" rx="2" fill="#9689ed"/></g>
  <g transform="translate(145 88) rotate(9)"><rect x="2" y="3" width="48" height="48" rx="13" fill="#8d70c0"/><rect width="48" height="48" rx="13" fill="#ffda8b"/><path d="m12 25 8 8 16-19" fill="none" stroke="#77501b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
  <path d="m183 26 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fbd791"/><circle cx="43" cy="108" r="3" fill="#b9aaff"/></svg>`;

function shell() {
  app.innerHTML = `<div class="layout">
    <aside class="sidebar">
      <div class="brand"><div class="brand-mark">${icon('chart',25)}</div><div><strong>Harshini</strong><span>Tax Studio</span></div></div>
      <div class="nav-label">WORKSPACE</div>
      <nav aria-label="Workspace">${nav.map(([id,ic,label]) => `<button class="nav-item ${id===view?'active':''}" data-view="${id}">${icon(ic)}<span>${label}</span></button>`).join('')}</nav>
      <div class="side-bottom"><div class="year-icon">${icon('calendar',19)}</div><div><strong>Financial year</strong><span id="financial-year"></span></div></div>
    </aside>
    <div class="workspace"><header class="topbar"><div class="crumb">Workspace <span>/</span> <b id="crumb-current"></b></div>
      <label class="year-picker">${icon('calendar',17)} <span>Financial year</span><select id="year-select" aria-label="Financial year and assessment year">${supportedYears.map(y=>`<option value="${y}" ${y===selectedYear?'selected':''}>FY ${financialYearFor(y)} · AY ${y}</option>`).join('')}</select></label></header>
    <main id="content"></main><footer>Harshini Tax Studio <span>·</span> Planning estimates for India</footer></div></div>`;
  app.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; render(); });
  document.querySelector('#year-select').onchange = e => {
    const next = e.target.value;
    if (!supportedYears.includes(next) || next === selectedYear) return;
    yearSessions[selectedYear] = { values, ledger };
    selectedYear = next;
    ({ values, ledger } = yearSessions[next] || { values: { salary:0, other:0, deduction80c:0, deduction80d:0 }, ledger:[] });
    checked = loadChecklist(next);
    try { localStorage.setItem('harshini-year', next); } catch {}
    render();
  };
  render();
}
function heading(kicker, title, desc) {
  return `<div class="page-heading"><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>`;
}
function field(key, label, hint, max='') {
  return `<label class="field"><span>${label}</span><div class="input-wrap"><b>₹</b><input type="number" min="0" step="1" ${max?`max="${max}"`:''} data-field="${key}" value="${values[key]}"></div><small>${hint}</small></label>`;
}
function calculator() {
  if (!hasTaxRules(selectedYear)) return `<section class="calculator-section"><div class="card form-card"><div class="card-heading"><div class="small-icon">${icon('calendar')}</div><div><h3>FY ${financialYearFor(selectedYear)} planning</h3><p>AY ${selectedYear}</p></div></div><p>Tax rules for this future year are unavailable. The calculator will be available when verified rules are added. You can still use the checklist, reconciliation and AI preparation guide.</p></div></section>`;
  return `<section class="calculator-section"><div class="section-title"><div><div class="eyebrow">PLANNING TOOL</div><h2>Regime comparison</h2></div><span class="pill">Live estimate</span></div>
    <div class="calc-grid"><div class="card form-card"><div class="card-heading"><div class="small-icon">${icon('calc')}</div><div><h3>Income details</h3><p>Enter annual amounts in rupees.</p></div></div>
    <div class="fields">${field('salary','Gross salary','Before standard deduction')}${field('other','Other income','Interest and other slab-rate income')}${field('deduction80c','Section 80C','Eligible amount, capped at ₹1,50,000',150000)}${field('deduction80d','Section 80D','Self / family premium, up to ₹25,000',25000)}</div>
    <div class="note">${icon('info',16)} Resident salaried individuals under 60. Gross income up to ₹50 lakh. Excludes capital gains and business income.</div></div>
    <div id="results" class="card result-card" aria-live="polite"></div></div></section>`;
}
function updateResults() {
  const el = document.querySelector('#results');
  if (!el) return;
  try {
    const { old, new: modern } = compareTax(values, selectedYear);
    const diff = Math.abs(old.total-modern.total);
    const winner = diff === 0 ? 'Both regimes tie' : old.total < modern.total ? 'Old regime saves' : 'New regime saves';
    const max = Math.max(old.total, modern.total, 1);
    el.innerHTML = `<div class="result-label">${icon('spark',17)} ESTIMATED SAVINGS</div>
      <div class="saving">${money(diff)}</div><div class="saving-caption">${winner}</div>
      <div class="divider"></div><h3>Tax comparison</h3><p class="result-sub">Including 4% health and education cess</p>
      ${[['New regime',modern,'new'],['Old regime',old,'old']].map(([label,r,cls]) => `<div class="bar-row"><div><b>${label}</b><strong>${money(r.total)}</strong></div><div class="track"><i class="${cls}" style="width:${r.total/max*100}%"></i></div><small>Taxable income · ${money(r.taxable)}</small></div>`).join('')}
      <button class="outline-btn" id="export-estimate">${icon('download',17)} Export estimate</button>`;
    document.querySelector('#export-estimate').onclick = () => download('harshini-tax-estimate.txt', `Harshini Tax Studio · AY ${selectedYear}\nGross salary: ${money(values.salary)}\nOther income: ${money(values.other)}\n80C: ${money(values.deduction80c)}\n80D: ${money(values.deduction80d)}\nNew regime: ${money(modern.total)}\nOld regime: ${money(old.total)}\n${winner}: ${money(diff)}\nEstimate for resident salaried individuals under 60 with ordinary income up to ₹50 lakh. Review before filing.\n`);
  } catch (err) { el.innerHTML = `<div class="result-label">ESTIMATE UNAVAILABLE</div><p>${escapeHTML(err.message)}</p>`; }
}
function download(name, content) {
  const url = URL.createObjectURL(new Blob([content], {type:'text/plain;charset=utf-8'}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
function render() {
  document.querySelector('#financial-year').textContent = 'FY ' + financialYearFor(selectedYear);
  app.querySelectorAll('[data-view]').forEach(b => { b.classList.toggle('active', b.dataset.view===view); b.setAttribute('aria-current', b.dataset.view===view?'page':'false'); });
  document.querySelector('#crumb-current').textContent = nav.find(n=>n[0]===view)[2];
  const content = document.querySelector('#content');
  if (view === 'overview' || view === 'calculator') {
    content.innerHTML = (view === 'overview' ? `<section class="hero"><div class="hero-copy"><div class="hero-badge">${icon('spark',15)} TAX PREPARATION WORKSPACE</div><h1>Your tax year,<br>organized.</h1><p>Compare tax regimes, organize documents and reconcile income in one focused workspace.</p><button class="hero-btn" id="open-checklist">Open document checklist ${icon('arrow',17)}</button></div>${art}</section>` : heading('PLANNING TOOL','Tax calculator','Compare old and new regimes for a salaried resident individual.')) + calculator();
    const open = document.querySelector('#open-checklist');
    if (open) open.onclick = () => { view='checklist'; render(); };
    content.querySelectorAll('[data-field]').forEach(input => input.oninput = () => {
      values[input.dataset.field] = input.value === '' ? 0 : Number(input.value);
      updateResults();
    });
    updateResults();
  } else if (view === 'checklist') renderChecklist(content);
  else if (view === 'ledger') renderLedger(content);
  else if (view === 'assistant') renderAssistant(content);
  else renderResources(content);
  window.scrollTo(0,0);
}
function renderChecklist(content) {
  const count = checklist.filter((_,i)=>checked.has(i)).length;
  content.innerHTML = heading('PREPARATION','Document checklist','Track the documents you have gathered for your return.') +
    `<section class="card checklist-card"><div class="section-title"><h2>Document readiness</h2><span class="pill">${count} of ${checklist.length} ready</span></div>
    <div class="track progress"><i class="old" style="width:${count/checklist.length*100}%"></i></div>
    ${checklist.map(([name,desc],i)=>`<label class="check-row"><input type="checkbox" data-check="${i}" ${checked.has(i)?'checked':''}><span><b>${name}</b><small>${desc}</small></span></label>`).join('')}
    <p class="muted">Checklist progress is saved in this browser. Document contents are never requested.</p></section>`;
  content.querySelectorAll('[data-check]').forEach(el => el.onchange = () => {
    const i = Number(el.dataset.check); el.checked ? checked.add(i) : checked.delete(i);
    try { localStorage.setItem(checklistKey(selectedYear), JSON.stringify([...checked])); } catch {}
    renderChecklist(content);
  });
}
function renderLedger(content) {
  const difference = ledger.reduce((a,r)=>a+r.first-r.second,0);
  const mismatches = ledger.filter(r=>Math.abs(r.first-r.second)>1).length;
  content.innerHTML = heading('PREPARATION','Income reconciliation','Compare the same amount across two documents. Entries stay in this session.') +
    `<section class="card ledger-card"><h2>Add a comparison</h2><form id="ledger-form" class="ledger-form">
    <label class="field"><span>Income item</span><input name="name" required maxlength="80" placeholder="e.g. Employer salary"></label>
    <label class="field"><span>Form 16 / source A (₹)</span><input name="first" type="number" min="0" step="0.01" required></label>
    <label class="field"><span>AIS / source B (₹)</span><input name="second" type="number" min="0" step="0.01" required></label>
    <button class="primary-btn">${icon('plus',17)} Add comparison</button></form></section>
    <section class="card ledger-card"><div class="section-title"><h2>Comparison ledger</h2><span class="pill">${mismatches} to review</span></div>
    ${ledger.length ? `<div class="table-wrap"><table><thead><tr><th>Item</th><th>Source A</th><th>Source B</th><th>Result</th><th></th></tr></thead><tbody>${ledger.map((r,i)=>`<tr><td>${escapeHTML(r.name)}</td><td>${money(r.first)}</td><td>${money(r.second)}</td><td><span class="status ${Math.abs(r.first-r.second)>1?'warn':''}">${Math.abs(r.first-r.second)>1?'Review':'Matched'}</span></td><td><button class="icon-btn" data-remove="${i}" aria-label="Remove comparison">${icon('trash',17)}</button></td></tr>`).join('')}</tbody></table></div><p class="muted">Net difference · ${money(difference)}. Matching tolerance is ₹1 per row.</p>` : '<p class="muted">Add a comparison to start your ledger.</p>'}</section>`;
  content.querySelector('#ledger-form').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    ledger.push({name:String(f.get('name')).trim(), first:Number(f.get('first')), second:Number(f.get('second'))});
    renderLedger(content);
  };
  content.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{ledger.splice(Number(b.dataset.remove),1);renderLedger(content);});
}
function renderAssistant(content) {
  const topics = ['Salary', 'Bank interest', 'Investments and deductions', 'Capital gains', 'House property', 'Business or freelance income'];
  content.innerHTML = heading('AI ASSISTANCE','AI preparation guide','Create a personalized document-gathering plan for your selected assessment year.') +
    `<section class="card ledger-card"><div class="card-heading"><div class="small-icon">${icon('spark')}</div><div><h3>Build your preparation plan</h3><p>AY ${selectedYear} · Select the income types that apply.</p></div></div>
    ${!hasTaxRules(selectedYear) ? '<p class="note">Future-year plans are general preparation suggestions. Tax rules for this year have not been verified.</p>' : ''}
    <form id="ai-form"><div class="topic-grid">${topics.map((t,i)=>`<label class="check-row"><input type="checkbox" name="topic" value="${i}"><span><b>${t}</b></span></label>`).join('')}</div>
    <p class="note">${icon('info',16)} Generating a plan sends the selected income types and assessment year to Groq. Avoid entering personal information.</p>
    <button class="primary-btn" id="generate-plan">${icon('spark',17)} Generate AI plan</button></form></section>
    <section class="card ledger-card" id="ai-result" aria-live="polite" hidden></section>`;
  const form = content.querySelector('#ai-form');
  form.onsubmit = async e => {
    e.preventDefault();
    const chosen = new FormData(form).getAll('topic').map(i=>topics[Number(i)]).filter(Boolean);
    const result = content.querySelector('#ai-result');
    const button = content.querySelector('#generate-plan');
    result.hidden = false;
    if (!chosen.length) { result.textContent = 'Select at least one income type first.'; return; }
    button.disabled = true;
    result.textContent = 'Generating your preparation plan…';
    try {
      const response = await fetch('/api/assistant', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ year:selectedYear, topics:chosen }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The AI service is unavailable.');
      result.innerHTML = '<h2>Preparation plan</h2><div class="ai-text"></div><p class="muted">AI-generated guidance can contain mistakes. Check official guidance or consult a qualified tax professional.</p>';
      result.querySelector('.ai-text').textContent = data.plan;
    } catch (err) { result.textContent = err.message || 'The AI service is unavailable.'; }
    finally { button.disabled = false; }
  };
}
function renderResources(content) {
  content.innerHTML = heading('REFERENCE','Tax resources','Use official guidance to review your estimates and filing requirements.') +
    `<section class="card ledger-card resources"><h2>Official references</h2>
    <a href="https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1" target="_blank" rel="noopener">Salaried individuals · AY 2026–27 ${icon('arrow',17)}</a>
    <a href="https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/itr-2/itr-2-faqs" target="_blank" rel="noopener">ITR-2 FAQs ${icon('arrow',17)}</a>
    <a href="https://www.incometax.gov.in/iec/foportal/" target="_blank" rel="noopener">Income Tax e-Filing portal ${icon('arrow',17)}</a>
    <a href="https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-3" target="_blank" rel="noopener">Salaried individuals · AY 2025–26 ${icon('arrow',17)}</a>
    <p class="note">${icon('info',16)} Estimates are for planning. Review your return with a qualified tax professional when needed.</p></section>`;
}
shell();

