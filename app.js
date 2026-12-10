/* =====================================================================
 * app.js — First Jet Airways AI-assisted HR dashboard (MVP prototype)
 * ---------------------------------------------------------------------
 * Plain vanilla JavaScript, no build step. Reads fictional data from
 * data.js (window.HR_DATA) and saves user actions to localStorage.
 *
 * Sections:
 *   1. Setup, state and persistence
 *   2. Helpers
 *   3. Role switching and navigation
 *   4. Applicant pipeline (KPIs, filters, Kanban, charts)
 *   5. AI-assisted candidate panel  ← generateSummary() lives here
 *   6. Onboarding tracker
 *   7. Workforce-risk alerts and management summary
 *   8. Governance (fairness, accuracy, audit log)
 *   9. Applicant view
 *  10. Feedback widget
 *  11. Init
 * ===================================================================== */
(function () {
  'use strict';

  /* ================= 1. SETUP, STATE AND PERSISTENCE ================= */
  const D = window.HR_DATA;
  const STORE_KEY = 'fja-hr-prototype-v1';
  const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Onboarding'];
  const DAY = 24 * 60 * 60 * 1000;

  const ROLE_LABELS = { hm: 'Hiring Manager', hrbp: 'HR Business Partner', applicant: 'Applicant' };
  /** Which pages each role can see. */
  const ROLE_VIEWS = {
    hm: ['pipeline', 'onboarding', 'alerts'],
    hrbp: ['pipeline', 'onboarding', 'alerts', 'governance'],
    applicant: ['applicant']
  };
  const VIEW_TITLES = {
    pipeline: 'Applicant pipeline',
    onboarding: 'Onboarding & training readiness',
    alerts: 'Workforce risk & reports',
    governance: 'Governance & audit',
    applicant: 'My application'
  };

  /** Saved between visits (this browser only). */
  const defaults = {
    role: 'hm', blind: true, stageOverrides: {}, audit: [], aiReviews: {}, aiEdits: {},
    aiLogged: {}, feedback: [], summaryDraft: null, reviewRequests: {}, demoApplicant: D.demoApplicants[0]
  };
  let saved = loadStore();

  /** Session-only UI state. */
  const state = {
    view: null,
    filters: { role: '', location: '', stage: '', q: '' },
    openId: null,
    aiCache: {},
    charts: {},
    lastFocus: null
  };

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      return Object.assign({}, defaults, raw || {});
    } catch (e) {
      return Object.assign({}, defaults); // storage blocked (e.g. private mode)
    }
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ }
  }

  /* ================= 2. HELPERS ================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Escape text before inserting it as HTML. */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const daysUntil = (iso) => Math.round((new Date(iso + 'T00:00:00') - today()) / DAY);
  const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtStamp = (iso) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const pct = (n) => Math.round(n * 100) + '%';
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /** Announce a message to screen-reader users. */
  function announce(msg) {
    const el = $('#live');
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 50);
  }

  /** All candidates with any human stage changes applied. */
  function candidates() {
    return D.candidates.map((c) => Object.assign({}, c, { stage: saved.stageOverrides[c.id] || c.stage }));
  }
  const findCandidate = (id) => candidates().find((c) => c.id === id);
  const roleOf = (c) => D.roles[c.role];

  /** Name shown on screen: masked in blind-screening mode. */
  function displayName(c) {
    return saved.blind ? `Candidate ${c.id}` : c.name;
  }
  function initials(c) {
    return c.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  }

  /** Add an entry to the audit log. Uses candidate IDs, never names. */
  function logAudit(type, subject, action, detail, roleOverride) {
    saved.audit.unshift({
      ts: new Date().toISOString(),
      role: roleOverride || ROLE_LABELS[saved.role],
      type, subject, action, detail: detail || ''
    });
    saveStore();
    if (state.view === 'governance') renderGovernance();
  }
  const allAudit = () => saved.audit.concat(D.auditSeed).sort((a, b) => b.ts.localeCompare(a.ts));

  /* ================= 3. ROLE SWITCHING AND NAVIGATION ================= */
  function applyRole() {
    document.body.className = 'role-' + saved.role;
    $('#role-switcher').value = saved.role;
    const allowed = ROLE_VIEWS[saved.role];
    $$('.nav-btn').forEach((btn) => { btn.parentElement.hidden = !allowed.includes(btn.dataset.view); });
    if (!allowed.includes(state.view)) showView(allowed[0], false);
    else renderCurrent();
  }

  function showView(view, moveFocus = true) {
    state.view = view;
    $$('.view').forEach((s) => { s.hidden = s.id !== 'view-' + view; });
    $$('.nav-btn').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $('#page-title').textContent = VIEW_TITLES[view];
    document.title = VIEW_TITLES[view] + ' · First Jet Airways (Prototype)';
    closeSidebar();
    renderCurrent();
    if (moveFocus) $('#main').focus();
  }

  function renderCurrent() {
    const fn = { pipeline: renderPipeline, onboarding: renderOnboarding, alerts: renderAlerts,
      governance: renderGovernance, applicant: renderApplicant }[state.view];
    if (fn) fn();
  }

  function openSidebar() {
    $('#sidebar').classList.add('open');
    $('#sidebar-scrim').hidden = false;
    $('#menu-toggle').setAttribute('aria-expanded', 'true');
    const first = $('.nav-list li:not([hidden]) .nav-btn');
    if (first) first.focus();
  }
  function closeSidebar() {
    if (!$('#sidebar').classList.contains('open')) return;
    $('#sidebar').classList.remove('open');
    $('#sidebar-scrim').hidden = true;
    $('#menu-toggle').setAttribute('aria-expanded', 'false');
  }

  /* ================= 4. APPLICANT PIPELINE ================= */
  function filteredCandidates() {
    const f = state.filters;
    const q = f.q.trim().toLowerCase();
    return candidates().filter((c) => {
      if (f.role && c.role !== f.role) return false;
      if (f.location && c.location !== f.location) return false;
      if (f.stage && c.stage !== f.stage) return false;
      if (q) {
        // In blind mode, names are not searchable, to avoid revealing identity.
        const hay = [c.id, roleOf(c).title, D.locations[c.location]];
        if (!saved.blind) hay.push(c.name);
        if (!hay.join(' ').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  function renderPipeline() {
    const list = filteredCandidates();
    renderKpis(list);
    renderKanban(list);
    renderPipelineCharts(list);
    $('#f-search').placeholder = saved.blind ? 'Candidate ID, role or location' : 'Name, ID, role or location';
  }

  function renderKpis(list) {
    const roles = Object.values(D.roles).filter((r) => !state.filters.role || r.id === state.filters.role);
    const openPositions = roles.reduce((s, r) => s + (r.openings - r.filled), 0);
    const interviews = list.filter((c) => c.stage === 'Interview' && c.interviewDate).length;
    const offers = list.filter((c) => c.stage === 'Offer' || c.stage === 'Onboarding').length;
    const tth = list.filter((c) => c.timeToHire);
    const avgTth = tth.length ? Math.round(tth.reduce((s, c) => s + c.timeToHire, 0) / tth.length) : null;
    const target = D.meta.targetTimeToHire;

    const kpis = [
      { label: 'Open roles', value: openPositions, sub: `positions unfilled across ${roles.length} role${roles.length === 1 ? '' : 's'}`, warn: openPositions > 20 },
      { label: 'Total applicants', value: list.length, sub: 'in current filter' },
      { label: 'Interviews scheduled', value: interviews, sub: 'in the next 7 days' },
      { label: 'Offers made', value: offers, sub: 'including accepted and onboarding' },
      { label: 'Avg. time-to-hire', value: avgTth == null ? '—' : avgTth + ' d', sub: `target ${target} days`, warn: avgTth != null && avgTth > target }
    ];
    $('#kpis').innerHTML = kpis.map((k) => `
      <div class="kpi${k.warn ? ' kpi-warn' : ''}">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-value">${esc(k.value)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`).join('');
  }

  function renderKanban(list) {
    $('#kanban').innerHTML = STAGES.map((stage) => {
      const items = list.filter((c) => c.stage === stage);
      const headId = 'col-' + stage.toLowerCase();
      return `
        <section class="kanban-col" aria-labelledby="${headId}">
          <h3 id="${headId}">${stage} <span class="count-pill" aria-label="${items.length} candidates">${items.length}</span></h3>
          ${items.length ? `<ul class="kanban-list">${items.map(cardHtml).join('')}</ul>` : '<p class="empty">No candidates</p>'}
        </section>`;
    }).join('');
  }

  function cardHtml(c) {
    const role = roleOf(c);
    const review = saved.aiReviews[c.id];
    let tag = '';
    if (c.interviewDate && c.stage === 'Interview') tag = `<span class="tag">Interview ${esc(fmtDate(c.interviewDate))}</span>`;
    else if (c.stage === 'Screening' && c.daysInStage > 10) tag = `<span class="tag tag-warn">Waiting ${c.daysInStage} days</span>`;
    const reviewTag = review ? `<span class="tag">AI summary ${esc(review.status)}</span>` : '';
    const avatar = saved.blind
      ? '<span class="avatar masked" aria-hidden="true">?</span>'
      : `<span class="avatar" aria-hidden="true">${esc(initials(c))}</span>`;
    return `
      <li>
        <button type="button" class="cand-card" data-open="${c.id}"
          aria-label="${esc(displayName(c))}, ${esc(role.title)}, ${esc(D.locations[c.location])}. Open AI-assisted summary">
          ${avatar}
          <span>
            <span class="who">${esc(displayName(c))}</span>
            <span class="meta">${esc(role.title)} · ${esc(D.locations[c.location])}</span>
            <span class="meta">Applied ${esc(fmtDate(c.appliedOn))}</span>
            ${tag} ${reviewTag}
          </span>
        </button>
      </li>`;
  }

  /* ---- Charts (Chart.js). Text fallback if the CDN is unavailable. ---- */
  const CHART_NAVY = ['#0B1F3A', '#12305A', '#1B3F73', '#1E6FB8', '#5AA8DE'];

  function renderPipelineCharts(list) {
    const reached = STAGES.map((s, i) => list.filter((c) => STAGES.indexOf(c.stage) >= i).length);
    const roleIds = Object.keys(D.roles);
    const perRole = roleIds.map((r) => list.filter((c) => c.role === r).length);
    const roleTitles = roleIds.map((r) => D.roles[r].title);

    const funnelText = 'Funnel: ' + STAGES.map((s, i) => `${s} ${reached[i]}`).join(', ') + '.';
    const rolesText = 'Applicants per role: ' + roleTitles.map((t, i) => `${t} ${perRole[i]}`).join(', ') + '.';
    $('#chart-funnel').setAttribute('aria-label', funnelText);
    $('#chart-roles').setAttribute('aria-label', rolesText);

    if (!window.Chart) {
      showFallback('funnel', funnelText);
      showFallback('roles', rolesText);
      return;
    }
    upsertChart('funnel', '#chart-funnel', {
      type: 'bar',
      data: { labels: STAGES, datasets: [{ label: 'Candidates reaching stage', data: reached, backgroundColor: CHART_NAVY, borderRadius: 4 }] },
      options: baseOptions({ indexAxis: 'y' })
    });
    upsertChart('roles', '#chart-roles', {
      type: 'bar',
      data: { labels: roleTitles, datasets: [{ label: 'Applicants', data: perRole, backgroundColor: '#1E6FB8', borderRadius: 4 }] },
      options: baseOptions({})
    });
  }

  function baseOptions(extra) {
    return Object.assign({
      responsive: true, maintainAspectRatio: false, animation: { duration: 300 },
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { beginAtZero: true, ticks: { precision: 0 } } }
    }, extra);
  }
  function upsertChart(key, sel, config) {
    const existing = state.charts[key];
    if (existing) {
      existing.data = config.data;
      existing.update();
      return;
    }
    state.charts[key] = new window.Chart($(sel), config);
  }
  function showFallback(key, text) {
    const el = $('#fallback-' + key);
    if (!el) return;
    el.hidden = false;
    el.textContent = text + ' (Chart library could not load.)';
  }

  /* ================= 5. AI-ASSISTED CANDIDATE PANEL ================= */

  /* ---------------------------------------------------------------------
   * generateSummary(candidate)
   * ======================  LLM INTEGRATION POINT  ======================
   * Today this SIMULATES generative AI: it builds pre-written outputs
   * from the candidate's fictional evidence in data.js.
   *
   * To connect a real LLM later:
   *  1. Send the request to YOUR OWN backend or serverless proxy.
   *     Never put an API key in front-end code.
   *  2. Send only job-relevant evidence (CV excerpts, interview notes,
   *     role requirements). Strip names, photos, ages and other identifiers.
   *  3. Tell the model to: cite an evidence ID for every statement, avoid
   *     scoring, ranking or recommending rejection, and say "insufficient
   *     evidence" rather than guess.
   *  4. Keep the same return shape so the UI does not need to change:
   *     { summary, strengths:[{text, evidence:{source, quote}}],
   *       gaps:[...same...], questions:[string], model, generatedAt }
   *
   *  Example (commented out):
   *  const res = await fetch('https://YOUR-PROXY.example.com/api/summarise', {
   *    method: 'POST',
   *    headers: { 'Content-Type': 'application/json' },
   *    body: JSON.stringify({
   *      requirements: D.roles[candidate.role].requirements,
   *      evidence: candidate.ev.map((i) => D.evidencePool[candidate.role][i])
   *    })
   *  });
   *  if (!res.ok) throw new Error('Summary service unavailable');
   *  return await res.json();
   * ------------------------------------------------------------------- */
  async function generateSummary(candidate) {
    await new Promise((r) => setTimeout(r, 500)); // simulate network latency

    const role = D.roles[candidate.role];
    const items = candidate.ev.map((i) => D.evidencePool[candidate.role][i]);
    const toPoint = (it) => ({ text: it.claim, evidence: { source: it.source, quote: it.quote } });
    const strengths = items.filter((it) => it.type === 'strength').map(toPoint);
    const gaps = items.filter((it) => it.type === 'gap').map(toPoint);
    const questions = items.filter((it) => it.type === 'gap').map((it) => it.q).concat([role.genericQuestion]);

    const yrs = candidate.experienceYears;
    const summary =
      `The candidate has ${yrs} year${yrs === 1 ? '' : 's'} of related experience and has applied for ${role.title} ` +
      `(${D.locations[candidate.location]}). The material reviewed shows ${strengths.length} point${strengths.length === 1 ? '' : 's'} ` +
      `that match the role requirements` +
      (strengths[0] ? `, most clearly: ${strengths[0].text.toLowerCase()}` : '') + '. ' +
      (gaps.length
        ? `There ${gaps.length === 1 ? 'is 1 area' : 'are ' + gaps.length + ' areas'} where evidence is missing or unclear, which the interviewer may want to explore. `
        : 'No gaps against the listed requirements were found in the material reviewed. ') +
      'This summary does not score, rank or recommend a decision.';

    return { summary, strengths, gaps, questions, model: 'Simulated model v0 (pre-written outputs)', generatedAt: new Date().toISOString() };
  }

  async function openPanel(id, trigger) {
    const c = findCandidate(id);
    if (!c) return;
    state.openId = id;
    state.lastFocus = trigger || document.activeElement;
    const dlg = $('#candidate-panel');
    renderPanelHeader(c);
    $('#panel-body').innerHTML = '<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span> Generating AI-assisted summary…</div>';
    if (!dlg.open) dlg.showModal();
    $('#panel-close').focus();

    if (!state.aiCache[id]) {
      try {
        state.aiCache[id] = await generateSummary(c);
      } catch (err) {
        $('#panel-body').innerHTML = `<p class="advisory">The AI summary could not be generated (${esc(err.message)}). You can still review the candidate's documents manually.</p>`;
        return;
      }
      // Log each AI generation once per candidate, so the audit trail shows AI involvement.
      if (!saved.aiLogged[id]) {
        saved.aiLogged[id] = true;
        const r = state.aiCache[id];
        logAudit('AI recommendation', id, 'Summary generated',
          `${r.model}. ${plural(r.strengths.length, 'strength')}, ${plural(r.gaps.length, 'gap')}, ${plural(r.questions.length, 'question')}; every statement links to evidence.`, 'System (AI)');
      }
    }
    if (state.openId === id) renderPanelBody(findCandidate(id));
    announce('AI-assisted summary ready. Remember, it is advisory only.');
  }

  function renderPanelHeader(c) {
    $('#panel-eyebrow').textContent = `${c.id} · ${c.stage}`;
    $('#panel-title').textContent = displayName(c);
    $('#panel-meta').textContent = `${roleOf(c).title} · ${D.locations[c.location]} · Applied ${fmtDate(c.appliedOn)}`;
  }

  function evidenceHtml(ev) {
    return `<span class="evidence"><b>Source: ${esc(ev.source)}</b> — “${esc(ev.quote)}”</span>`;
  }

  function renderPanelBody(c) {
    const ai = state.aiCache[c.id];
    if (!ai) return;
    const review = saved.aiReviews[c.id];
    const edited = saved.aiEdits[c.id];
    const rejected = review && review.status === 'rejected';
    const role = roleOf(c);
    const statusText = !review ? 'Awaiting human review'
      : review.status === 'approved' ? `Approved by ${review.by}`
      : review.status === 'edited' ? `Edited and approved by ${review.by}`
      : `Rejected by ${review.by}${review.reason ? ': ' + review.reason : ''}`;
    const statusClass = !review ? 'status-warn' : rejected ? 'status-bad' : 'status-ok';
    const canAct = saved.role !== 'applicant';

    $('#panel-body').innerHTML = `
      <p class="advisory" role="note"><strong>Advisory only.</strong> This AI-generated content helps reviewers prepare. It does not rank, score or reject anyone. A human makes every hiring decision and can edit or reject this suggestion.</p>

      <section class="ai-block" aria-labelledby="ai-h">
        <div class="row-between">
          <h3 id="ai-h"><span class="ai-badge">AI-generated</span> Summary</h3>
          <span class="review-status ${statusClass}" id="review-status">${esc(statusText)}</span>
        </div>
        <div id="summary-area" class="${rejected ? 'struck' : ''}">
          <p>${esc(edited || ai.summary)}</p>
          ${edited ? '<p class="small muted">(Edited by a human reviewer)</p>' : ''}
        </div>

        <div>
          <h3>Strengths against role requirements</h3>
          <ul class="ai-list ${rejected ? 'struck' : ''}">
            ${ai.strengths.map((s) => `<li>${esc(s.text)} ${evidenceHtml(s.evidence)}</li>`).join('') || '<li>None identified in the material reviewed.</li>'}
          </ul>
        </div>
        <div>
          <h3>Gaps or unclear evidence</h3>
          <ul class="ai-list ${rejected ? 'struck' : ''}">
            ${ai.gaps.map((g) => `<li>${esc(g.text)} ${evidenceHtml(g.evidence)}</li>`).join('') || '<li>No gaps identified in the material reviewed.</li>'}
          </ul>
        </div>
        <div>
          <h3>Suggested interview questions</h3>
          <ol class="req-list ${rejected ? 'struck' : ''}">${ai.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
        </div>
        <p class="small muted">${esc(ai.model)} · generated ${esc(fmtStamp(ai.generatedAt))}</p>

        ${canAct ? `
        <div class="panel-actions" role="group" aria-label="Review the AI suggestion">
          <button type="button" class="btn btn-secondary" id="ai-edit">Edit</button>
          <button type="button" class="btn btn-success" id="ai-approve">Approve</button>
          <button type="button" class="btn btn-danger" id="ai-reject">Reject AI suggestion</button>
        </div>
        <div id="ai-form-area"></div>` : ''}
      </section>

      <details>
        <summary><strong>Role requirements: ${esc(role.title)}</strong></summary>
        <ul class="req-list">${role.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      </details>

      ${canAct ? `
      <section class="decision-box" aria-labelledby="decision-h">
        <h3 id="decision-h">Human decision</h3>
        <p class="small muted">Only a person can move a candidate. Your decision and reason are recorded in the audit log.</p>
        <div class="decision-row">
          <div class="field">
            <label for="move-stage">Move to stage</label>
            <select id="move-stage">${STAGES.map((s) => `<option ${s === c.stage ? 'selected' : ''}>${s}</option>`).join('')}<option value="Withdrawn / not progressed">Withdrawn / not progressed</option></select>
          </div>
          <div class="field">
            <label for="move-reason">Reason (required)</label>
            <input type="text" id="move-reason" maxlength="200" placeholder="e.g. Meets service criteria">
          </div>
          <button type="button" class="btn btn-primary" id="move-confirm">Record decision</button>
        </div>
        <p class="small" id="move-msg" role="status"></p>
      </section>` : ''}
    `;
    bindPanelActions(c);
  }

  function bindPanelActions(c) {
    const area = $('#ai-form-area');
    if (!area) return;
    const ai = state.aiCache[c.id];

    $('#ai-edit').addEventListener('click', () => {
      area.innerHTML = `
        <label for="ai-edit-text">Edit the summary (your version replaces the AI text)</label>
        <textarea id="ai-edit-text" rows="6">${esc(saved.aiEdits[c.id] || ai.summary)}</textarea>
        <div class="panel-actions" style="margin-top:.5rem">
          <button type="button" class="btn btn-primary" id="ai-edit-save">Save edit</button>
          <button type="button" class="btn btn-secondary" id="ai-edit-cancel">Cancel</button>
        </div>`;
      $('#ai-edit-text').focus();
      $('#ai-edit-cancel').addEventListener('click', () => { area.innerHTML = ''; $('#ai-edit').focus(); });
      $('#ai-edit-save').addEventListener('click', () => {
        const text = $('#ai-edit-text').value.trim();
        if (!text) { $('#ai-edit-text').focus(); return; }
        saved.aiEdits[c.id] = text;
        saved.aiReviews[c.id] = { status: 'edited', by: ROLE_LABELS[saved.role], ts: new Date().toISOString() };
        logAudit('Override', c.id, 'AI summary edited', 'A human reviewer edited the AI summary before use.');
        rerenderAfterReview(c, 'Edit saved and logged.');
      });
    });

    $('#ai-approve').addEventListener('click', () => {
      saved.aiReviews[c.id] = { status: 'approved', by: ROLE_LABELS[saved.role], ts: new Date().toISOString() };
      logAudit('Human decision', c.id, 'AI summary approved', 'Reviewer confirmed the summary matches the evidence.');
      rerenderAfterReview(c, 'AI summary approved and logged.');
    });

    $('#ai-reject').addEventListener('click', () => {
      area.innerHTML = `
        <label for="ai-reject-reason">Why are you rejecting this AI suggestion? (optional, helps improve accuracy)</label>
        <select id="ai-reject-reason">
          <option value="">Choose a reason</option>
          <option>Statement not supported by the evidence</option>
          <option>Important evidence missing</option>
          <option>Wording could introduce bias</option>
          <option>Other</option>
        </select>
        <div class="panel-actions" style="margin-top:.5rem">
          <button type="button" class="btn btn-danger" id="ai-reject-confirm">Confirm rejection</button>
          <button type="button" class="btn btn-secondary" id="ai-reject-cancel">Cancel</button>
        </div>`;
      $('#ai-reject-reason').focus();
      $('#ai-reject-cancel').addEventListener('click', () => { area.innerHTML = ''; $('#ai-reject').focus(); });
      $('#ai-reject-confirm').addEventListener('click', () => {
        const reason = $('#ai-reject-reason').value;
        saved.aiReviews[c.id] = { status: 'rejected', by: ROLE_LABELS[saved.role], reason, ts: new Date().toISOString() };
        logAudit('Override', c.id, 'AI suggestion rejected', reason || 'No reason given.');
        rerenderAfterReview(c, 'AI suggestion rejected and logged. It will not be used.');
      });
    });

    $('#move-confirm').addEventListener('click', () => {
      const to = $('#move-stage').value;
      const reason = $('#move-reason').value.trim();
      const msg = $('#move-msg');
      if (!reason) {
        msg.textContent = 'Please add a reason. It is recorded for transparency.';
        msg.className = 'small status-bad';
        $('#move-reason').focus();
        return;
      }
      if (to === c.stage) {
        msg.textContent = `The candidate is already at ${to}.`;
        msg.className = 'small status-warn';
        return;
      }
      if (STAGES.includes(to)) saved.stageOverrides[c.id] = to;
      const reviewNote = saved.aiReviews[c.id] ? '' : ' (AI summary not yet reviewed)';
      logAudit('Human decision', c.id, `Moved ${c.stage} → ${to}`, reason + reviewNote);
      saveStore();
      const updated = findCandidate(c.id);
      renderPanelHeader(updated);
      renderPanelBody(updated);
      if (state.view === 'pipeline') renderPipeline();
      const m = $('#move-msg');
      if (m) { m.textContent = `Decision recorded: ${to}.`; m.className = 'small status-ok'; }
      announce(`Decision recorded. Candidate moved to ${to}.`);
    });
  }

  function rerenderAfterReview(c, message) {
    saveStore();
    renderPanelBody(c);
    if (state.view === 'pipeline') renderPipeline();
    // Move focus to the new review status so keyboard users hear the result.
    const status = $('#review-status');
    if (status) { status.setAttribute('tabindex', '-1'); status.focus(); }
    announce(message);
  }

  function closePanel() {
    const dlg = $('#candidate-panel');
    if (dlg.open) dlg.close();
  }

  /* ================= 6. ONBOARDING TRACKER ================= */
  function hireReadiness(h) {
    const c = findCandidate(h.cid);
    const modules = D.trainingByRole[c.role];
    const certEntries = Object.entries(h.certs);
    const certsIssued = certEntries.filter(([, s]) => s === 'Issued').length;
    const bgDone = h.backgroundCheck === 'Cleared' ? 1 : 0;
    const total = modules.length + certEntries.length + 1;
    const progress = (h.trainingDone + certsIssued + bgDone) / total;
    const startIn = daysUntil(h.startDate);
    let rag = 'amber';
    if (progress >= 0.85 && bgDone) rag = 'green';
    else if ((!bgDone && startIn <= 14) || (progress < 0.5 && startIn <= 21)) rag = 'red';
    return { c, modules, certEntries, progress, startIn, rag };
  }

  function renderOnboarding() {
    const rows = D.newHires.map((h) => {
      const r = hireReadiness(h);
      const certClass = (s) => s === 'Issued' ? 'status-ok' : s === 'Not started' ? 'status-bad' : 'status-warn';
      const bgClass = h.backgroundCheck === 'Cleared' ? 'status-ok' : h.backgroundCheck === 'Pending' ? 'status-warn' : 'status-bad';
      const ragLabel = { green: 'Green – on track', amber: 'Amber – attention', red: 'Red – at risk' }[r.rag];
      return `
        <tr>
          <th scope="row">${esc(displayName(r.c))}<br><span class="small muted">${esc(r.c.id)}</span></th>
          <td>${esc(roleOf(r.c).title)}<br><span class="small muted">${esc(D.locations[r.c.location])}</span></td>
          <td>
            <details>
              <summary>${h.trainingDone} of ${r.modules.length} complete</summary>
              <ul>${r.modules.map((m, i) => `<li>${i < h.trainingDone ? '✓' : '○'} ${esc(m)}<span class="sr-only">${i < h.trainingDone ? ' (complete)' : ' (outstanding)'}</span></li>`).join('')}</ul>
            </details>
          </td>
          <td>${r.certEntries.map(([n, s]) => `${esc(n)}: <span class="status ${certClass(s)}">${esc(s)}</span>`).join('<br>')}</td>
          <td><span class="status ${bgClass}">${esc(h.backgroundCheck)}</span></td>
          <td>${esc(fmtDate(h.startDate))}<br><span class="small muted">in ${r.startIn} days</span></td>
          <td>
            <div class="progress-wrap">
              <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(r.progress * 100)}" aria-label="Readiness for ${esc(displayName(r.c))}"><span style="width:${pct(r.progress)}"></span></div>
              <span class="small">${pct(r.progress)}</span>
            </div>
          </td>
          <td><span class="rag rag-${r.rag}">${ragLabel}</span></td>
        </tr>`;
    }).join('');
    $('#onboarding-table tbody').innerHTML = rows;
  }

  /* ================= 7. WORKFORCE-RISK ALERTS AND REPORTS ================= */
  function computeAlerts() {
    const weeks = Math.max(0, Math.round(daysUntil(D.meta.launchMilestone) / 7));
    const all = candidates();
    const alerts = [];

    Object.values(D.roles).forEach((r) => {
      const ratio = r.filled / r.openings;
      const active = all.filter((c) => c.role === r.id && c.stage !== 'Onboarding');
      const offers = active.filter((c) => c.stage === 'Offer').length;
      const severity = ratio < 0.5 ? 'high' : ratio < 0.75 ? 'medium' : 'low';
      alerts.push({
        severity,
        title: `${r.title}: ${r.filled} of ${r.openings} positions filled, ${weeks} weeks to the launch milestone`,
        detail: `${r.openings - r.filled} positions still open. ${active.length} active candidates in the pipeline (${offers} at offer stage).` +
          (severity === 'high' ? ' The current pipeline will not close the gap without extra sourcing.' : '')
      });
    });

    D.newHires.forEach((h) => {
      const r = hireReadiness(h);
      if (r.rag === 'red') {
        alerts.push({
          severity: 'high',
          title: `Onboarding risk: ${displayName(r.c)} (${roleOf(r.c).title}) starts in ${r.startIn} days`,
          detail: `Readiness ${pct(r.progress)}. Background check: ${h.backgroundCheck}. Outstanding certifications must be complete before the first rostered shift.`
        });
      }
    });

    const stalled = all.filter((c) => c.stage === 'Screening' && c.daysInStage > 10);
    if (stalled.length) {
      alerts.push({
        severity: 'medium',
        title: `${stalled.length} candidates waiting in Screening for more than 10 days`,
        detail: `Long waits increase drop-out. IDs: ${stalled.map((c) => c.id).join(', ')}.`
      });
    }
    const order = { high: 0, medium: 1, low: 2 };
    return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
  }

  function renderAlerts() {
    const weeks = Math.max(0, Math.round(daysUntil(D.meta.launchMilestone) / 7));
    $('#milestone-line').textContent = `${D.meta.launchLabel}: ${fmtDate(D.meta.launchMilestone)} (about ${weeks} weeks away).`;
    const icon = { high: '⚠', medium: '◆', low: 'ℹ' };
    $('#alerts-list').innerHTML = computeAlerts().map((a) => `
      <li class="alert alert-${a.severity}">
        <span class="alert-icon" aria-hidden="true">${icon[a.severity]}</span>
        <div>
          <div class="alert-title">${esc(a.title)} <span class="sev sev-${a.severity}">${a.severity} risk</span></div>
          <p class="small" style="margin:.2rem 0 0">${esc(a.detail)}</p>
        </div>
      </li>`).join('');

    $('#fill-bars').innerHTML = Object.values(D.roles).map((r) => {
      const ratio = r.filled / r.openings;
      return `
        <div class="fill-row">
          <span id="fill-${r.id}"><strong>${esc(r.title)}</strong></span>
          <div class="fill-track${ratio < 0.5 ? ' low' : ''}" role="progressbar" aria-labelledby="fill-${r.id}" aria-valuemin="0" aria-valuemax="${r.openings}" aria-valuenow="${r.filled}" aria-valuetext="${r.filled} of ${r.openings} filled">
            <span style="width:${pct(ratio)}"></span>
          </div>
          <span class="small">${r.filled} / ${r.openings} (${pct(ratio)})</span>
        </div>`;
    }).join('');
  }

  /** Pre-written executive summary built from live dashboard figures. */
  function draftManagementSummary() {
    const all = candidates();
    const weeks = Math.max(0, Math.round(daysUntil(D.meta.launchMilestone) / 7));
    const roles = Object.values(D.roles);
    const openings = roles.reduce((s, r) => s + r.openings, 0);
    const filled = roles.reduce((s, r) => s + r.filled, 0);
    const byStage = STAGES.map((s) => `${s} ${all.filter((c) => c.stage === s).length}`).join(', ');
    const tth = all.filter((c) => c.timeToHire);
    const avg = tth.length ? Math.round(tth.reduce((s, c) => s + c.timeToHire, 0) / tth.length) : '—';
    const reds = D.newHires.map(hireReadiness).filter((r) => r.rag === 'red').length;
    const cabin = D.roles.cabin;

    return [
      `FIRST JET AIRWAYS – FRONTLINE HIRING: MANAGEMENT SUMMARY`,
      `Prepared ${fmtDate(today().toISOString().slice(0, 10))} · Draft for review (sample data)`,
      ``,
      `1. Headline`,
      `We have filled ${filled} of ${openings} frontline positions (${pct(filled / openings)}), with ${weeks} weeks to the launch-readiness milestone. Cabin crew is the critical gap: ${cabin.filled} of ${cabin.openings} filled.`,
      ``,
      `2. Pipeline`,
      `${all.length} active applicants (${byStage}). Average time-to-hire is ${avg} days against a ${D.meta.targetTimeToHire}-day target.`,
      ``,
      `3. Key risks`,
      `- Cabin crew: at the current conversion rate, the pipeline will not fill the remaining ${cabin.openings - cabin.filled} positions in time.`,
      `- Onboarding: ${reds} new hire(s) rated red for start-date readiness (background checks or certifications outstanding).`,
      `- Candidate experience: several applicants have waited more than 10 days at screening.`,
      ``,
      `4. Recommended actions (for decision)`,
      `- Approve an additional cabin-crew assessment day and targeted community sourcing.`,
      `- Escalate outstanding background checks with the vetting provider.`,
      `- Set a 5-working-day service level for screening decisions.`,
      ``,
      `5. Responsible AI`,
      `AI drafts candidate summaries only; all decisions are made by people and logged. The latest fairness check flagged one group (age band 35+) for review of screening criteria.`
    ].join('\n');
  }

  function openMgmtSummary() {
    $('#mgmt-text').value = saved.summaryDraft || draftManagementSummary();
    state.lastFocus = document.activeElement;
    $('#mgmt-modal').showModal();
    $('#mgmt-text').focus();
  }

  /* ================= 8. GOVERNANCE ================= */
  function renderGovernance() {
    renderFairness();
    renderAccuracy();
    renderAuditTable();
  }

  function renderFairness() {
    const F = D.fairness;
    $('#fairness-period').textContent = `${F.period} · ${F.stage}`;
    $('#fairness-tables').innerHTML = F.dimensions.map((dim) => {
      const rates = dim.groups.map((g) => g.shortlisted / g.applicants);
      const max = Math.max.apply(null, rates);
      return `
        <div class="table-wrap">
          <table class="data-table" style="margin-bottom:1rem">
            <caption style="text-align:left;font-weight:700;padding:.4rem 0">${esc(dim.name)}</caption>
            <thead><tr><th scope="col">Group</th><th scope="col">Applicants</th><th scope="col">Shortlisted</th><th scope="col">Rate</th><th scope="col">Impact ratio</th><th scope="col">Check</th></tr></thead>
            <tbody>${dim.groups.map((g, i) => {
              const ratio = rates[i] / max;
              const ok = ratio >= 0.8;
              return `<tr><th scope="row">${esc(g.label)}</th><td>${g.applicants}</td><td>${g.shortlisted}</td><td>${pct(rates[i])}</td><td>${ratio.toFixed(2)}</td>
                <td><span class="rag ${ok ? 'rag-green' : 'rag-amber'}">${ok ? 'OK' : 'Review'}</span></td></tr>`;
            }).join('')}</tbody>
          </table>
        </div>`;
    }).join('');

    const labels = [];
    const values = [];
    F.dimensions.forEach((dim) => dim.groups.forEach((g) => {
      labels.push(g.label);
      values.push(Math.round((g.shortlisted / g.applicants) * 100));
    }));
    const text = 'Shortlisting rate by group: ' + labels.map((l, i) => `${l} ${values[i]}%`).join(', ') + '.';
    $('#chart-fairness').setAttribute('aria-label', text);
    if (window.Chart) {
      upsertChart('fairness', '#chart-fairness', {
        type: 'bar',
        data: { labels, datasets: [{ label: 'Shortlisting rate (%)', data: values, backgroundColor: labels.map((_, i) => i < F.dimensions[0].groups.length ? '#1E6FB8' : '#12305A'), borderRadius: 4 }] },
        options: baseOptions({ scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => v + '%' } } } })
      });
    }
  }

  function renderAccuracy() {
    const b = D.aiAccuracyBaseline;
    const session = Object.values(saved.aiReviews);
    const approved = b.approved + session.filter((r) => r.status === 'approved').length;
    const edited = b.edited + session.filter((r) => r.status === 'edited').length;
    const rejected = b.rejected + session.filter((r) => r.status === 'rejected').length;
    const reviewed = approved + edited + rejected;
    const score = reviewed ? approved / reviewed : 0;
    $('#accuracy').innerHTML = `
      <p class="muted small">Share of AI summaries that reviewers approved without changes.</p>
      <div class="big-score">${pct(score)}</div>
      <div class="score-grid">
        <div><strong>${approved}</strong><span class="small">Approved as is</span></div>
        <div><strong>${edited}</strong><span class="small">Edited</span></div>
        <div><strong>${rejected}</strong><span class="small">Rejected</span></div>
      </div>
      <p class="small">Based on ${reviewed} human reviews (sample baseline plus reviews made in this browser). Edits and rejections are treated as accuracy signals and are reviewed monthly to improve prompts and evidence extraction.</p>
      <p class="small muted">Target: 90% or more approved without changes, and no rejections for "wording could introduce bias".</p>`;
  }

  function renderAuditTable() {
    const filter = $('#audit-filter').value;
    const typeClass = { 'AI recommendation': 'type-ai', 'Human decision': 'type-human', 'Override': 'type-override', 'Applicant request': 'type-applicant' };
    const rows = allAudit().filter((e) => !filter || e.type === filter);
    $('#audit-table tbody').innerHTML = rows.length ? rows.map((e) => `
      <tr>
        <td style="white-space:nowrap">${esc(fmtStamp(e.ts))}</td>
        <td>${esc(e.role)}</td>
        <td><span class="type-chip ${typeClass[e.type] || ''}">${esc(e.type)}</span></td>
        <td>${esc(e.subject)}</td>
        <td>${esc(e.action)}</td>
        <td>${esc(e.detail)}</td>
      </tr>`).join('') : '<tr><td colspan="6" class="empty">No entries for this filter.</td></tr>';
  }

  function exportAuditCsv() {
    const header = ['timestamp', 'user_role', 'type', 'subject', 'action', 'detail'];
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [header.join(',')].concat(allAudit().map((e) => [e.ts, e.role, e.type, e.subject, e.action, e.detail].map(q).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fja-audit-log-sample.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    announce('Audit log exported as CSV.');
  }

  /* ================= 9. APPLICANT VIEW ================= */
  const STAGE_EXPLAINERS = {
    Applied: 'We have received your application. Nothing else is needed from you right now.',
    Screening: 'A member of our recruitment team is checking your application against the role requirements. An AI tool may draft a summary to help them, but a person reads your application and makes the decision.',
    Interview: 'You have been invited to meet us. We will ask about your experience and how you handle real situations at work. Interview questions are the same for everyone applying for the same role.',
    Offer: 'We would like to offer you the role. Your recruiter will explain the terms, and you can ask questions before you accept.',
    Onboarding: 'Welcome aboard! You will complete mandatory training, certifications and background checks before your first shift.'
  };

  function renderApplicant() {
    const sel = $('#demo-applicant');
    if (!sel.options.length) {
      sel.innerHTML = D.demoApplicants.map((id) => {
        const c = D.candidates.find((x) => x.id === id);
        return `<option value="${id}">${esc(c.name)} (${id})</option>`;
      }).join('');
    }
    sel.value = saved.demoApplicant;
    const c = findCandidate(saved.demoApplicant);
    const idx = STAGES.indexOf(c.stage);
    const firstName = c.name.split(' ')[0];
    const request = saved.reviewRequests[c.id];

    $('#applicant-view').innerHTML = `
      <div class="applicant-hero">
        <h2>Hi ${esc(firstName)}, here is where your application stands</h2>
        <p>${esc(roleOf(c).title)} · ${esc(D.locations[c.location])} · Reference ${esc(c.id)} · Applied ${esc(fmtDate(c.appliedOn))}</p>
      </div>

      <section class="card" aria-labelledby="track-h">
        <h2 id="track-h" class="card-title">Application status</h2>
        <p class="muted small">Current stage: <strong>${esc(c.stage)}</strong> (step ${idx + 1} of ${STAGES.length})</p>
        <ol class="stepper" style="margin-top:1rem">
          ${STAGES.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'current' : ''}" ${i === idx ? 'aria-current="step"' : ''}>${s}<span class="sr-only">${i < idx ? ', completed' : i === idx ? ', current stage' : ', upcoming'}</span></li>`).join('')}
        </ol>
      </section>

      <div class="applicant-grid">
        <section class="card" aria-labelledby="explain-h">
          <h2 id="explain-h" class="card-title">What each stage means</h2>
          <div class="stage-explain">
            ${STAGES.map((s, i) => `<details ${i === idx ? 'open' : ''}><summary>${i + 1}. ${s}${i === idx ? ' (you are here)' : ''}</summary><p class="small" style="margin:.4rem 0 0">${esc(STAGE_EXPLAINERS[s])}</p></details>`).join('')}
          </div>
        </section>

        <div style="display:grid;gap:1rem;align-content:start">
          <section class="card" aria-labelledby="ai-use-h">
            <h2 id="ai-use-h" class="card-title">How we use AI</h2>
            <ul class="req-list">
              <li>An AI tool may draft a short summary of your application to help our recruiters prepare. Every summary shows where its information came from.</li>
              <li>AI never decides who is shortlisted, interviewed, hired or rejected, and it does not score or rank you. People make every decision.</li>
              <li>Our reviewers can screen applications "blind", without names or photos.</li>
              <li>We check our hiring outcomes regularly for fairness.</li>
            </ul>
          </section>

          <section class="card" aria-labelledby="human-h">
            <h2 id="human-h" class="card-title">Want a person to review your application?</h2>
            <p class="small">You can ask for a member of our HR team to review your application or any decision. We aim to reply within 5 working days.</p>
            ${request
              ? `<p class="notice-ok" role="status">Request received on ${esc(fmtStamp(request))}. A member of our HR team will contact you.</p>`
              : '<button type="button" class="btn btn-primary" id="request-human">Request a human reviewer</button>'}
          </section>

          <section class="card" aria-labelledby="privacy-h">
            <h2 id="privacy-h" class="card-title">Your data</h2>
            <p class="small">We use your information only to assess your application. We keep it for no longer than needed for recruitment, and we do not use it to train AI models. You can ask to see, correct or delete your data at any time.</p>
          </section>
        </div>
      </div>`;

    const btn = $('#request-human');
    if (btn) {
      btn.addEventListener('click', () => {
        saved.reviewRequests[c.id] = new Date().toISOString();
        logAudit('Applicant request', c.id, 'Human review requested', 'Applicant asked for a person to review their application.');
        renderApplicant();
        const ok = $('.notice-ok');
        if (ok) { ok.setAttribute('tabindex', '-1'); ok.focus(); }
        announce('Your request for a human reviewer has been sent.');
      });
    }
  }

  /* ================= 10. FEEDBACK WIDGET ================= */
  function feedbackStats() {
    const n = saved.feedback.length;
    if (!n) return 'No feedback yet in this browser.';
    const avg = saved.feedback.reduce((s, f) => s + f.rating, 0) / n;
    return `${n} response${n === 1 ? '' : 's'} saved in this browser · average rating ${avg.toFixed(1)} / 5`;
  }

  function openFeedback() {
    state.lastFocus = document.activeElement;
    $('#fb-stats').textContent = feedbackStats();
    $('#feedback-modal').showModal();
    $('#r1').focus();
  }

  function submitFeedback(e) {
    e.preventDefault();
    const form = e.target;
    const rating = form.querySelector('input[name="rating"]:checked');
    if (!rating) { $('#r1').focus(); return; }
    saved.feedback.push({
      rating: Number(rating.value),
      comment: $('#fb-comment').value.trim(),
      role: ROLE_LABELS[saved.role],
      view: state.view,
      ts: new Date().toISOString()
    });
    saveStore();
    form.reset();
    $('#fb-stats').textContent = 'Thank you! ' + feedbackStats();
    announce('Thank you. Your feedback has been saved.');
    setTimeout(() => $('#feedback-modal').close(), 900);
  }

  /* ================= 11. INIT ================= */
  function populateFilters() {
    $('#f-role').insertAdjacentHTML('beforeend', Object.values(D.roles).map((r) => `<option value="${r.id}">${esc(r.title)}</option>`).join(''));
    $('#f-location').insertAdjacentHTML('beforeend', Object.entries(D.locations).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join(''));
    $('#f-stage').insertAdjacentHTML('beforeend', STAGES.map((s) => `<option>${s}</option>`).join(''));
  }

  function bindEvents() {
    // Navigation
    $$('.nav-btn').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
    $('#menu-toggle').addEventListener('click', () => ($('#sidebar').classList.contains('open') ? closeSidebar() : openSidebar()));
    $('#sidebar-scrim').addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) { closeSidebar(); $('#menu-toggle').focus(); }
    });

    // Role switcher
    $('#role-switcher').addEventListener('change', (e) => {
      saved.role = e.target.value;
      saveStore();
      closePanel();
      applyRole();
      announce(`Now viewing as ${ROLE_LABELS[saved.role]}.`);
    });

    // Blind screening
    $('#blind-toggle').addEventListener('change', (e) => {
      saved.blind = e.target.checked;
      saveStore();
      renderCurrent();
      if (state.openId && $('#candidate-panel').open) {
        const c = findCandidate(state.openId);
        renderPanelHeader(c);
      }
      announce(saved.blind ? 'Blind screening on. Names and photos are hidden.' : 'Blind screening off. Names are visible.');
    });

    // Filters
    const onFilter = () => {
      state.filters = { role: $('#f-role').value, location: $('#f-location').value, stage: $('#f-stage').value, q: $('#f-search').value };
      renderPipeline();
    };
    ['#f-role', '#f-location', '#f-stage'].forEach((s) => $(s).addEventListener('change', onFilter));
    $('#f-search').addEventListener('input', onFilter);
    $('#f-clear').addEventListener('click', () => {
      $('#filters').reset();
      onFilter();
      announce('Filters cleared.');
    });

    // Kanban cards (event delegation)
    $('#kanban').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open]');
      if (btn) openPanel(btn.dataset.open, btn);
    });

    // Candidate panel
    $('#panel-close').addEventListener('click', closePanel);
    $('#candidate-panel').addEventListener('click', (e) => { if (e.target.id === 'candidate-panel') closePanel(); }); // backdrop click
    $('#candidate-panel').addEventListener('close', () => {
      state.openId = null;
      // Restore focus to the card that opened the panel (it may have been re-rendered).
      const again = state.lastFocus && state.lastFocus.dataset && $(`[data-open="${state.lastFocus.dataset.open}"]`);
      (again || state.lastFocus || $('#main')).focus();
    });

    // Generic modal close buttons + focus restore
    $$('dialog.modal').forEach((dlg) => {
      $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { if (state.lastFocus) state.lastFocus.focus(); });
    });

    // Management summary
    $('#btn-mgmt-summary').addEventListener('click', openMgmtSummary);
    $('#mgmt-regenerate').addEventListener('click', () => {
      $('#mgmt-text').value = draftManagementSummary();
      announce('Draft regenerated from current figures.');
    });
    $('#mgmt-copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('#mgmt-text').value); announce('Summary copied to clipboard.'); }
      catch (e) { $('#mgmt-text').select(); announce('Text selected. Press Control+C or Command+C to copy.'); }
    });
    $('#mgmt-save').addEventListener('click', () => {
      saved.summaryDraft = $('#mgmt-text').value;
      saveStore();
      logAudit('Human decision', 'Management summary', 'Summary edited and saved', 'AI-drafted executive summary reviewed by a human before sharing.');
      announce('Edited summary saved in this browser.');
      $('#mgmt-modal').close();
    });

    // Governance
    $('#audit-filter').addEventListener('change', renderAuditTable);
    $('#audit-export').addEventListener('click', exportAuditCsv);

    // Applicant view
    $('#demo-applicant').addEventListener('change', (e) => {
      saved.demoApplicant = e.target.value;
      saveStore();
      renderApplicant();
    });

    // Feedback
    $('#feedback-open').addEventListener('click', openFeedback);
    $('#feedback-form').addEventListener('submit', submitFeedback);

    // Reset demo
    $('#reset-demo').addEventListener('click', () => {
      if (window.confirm('Reset all demo changes, decisions and feedback saved in this browser?')) {
        try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
        window.location.reload();
      }
    });
  }

  function init() {
    if (!D) {
      document.body.insertAdjacentHTML('afterbegin', '<p style="padding:1rem;color:#991B1B">Sample data (data.js) did not load.</p>');
      return;
    }
    populateFilters();
    bindEvents();
    $('#blind-toggle').checked = saved.blind;
    applyRole();
  }

  // Scripts load with "defer", so the DOM is ready here.
  init();

  // Expose the AI hook for testing in the browser console.
  window.FJA = { generateSummary };
})();
