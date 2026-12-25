/* ==========================================================================
   Vellum — Complete Client-Side Contract Review & Negotiation Studio
   Persists Vault, Custom Playbooks, Plan & Scan Count in localStorage
   ========================================================================== */

const SAMPLES = {
  msa: {
    title: 'Acme Retainer MSA v4',
    text: `Section 4.1 Intellectual Property Transfer:
All work product, source code, designs, and derivative materials created by Contractor shall immediately become the exclusive property of Client upon creation, regardless of payment status.

Section 7.2 Payment Terms:
Client shall pay undisputed invoices within sixty (60) days of receipt. Late balances shall not accrue interest or suspend deliverables.

Section 9.2 Indemnification & Liability:
Contractor agrees to indemnify, defend, and hold Client harmless from any and all claims, damages, losses, and legal fees arising out of or related to this Agreement, with unlimited liability.

Section 12.1 Termination:
Client may terminate this Agreement immediately without cause upon written notice. No kill fee or early termination payment shall apply.`
  },
  nda: {
    title: 'Northstar Mutual NDA',
    text: `Section 2.3 Confidential Information:
Confidential Information includes all oral, visual, or written materials disclosed by Disclosing Party, whether or not marked confidential, and remains protected in perpetuity without expiration.

Section 5.1 Non-Solicitation & Exclusivity:
For a period of thirty-six (36) months following disclosure, Receiving Party shall not work with, pitch, or provide similar services to any competitor of Disclosing Party globally.

Section 8.1 Remedies:
Receiving Party waives any right to trial and agrees that Disclosing Party may obtain immediate court injunctions and recover unlimited consequential damages for any alleged breach.`
  },
  saas: {
    title: 'CloudStack Enterprise SaaS Terms',
    text: `Section 3.4 Automatic Renewal:
Subscriptions automatically renew for successive twelve (12) month terms unless Customer delivers written cancellation notice at least sixty (60) days prior to the renewal date. Fees may increase by up to 25% upon renewal without prior consent.

Section 6.2 Service Availability & Liability Cap:
Provider offers the platform "as is" with no uptime SLA. Provider's maximum aggregate liability shall not exceed $100 USD, while Customer remains liable for all unpaid fees.

Section 10.1 Data Rights:
Customer grants Provider a perpetual, royalty-free, irrevocable license to use uploaded Customer Content to train, benchmark, and improve Provider's commercial models.`
  },
  offer: {
    title: 'Senior Product Engineer Offer',
    text: `Section 3.1 Intellectual Property Assignment:
Employee assigns all inventions, code, and creative works developed at any time, including outside working hours on personal devices, exclusively to Company regardless of payment status.

Section 6.1 Non-Compete Covenant:
For twenty-four (24) months following termination for any reason, Employee shall not work with, pitch, or join any competing software company globally.

Section 9.1 Termination:
Company may terminate employment immediately without cause upon written notice. No severance or notice pay shall apply.`
  },
  mou: {
    title: 'Co-Marketing Partnership MOU',
    text: `Section 2.2 Revenue & Exclusivity:
Partner grants Company an exclusive basis to promote similar digital products globally for thirty-six (36) months with no minimum revenue guarantee.

Section 5.3 Liability:
Partner agrees to indemnify Company against any and all claims with unlimited liability. Neither party caps indirect or consequential damages.

Section 7.1 Renewal:
This Memorandum automatically renews for successive twelve (12) month terms unless either party sends written cancellation sixty (60) days prior to expiration.`
  }
};

const CORE_RULES = [
  {
    id: 'unlimited-liability',
    category: 'Liability',
    title: 'Unlimited Liability / One-Sided Indemnity',
    severity: 'high',
    points: 26,
    pattern: /(unlimited liability|unlimited consequential|indemnif(y|ies|ication)[\s\S]{0,120}(any and all claims|unlimited))/i,
    why: 'Exposes you to uncapped financial loss far above the contract value.',
    redline: 'Each party\'s total aggregate liability under this Agreement is capped at the fees actually paid in the preceding 12 months, excluding gross negligence or willful misconduct.'
  },
  {
    id: 'ip-before-payment',
    category: 'IP Rights',
    title: 'IP Transfers Before Full Payment',
    severity: 'high',
    points: 22,
    pattern: /(regardless of payment status|immediately become the exclusive property|upon creation)/i,
    why: 'Hands over ownership of code, designs, or inventions before invoices are actually settled.',
    redline: 'Ownership of final deliverables transfers solely upon receipt of full and final payment for all undisputed invoices under the applicable Statement of Work.'
  },
  {
    id: 'data-training',
    category: 'Data & Privacy',
    title: 'Perpetual AI / Data Training License',
    severity: 'high',
    points: 22,
    pattern: /(perpetual,?\s*royalty-free|train,?\s*benchmark|improve provider'?s commercial models)/i,
    why: 'Grants the vendor permanent rights to reuse your confidential content to train shared models.',
    redline: 'Provider shall process Customer Content solely to deliver the Services and shall not use it to train, fine-tune, or improve shared or commercial AI models.'
  },
  {
    id: 'non-compete',
    category: 'Restriction',
    title: 'Overbroad Non-Compete / Exclusivity',
    severity: 'high',
    points: 20,
    pattern: /(exclusive basis|thirty-six \(36\) months|twenty-four \(24\) months|shall not work with, pitch|competing software company globally)/i,
    why: 'Blocks you from taking future clients, jobs, or partnerships across an entire market.',
    redline: 'Nothing in this Agreement restricts either party from working independently with other clients or employers in the same industry, provided no Confidential Information is used.'
  },
  {
    id: 'auto-renewal',
    category: 'Renewal',
    title: 'Aggressive Auto-Renewal & Price Hike',
    severity: 'med',
    points: 15,
    pattern: /(automatically renew(s)?|sixty \(60\) days prior|increase by up to \d+%)/i,
    why: 'Locks you into another annual term unless you remember a strict notice deadline.',
    redline: 'Either party may opt out of renewal with 15 days\' written notice prior to term end. Any renewal fee increase requires 45 days\' notice and is capped at 5%.'
  },
  {
    id: 'payment-net60',
    category: 'Payment',
    title: 'Slow Net 60 Terms & No Late Fee',
    severity: 'med',
    points: 14,
    pattern: /(sixty \(60\) days|net 60|shall not accrue interest|suspend deliverables)/i,
    why: 'Creates a two-month cash-flow delay with no pause right or interest penalty.',
    redline: 'Undisputed invoices are due Net 15 from receipt. Balances overdue past 10 days accrue 1.5% monthly interest, and work may pause until cleared.'
  },
  {
    id: 'termination-kill-fee',
    category: 'Termination',
    title: 'Instant Termination Without Kill Fee',
    severity: 'med',
    points: 14,
    pattern: /(immediately without cause|no kill fee|no severance or notice pay)/i,
    why: 'Allows instant cancellation with zero compensation for reserved time or active work.',
    redline: 'Either party may terminate for convenience with 15 days\' written notice. Client shall pay for all work completed to date plus a 25% kill fee on the remaining milestone.'
  },
  {
    id: 'as-is-cap',
    category: 'Liability',
    title: 'Tiny Liability Cap ($100) & No SLA',
    severity: 'med',
    points: 15,
    pattern: /(not exceed \$100|no uptime sla)/i,
    why: 'Leaves you with virtually no remedy if a mission-critical platform goes down or leaks data.',
    redline: 'Provider targets 99.9% monthly uptime and caps aggregate liability at 12 months of subscription fees paid prior to the claim.'
  },
  {
    id: 'perpetual-nda',
    category: 'Renewal',
    title: 'Perpetual Confidentiality Duration',
    severity: 'low',
    points: 8,
    pattern: /(in perpetuity|without expiration)/i,
    why: 'Keeps legal obligations open indefinitely instead of using a normal 3–5 year term.',
    redline: 'Confidentiality obligations survive for three (3) years from disclosure, except for qualifying trade secrets.'
  },
  {
    id: 'personal-devices',
    category: 'IP Rights',
    title: 'Claims Over Off-Hours Personal Work',
    severity: 'high',
    points: 18,
    pattern: /(outside working hours on personal devices)/i,
    why: 'Lets the employer claim ownership over independent side projects built on your own time.',
    redline: 'IP assignment applies exclusively to work created during working hours, using Company resources, or directly related to Company\'s active business.'
  }
];

const MISSING_CHECKS = [
  { label: 'Liability Cap (12 mo fees)', test: /(capped at|maximum aggregate liability|12 months)/i },
  { label: 'Mutual Confidentiality', test: /(confidential|non-disclosure)/i },
  { label: 'Net 15–30 Payment Schedule', test: /(net 15|net 30|within 15|within 30|thirty \(30\) days)/i },
  { label: 'Kill Fee / Notice Period', test: /(15 days' written notice|kill fee|severance)/i },
  { label: 'Governing Law / Jurisdiction', test: /(governing law|jurisdiction|courts of)/i },
  { label: 'Data Protection / Privacy', test: /(gdpr|data protection|privacy|not use.*train)/i }
];

const PRICING = {
  USD: { symbol: '$', Starter: { m: 24, a: 19 }, Pro: { m: 49, a: 39 }, Scale: { m: 124, a: 99 } },
  INR: { symbol: '₹', Starter: { m: 1199, a: 999 }, Pro: { m: 2499, a: 1999 }, Scale: { m: 6299, a: 4999 } }
};

const STORAGE_KEYS = {
  vault: 'vellum_vault_v1',
  rules: 'vellum_rules_v1',
  meta: 'vellum_meta_v1'
};

// State
const state = {
  route: 'landing',
  pane: 'analyzer',
  outTab: 'report',
  currency: 'USD',
  annual: true,
  plan: 'Pro',
  scans: 0,
  appliedIds: new Set(),
  lastAnalysis: null,
  vault: [],
  customRules: []
};

// Load persistence
function loadStore() {
  try {
    state.vault = JSON.parse(localStorage.getItem(STORAGE_KEYS.vault) || '[]');
    state.customRules = JSON.parse(localStorage.getItem(STORAGE_KEYS.rules) || '[]');
    const meta = JSON.parse(localStorage.getItem(STORAGE_KEYS.meta) || '{}');
    if (meta.plan) state.plan = meta.plan;
    if (typeof meta.scans === 'number') state.scans = meta.scans;
  } catch (_) {}

  if (state.customRules.length === 0) {
    state.customRules = [
      { id: 'c1', name: 'Flag Net 90 Payment Delay', keyword: 'net 90', severity: 'high', enabled: true },
      { id: 'c2', name: 'Alert on Mandatory Arbitration', keyword: 'mandatory arbitration', severity: 'med', enabled: true }
    ];
  }
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEYS.vault, JSON.stringify(state.vault));
    localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(state.customRules));
    localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify({ plan: state.plan, scans: state.scans }));
  } catch (_) {}
}

// Helpers
const $ = id => document.getElementById(id);
const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function copyText(text, msg = 'Copied to clipboard') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(msg)).catch(() => toast(msg));
  } else {
    toast(msg);
  }
}

// Routing
function setRoute(route) {
  state.route = route;
  $('view-landing').hidden = route !== 'landing';
  $('view-studio').hidden = route !== 'studio';
  document.querySelectorAll('.nav-link[data-route]').forEach(el => {
    el.classList.toggle('active', el.dataset.route === route);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (route === 'studio') {
    runAnalysis(false);
    renderVault();
    renderRules();
    updateUsageUI();
  }
}

function setPane(pane) {
  state.pane = pane;
  ['analyzer', 'vault', 'playbooks', 'billing'].forEach(p => {
    $(`pane-${p}`).hidden = p !== pane;
  });
  document.querySelectorAll('.side-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.pane === pane);
  });
  if (pane === 'vault') renderVault();
  if (pane === 'playbooks') renderRules();
}

function setOutTab(tab) {
  state.outTab = tab;
  ['report', 'diff', 'summary', 'email'].forEach(t => {
    $(`out-${t}`).hidden = t !== tab;
  });
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.out === tab);
  });
}

// Pricing
function formatPrice(plan) {
  const p = PRICING[state.currency];
  const val = state.annual ? p[plan].a : p[plan].m;
  return `${p.symbol}${val.toLocaleString('en-US')}`;
}

function updatePricingUI() {
  document.querySelectorAll('.plan-price').forEach(el => {
    el.textContent = formatPrice(el.dataset.plan);
  });
  $('billing-switch').setAttribute('aria-checked', String(state.annual));
  document.querySelectorAll('.currency-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.currency === state.currency);
  });
  updateUsageUI();
}

function updateUsageUI() {
  $('sidebar-plan-label').textContent = `${state.plan} Plan (${formatPrice(state.plan)}/mo)`;
  $('scans-used').textContent = String(state.scans);
  const pct = Math.min(100, Math.max(8, (state.scans / 25) * 100));
  $('usage-fill').style.width = `${pct}%`;
  $('vault-count').textContent = String(state.vault.length);
  $('rules-count').textContent = String(state.customRules.filter(r => r.enabled).length);
}

// Editor Stats
function updateEditorStats() {
  const txt = $('contract-editor').value;
  const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
  $('editor-stats').textContent = `${words} words · ${txt.length} chars`;
}

// Analysis Engine
function gradeFromScore(score) {
  if (score <= 22) return { grade: 'A', label: 'Ready to Sign', cls: 'low' };
  if (score <= 40) return { grade: 'B', label: 'Mostly Safe', cls: 'low' };
  if (score <= 58) return { grade: 'C', label: 'Review Closely', cls: 'med' };
  if (score <= 76) return { grade: 'D', label: 'Negotiate First', cls: 'high' };
  return { grade: 'F', label: 'High Legal Risk', cls: 'high' };
}

function runAnalysis(increment = true) {
  const text = $('contract-editor').value.trim();
  updateEditorStats();

  if (!text) {
    $('out-report').innerHTML = `<div style="padding:36px 20px;text-align:center;color:var(--text-muted);border:1px dashed var(--border-strong);border-radius:var(--r-sm);">Paste contract text or choose a sample template above to start scanning.</div>`;
    $('out-diff').innerHTML = '';
    $('out-summary').innerHTML = '';
    $('out-email').innerHTML = '';
    return;
  }

  if (increment) {
    state.scans += 1;
    saveStore();
    updateUsageUI();
  }

  const findings = [];
  CORE_RULES.forEach(r => {
    const match = text.match(r.pattern);
    if (match) {
      findings.push({
        ...r,
        excerpt: match[0],
        applied: state.appliedIds.has(r.id)
      });
    }
  });

  // Custom Playbook Rules
  state.customRules.filter(r => r.enabled && r.keyword.trim()).forEach(cr => {
    const idx = text.toLowerCase().indexOf(cr.keyword.toLowerCase());
    if (idx !== -1) {
      findings.push({
        id: `custom-${cr.id}`,
        category: 'Playbook',
        title: `Playbook Alert: ${cr.name}`,
        severity: cr.severity,
        points: cr.severity === 'high' ? 20 : cr.severity === 'med' ? 12 : 6,
        excerpt: text.slice(Math.max(0, idx - 12), idx + cr.keyword.length + 24).trim(),
        why: `Triggered your custom playbook phrase "${cr.keyword}".`,
        redline: `Remove or narrow "${cr.keyword}" to match your standard internal commercial policy.`,
        applied: state.appliedIds.has(`custom-${cr.id}`)
      });
    }
  });

  const activeFindings = findings.filter(f => !f.applied);
  const rawScore = activeFindings.reduce((s, f) => s + f.points, 0);
  const score = Math.min(96, Math.max(findings.length ? (activeFindings.length ? 18 : 10) : 10, rawScore));
  const { grade, label, cls } = gradeFromScore(score);

  const missing = MISSING_CHECKS.filter(c => !c.test.test(text));
  const title = $('doc-title').value.trim() || 'Untitled Contract';

  state.lastAnalysis = { title, text, findings, missing, score, grade, label, cls };

  // Category scores
  const cats = ['Liability', 'IP Rights', 'Payment', 'Renewal', 'Data & Privacy', 'Termination'];
  const catBarsHtml = cats.map(cat => {
    const catHits = activeFindings.filter(f => f.category === cat);
    const val = Math.min(100, catHits.reduce((s, h) => s + h.points * 3.1, 0));
    const color = val >= 60 ? 'var(--rose)' : val >= 30 ? 'var(--amber)' : 'var(--emerald)';
    return `
      <div>
        <div class="cat-row-top"><span>${cat}</span><span>${val >= 60 ? 'High' : val >= 30 ? 'Med' : 'Low'}</span></div>
        <div class="cat-track"><div class="cat-fill" style="width:${Math.max(6, val)}%;background:${color};"></div></div>
      </div>`;
  }).join('');

  // Report Tab
  const findingsHtml = findings.length === 0
    ? `<div class="finding applied"><div class="finding-top"><span class="finding-title">No major risk clauses detected</span><span class="badge badge-low">Clear</span></div><p class="finding-why" style="margin:0;">This agreement looks balanced against Vellum's standard commercial checks and your active playbooks.</p></div>`
    : findings.map(f => `
        <div class="finding ${f.applied ? 'applied' : ''}">
          <div class="finding-top">
            <span class="finding-title">${escapeHtml(f.title)}</span>
            <span class="badge ${f.applied ? 'badge-low' : `badge-${f.severity}`}">${f.applied ? 'Redline Applied' : f.severity === 'high' ? 'High Risk' : f.severity === 'med' ? 'Medium' : 'Low'}</span>
          </div>
          <p class="finding-why">${escapeHtml(f.why)}</p>
          <div class="redline-card"><strong>Suggested Redline:</strong> ${escapeHtml(f.redline)}</div>
          <div class="finding-actions">
            ${f.applied ? '' : `<button type="button" class="btn btn-primary btn-xs" data-apply="${f.id}">Apply Redline</button>`}
            <button type="button" class="btn btn-secondary btn-xs" data-copy-redline="${f.id}">Copy Wording</button>
          </div>
        </div>`).join('');

  const missingHtml = missing.length
    ? `<div class="missing-box">
         <h4>Missing Clause Radar (${missing.length} protections not detected)</h4>
         <div class="missing-list">${missing.map(m => `<span class="badge badge-info">${escapeHtml(m.label)}</span>`).join('')}</div>
       </div>`
    : '';

  $('out-report').innerHTML = `
    <div class="score-summary">
      <div class="score-big">
        <div class="score-ring ${cls}">${grade}</div>
        <div>
          <strong style="display:block;font-size:16px;font-family:var(--font-display);">${label}</strong>
          <span style="font-size:13px;color:var(--text-secondary);">Risk score ${score}/100 &middot; ${activeFindings.length} open ${activeFindings.length === 1 ? 'flag' : 'flags'}</span>
        </div>
      </div>
      <span class="badge badge-${cls}">${findings.length - activeFindings.length} fixed</span>
    </div>
    <div class="cat-bars">${catBarsHtml}</div>
    <div class="findings-stack">${findingsHtml}</div>
    ${missingHtml}
  `;

  // Diff Tab
  $('out-diff').innerHTML = findings.length === 0
    ? `<p style="color:var(--text-muted);font-size:14px;">No redline diffs required for this draft.</p>`
    : `<div class="diff-box">${findings.map(f => `
        <div class="diff-card">
          <div class="diff-head">${escapeHtml(f.title)}</div>
          <div class="diff-remove">- ${escapeHtml(f.excerpt)}</div>
          <div class="diff-add">+ ${escapeHtml(f.redline)}</div>
        </div>`).join('')}</div>`;

  // Plain Summary Tab
  $('out-summary').innerHTML = `
    <div class="panel" style="box-shadow:none;background:var(--bg-surface);">
      <h3 style="margin-bottom:10px;">Executive Summary: ${escapeHtml(title)}</h3>
      <p style="font-size:14px;color:var(--text-secondary);margin:0 0 12px;">
        Vellum graded this draft <strong>${grade} (${label})</strong> with a risk score of <strong>${score}/100</strong>.
        ${activeFindings.length > 0
          ? `Before signing, we recommend negotiating ${activeFindings.length} flagged ${activeFindings.length === 1 ? 'point' : 'points'}—starting with ${escapeHtml(activeFindings[0].title)}.`
          : 'All detected risk clauses have been addressed or cleared.'}
      </p>
      <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);display:flex;flex-direction:column;gap:6px;">
        <li><strong>Word Count:</strong> ${text.split(/\s+/).length} words</li>
        <li><strong>Active Flags:</strong> ${activeFindings.length} open / ${findings.length} total</li>
        <li><strong>Missing Protections:</strong> ${missing.length ? missing.map(m => m.label).join(', ') : 'None detected'}</li>
      </ul>
    </div>`;

  // Negotiation Email Tab
  const emailBody = buildNegotiationEmail(title, activeFindings, missing);
  $('out-email').innerHTML = `
    <textarea id="email-preview" class="contract-editor" style="min-height:280px;background:#FFFFFF;" readonly>${escapeHtml(emailBody)}</textarea>
    <div style="margin-top:10px;">
      <button type="button" class="btn btn-primary btn-xs" id="copy-email-btn">Copy Email Draft</button>
    </div>`;
  $('copy-email-btn').addEventListener('click', () => copyText(emailBody, 'Negotiation email copied'));

  // Bind finding buttons
  $('out-report').querySelectorAll('[data-apply]').forEach(btn => {
    btn.addEventListener('click', () => applyRedline(btn.dataset.apply));
  });
  $('out-report').querySelectorAll('[data-copy-redline]').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = findings.find(x => x.id === btn.dataset.copyRedline);
      if (f) copyText(f.redline, 'Redline wording copied');
    });
  });
}

function buildNegotiationEmail(title, findings, missing) {
  const lines = [
    `Subject: Quick redline notes on ${title}`,
    ``,
    `Hi team,`,
    ``,
    `Thanks for sending over ${title}. We reviewed the draft and are excited to move forward. Before signing, could we align on the following minor commercial updates?`,
    ``
  ];
  findings.forEach((f, i) => {
    lines.push(`${i + 1}. ${f.title}`);
    lines.push(`   Proposed wording: "${f.redline}"`);
    lines.push(``);
  });
  if (missing.length > 0) {
    lines.push(`Additional protections to confirm: ${missing.map(m => m.label).join(', ')}.`);
    lines.push(``);
  }
  lines.push(`Once updated, we're ready to countersign right away. Let us know if a quick 10-minute call helps!`);
  lines.push(``, `Best regards,`);
  return lines.join('\n');
}

function applyRedline(id) {
  if (!state.lastAnalysis) return;
  const f = state.lastAnalysis.findings.find(x => x.id === id);
  if (!f) return;

  state.appliedIds.add(id);
  const current = $('contract-editor').value;
  $('contract-editor').value = `${current.trim()}\n\n[VELLUM REDLINE — ${f.title}]\n${f.redline}`;
  runAnalysis(false);
  toast(`Applied redline for ${f.title}`);
}

// Vault
function saveToVault() {
  if (!state.lastAnalysis) {
    runAnalysis(false);
  }
  const a = state.lastAnalysis;
  if (!a) return toast('Nothing to save yet');

  const item = {
    id: `doc-${Date.now()}`,
    title: $('doc-title').value.trim() || 'Untitled Contract',
    status: $('doc-status').value,
    score: a.score,
    grade: a.grade,
    text: $('contract-editor').value,
    updated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  };

  state.vault.unshift(item);
  saveStore();
  updateUsageUI();
  renderVault();
  toast('Saved to Contract Vault');
}

function renderVault() {
  const q = ($('vault-search').value || '').toLowerCase();
  const rows = state.vault.filter(v => v.title.toLowerCase().includes(q) || v.status.toLowerCase().includes(q));
  const tbody = $('vault-tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:28px;">No saved contracts yet. Click <strong>Save to Vault</strong> inside the Analyzer to keep a copy.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.title)}</strong></td>
      <td><span class="badge ${r.score >= 60 ? 'badge-high' : r.score >= 35 ? 'badge-med' : 'badge-low'}">Grade ${r.grade} &middot; ${r.score}/100</span></td>
      <td>${escapeHtml(r.status)}</td>
      <td style="color:var(--text-muted);">${escapeHtml(r.updated)}</td>
      <td>
        <button type="button" class="btn btn-secondary btn-xs" data-reopen="${r.id}">Open</button>
        <button type="button" class="btn btn-danger-ghost btn-xs" data-del-doc="${r.id}">Delete</button>
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('[data-reopen]').forEach(btn => {
    btn.addEventListener('click', () => {
      const doc = state.vault.find(x => x.id === btn.dataset.reopen);
      if (!doc) return;
      $('doc-title').value = doc.title;
      $('doc-status').value = doc.status;
      $('contract-editor').value = doc.text;
      state.appliedIds.clear();
      setPane('analyzer');
      runAnalysis(false);
      toast(`Opened ${doc.title}`);
    });
  });

  tbody.querySelectorAll('[data-del-doc]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.vault = state.vault.filter(x => x.id !== btn.dataset.delDoc);
      saveStore();
      renderVault();
      updateUsageUI();
      toast('Removed from Vault');
    });
  });
}

// Custom Playbooks
function renderRules() {
  const list = $('rules-list');
  list.innerHTML = state.customRules.map(r => `
    <div class="rule-row">
      <div>
        <strong style="display:block;font-size:14px;">${escapeHtml(r.name)}</strong>
        <span style="font-size:12.5px;color:var(--text-muted);font-family:var(--font-mono);">Matches: "${escapeHtml(r.keyword)}"</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="badge badge-${r.severity}">${r.severity === 'high' ? 'High' : r.severity === 'med' ? 'Medium' : 'Low'}</span>
        <button type="button" class="btn btn-secondary btn-xs" data-toggle-rule="${r.id}">${r.enabled ? 'Enabled' : 'Paused'}</button>
        <button type="button" class="btn btn-danger-ghost btn-xs" data-del-rule="${r.id}">Delete</button>
      </div>
    </div>`).join('');

  list.querySelectorAll('[data-toggle-rule]').forEach(btn => {
    btn.addEventListener('click', () => {
      const rule = state.customRules.find(x => x.id === btn.dataset.toggleRule);
      if (!rule) return;
      rule.enabled = !rule.enabled;
      saveStore();
      renderRules();
      updateUsageUI();
      runAnalysis(false);
    });
  });

  list.querySelectorAll('[data-del-rule]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.customRules = state.customRules.filter(x => x.id !== btn.dataset.delRule);
      saveStore();
      renderRules();
      updateUsageUI();
      runAnalysis(false);
      toast('Rule deleted');
    });
  });
}

// Checkout Modal
let pendingPlan = 'Pro';
function openCheckout(plan) {
  pendingPlan = plan || 'Pro';
  $('modal-plan-name').textContent = `${pendingPlan} Plan`;
  $('modal-plan-price').textContent = `${formatPrice(pendingPlan)}/mo`;
  $('modal-plan-cadence').textContent = `${state.annual ? 'Billed annually (save 20%)' : 'Billed monthly'} · 7 days free`;
  $('checkout-form-view').hidden = false;
  $('checkout-success-view').hidden = true;
  $('checkout-modal').classList.add('open');
}

function closeCheckout() {
  $('checkout-modal').classList.remove('open');
}

// Wire Events
document.querySelectorAll('[data-route]').forEach(el => {
  el.addEventListener('click', () => setRoute(el.dataset.route));
});
$('nav-brand-home').addEventListener('click', () => setRoute('landing'));
$('nav-open-studio').addEventListener('click', () => setRoute('studio'));

document.querySelectorAll('.scroll-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const target = link.dataset.scroll;
    if (state.route !== 'landing') {
      setRoute('landing');
      setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' }), 80);
    } else {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

document.querySelectorAll('.side-btn').forEach(btn => {
  btn.addEventListener('click', () => setPane(btn.dataset.pane));
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => setOutTab(btn.dataset.out));
});

document.querySelectorAll('.pill-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const s = SAMPLES[btn.dataset.sample];
    if (!s) return;
    $('doc-title').value = s.title;
    $('contract-editor').value = s.text;
    state.appliedIds.clear();
    runAnalysis(true);
  });
});

$('run-scan-btn').addEventListener('click', () => { runAnalysis(true); toast('Contract scan complete'); });
$('clear-editor-btn').addEventListener('click', () => { $('contract-editor').value = ''; state.appliedIds.clear(); runAnalysis(false); });
$('contract-editor').addEventListener('input', updateEditorStats);
$('save-vault-btn').addEventListener('click', saveToVault);
$('vault-search').addEventListener('input', renderVault);

// File upload
$('file-upload').addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    $('doc-title').value = file.name.replace(/\.[^.]+$/, '');
    $('contract-editor').value = String(ev.target?.result || '');
    state.appliedIds.clear();
    runAnalysis(true);
    toast(`Loaded ${file.name}`);
  };
  reader.readAsText(file);
});

// Exports
$('export-txt-btn').addEventListener('click', () => {
  const title = ($('doc-title').value.trim() || 'vellum-contract').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const blob = new Blob([$('contract-editor').value], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${title}-redlined.txt`;
  a.click();
  toast('Downloaded redlined contract');
});

$('export-pdf-btn').addEventListener('click', () => {
  window.print();
});

$('copy-email-quick-btn').addEventListener('click', () => {
  if (!state.lastAnalysis) runAnalysis(false);
  if (!state.lastAnalysis) return;
  const { title, findings, missing } = state.lastAnalysis;
  copyText(buildNegotiationEmail(title, findings.filter(f => !f.applied), missing), 'Negotiation email copied');
});

// Rule Form
$('rule-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('rule-name').value.trim();
  const keyword = $('rule-keyword').value.trim();
  const severity = $('rule-severity').value;
  if (!name || !keyword) return;
  state.customRules.unshift({ id: `r-${Date.now()}`, name, keyword, severity, enabled: true });
  saveStore();
  $('rule-form').reset();
  renderRules();
  updateUsageUI();
  runAnalysis(false);
  toast('Custom playbook rule added');
});

// Currency & Billing
document.querySelectorAll('.currency-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.currency = btn.dataset.currency;
    updatePricingUI();
    toast(`Switched to ${state.currency}`);
  });
});

$('billing-switch').addEventListener('click', () => {
  state.annual = !state.annual;
  updatePricingUI();
});

// FAQ
document.querySelectorAll('.faq-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const open = item.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
});

// Checkout Modal Events
document.querySelectorAll('[data-open-checkout]').forEach(btn => {
  btn.addEventListener('click', () => openCheckout(btn.dataset.openCheckout));
});
$('modal-close').addEventListener('click', closeCheckout);
$('checkout-modal').addEventListener('click', e => { if (e.target === $('checkout-modal')) closeCheckout(); });
$('checkout-form').addEventListener('submit', e => {
  e.preventDefault();
  state.plan = pendingPlan;
  saveStore();
  updateUsageUI();
  const name = $('buyer-name').value.trim();
  const gw = $('buyer-gateway').value;
  $('checkout-form-view').hidden = true;
  $('checkout-success-view').hidden = false;
  $('checkout-success-msg').textContent = `Hi ${name}, your ${state.plan} plan (${formatPrice(state.plan)}/mo via ${gw}) is active in demo mode.`;
  $('checkout-form').reset();
});
$('checkout-open-studio-btn').addEventListener('click', () => { closeCheckout(); setRoute('studio'); });

// Init
loadStore();
$('contract-editor').value = SAMPLES.msa.text;
updatePricingUI();
updateEditorStats();
runAnalysis(false);
renderVault();
renderRules();
