import { supportedYears } from '../src/years.js';

const years = new Set(supportedYears);
const yearsWithTaxRules = new Set(['2025-26', '2026-27']);
const topics = new Set(['Salary', 'Bank interest', 'Investments and deductions', 'Capital gains', 'House property', 'Business or freelance income']);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST to generate a plan.' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'Invalid request.' }); }
  if (!body || !years.has(body.year) || !Array.isArray(body.topics) || !body.topics.length ||
      body.topics.length > topics.size || body.topics.some(t => !topics.has(t))) {
    return res.status(400).json({ error: 'Choose a supported year and income types.' });
  }
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ error: 'AI assistance is not configured yet.' });
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.GROQ_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        temperature: 0.3,
        max_completion_tokens: 900,
        messages: [
          { role: 'system', content: 'You help Indian taxpayers prepare documents. Give a concise, practical checklist based on the selected assessment year and income types. Explain what to verify and when to consult a chartered accountant. Do not calculate tax, invent deadlines, request identifiers, or claim to file a return. Use plain text with short bullet points.' + (yearsWithTaxRules.has(body.year) ? '' : ' This year has no verified tax rules in the application. Provide only general document organization suggestions and explicitly state that tax rules are unknown.') },
          { role: 'user', content: 'Assessment year: ' + body.year + '. Income types: ' + [...new Set(body.topics)].join(', ') + '.' }
        ]
      }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) return res.status(503).json({ error: 'The AI provider is unavailable. Please try again later.' });
    const data = await response.json();
    const plan = data.choices?.[0]?.message?.content?.trim();
    if (!plan) return res.status(503).json({ error: 'No plan was returned. Please try again.' });
    return res.status(200).json({ plan });
  } catch {
    return res.status(503).json({ error: 'The AI provider is unavailable. Please try again later.' });
  }
}
