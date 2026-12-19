/* AI platforms: turn Sidecar Copilot on or off, and bring your own AI platform (own tokens, own network) */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const V = SC.views;
const pill = (t, cls) => `<span class="badge ${cls || ''}">${esc(t)}</span>`;

/* ---------- settings (config/ai) ---------- */
store.ai = () => store.data.config.find((c) => c.id === 'ai') || { id: 'ai', copilot: 'On', provider: '', model: '', endpoint: '', redact: 'No', notes: '' };
SC.copilotOn = () => store.ai().copilot !== 'Off';

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI (API)', kind: 'OpenAI Chat Completions API', key: 'OPENAI_API_KEY' },
  { id: 'azure', name: 'Microsoft Azure OpenAI', kind: 'Azure OpenAI deployment in your tenant', key: 'AZURE_OPENAI_API_KEY' },
  { id: 'anthropic', name: 'Anthropic Claude (your own API account)', kind: 'Claude Messages API', key: 'ANTHROPIC_API_KEY' },
  { id: 'gemini', name: 'Google Gemini', kind: 'Gemini API (use Vertex AI for in-tenant Google Cloud)', key: 'GEMINI_API_KEY' },
  { id: 'bedrock', name: 'Amazon Bedrock', kind: 'Bedrock Converse API with your AWS credentials (Claude, Llama, Mistral, Titan…)', key: 'AWS credentials' },
  { id: 'mistral', name: 'Mistral AI', kind: 'Mistral Chat Completions API', key: 'MISTRAL_API_KEY' },
  { id: 'selfhosted', name: 'Self-hosted, behind your firewall', kind: 'Any OpenAI-compatible server: Ollama, vLLM, LM Studio, LiteLLM, NVIDIA NIM', key: 'optional' },
  { id: 'chatapp', name: 'Chat app, no code', kind: 'ChatGPT Enterprise, Microsoft 365 Copilot, Gemini for Workspace, Claude for Work', key: 'none' },
  { id: 'other', name: 'Other OpenAI-compatible endpoint', kind: 'Any gateway that accepts /v1/chat/completions', key: 'API_KEY' }
];
const provName = (id) => (PROVIDERS.find((p) => p.id === id) || { name: 'your AI platform' }).name;

const QUERIES = [
  { id: 'weekly', name: 'Weekly growth review', task: 'Review this week’s checklists, KPIs, evidence and decisions. Find what is overdue, at risk or under-evidenced, and propose specific status, next-action, owner and date changes for the checklist items that need them most (up to 10).' },
  { id: 'exec', name: 'Executive OKR & risk review', task: 'Review executive responsibilities, OKRs, risks, budgets and the operating cadence for the CFO, COO, CGO, CMO, CTO and CHRO. Flag what is off track and propose changes to the executive responsibilities that would most improve the quarter (up to 10).' },
  { id: 'pipeline', name: 'Pipeline & bid/no-bid review', task: 'Review the capture pipeline, contracts and compliance. Summarise weighted pipeline health, the pursuits that most deserve proposal spend, deadlines at risk and renewals due. Propose checklist changes only where the data supports them.' },
  { id: 'custom', name: 'Your own question', task: '' }
];

/* ---------- context pack: only sections this person may see ---------- */
const PEOPLE_KEY = 'sidecar-cgo-ai-people';
const PERSON_FIELDS = ['owner', 'propOwner', 'approvedBy', 'maker', 'contact', 'signer', 'cfo', 'coo', 'cgo', 'cmo', 'cto', 'chro'];
const DROP = ['updatedBy', 'updatedById', 'order', 'extId'];
const can = (id) => !SC.access || SC.access.can(id);
const pick = (o, keys) => { const r = {}; keys.forEach((k) => { if (o[k] !== undefined && o[k] !== '' && o[k] !== null) r[k] = o[k]; }); return r; };
function buildPack() {
  const d = store.data, co = store.company(), pack = { generatedBy: 'Sidecar AI', generatedAt: SC.nowISO(), today: SC.todayStr(), company: pick(co, ['name', 'stage', 'model', 'govcon', 'naics']), sections: [] };
  const add = (id, key, rows) => { if (!can(id) || !rows.length) return; pack.sections.push(id); pack[key] = (pack[key] || []).concat(rows.slice(0, 150)); };
  const openItem = (i) => !['Complete', 'Not Applicable'].includes(i.status);
  const itemKeys = ['id', 'cat', 'workstream', 'item', 'dod', 'owner', 'status', 'priority', 'targetDate', 'kpi', 'actual', 'nextAction'];
  SC.CATS.forEach((cat) => add(SC.CAT_KEY[cat], 'checklists', d.items.filter((i) => i.cat === cat && openItem(i)).map((i) => Object.assign(pick(i, itemKeys), { health: SC.health(i) }))));
  SC.ROLE_CATS.forEach((cat) => add(cat === 'Foundation' ? 'foundation' : cat.toLowerCase(), 'checklists', d.roleitems.filter((i) => i.cat === cat && openItem(i)).map((i) => Object.assign(pick(i, itemKeys), { health: SC.health(i) }))));
  add('evidence', 'evidence', d.evidence.slice(-40).map((e) => pick(e, ['id', 'date', 'sourceType', 'sourceName', 'category', 'recordType', 'metric', 'cur', 'prior', 'unit', 'narrative', 'owner', 'reviewStatus'])));
  add('decisions', 'decisions', d.decisions.slice(-25).map((x) => pick(x, ['id', 'date', 'category', 'checklistRef', 'decision', 'maker', 'rationale', 'approved', 'reviewDate', 'result'])));
  add('recommendations', 'pendingRecommendations', d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').map((r) => pick(r, ['id', 'checklistId', 'propStatus', 'summary', 'propNext'])));
  add('kpis', 'kpis', d.kpis.slice().sort((a, b) => String(b.week).localeCompare(String(a.week))).slice(0, 80).map((k) => pick(k, ['week', 'category', 'kpi', 'target', 'actual', 'unit', 'status', 'owner'])));
  add('okrs', 'okrs', d.okrs.map((o) => Object.assign(pick(o, ['id', 'role', 'quarter', 'objective', 'owner', 'krs']), { progress: Math.round((SC.okrCalc(o).prog || 0) * 100) + '%', status: SC.okrCalc(o).status })));
  add('risks', 'risks', d.risks.filter((r) => r.status !== 'Closed').map((r) => Object.assign(pick(r, ['id', 'title', 'role', 'category', 'likelihood', 'impact', 'owner', 'mitigation', 'trigger', 'status']), { score: SC.riskCalc(r).score })));
  add('cadence', 'cadence', d.cadence.map((c) => pick(c, ['id', 'name', 'freq', 'audience', 'owner', 'nextDate', 'lastDone'])));
  add('finance', 'budgets', d.budgets.map((b) => pick(b, ['id', 'dept', 'role', 'period', 'plan', 'actual', 'forecast'])));
  if (can('finance')) { const f = store.fin(); pack.finance = pick(f, ['cash', 'revenue', 'grossMargin', 'opex', 'growth', 'opexGrowth', 'minRunway']); }
  add('opportunities', 'opportunities', d.opps.map((o) => Object.assign(pick(o, ['id', 'name', 'agency', 'stage', 'value', 'pwin', 'setAside', 'vehicle', 'role', 'owner', 'rfiDue', 'proposalDue', 'awardDate']), { weighted: Math.round(SC.oppCalc(o).weighted || 0), gate: SC.oppCalc(o).rec })));
  add('contracts', 'contracts', d.contracts.map((c) => pick(c, ['id', 'name', 'agency', 'number', 'ceiling', 'funded', 'invoiced', 'popStart', 'popEnd', 'status', 'owner'])));
  add('compliance', 'compliance', d.compliance.map((c) => Object.assign(pick(c, ['id', 'name', 'category', 'status', 'expires', 'owner']), { renewal: SC.compCalc(c).status })));
  if (can('benchmarks')) { const b = SC.bench(store.cfg(), d.bench); pack.benchmark = { profile: b.b.profile, mode: b.b.mode, pipelineCoverage: +b.coverageNow.toFixed(2), coverageTarget: b.cov, pipelineGap: Math.round(b.gap) }; }
  /* never send audit stamps; optionally replace people's names */
  const people = {}; let n = 0;
  const redact = store.ai().redact === 'Yes';
  const walk = (o) => { if (Array.isArray(o)) return o.map(walk); if (!o || typeof o !== 'object') return o; const r = {}; Object.keys(o).forEach((k) => { if (DROP.includes(k)) return; let v = o[k]; if (redact && PERSON_FIELDS.includes(k) && typeof v === 'string' && v.trim()) { const key = v.trim(); if (!people[key]) people[key] = 'Person ' + (++n); v = people[key]; } r[k] = walk(v); }); return r; };
  const out = walk(pack);
  try { sessionStorage.setItem(PEOPLE_KEY, JSON.stringify(people)); } catch (e) { /* ignore */ }
  return out;
}
function buildPrompt(q, question) {
  const co = store.company().name || 'the company';
  const task = q.id === 'custom' ? (question || 'Answer the question the user asks about this data.') : q.task;
  return `You are a senior operating analyst for ${co}. You receive a JSON export of the company's Sidecar AI growth and operations workspace (sidecar-context.json). It contains only the sections the requesting person is allowed to see${store.ai().redact === 'Yes' ? '; people are shown as "Person N"' : ''}.

Task: ${task}

Rules:
- Use only the data provided. Cite record ids (for example S-03, CFO-02, OP-004, E-012).
- Recommendations may only reference checklist ids that exist in "checklists". Never invent ids.
- proposedStatus must be one of: ${SC.STATUSES.join(', ')}.
- Dates are YYYY-MM-DD. Confidence is 0-100. Risk is one of: ${SC.RISKS.join(', ')}.
- Reply with JSON only, with no text before or after it, in exactly this shape:
{
  "summary": "3-6 sentences answering the task",
  "insights": [{ "title": "short headline", "detail": "1-3 sentences citing ids", "section": "checklists | kpis | okrs | risks | finance | opportunities | contracts | compliance | other" }],
  "recommendations": [{ "checklistId": "existing id", "proposedStatus": "status", "evidenceSummary": "why, citing ids", "proposedNextAction": "the next concrete step", "proposedOwner": "name", "proposedDueDate": "YYYY-MM-DD", "proposedKpi": "measurable result", "confidence": 70, "risk": "Medium" }]
}
Use an empty array when you have no recommendations.`;
}

/* ---------- developer kit: run it in your own environment, with your own keys ---------- */
const FILES = '# Save the two files from Sidecar first: prompt.txt and sidecar-context.json\n# Your key stays in your environment. Sidecar never sees or stores it.\n';
const openaiLike = (url, keyVar, auth) => `${FILES}export ${keyVar}="…"            # from your secrets manager
export MODEL="your-approved-model"
jq -n --rawfile p prompt.txt --rawfile c sidecar-context.json --arg m "$MODEL" \\
  '{model:$m, response_format:{type:"json_object"}, messages:[{role:"system",content:$p},{role:"user",content:$c}]}' \\
| curl -s ${url} \\
    -H "Content-Type: application/json" \\
    ${auth} -d @- \\
| jq -r '.choices[0].message.content' > answer.json`;
const KIT = {
  openai: () => openaiLike('https://api.openai.com/v1/chat/completions', 'OPENAI_API_KEY', '-H "Authorization: Bearer $OPENAI_API_KEY"'),
  mistral: () => openaiLike('https://api.mistral.ai/v1/chat/completions', 'MISTRAL_API_KEY', '-H "Authorization: Bearer $MISTRAL_API_KEY"'),
  other: (a) => openaiLike((a.endpoint || 'https://your-gateway.example.com/v1').replace(/\/$/, '') + '/chat/completions', 'API_KEY', '-H "Authorization: Bearer $API_KEY"'),
  selfhosted: (a) => `${FILES}# Runs entirely inside your network. Example: Ollama on this machine.
export BASE_URL="${(a.endpoint || 'http://localhost:11434/v1').replace(/\/$/, '')}"
export MODEL="${a.model || 'your-local-model'}"
jq -n --rawfile p prompt.txt --rawfile c sidecar-context.json --arg m "$MODEL" \\
  '{model:$m, messages:[{role:"system",content:$p},{role:"user",content:$c}]}' \\
| curl -s "$BASE_URL/chat/completions" -H "Content-Type: application/json" -d @- \\
| jq -r '.choices[0].message.content' > answer.json`,
  azure: (a) => `${FILES}export AZURE_OPENAI_API_KEY="…"      # or use an Entra ID token
export AZURE_RESOURCE="your-resource"
export AZURE_DEPLOYMENT="${a.model || 'your-deployment'}"
export AZURE_API_VERSION="your-api-version"
jq -n --rawfile p prompt.txt --rawfile c sidecar-context.json \\
  '{response_format:{type:"json_object"}, messages:[{role:"system",content:$p},{role:"user",content:$c}]}' \\
| curl -s "https://$AZURE_RESOURCE.openai.azure.com/openai/deployments/$AZURE_DEPLOYMENT/chat/completions?api-version=$AZURE_API_VERSION" \\
    -H "Content-Type: application/json" -H "api-key: $AZURE_OPENAI_API_KEY" -d @- \\
| jq -r '.choices[0].message.content' > answer.json`,
  anthropic: (a) => `${FILES}export ANTHROPIC_API_KEY="…"
jq -n --rawfile p prompt.txt --rawfile c sidecar-context.json --arg m "${a.model || 'claude-opus-5-5'}" \\
  '{model:$m, max_tokens:16000, system:$p, messages:[{role:"user",content:$c}]}' \\
| curl -s https://api.anthropic.com/v1/messages \\
    -H "content-type: application/json" \\
    -H "x-api-key: $ANTHROPIC_API_KEY" \\
    -H "anthropic-version: 2026-10-21" -d @- \\
| jq -r '.content[] | select(.type == "text") | .text' > answer.json`,
  gemini: (a) => `${FILES}export GEMINI_API_KEY="…"
export MODEL="${a.model || 'your-gemini-model'}"
jq -n --rawfile p prompt.txt --rawfile c sidecar-context.json \\
  '{systemInstruction:{parts:[{text:$p}]}, contents:[{role:"user",parts:[{text:$c}]}], generationConfig:{responseMimeType:"application/json"}}' \\
| curl -s "https://generativelanguage.googleapis.com/v1beta/models/$MODEL:generateContent" \\
    -H "Content-Type: application/json" -H "x-goog-api-key: $GEMINI_API_KEY" -d @- \\
| jq -r '.candidates[0].content.parts[0].text' > answer.json`,
  bedrock: (a) => `${FILES}# Uses your AWS credentials and region (aws configure / IAM role). Data stays in your AWS account.
export MODEL="${a.model || 'your-bedrock-model-id'}"
jq -n --rawfile p prompt.txt '[{text:$p}]' > system.json
jq -n --rawfile c sidecar-context.json '[{role:"user",content:[{text:$c}]}]' > messages.json
aws bedrock-runtime converse --model-id "$MODEL" \\
  --system file://system.json --messages file://messages.json \\
  --query 'output.message.content[0].text' --output text > answer.json`,
  chatapp: () => `No code needed:
1. Click “Copy prompt + data” above.
2. Paste it into your company’s approved AI chat (ChatGPT Enterprise, Microsoft 365 Copilot,
   Gemini for Workspace, Claude for Work…). It runs on your licences and your data policies.
3. Copy the JSON it replies with.
4. Paste it into step 3 on this page and click “Check answer”.`
};

/* ---------- parse an answer back in ---------- */
function parseAnswer(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('No JSON object found. Paste the AI’s whole reply.');
  const j = JSON.parse(t.slice(a, b + 1));
  let people = {}; try { people = JSON.parse(sessionStorage.getItem(PEOPLE_KEY) || '{}'); } catch (e) { people = {}; }
  const back = {}; Object.keys(people).forEach((k) => { back[people[k]] = k; });
  const recs = (Array.isArray(j.recommendations) ? j.recommendations : []).map((r) => {
    const id = String(r.checklistId || '').trim(), it = SC.anyItem(id);
    const err = !it ? 'No checklist item “' + id + '”' : !SC.STATUSES.includes(r.proposedStatus) ? 'Unknown status “' + (r.proposedStatus || '') + '”' : (SC.access && !SC.access.can(SC.access.secOf(store.get('items', id) ? 'items' : 'roleitems', it))) ? 'You can’t see ' + id : '';
    const owner = back[r.proposedOwner] || r.proposedOwner || '';
    const due = /^\d{4}-\d{2}-\d{2}$/.test(r.proposedDueDate || '') ? r.proposedDueDate : '';
    return { err, it, r: { checklistId: id, propStatus: r.proposedStatus, summary: String(r.evidenceSummary || '').slice(0, 2000), propNext: String(r.proposedNextAction || '').slice(0, 1000), propOwner: owner, propDue: due, propKpi: String(r.proposedKpi || '').slice(0, 500), confidence: Math.max(0, Math.min(100, Math.round(+r.confidence || 60))), risk: SC.RISKS.includes(r.risk) ? r.risk : 'Medium' } };
  });
  const insights = (Array.isArray(j.insights) ? j.insights : []).slice(0, 20).map((x) => ({ title: String(x.title || '').slice(0, 200), detail: String(x.detail || '').slice(0, 1000) }));
  return { summary: String(j.summary || '').slice(0, 4000), insights, recs };
}

/* ---------- page ---------- */
const ui = { q: 'weekly', question: '', answer: '', parsed: null, err: '', kit: '' };
V.ai = function (el) {
  const a = store.ai(), admin = !SC.access || SC.access.isAdmin(), on = SC.copilotOn();
  const prov = a.provider || 'chatapp'; ui.kit = ui.kit || prov;
  const q = QUERIES.find((x) => x.id === ui.q) || QUERIES[0];
  const pack = buildPack(), packStr = JSON.stringify(pack, null, 1), kb = Math.max(1, Math.round(packStr.length / 1024));
  const sel = (id, list, v, dis) => `<select id="${id}" ${dis ? 'disabled' : ''}>${list.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const p = ui.parsed;
  el.innerHTML = `<p class="lede">Use Sidecar Copilot, your own AI platform, or both. Your own AI runs on <b>your tokens</b>, under <b>your data policies</b>, and can sit <b>behind your firewall</b>. Sidecar never holds your API keys.</p>
  <div class="ai-flow" aria-label="How your own AI connects">${[['1', 'Export', 'Sidecar builds a context file with only the sections you may see.'], ['2', 'Run on your AI', 'Your platform, your keys, your network: chat app, API or self-hosted model.'], ['3', 'Bring answers back', 'Paste the JSON reply. Recommendations wait in the approval queue.']].map(([n, t, s]) => `<div class="ai-step"><span class="stepnum">${n}</span><div><b>${t}</b><p class="small muted">${s}</p></div></div>`).join('')}</div>
  <div class="grid">
    <div class="card c5"><div class="card-h"><h2>Sidecar Copilot</h2>${pill(on ? 'On' : 'Off', on ? 'b-ok' : 'b-warn')}</div>
      <div class="field one"><label for="aiCp">Copilot for this company</label><div class="ctl">${sel('aiCp', [['On', 'On'], ['Off', 'Off']], on ? 'On' : 'Off', !admin)}</div><p class="help"><b>Off</b> hides the Copilot button and every “Ask Copilot” button for everyone, and Sidecar makes no AI calls. Dashboard insights and rule-based drafts still work, because they run in the page. ${admin ? '' : 'Only Administrators can change this.'}</p></div>
      <p class="small muted" style="margin-top:10px">Use Off when policy says AI must run only on your own platform or behind your firewall. Who may use Copilot when it’s on is set per person on <a href="#team">Team &amp; access</a>.</p></div>
    <div class="card c7"><div class="card-h"><h2>Your AI platform</h2>${a.provider ? pill(provName(a.provider), 'b-blue') : pill('Not chosen', '')}<p class="hint">${admin ? 'Company-wide default. Saves as you change it.' : 'Set by your Administrator.'}</p></div>
      <div class="field"><label for="aiProv">Platform</label><div class="ctl">${sel('aiProv', [['', 'Choose…']].concat(PROVIDERS.map((x) => [x.id, x.name])), a.provider, !admin)}</div><p class="help">Where your company runs AI. ${a.provider ? esc((PROVIDERS.find((x) => x.id === a.provider) || {}).kind || '') : 'Pick the one your security team approved.'}</p></div>
      <div class="field"><label for="aiModel">Model or deployment</label><div class="ctl"><input type="text" id="aiModel" value="${esc(a.model || '')}" ${admin ? '' : 'disabled'} placeholder="e.g. your approved model or deployment name"></div><p class="help">Fills in the developer kit. Use the exact name your platform shows.</p></div>
      <div class="field"><label for="aiEnd">Endpoint (self-hosted or gateway)</label><div class="ctl"><input type="url" id="aiEnd" value="${esc(a.endpoint || '')}" ${admin ? '' : 'disabled'} placeholder="e.g. http://llm.internal:11434/v1"></div><p class="help">Only for self-hosted models or an internal AI gateway. <b>Never enter an API key here.</b></p></div>
      <div class="field"><label for="aiRed">Replace people’s names</label><div class="ctl">${sel('aiRed', [['No', 'No: send names as they are'], ['Yes', 'Yes: send “Person 1”, “Person 2”…']], a.redact || 'No', !admin)}</div><p class="help">With <b>Yes</b>, owners and approvers leave as placeholders. Names are put back when answers come in.</p></div></div>

    <div class="card c12"><div class="card-h"><h2>Run a query on your AI</h2><p class="hint">Three steps. Nothing leaves Sidecar until you copy or download it.</p></div>
      <div class="ai-run">
        <div><b class="howlab">1 · Choose what to ask</b>
          <div class="field"><label for="aiQ">Query</label><div class="ctl">${sel('aiQ', QUERIES.map((x) => [x.id, x.name]), ui.q)}</div><p class="help">${q.id === 'custom' ? 'Ask anything about the data you can see.' : esc(q.task)}</p></div>
          ${q.id === 'custom' ? `<div class="field"><label for="aiQuestion">Your question</label><div class="ctl"><textarea id="aiQuestion" data-keep placeholder="e.g. Which three items most threaten this quarter’s revenue target, and what should we do?">${esc(ui.question)}</textarea></div><p class="help">Plain English. The reply comes back in the same JSON shape.</p></div>` : ''}
          <p class="small muted" style="margin-top:8px">Context file: ~${kb} KB covering ${pack.sections.length ? esc(pack.sections.map((s) => ((SC.ROUTES || []).find((r) => r.id === s) || { label: s }).label).join(', ')) : 'no sections'}. Change history, team emails and record stamps are never included.</p></div>
        <div><b class="howlab">2 · Send it to your AI</b>
          <div class="row" style="flex-wrap:wrap;gap:8px;margin:8px 0 12px"><button class="btn primary" id="aiCopyAll">${SC.icon('copy')}Copy prompt + data</button><button class="btn" id="aiDlP">Download prompt.txt</button><button class="btn" id="aiDlC">Download sidecar-context.json</button><button class="btn sm" id="aiPeek">Preview the data</button></div>
          <p class="small muted">For a chat app, paste the copied text into it. For an API or self-hosted model, run the developer kit below with the two downloaded files.</p></div>
        <div><b class="howlab">3 · Bring the answer back</b>
          <textarea id="aiAns" data-keep placeholder="Paste the AI’s JSON reply here, or the contents of answer.json" style="min-height:120px">${esc(ui.answer)}</textarea>
          <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><button class="btn primary" id="aiCheck">Check answer</button>${ui.answer ? '<button class="btn ghost" id="aiClear">Clear</button>' : ''}<span class="small" style="color:var(--orange2)">${esc(ui.err)}</span></div></div>
      </div>
      ${p ? `<div class="ai-result">
        ${p.summary ? `<h3>Summary</h3><p>${esc(p.summary)}</p>` : ''}
        ${p.insights.length ? `<h3>Insights</h3><ul class="small">${p.insights.map((x) => `<li><b>${esc(x.title)}</b> ${esc(x.detail)}</li>`).join('')}</ul>` : ''}
        <h3>Recommendations</h3>${p.recs.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Item</th><th>Change</th><th>Next action</th><th>Owner · due</th><th>Check</th></tr></thead><tbody>${p.recs.map((x) => `<tr><td><b>${esc(x.r.checklistId)}</b>${x.it ? `<div class="small muted">${esc(x.it.item)}</div>` : ''}</td><td>${x.it ? esc(x.it.status) + ' → ' : ''}<b>${esc(x.r.propStatus || '')}</b><div class="small muted">${x.r.confidence}% · ${esc(x.r.risk)} risk</div></td><td class="small">${esc(x.r.propNext)}</td><td class="small">${esc(x.r.propOwner || '—')}${x.r.propDue ? ' · ' + esc(x.r.propDue) : ''}</td><td>${x.err ? pill('Skipped: ' + x.err, 'b-warn') : pill('Ready', 'b-ok')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">No recommendations in this answer.</p>'}
        <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px">${p.recs.some((x) => !x.err) ? `<button class="btn primary" id="aiAdd">Add ${p.recs.filter((x) => !x.err).length} to AI recommendations</button>` : ''}${p.summary || p.insights.length ? '<button class="btn" id="aiEv">Save summary as evidence</button>' : ''}<span class="small muted">Nothing changes in your checklists until someone approves it.</span></div></div>` : ''}
    </div>

    <div class="card c12"><div class="card-h"><h2>Developer kit</h2><p class="hint">Runs where your AI runs, on your servers or laptops, with keys from your own secrets manager. Needs curl and jq (the AWS CLI for Bedrock).</p></div>
      <div class="chips" style="padding:0 0 10px">${PROVIDERS.map((x) => `<button class="chip ${ui.kit === x.id ? 'on' : ''}" data-kit="${x.id}">${esc(x.name)}</button>`).join('')}</div>
      <div class="codebox"><button class="btn sm" id="aiKitCopy">${SC.icon('copy')}Copy</button><pre><code>${esc(KIT[ui.kit](a))}</code></pre></div>
      <p class="small muted" style="margin-top:10px">To run it on a schedule, put the steps in a script and run it from cron, a CI job or Task Scheduler. Drop each <code>answer.json</code> into step 3, or use the <a href="#api">API &amp; data contract</a> JSON drop.</p></div>

    <div class="card c12"><div class="card-h"><h2>Good to know</h2></div><ul class="small" style="display:grid;gap:6px;padding-left:18px">
      <li><b>No keys in Sidecar.</b> Keys stay in your AI platform or secrets manager. Sidecar has no field for them and never sends them anywhere.</li>
      <li><b>Access rules carry over.</b> The context file holds only the sections the person exporting it can see on Team &amp; access, and answers can only touch items they can see.</li>
      <li><b>Human approval stays in charge.</b> Answers from any AI land in AI recommendations as Pending Review, with the platform named as the source, and every approval is logged.</li>
      <li><b>Why export and paste?</b> This platform runs inside Claude and can’t call outside AI services itself, which also means it can’t leak data to them. A live connection would need a server you host, such as the BrassWolf AI integration, running this same kit.</li></ul></div>
  </div>`;

  /* settings */
  const saveAi = (patch) => store.save('config', Object.assign({}, store.ai(), patch, { id: 'ai' }));
  if (admin) {
    $('#aiCp').onchange = (e) => { const off = e.target.value === 'Off'; if (off) { SC.closeCopilot && SC.closeCopilot(); } saveAi({ copilot: e.target.value }); SC.toast(off ? 'Copilot is off for everyone.' : 'Copilot is on.'); };
    $('#aiProv').onchange = (e) => { ui.kit = e.target.value || ui.kit; saveAi({ provider: e.target.value }); };
    $('#aiRed').onchange = (e) => saveAi({ redact: e.target.value });
    $('#aiModel').addEventListener('change', (e) => saveAi({ model: e.target.value.trim() }));
    $('#aiEnd').addEventListener('change', (e) => { const v = e.target.value.trim(); if (v && !/^https?:\/\//i.test(v)) { SC.toast('Endpoint must start with http:// or https://'); return; } saveAi({ endpoint: v }); });
  }
  /* query */
  $('#aiQ').onchange = (e) => { ui.q = e.target.value; SC.render(); };
  const qa = $('#aiQuestion'); if (qa) qa.addEventListener('input', () => { ui.question = qa.value; });
  const prompt = () => buildPrompt(QUERIES.find((x) => x.id === ui.q) || QUERIES[0], ui.question);
  const fresh = () => JSON.stringify(buildPack(), null, 1);
  $('#aiCopyAll').onclick = () => SC.copy(prompt() + '\n\n--- sidecar-context.json ---\n' + fresh(), 'Prompt and data');
  $('#aiDlP').onclick = () => SC.download('prompt.txt', prompt(), 'text/plain');
  $('#aiDlC').onclick = () => SC.download('sidecar-context.json', fresh(), 'application/json');
  $('#aiPeek').onclick = () => SC.modal(`<h2>What your AI will receive</h2><p class="muted small" style="margin-bottom:8px">Exactly this, plus the prompt. ~${kb} KB.</p><textarea readonly style="min-height:320px;font-family:monospace;font-size:12.5px">${esc(fresh())}</textarea><div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-close>Close</button></div>`);
  /* answer */
  const ans = $('#aiAns'); ans.addEventListener('input', () => { ui.answer = ans.value; });
  $('#aiCheck').onclick = () => { ui.answer = ans.value; ui.err = ''; ui.parsed = null; try { ui.parsed = parseAnswer(ui.answer); } catch (e) { ui.err = 'Couldn’t read that answer: ' + e.message; } SC.render(); };
  const clr = $('#aiClear'); if (clr) clr.onclick = () => { ui.answer = ''; ui.parsed = null; ui.err = ''; SC.render(); };
  const src = () => 'External AI · ' + provName(store.ai().provider) + (store.ai().model ? ' (' + store.ai().model + ')' : '');
  const addB = $('#aiAdd'); if (addB) addB.onclick = () => {
    const ok = ui.parsed.recs.filter((x) => !x.err); let n = 0;
    ok.forEach((x) => { const rec = Object.assign({ id: store.nextId('recs', 'AI'), week: SC.mondayOf(), category: x.it.cat, curStatus: x.it.status, sources: src(), decision: 'Pending Review', approvedBy: '', decisionDate: '', notes: '' }, x.r); if (store.save('recs', rec) !== null || store.get('recs', rec.id)) n++; });
    if (n) { SC.toast(SC.plural(n, 'recommendation') + ' added for review.'); ui.parsed = null; ui.answer = ''; location.hash = '#recommendations'; }
  };
  const evB = $('#aiEv'); if (evB) evB.onclick = () => {
    const p2 = ui.parsed; const e = { id: store.nextId('evidence', 'E'), date: SC.todayStr(), sourceType: 'Other', sourceName: src(), category: 'Cross-Functional', recordType: 'Market Signal', ref: 'External AI review ' + SC.todayStr(), metric: '', cur: '', prior: '', unit: '', narrative: [p2.summary].concat(p2.insights.map((x) => '• ' + x.title + ': ' + x.detail)).filter(Boolean).join('\n').slice(0, 5000), owner: store.me || '', reviewStatus: 'Unreviewed', dueDate: SC.addDays(SC.todayStr(), 3) };
    SC.saveUndo('evidence', e, 'Saved as ' + e.id + '.');
  };
  /* kit */
  $$('[data-kit]', el).forEach((b) => b.onclick = () => { ui.kit = b.dataset.kit; SC.render(); });
  $('#aiKitCopy').onclick = () => SC.copy(KIT[ui.kit](store.ai()), 'Developer kit');
};
})(window.SC);
