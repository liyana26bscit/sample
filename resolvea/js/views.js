/* ==========================================================================
   RESOLVEA — View Renderers (Dashboard, Cases, Analytics, Team, KB, Settings, Home)
   ========================================================================== */
window.RSVViews = (function () {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const icon = (name, size) => window.RSVIcons.get(name, size);

  const STATUS_LABELS = {
    open: 'Open',
    'in-progress': 'In Progress',
    pending: 'Pending',
    resolved: 'Resolved'
  };

  const PRIO_LABELS = {
    urgent: 'Urgent',
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  };

  function statusBadge(status) {
    return `<span class="badge status-${esc(status)}">${esc(STATUS_LABELS[status] || status)}</span>`;
  }

  function prioBadge(prio) {
    return `<span class="badge prio-${esc(prio)} badge-no-dot">${esc(PRIO_LABELS[prio] || prio)}</span>`;
  }

  function getCategoryCounts(cases) {
    const map = {};
    cases.forEach((c) => {
      map[c.category] = (map[c.category] || 0) + 1;
    });
    const palette = ['#0A192F', '#0EA5E9', '#38BDF8', '#1D4ED8', '#7DD3FC', '#0F766E'];
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }));
  }

  function getSlaRate(cases) {
    const total = cases.length || 1;
    const resolved = cases.filter((c) => c.status === 'resolved').length;
    const urgentOpen = cases.filter((c) => c.priority === 'urgent' && c.status !== 'resolved').length;
    const val = Math.min(99.2, Math.max(88.5, 95.8 + (resolved / total) * 2.1 - urgentOpen * 0.4));
    return val.toFixed(1);
  }

  /* ----------------------------------------------------------------------
     1. DASHBOARD VIEW — Grievance Statistics, Quick Actions & Activities
     ---------------------------------------------------------------------- */
  function dashboard(state, ui) {
    const totalCount = state.cases.length;
    const statusOpen = state.cases.filter((c) => c.status === 'open').length;
    const statusProgress = state.cases.filter((c) => c.status === 'in-progress').length;
    const statusPending = state.cases.filter((c) => c.status === 'pending').length;
    const resolvedCount = state.cases.filter((c) => c.status === 'resolved').length;
    const activeCount = totalCount - resolvedCount;
    const urgentCount = state.cases.filter((c) => c.priority === 'urgent' && c.status !== 'resolved').length;
    const resolutionPct = totalCount ? Math.round((resolvedCount / totalCount) * 100) : 0;
    const slaRate = getSlaRate(state.cases);
    const series = window.RSVData.getTrendSeries(ui.dashRange);
    const catItems = getCategoryCounts(state.cases);
    const recent = state.cases.slice(0, 6);
    const activeName = (state.currentUser && state.currentUser.name) ? state.currentUser.name.split(' ')[0] : 'Ananya';

    const actFilter = ui.activityFilter || 'all';
    const filteredActivities = state.activity.filter((a) => {
      const plain = String(a.text || '').toLowerCase();
      if (actFilter === 'resolved') return a.icon === 'checkCircle' || plain.includes('resolved');
      if (actFilter === 'updates') return a.icon === 'messageSquare' || a.icon === 'plus' || a.icon === 'shieldCheck';
      return true;
    });

    const pct = (n) => totalCount ? ((n / totalCount) * 100).toFixed(1) : '0';

    return `
      <section class="page-enter">
        <div class="hero-banner">
          <div class="hero-content">
            <div class="hero-eyebrow">
              <span class="sla-dot"></span>
              <span>RESOLVEA Command Center · Grievance Operations</span>
            </div>
            <h1>Welcome back, ${esc(activeName)}. Every grievance tracked in real time.</h1>
            <p>Currently managing <strong>${totalCount} total grievances</strong> with <strong>${activeCount} active</strong>${urgentCount ? ` (<strong>${urgentCount} urgent</strong>)` : ''} and <strong>${resolutionPct}% resolved</strong>. SLA compliance holds at <strong>${slaRate}%</strong>.</p>
          </div>
          <div class="hero-actions">
            <button class="btn btn-sky" data-action="new-case">
              <span class="btn-icon">${icon('plus', 17)}</span>
              <span>Submit Grievance</span>
            </button>
            <a href="#cases" class="btn btn-outline-light">
              <span>View Queue</span>
              <span class="btn-icon">${icon('arrowRight', 16)}</span>
            </a>
          </div>
        </div>

        <!-- Grievance Statistics Grid (6 clickable stat cards) -->
        <div class="section-inline-head">
          <div>
            <h2>Grievance Statistics</h2>
            <p>Live counts across every resolution stage — click any card to filter the queue</p>
          </div>
          <span class="tag">${resolutionPct}% Resolution Rate</span>
        </div>

        <div class="griev-stats-grid">
          <article class="card kpi-card stat-clickable" data-dash-filter-status="all" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">Total Grievances</span>
              <span class="kpi-icon navy">${icon('layers', 17)}</span>
            </div>
            <div class="kpi-value">${totalCount}</div>
            <div class="kpi-meta"><span class="trend-pill trend-info">${activeCount} active</span></div>
          </article>

          <article class="card kpi-card stat-clickable" data-dash-filter-status="open" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">Open</span>
              <span class="kpi-icon">${icon('inbox', 17)}</span>
            </div>
            <div class="kpi-value">${statusOpen}</div>
            <div class="kpi-meta"><span class="trend-pill trend-info">${pct(statusOpen)}% share</span></div>
          </article>

          <article class="card kpi-card stat-clickable" data-dash-filter-status="in-progress" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">In Progress</span>
              <span class="kpi-icon">${icon('zap', 17)}</span>
            </div>
            <div class="kpi-value">${statusProgress}</div>
            <div class="kpi-meta"><span class="trend-pill trend-info">${urgentCount} urgent</span></div>
          </article>

          <article class="card kpi-card stat-clickable" data-dash-filter-status="pending" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">Pending</span>
              <span class="kpi-icon">${icon('clock', 17)}</span>
            </div>
            <div class="kpi-value">${statusPending}</div>
            <div class="kpi-meta"><span class="trend-pill trend-warn">Awaiting reply</span></div>
          </article>

          <article class="card kpi-card stat-clickable" data-dash-filter-status="resolved" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">Resolved</span>
              <span class="kpi-icon">${icon('checkCircle', 17)}</span>
            </div>
            <div class="kpi-value">${resolvedCount}</div>
            <div class="kpi-meta"><span class="trend-pill trend-up">${resolutionPct}% closed</span></div>
          </article>

          <article class="card kpi-card stat-clickable" data-action="go-analytics" role="button" tabindex="0">
            <div class="kpi-top">
              <span class="kpi-label">SLA Compliance</span>
              <span class="kpi-icon navy">${icon('shieldCheck', 17)}</span>
            </div>
            <div class="kpi-value">${slaRate}%</div>
            <div class="kpi-meta"><span class="trend-pill trend-up">Avg ${series.avgHours}h</span></div>
          </article>
        </div>

        <!-- Status Distribution Strip -->
        <div class="card card-pad status-dist-card">
          <div class="status-dist-head">
            <span style="font-weight:700;font-size:13.5px;color:var(--navy-900)">Resolution Status Breakdown</span>
            <div class="status-dist-legend">
              <span><i style="background:#0284C7"></i>Open (${statusOpen})</span>
              <span><i style="background:#1D4ED8"></i>In Progress (${statusProgress})</span>
              <span><i style="background:#D97706"></i>Pending (${statusPending})</span>
              <span><i style="background:#0F766E"></i>Resolved (${resolvedCount})</span>
            </div>
          </div>
          <div class="status-dist-bar" role="img" aria-label="Status distribution bar">
            <span style="width:${pct(statusOpen)}%;background:#0284C7" title="Open: ${statusOpen}"></span>
            <span style="width:${pct(statusProgress)}%;background:#1D4ED8" title="In Progress: ${statusProgress}"></span>
            <span style="width:${pct(statusPending)}%;background:#D97706" title="Pending: ${statusPending}"></span>
            <span style="width:${pct(resolvedCount)}%;background:#0F766E" title="Resolved: ${resolvedCount}"></span>
          </div>
        </div>

        <!-- Quick Action Buttons -->
        <div class="section-inline-head" style="margin-top:20px">
          <div>
            <h2>Quick Actions</h2>
            <p>Jump straight into common grievance management tasks</p>
          </div>
        </div>

        <div class="quick-actions-grid">
          <button type="button" class="qa-btn qa-primary" data-action="new-case">
            <span class="qa-icon">${icon('plus', 19)}</span>
            <span class="qa-label"><strong>Submit Grievance</strong><small>Log a new issue</small></span>
          </button>

          <button type="button" class="qa-btn" data-dash-filter-status="all">
            <span class="qa-icon">${icon('table', 18)}</span>
            <span class="qa-label"><strong>Track Queue</strong><small>View all ${totalCount} items</small></span>
          </button>

          <button type="button" class="qa-btn" data-action="go-kanban">
            <span class="qa-icon">${icon('columns', 18)}</span>
            <span class="qa-label"><strong>Kanban Board</strong><small>Visual triage view</small></span>
          </button>

          <button type="button" class="qa-btn" data-action="filter-urgent">
            <span class="qa-icon qa-warn">${icon('alertTriangle', 18)}</span>
            <span class="qa-label"><strong>Urgent Queue</strong><small>${urgentCount} critical open</small></span>
          </button>

          <button type="button" class="qa-btn" data-action="export-csv">
            <span class="qa-icon">${icon('download', 18)}</span>
            <span class="qa-label"><strong>Export CSV</strong><small>Download report</small></span>
          </button>

          <button type="button" class="qa-btn" data-action="go-analytics">
            <span class="qa-icon">${icon('barChart', 18)}</span>
            <span class="qa-label"><strong>View Analytics</strong><small>Trends &amp; heatmaps</small></span>
          </button>
        </div>

        <!-- Trend & Category Charts -->
        <div class="dashboard-grid-charts">
          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Grievance Resolution Trend</h2>
                <p class="card-subtitle">Incoming vs. resolved grievances across queues</p>
              </div>
              <div class="segmented" role="group" aria-label="Dashboard chart range">
                ${['7d', '30d', '90d'].map((r) => `<button data-dash-range="${r}" class="${ui.dashRange === r ? 'active' : ''}">${r.toUpperCase()}</button>`).join('')}
              </div>
            </div>
            <div class="chart-container" data-chart-box>
              ${window.RSVCharts.areaChart(series.labels, series.opened, series.resolved, 'dashTrend')}
            </div>
            <div class="chart-legend">
              <span class="legend-item"><span class="legend-swatch" style="background:#0EA5E9"></span>Resolved Grievances</span>
              <span class="legend-item"><span class="legend-swatch" style="background:#0A192F"></span>Opened Grievances</span>
            </div>
          </article>

          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Grievances by Category</h2>
                <p class="card-subtitle">Distribution across ${totalCount} tracked records</p>
              </div>
              <a href="#categories" class="text-link">Browse all →</a>
            </div>
            <div data-chart-box>
              ${window.RSVCharts.donutChart(catItems, totalCount, 'Total')}
            </div>
          </article>
        </div>

        <!-- Recent Grievances Table & Recent Activities Timeline -->
        <div class="dashboard-grid-bottom">
          <article class="card">
            <div class="card-header" style="padding: 20px 22px 0;">
              <div>
                <h2 class="card-title">Recent Grievances</h2>
                <p class="card-subtitle">Click any row to open timeline &amp; resolution controls</p>
              </div>
              <a href="#cases" class="btn btn-outline btn-sm">View All</a>
            </div>
            <div class="table-wrap" style="margin-top: 10px;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Summary</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  ${recent.map((c) => {
                    const m = window.RSVData.getMember(c.assigneeId);
                    return `
                      <tr data-open-case="${esc(c.id)}">
                        <td><span class="case-id">${esc(c.id)}</span></td>
                        <td class="case-title-cell">
                          <div>${esc(c.title)}</div>
                          <div class="case-meta-sub">${esc(c.requester)} · ${esc(c.category)}</div>
                        </td>
                        <td>${prioBadge(c.priority)}</td>
                        <td>${statusBadge(c.status)}</td>
                        <td>
                          <span class="assignee-cell">
                            <span class="avatar avatar-sm ${esc(m.avatarClass)}">${esc(m.initials)}</span>
                            <span>${esc(m.name.split(' ')[0])}</span>
                          </span>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </article>

          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Recent Activities</h2>
                <p class="card-subtitle">${filteredActivities.length} event${filteredActivities.length === 1 ? '' : 's'} shown</p>
              </div>
              <div class="segmented" role="group" aria-label="Filter recent activities">
                <button data-activity-filter="all" class="${actFilter === 'all' ? 'active' : ''}">All</button>
                <button data-activity-filter="updates" class="${actFilter === 'updates' ? 'active' : ''}">Updates</button>
                <button data-activity-filter="resolved" class="${actFilter === 'resolved' ? 'active' : ''}">Resolved</button>
              </div>
            </div>
            <div class="activity-list activity-timeline">
              ${filteredActivities.length ? filteredActivities.slice(0, 7).map((a) => {
                const match = String(a.text || '').match(/RSV-\d+/);
                const caseIdAttr = match ? `data-open-case="${esc(match[0])}" class="activity-item activity-clickable"` : 'class="activity-item"';
                const tone = a.icon === 'checkCircle' ? 'act-teal' : a.icon === 'alertTriangle' ? 'act-rose' : a.icon === 'shieldCheck' ? 'act-navy' : '';
                return `
                  <div ${caseIdAttr}>
                    <span class="activity-icon ${tone}">${icon(a.icon, 15)}</span>
                    <div style="flex:1;min-width:0">
                      <div class="activity-text">${a.text}</div>
                      <div class="activity-meta-row">
                        <span class="activity-time">${esc(a.time)}</span>
                        ${match ? `<span class="activity-case-link">Open ${esc(match[0])} →</span>` : ''}
                      </div>
                    </div>
                  </div>
                `;
              }).join('') : `<p style="font-size:13px;color:var(--slate-400);padding:14px 0">No activities match this filter yet.</p>`}
            </div>
          </article>
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     2. CASES WORKSPACE (Table + Kanban)
     ---------------------------------------------------------------------- */
  function cases(state, ui) {
    const q = (ui.caseQuery || '').trim().toLowerCase();
    const filtered = state.cases.filter((c) => {
      if (ui.caseStatus !== 'all' && c.status !== ui.caseStatus) return false;
      if (ui.casePriority !== 'all' && c.priority !== ui.casePriority) return false;
      if (ui.caseCategory && ui.caseCategory !== 'all' && c.category !== ui.caseCategory) return false;
      if (ui.caseAssignee !== 'all' && c.assigneeId !== ui.caseAssignee) return false;
      if (q) {
        const hay = `${c.id} ${c.title} ${c.requester} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const boardCols = ['open', 'in-progress', 'pending', 'resolved'];

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Cases & Resolution Queue</h1>
            <p>Track, triage, and resolve ${state.cases.length} cases across table and board workflows.</p>
          </div>
          <div class="header-actions">
            <div class="segmented" role="group" aria-label="Cases layout">
              <button data-case-view="table" class="${ui.caseView === 'table' ? 'active' : ''}">${icon('table', 15)}<span>Table</span></button>
              <button data-case-view="board" class="${ui.caseView === 'board' ? 'active' : ''}">${icon('columns', 15)}<span>Board</span></button>
            </div>
            <button class="btn btn-outline" data-action="export-csv">
              <span class="btn-icon">${icon('download', 16)}</span>
              <span>Export CSV</span>
            </button>
            <button class="btn btn-primary" data-action="new-case">
              <span class="btn-icon">${icon('plus', 16)}</span>
              <span>New Case</span>
            </button>
          </div>
        </div>

        <div class="card toolbar">
          <div class="toolbar-search">
            ${icon('search', 16)}
            <input id="caseSearchInput" class="input" type="search" placeholder="Search by ID, title, requester, or category..." value="${esc(ui.caseQuery)}" />
          </div>
          <select id="filterStatus" class="select" aria-label="Filter by status">
            <option value="all" ${ui.caseStatus === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="open" ${ui.caseStatus === 'open' ? 'selected' : ''}>Open</option>
            <option value="in-progress" ${ui.caseStatus === 'in-progress' ? 'selected' : ''}>In Progress</option>
            <option value="pending" ${ui.caseStatus === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="resolved" ${ui.caseStatus === 'resolved' ? 'selected' : ''}>Resolved</option>
          </select>
          <select id="filterPriority" class="select" aria-label="Filter by priority">
            <option value="all" ${ui.casePriority === 'all' ? 'selected' : ''}>All Priorities</option>
            <option value="urgent" ${ui.casePriority === 'urgent' ? 'selected' : ''}>Urgent</option>
            <option value="high" ${ui.casePriority === 'high' ? 'selected' : ''}>High</option>
            <option value="medium" ${ui.casePriority === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="low" ${ui.casePriority === 'low' ? 'selected' : ''}>Low</option>
          </select>
          <select id="filterCategory" class="select" aria-label="Filter by category">
            <option value="all" ${(!ui.caseCategory || ui.caseCategory === 'all') ? 'selected' : ''}>All Categories</option>
            ${window.RSVData.CATEGORIES.map((cat) => `<option value="${esc(cat.name)}" ${ui.caseCategory === cat.name ? 'selected' : ''}>${esc(cat.name)}</option>`).join('')}
          </select>
          <select id="filterAssignee" class="select" aria-label="Filter by assignee">
            <option value="all" ${ui.caseAssignee === 'all' ? 'selected' : ''}>All Assignees</option>
            ${window.RSVData.TEAM.map((m) => `<option value="${m.id}" ${ui.caseAssignee === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
          </select>
          ${(ui.caseQuery || ui.caseStatus !== 'all' || ui.casePriority !== 'all' || ui.caseAssignee !== 'all' || (ui.caseCategory && ui.caseCategory !== 'all'))
            ? `<button class="btn btn-ghost btn-sm" data-action="clear-filters">Reset</button>` : ''}
        </div>

        ${filtered.length === 0 ? `
          <div class="card empty-state">
            <div class="empty-icon">${icon('search', 24)}</div>
            <h3>No matching cases found</h3>
            <p>Try adjusting your search or filter selections, or create a brand new resolution case.</p>
            <button class="btn btn-outline" data-action="clear-filters">Clear Filters</button>
          </div>
        ` : ui.caseView === 'table' ? `
          <div class="card">
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Case ID</th>
                    <th>Title & Requester</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>SLA Window</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((c) => {
                    const m = window.RSVData.getMember(c.assigneeId);
                    return `
                      <tr data-open-case="${esc(c.id)}">
                        <td><span class="case-id">${esc(c.id)}</span></td>
                        <td class="case-title-cell">
                          <div>${esc(c.title)}</div>
                          <div class="case-meta-sub">${esc(c.requester)}</div>
                        </td>
                        <td><span class="tag">${esc(c.category)}</span></td>
                        <td>${prioBadge(c.priority)}</td>
                        <td>${statusBadge(c.status)}</td>
                        <td class="tabular" style="font-weight:600;color:${c.status === 'resolved' ? '#0f766e' : c.priority === 'urgent' ? '#be123c' : '#3d546f'}">${esc(c.slaDue)}</td>
                        <td>
                          <span class="assignee-cell">
                            <span class="avatar avatar-sm ${esc(m.avatarClass)}">${esc(m.initials)}</span>
                            <span>${esc(m.name)}</span>
                          </span>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : `
          <div class="kanban-board">
            ${boardCols.map((col) => {
              const items = filtered.filter((c) => c.status === col);
              return `
                <div class="kanban-col">
                  <div class="kanban-col-head">
                    <div class="kanban-col-title">${statusBadge(col)}</div>
                    <span class="kanban-count">${items.length}</span>
                  </div>
                  ${items.map((c) => {
                    const m = window.RSVData.getMember(c.assigneeId);
                    return `
                      <article class="kanban-card" data-open-case="${esc(c.id)}">
                        <div class="kanban-card-top">
                          <span class="case-id">${esc(c.id)}</span>
                          ${prioBadge(c.priority)}
                        </div>
                        <div class="kanban-card-title">${esc(c.title)}</div>
                        <div class="case-meta-sub">${esc(c.requester)} · ${esc(c.category)}</div>
                        <div class="kanban-card-foot">
                          <span class="assignee-cell">
                            <span class="avatar avatar-sm ${esc(m.avatarClass)}">${esc(m.initials)}</span>
                            <span style="font-size:12px;color:var(--slate-600);font-weight:600">${esc(m.name.split(' ')[0])}</span>
                          </span>
                          <span style="font-size:11.5px;font-weight:600;color:var(--slate-500)">${esc(c.slaDue)}</span>
                        </div>
                      </article>
                    `;
                  }).join('')}
                  ${items.length === 0 ? `<div style="text-align:center;padding:24px 10px;font-size:12.5px;color:var(--slate-400)">No cases here</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     3. ANALYTICS VIEW
     ---------------------------------------------------------------------- */
  function analytics(state, ui) {
    const series = window.RSVData.getTrendSeries(ui.analyticsRange);
    const totalResolved = series.resolved.reduce((a, b) => a + b, 0);
    const totalOpened = series.opened.reduce((a, b) => a + b, 0);
    const latestSla = series.sla[series.sla.length - 1];

    const prioCounts = ['urgent', 'high', 'medium', 'low'].map((p, idx) => ({
      label: PRIO_LABELS[p],
      value: state.cases.filter((c) => c.priority === p).length,
      color: ['#0A192F', '#0284C7', '#38BDF8', '#93C5FD'][idx]
    }));

    // Team throughput derived from real cases + baseline
    const teamBars = window.RSVData.TEAM.map((m, idx) => {
      const assigned = state.cases.filter((c) => c.assigneeId === m.id).length;
      const base = [24, 21, 18, 19, 15, 22][idx] + assigned * 3;
      return { name: m.name, count: base };
    }).sort((a, b) => b.count - a.count);
    const maxTeam = Math.max(...teamBars.map((t) => t.count), 1);

    // Heatmap matrix (7 days x 8 blocks)
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const hours = ['6a', '8a', '10a', '12p', '2p', '4p', '6p', '8p'];
    const heatMatrix = [
      [1, 3, 5, 4, 5, 4, 2, 1],
      [2, 4, 5, 5, 4, 3, 2, 1],
      [1, 3, 4, 5, 5, 4, 3, 1],
      [2, 4, 5, 4, 5, 5, 3, 2],
      [1, 3, 4, 4, 3, 2, 1, 1],
      [0, 1, 2, 2, 1, 1, 0, 0],
      [0, 1, 1, 1, 2, 1, 0, 0]
    ];
    const heatColors = ['#F0F9FF', '#E0F2FE', '#BAE6FD', '#7DD3FC', '#38BDF8', '#0A192F'];

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Operations Analytics</h1>
            <p>Actionable resolution velocity, SLA attainment, and intake capacity metrics.</p>
          </div>
          <div class="header-actions">
            <div class="segmented" role="group" aria-label="Analytics range">
              <button data-analytics-range="7d" class="${ui.analyticsRange === '7d' ? 'active' : ''}">7 Days</button>
              <button data-analytics-range="30d" class="${ui.analyticsRange === '30d' ? 'active' : ''}">30 Days</button>
              <button data-analytics-range="90d" class="${ui.analyticsRange === '90d' ? 'active' : ''}">Quarter</button>
            </div>
          </div>
        </div>

        <div class="kpi-grid">
          <article class="card kpi-card">
            <div class="kpi-top"><span class="kpi-label">Cases Opened</span><span class="kpi-icon">${icon('inbox')}</span></div>
            <div class="kpi-value">${totalOpened}</div>
            <div class="kpi-meta"><span class="trend-pill trend-info">${ui.analyticsRange.toUpperCase()}</span><span>Total intake volume</span></div>
          </article>
          <article class="card kpi-card">
            <div class="kpi-top"><span class="kpi-label">Cases Resolved</span><span class="kpi-icon navy">${icon('checkCircle')}</span></div>
            <div class="kpi-value">${totalResolved}</div>
            <div class="kpi-meta"><span class="trend-pill trend-up">${Math.round((totalResolved / Math.max(totalOpened, 1)) * 100)}% ratio</span><span>Resolution closure rate</span></div>
          </article>
          <article class="card kpi-card">
            <div class="kpi-top"><span class="kpi-label">SLA Attainment</span><span class="kpi-icon">${icon('shieldCheck')}</span></div>
            <div class="kpi-value">${latestSla}%</div>
            <div class="kpi-meta"><span class="trend-pill trend-up">On target</span><span>Exceeds 94% goal</span></div>
          </article>
          <article class="card kpi-card">
            <div class="kpi-top"><span class="kpi-label">Avg. First Response</span><span class="kpi-icon navy">${icon('zap')}</span></div>
            <div class="kpi-value">${series.avgHours === 2.3 ? '18m' : series.avgHours === 2.5 ? '21m' : '24m'}</div>
            <div class="kpi-meta"><span class="trend-pill trend-up">-11% faster</span><span>Across priority queues</span></div>
          </article>
        </div>

        <div class="analytics-grid-2">
          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">SLA Compliance Trend</h2>
                <p class="card-subtitle">Percentage of cases resolved within target SLA window</p>
              </div>
            </div>
            <div class="chart-container" data-chart-box>
              ${window.RSVCharts.slaBarChart(series.labels, series.sla)}
            </div>
          </article>

          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Priority Mix</h2>
                <p class="card-subtitle">Current workload segmentation by urgency level</p>
              </div>
            </div>
            <div data-chart-box>
              ${window.RSVCharts.donutChart(prioCounts, state.cases.length, 'Tracked')}
            </div>
          </article>
        </div>

        <div class="analytics-grid-2">
          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Team Resolution Throughput</h2>
                <p class="card-subtitle">Resolved cases weighted by active ownership</p>
              </div>
            </div>
            <div class="bar-list">
              ${teamBars.map((t) => `
                <div>
                  <div class="bar-row-head">
                    <span class="bar-row-label">${esc(t.name)}</span>
                    <span class="bar-row-val">${t.count} resolved</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${Math.round((t.count / maxTeam) * 100)}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </article>

          <article class="card card-pad">
            <div class="card-header">
              <div>
                <h2 class="card-title">Peak Intake Heatmap</h2>
                <p class="card-subtitle">Hover any slot to inspect relative volume intensity</p>
              </div>
            </div>
            <div class="heatmap-grid" data-chart-box>
              <div></div>
              ${hours.map((h) => `<div class="hm-label">${h}</div>`).join('')}
              ${days.map((d, r) => `
                <div class="hm-day">${d}</div>
                ${heatMatrix[r].map((level, c) => `
                  <div class="hm-cell chart-pt" style="background:${heatColors[level]}" data-tip-title="${d} · ${hours[c]}" data-tip-body="${['Quiet', 'Light', 'Moderate', 'Active', 'High', 'Peak'][level]} intake volume"></div>
                `).join('')}
              `).join('')}
            </div>
            <div class="chart-legend" style="margin-top:16px">
              <span style="font-size:11.5px;color:var(--slate-500)">Low</span>
              ${heatColors.map((col) => `<span style="width:16px;height:10px;border-radius:3px;background:${col};display:inline-block;border:1px solid #d8e6f3"></span>`).join('')}
              <span style="font-size:11.5px;color:var(--slate-500)">Peak</span>
            </div>
          </article>
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     4. TEAM DIRECTORY VIEW
     ---------------------------------------------------------------------- */
  function team(state) {
    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Resolution Team</h1>
            <p>Live availability, queue workload, and specialty ownership across ${window.RSVData.TEAM.length} specialists.</p>
          </div>
          <a href="#cases" class="btn btn-outline">
            <span>View Full Queue</span>
            <span class="btn-icon">${icon('arrowRight', 16)}</span>
          </a>
        </div>

        <div class="team-grid">
          ${window.RSVData.TEAM.map((m) => {
            const assigned = state.cases.filter((c) => c.assigneeId === m.id);
            const active = assigned.filter((c) => c.status !== 'resolved').length;
            const resolved = assigned.filter((c) => c.status === 'resolved').length;
            return `
              <article class="card team-card">
                <div class="team-head">
                  <div class="avatar-wrap">
                    <div class="avatar avatar-lg ${esc(m.avatarClass)}">${esc(m.initials)}</div>
                    <span class="presence-dot presence-${m.status}" title="${esc(m.status)}"></span>
                  </div>
                  <div>
                    <div class="team-name">${esc(m.name)}</div>
                    <div class="team-role">${esc(m.role)}</div>
                  </div>
                </div>

                <div><span class="tag">${esc(m.specialty)}</span></div>

                <div class="team-stats">
                  <div>
                    <div class="team-stat-val">${active}</div>
                    <div class="team-stat-lbl">Active</div>
                  </div>
                  <div>
                    <div class="team-stat-val">${resolved}</div>
                    <div class="team-stat-lbl">Resolved</div>
                  </div>
                  <div>
                    <div class="team-stat-val">${m.avgHours}h</div>
                    <div class="team-stat-lbl">Avg Time</div>
                  </div>
                </div>

                <div>
                  <div class="bar-row-head">
                    <span class="bar-row-label" style="font-size:12px;color:var(--slate-500)">Queue Capacity</span>
                    <span class="bar-row-val" style="font-size:12px">${m.capacity}%</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${m.capacity}%"></div>
                  </div>
                </div>

                <button class="btn btn-outline btn-sm btn-block" data-filter-member="${esc(m.id)}">
                  <span>View Assigned Cases</span>
                  <span class="btn-icon">${icon('arrowRight', 15)}</span>
                </button>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     5. KNOWLEDGE BASE VIEW
     ---------------------------------------------------------------------- */
  function knowledge(state, ui) {
    const categories = ['All', ...new Set(state.kb.map((a) => a.category))];
    const q = (ui.kbQuery || '').trim().toLowerCase();
    const filtered = state.kb.filter((a) => {
      if (ui.kbCategory !== 'All' && a.category !== ui.kbCategory) return false;
      if (q && !`${a.title} ${a.summary} ${a.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <section class="page-enter">
        <div class="kb-hero">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">
            <div>
              <h1>Knowledge Base & Playbooks</h1>
              <p>Standardized resolution guides designed to shorten turnaround time and keep SLA quality consistent.</p>
            </div>
            <button class="btn btn-sky" data-action="new-kb">
              <span class="btn-icon">${icon('plus', 16)}</span>
              <span>New Playbook</span>
            </button>
          </div>
          <div class="kb-search-wrap">
            ${icon('search', 18)}
            <input id="kbSearchInput" class="input" type="search" placeholder="Search runbooks, SSO guides, billing SOPs..." value="${esc(ui.kbQuery)}" />
          </div>
        </div>

        <div class="chip-row">
          ${categories.map((cat) => `<button class="chip ${ui.kbCategory === cat ? 'active' : ''}" data-kb-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
        </div>

        ${filtered.length === 0 ? `
          <div class="card empty-state">
            <div class="empty-icon">${icon('bookOpen', 24)}</div>
            <h3>No playbooks found</h3>
            <p>Try a different keyword or add a new resolution guide for your team.</p>
          </div>
        ` : `
          <div class="kb-grid">
            ${filtered.map((a) => {
              const voted = state.votedKb.includes(a.id);
              return `
                <article class="card kb-card" data-open-kb="${esc(a.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <span class="tag">${esc(a.category)}</span>
                    <span style="font-size:11.5px;color:var(--slate-400);font-weight:600">${esc(a.readTime)}</span>
                  </div>
                  <h3>${esc(a.title)}</h3>
                  <p>${esc(a.summary)}</p>
                  <div class="kb-card-foot">
                    <span>Updated ${esc(a.updated)}</span>
                    <span style="display:inline-flex;align-items:center;gap:5px;font-weight:700;color:${voted ? 'var(--sky-600)' : 'var(--navy-900)'}">
                      ${icon('thumbsUp', 14)} ${a.votes}
                    </span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     6. SETTINGS VIEW
     ---------------------------------------------------------------------- */
  function settings(state) {
    const s = state.settings;
    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Workspace Settings</h1>
            <p>Configure your RESOLVEA branding, SLA response targets, alerts, and local demo data.</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline" data-action="export-json">
              <span class="btn-icon">${icon('download', 16)}</span>
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        <div class="settings-grid">
          <div style="display:flex;flex-direction:column;gap:18px">
            <article class="card card-pad">
              <div class="card-header">
                <div>
                  <h2 class="card-title">Workspace Profile</h2>
                  <p class="card-subtitle">Core identity details saved locally in your browser</p>
                </div>
              </div>
              <form id="settingsForm" class="form-grid">
                <div class="form-field full">
                  <label class="form-label" for="setWsName">Workspace Name</label>
                  <input id="setWsName" class="input" type="text" value="${esc(s.workspaceName)}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="setEmail">Support Email</label>
                  <input id="setEmail" class="input" type="email" value="${esc(s.supportEmail)}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="setTz">Timezone</label>
                  <select id="setTz" class="select">
                    ${['Asia/Kolkata (IST)', 'UTC', 'America/New_York (EST)', 'Europe/London (GMT)', 'Asia/Singapore (SGT)'].map((tz) => `<option ${s.timezone === tz ? 'selected' : ''}>${tz}</option>`).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="form-label" for="setSlaUrgent">Urgent SLA Target (hrs)</label>
                  <input id="setSlaUrgent" class="input tabular" type="number" min="1" max="24" value="${s.slaUrgent}" />
                </div>
                <div class="form-field">
                  <label class="form-label" for="setSlaHigh">High SLA Target (hrs)</label>
                  <input id="setSlaHigh" class="input tabular" type="number" min="1" max="48" value="${s.slaHigh}" />
                </div>
                <div class="form-field full" style="flex-direction:row;justify-content:flex-end;margin-top:4px">
                  <button type="submit" class="btn btn-primary">Save Preferences</button>
                </div>
              </form>
            </article>

            <article class="card card-pad">
              <div class="card-header">
                <div>
                  <h2 class="card-title">Automation & Alerts</h2>
                  <p class="card-subtitle">Control real-time routing and SLA reminder notifications</p>
                </div>
              </div>
              <div class="toggle-row">
                <div>
                  <div class="toggle-title">Email Escalation Alerts</div>
                  <div class="toggle-desc">Send instant email notices when urgent cases are created.</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-setting-toggle="emailAlerts" ${s.emailAlerts ? 'checked' : ''} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div class="toggle-title">Smart SLA Reminders</div>
                  <div class="toggle-desc">Notify owners when 75% of the SLA window has elapsed.</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-setting-toggle="slaReminders" ${s.slaReminders ? 'checked' : ''} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div class="toggle-title">Intelligent Auto-Assignment</div>
                  <div class="toggle-desc">Balance incoming tickets across online specialists by capacity.</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-setting-toggle="autoAssign" ${s.autoAssign ? 'checked' : ''} />
                  <span class="switch-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div class="toggle-title">Weekly Executive Digest</div>
                  <div class="toggle-desc">Deliver automated summary metrics every Monday morning.</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-setting-toggle="weeklyDigest" ${s.weeklyDigest ? 'checked' : ''} />
                  <span class="switch-slider"></span>
                </label>
              </div>
            </article>
          </div>

          <div style="display:flex;flex-direction:column;gap:18px">
            <article class="card card-pad">
              <div class="card-header">
                <div>
                  <h2 class="card-title">Navy & Light Blue Theme</h2>
                  <p class="card-subtitle">Choose your preferred tonal accent palette</p>
                </div>
              </div>
              <div class="theme-options">
                <button type="button" class="theme-option ${s.theme === 'classic' ? 'active' : ''}" data-theme-pick="classic">
                  <div class="theme-swatches">
                    <span style="background:#0A192F"></span>
                    <span style="background:#FFFFFF"></span>
                    <span style="background:#38BDF8"></span>
                  </div>
                  <div class="theme-option-label">Classic Sky</div>
                </button>
                <button type="button" class="theme-option ${s.theme === 'midnight' ? 'active' : ''}" data-theme-pick="midnight">
                  <div class="theme-swatches">
                    <span style="background:#051329"></span>
                    <span style="background:#FFFFFF"></span>
                    <span style="background:#60A5FA"></span>
                  </div>
                  <div class="theme-option-label">Deep Midnight</div>
                </button>
                <button type="button" class="theme-option ${s.theme === 'ice' ? 'active' : ''}" data-theme-pick="ice">
                  <div class="theme-swatches">
                    <span style="background:#0F2A4A"></span>
                    <span style="background:#F6FBFF"></span>
                    <span style="background:#0284C7"></span>
                  </div>
                  <div class="theme-option-label">Crisp Ice</div>
                </button>
              </div>
            </article>

            <article class="card card-pad">
              <div class="card-header">
                <div>
                  <h2 class="card-title">Account &amp; Security</h2>
                  <p class="card-subtitle">Active session protected with PBKDF2-SHA256 &amp; expiry</p>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                <a href="#forgot" class="btn btn-outline btn-block">
                  <span class="btn-icon">${icon('key', 16)}</span>
                  <span>Reset Password</span>
                </a>
                <button class="btn btn-danger btn-block" data-action="logout">
                  <span class="btn-icon">${icon('logOut', 16)}</span>
                  <span>Sign Out Securely</span>
                </button>
              </div>
            </article>

            <article class="card card-pad">
              <div class="card-header">
                <div>
                  <h2 class="card-title">Workspace Data</h2>
                  <p class="card-subtitle">Reset sample records back to their initial state</p>
                </div>
              </div>
              <p style="font-size:13px;color:var(--slate-500);margin-bottom:14px">
                All cases, comments, playbook votes, and preferences are stored safely in local browser storage.
              </p>
              <button class="btn btn-danger btn-block" data-action="reset-data">
                <span class="btn-icon">${icon('refresh', 16)}</span>
                <span>Reset Demo Data</span>
              </button>
            </article>
          </div>
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     7. STANDALONE BRAND HOME / FLAGSHIP LANDING PAGE
     ---------------------------------------------------------------------- */
  function home(state, ui) {
    const slaRate = getSlaRate(state.cases);
    const activeCount = state.cases.filter((c) => c.status !== 'resolved').length;
    const previewCases = state.cases.slice(0, 3);
    const activeTab = (ui && ui.landingTab) || 'queue';

    const tabPanelHtml = activeTab === 'analytics' ? `
      <div class="lp-panel-grid">
        <div class="lp-panel-card">
          <div class="lp-panel-kicker">SLA Attainment Trend</div>
          <div class="lp-panel-big">${slaRate}% <span class="trend-pill trend-up">+1.8%</span></div>
          <svg viewBox="0 0 380 120" class="lp-mini-svg" aria-label="Mini SLA trend chart">
            <defs>
              <linearGradient id="lpAreaG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.38" />
                <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.02" />
              </linearGradient>
            </defs>
            <path d="M10 92 C60 80, 95 85, 145 64 C195 44, 240 52, 290 30 C325 18, 350 22, 370 14 L370 112 L10 112 Z" fill="url(#lpAreaG)" />
            <path d="M10 92 C60 80, 95 85, 145 64 C195 44, 240 52, 290 30 C325 18, 350 22, 370 14" fill="none" stroke="#0EA5E9" stroke-width="3" stroke-linecap="round" />
            <circle cx="145" cy="64" r="4.5" fill="#fff" stroke="#0EA5E9" stroke-width="2.5" />
            <circle cx="290" cy="30" r="4.5" fill="#fff" stroke="#0EA5E9" stroke-width="2.5" />
            <circle cx="370" cy="14" r="5" fill="#0A192F" stroke="#38BDF8" stroke-width="2.5" />
          </svg>
        </div>
        <div class="lp-panel-card">
          <div class="lp-panel-kicker">Resolution Velocity by Queue</div>
          <div class="lp-bar-stack">
            ${[
              { lbl: 'Security & Access', val: '1.8h', pct: 88 },
              { lbl: 'API & Integrations', val: '2.4h', pct: 74 },
              { lbl: 'Billing & Accounts', val: '1.5h', pct: 92 },
              { lbl: 'Onboarding', val: '3.1h', pct: 66 }
            ].map((b) => `
              <div>
                <div class="bar-row-head"><span class="bar-row-label" style="font-size:12.5px">${b.lbl}</span><span class="bar-row-val" style="font-size:12px">${b.val}</span></div>
                <div class="bar-track"><div class="bar-fill" style="width:${b.pct}%"></div></div>
              </div>
            `).join('')}
          </div>
          <a href="#analytics" class="btn btn-primary btn-sm" style="margin-top:16px">Open Full Analytics ${icon('arrowRight', 14)}</a>
        </div>
      </div>
    ` : activeTab === 'playbooks' ? `
      <div class="lp-kb-preview">
        ${state.kb.slice(0, 3).map((a) => `
          <div class="lp-kb-item">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <span class="tag">${esc(a.category)}</span>
              <span style="font-size:11.5px;color:var(--slate-400);font-weight:600">${esc(a.readTime)}</span>
            </div>
            <h4 style="font-size:15px;color:var(--navy-900);margin-bottom:6px">${esc(a.title)}</h4>
            <p style="font-size:12.75px;color:var(--slate-500);line-height:1.5">${esc(a.summary)}</p>
            <div style="margin-top:10px;font-size:12px;font-weight:700;color:var(--sky-600);display:flex;align-items:center;gap:5px">${icon('thumbsUp', 13)} ${a.votes} helpful votes</div>
          </div>
        `).join('')}
      </div>
      <div style="text-align:center;margin-top:16px">
        <a href="#knowledge" class="btn btn-primary btn-sm">Browse All Playbooks ${icon('arrowRight', 14)}</a>
      </div>
    ` : `
      <div class="lp-queue-preview">
        <div class="lp-queue-head">
          <span>ID</span>
          <span>Issue Summary</span>
          <span class="hide-xs">Priority</span>
          <span>Status</span>
        </div>
        ${state.cases.slice(0, 4).map((c) => `
          <div class="lp-queue-row" data-open-case="${esc(c.id)}">
            <span class="case-id">${esc(c.id)}</span>
            <div style="min-width:0">
              <div style="font-weight:600;color:var(--navy-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.title)}</div>
              <div style="font-size:11.5px;color:var(--slate-500)">${esc(c.requester)} · ${esc(c.category)}</div>
            </div>
            <span class="hide-xs">${prioBadge(c.priority)}</span>
            <span>${statusBadge(c.status)}</span>
          </div>
        `).join('')}
        <div style="display:flex;justify-content:flex-end;margin-top:14px">
          <a href="#cases" class="btn btn-primary btn-sm">Open Interactive Queue ${icon('arrowRight', 14)}</a>
        </div>
      </div>
    `;

    return `
      <!-- STICKY NAVIGATION BAR -->
      <header id="landingNav" class="landing-nav">
        <div class="landing-container landing-nav-inner">
          <a href="#home" class="brand" aria-label="RESOLVEA Home">
            <span class="brand-mark">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="36" height="36" rx="10" fill="url(#lpBrandGrad)" />
                <path d="M11 25.5V10.5h7.6c3.7 0 6.2 2 6.2 5.2 0 2.3-1.3 4-3.4 4.8L25.5 25.5h-4.3l-3.6-4.6H15v4.6h-4zm4-7.9h3.4c1.6 0 2.6-.8 2.6-2.1 0-1.3-1-2.1-2.6-2.1H15v4.2z" fill="#FFFFFF" />
                <circle cx="26.5" cy="9.5" r="3" fill="#38BDF8" />
                <defs>
                  <linearGradient id="lpBrandGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#1E40AF" />
                    <stop offset="1" stop-color="#0A192F" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            <span class="brand-text">
              <span class="brand-name">RESOLVEA</span>
              <span class="brand-sub">Resolution Cloud</span>
            </span>
          </a>

          <nav class="landing-links" aria-label="Primary landing navigation">
            <a href="javascript:void(0)" data-scroll-to="features">Features</a>
            <a href="javascript:void(0)" data-scroll-to="preview">Preview</a>
            <a href="javascript:void(0)" data-scroll-to="workflow">Workflow</a>
            <a href="javascript:void(0)" data-scroll-to="testimonials">Customers</a>
          </nav>

          <div class="landing-nav-actions">
            <a href="#login" class="btn btn-outline-light btn-sm hide-xs">Sign In</a>
            <a href="#register" class="btn btn-sky btn-sm">Get Started</a>
            <button id="landingMenuBtn" class="icon-btn landing-mobile-toggle" aria-label="Toggle navigation menu" aria-expanded="false">
              ${icon('menu', 21)}
            </button>
          </div>
        </div>

        <!-- Mobile Dropdown Nav -->
        <div id="landingMobileMenu" class="landing-mobile-menu" hidden>
          <a href="javascript:void(0)" data-scroll-to="features">Features</a>
          <a href="javascript:void(0)" data-scroll-to="preview">Platform Preview</a>
          <a href="javascript:void(0)" data-scroll-to="workflow">How It Works</a>
          <a href="javascript:void(0)" data-scroll-to="testimonials">Testimonials</a>
          <div style="display:flex;gap:10px;padding-top:8px">
            <a href="#login" class="btn btn-outline-light btn-sm" style="flex:1">Sign In</a>
            <a href="#register" class="btn btn-sky btn-sm" style="flex:1">Get Started</a>
          </div>
        </div>
      </header>

      <!-- HERO SECTION -->
      <section id="top" class="landing-hero">
        <div class="hero-grid-bg" aria-hidden="true"></div>
        <div class="hero-orb hero-orb-1" aria-hidden="true"></div>
        <div class="hero-orb hero-orb-2" aria-hidden="true"></div>

        <div class="landing-container landing-hero-grid">
          <div class="landing-hero-copy">
            <div class="hero-eyebrow">
              <span class="sla-dot"></span>
              <span>New · RESOLVEA 2.4 Smart SLA Routing</span>
            </div>
            <h1>Resolve every issue with <span class="accent">clarity, speed &amp; confidence.</span></h1>
            <p>A modern resolution workspace designed for fast-moving teams. Unify case intake, SLA tracking, live analytics, and operational playbooks in one calm, navy-and-light-blue platform.</p>

            <div class="hero-cta-group">
              <a href="#dashboard" class="btn btn-sky btn-lg">
                <span>Launch Workspace</span>
                <span class="btn-icon">${icon('arrowRight', 18)}</span>
              </a>
              <button type="button" class="btn btn-outline-light btn-lg" data-scroll-to="preview">
                <span>Explore Preview</span>
              </button>
            </div>

            <div class="hero-trust-row">
              <span>${icon('checkCircle', 15)} Instant browser demo</span>
              <span>${icon('shieldCheck', 15)} SOC 2 ready</span>
              <span>${icon('zap', 15)} 99.98% uptime</span>
            </div>
          </div>

          <div class="landing-hero-stage" aria-label="RESOLVEA workspace preview">
            <!-- Floating KPI Badge Top-Right -->
            <div class="float-card float-card-top">
              <span class="float-icon">${icon('shieldCheck', 16)}</span>
              <div>
                <strong>${slaRate}% SLA Met</strong>
                <small>+1.8% this week</small>
              </div>
            </div>

            <!-- Main Preview Window -->
            <div class="landing-hero-preview">
              <div class="preview-window">
                <div class="preview-bar">
                  <i></i><i></i><i></i>
                  <span>RESOLVEA · Live Operations Center</span>
                  <span class="preview-live-pill">LIVE</span>
                </div>
                <div class="preview-body">
                  <div class="preview-stat-row">
                    <div class="preview-stat">
                      <strong>${activeCount}</strong>
                      <small>Active Cases</small>
                    </div>
                    <div class="preview-stat">
                      <strong>${slaRate}%</strong>
                      <small>SLA Health</small>
                    </div>
                    <div class="preview-stat">
                      <strong>2.3h</strong>
                      <small>Avg. Resolve</small>
                    </div>
                  </div>

                  <div class="preview-chart-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                      <span style="font-size:11px;font-weight:700;color:var(--navy-900)">Resolution Trend</span>
                      <span style="font-size:10.5px;font-weight:700;color:var(--sky-600)">Last 7 Days</span>
                    </div>
                    <svg viewBox="0 0 320 68" style="width:100%;height:auto;display:block">
                      <defs>
                        <linearGradient id="heroMiniArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.35" />
                          <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M4 54 C42 42, 74 48, 114 34 C154 20, 188 30, 226 18 C262 8, 290 14, 316 6 L316 64 L4 64 Z" fill="url(#heroMiniArea)" />
                      <path d="M4 54 C42 42, 74 48, 114 34 C154 20, 188 30, 226 18 C262 8, 290 14, 316 6" fill="none" stroke="#0EA5E9" stroke-width="2.5" stroke-linecap="round" />
                      <circle cx="316" cy="6" r="4" fill="#0A192F" stroke="#38BDF8" stroke-width="2" />
                    </svg>
                  </div>

                  ${previewCases.map((c) => `
                    <div class="preview-case">
                      <div style="min-width:0">
                        <div style="font-weight:700;color:var(--navy-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.title)}</div>
                        <div style="font-size:11px;color:var(--slate-500)">${esc(c.id)} · ${esc(c.requester)}</div>
                      </div>
                      ${statusBadge(c.status)}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- Floating KPI Badge Bottom-Left -->
            <div class="float-card float-card-bottom">
              <span class="float-icon navy">${icon('clock', 16)}</span>
              <div>
                <strong>18 min avg</strong>
                <small>First response</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- TRUSTED BY & METRICS STRIP -->
      <section class="landing-stats-strip">
        <div class="landing-container">
          <div class="trust-logos-row">
            <span class="trust-logos-label">Trusted by modern operations teams</span>
            <div class="trust-logos">
              <span>NORTHSTAR</span>
              <span>BLUEWAVE</span>
              <span>MERIDIAN</span>
              <span>CRESTLINE</span>
              <span>SUMMIT CAP</span>
              <span>HELIOS</span>
            </div>
          </div>

          <div class="landing-stats-grid">
            <div class="metric-tile"><div class="landing-stat-num">${slaRate}%</div><div class="landing-stat-lbl">SLA Compliance Rate</div></div>
            <div class="metric-tile"><div class="landing-stat-num">3.4×</div><div class="landing-stat-lbl">Faster Escalation Triage</div></div>
            <div class="metric-tile"><div class="landing-stat-num">18 min</div><div class="landing-stat-lbl">Median First Response</div></div>
            <div class="metric-tile"><div class="landing-stat-num">50K+</div><div class="landing-stat-lbl">Cases Resolved Smoothly</div></div>
          </div>
        </div>
      </section>

      <!-- FEATURES BENTO SECTION -->
      <section id="features" class="landing-section">
        <div class="landing-container">
          <div class="section-heading">
            <span class="section-pill">Platform Features</span>
            <h2>Built for teams that measure success in resolved outcomes</h2>
            <p>Every tool you need to triage, collaborate, analyze, and automate — unified inside one cohesive workspace.</p>
          </div>

          <div class="bento-grid">
            <!-- Wide Featured Card -->
            <article class="feature-card bento-wide">
              <div class="bento-wide-copy">
                <span class="feature-icon">${icon('inbox', 21)}</span>
                <h3>Unified Case &amp; Kanban Workspace</h3>
                <p>Switch seamlessly between structured data tables and visual Kanban status boards. Filter by priority, assignee, or category in real time and resolve cases straight from a slide-over drawer.</p>
                <a href="#cases" class="bento-link">Explore Case Queue ${icon('arrowRight', 15)}</a>
              </div>
              <div class="bento-mini-board" aria-hidden="true">
                <div class="mb-col">
                  <div class="mb-head"><span class="badge status-open">Open</span></div>
                  <div class="mb-card"><strong>RSV-1047</strong><span>Webhook retry</span></div>
                  <div class="mb-card"><strong>RSV-1039</strong><span>Token alert</span></div>
                </div>
                <div class="mb-col">
                  <div class="mb-head"><span class="badge status-in-progress">Active</span></div>
                  <div class="mb-card accent"><strong>RSV-1048</strong><span>SSO cert sync</span></div>
                </div>
                <div class="mb-col">
                  <div class="mb-head"><span class="badge status-resolved">Done</span></div>
                  <div class="mb-card"><strong>RSV-1044</strong><span>APAC setup</span></div>
                </div>
              </div>
            </article>

            <!-- SLA Featured Card -->
            <article class="feature-card bento-sla">
              <span class="feature-icon dark">${icon('shieldCheck', 21)}</span>
              <h3>Smart SLA Protection</h3>
              <p>Real-time countdown windows and intelligent alerts keep critical escalations ahead of breach thresholds.</p>
              <div class="sla-mini-meter">
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:6px">
                  <span style="color:var(--sky-200)">Current Compliance</span>
                  <span style="color:#fff">${slaRate}%</span>
                </div>
                <div class="sla-bar"><div class="sla-bar-fill" style="width:${slaRate}%"></div></div>
                <small style="color:rgba(224,242,254,0.7);font-size:11px">Target threshold: 94.0% or higher</small>
              </div>
            </article>

            <!-- 4 Crisp Standard Feature Cards -->
            <article class="feature-card">
              <span class="feature-icon">${icon('barChart', 21)}</span>
              <h3>Live SVG Analytics</h3>
              <p>Inspect volume trends, SLA attainment bars, team throughput, and peak intake heatmaps across 7D, 30D, and quarterly views.</p>
            </article>
            <article class="feature-card">
              <span class="feature-icon">${icon('users', 21)}</span>
              <h3>Team Workload Balance</h3>
              <p>See live online availability, queue utilization percentages, and specialist ownership at a glance to avoid bottlenecks.</p>
            </article>
            <article class="feature-card">
              <span class="feature-icon">${icon('bookOpen', 21)}</span>
              <h3>Resolution Playbooks</h3>
              <p>Store searchable runbooks and step-by-step checklists right beside active tickets to accelerate onboarding and consistency.</p>
            </article>
            <article class="feature-card">
              <span class="feature-icon">${icon('search', 21)}</span>
              <h3>Command Palette (Ctrl+K)</h3>
              <p>Jump between views, search cases and playbooks, or create a new ticket from anywhere using your keyboard alone.</p>
            </article>
          </div>
        </div>
      </section>

      <!-- INTERACTIVE PLATFORM PREVIEW -->
      <section id="preview" class="landing-section landing-section-alt">
        <div class="landing-container">
          <div class="section-heading" style="margin-bottom:32px">
            <span class="section-pill">Interactive Preview</span>
            <h2>Peek inside the RESOLVEA experience</h2>
            <p>Switch tabs below to preview live data from the interactive workspace.</p>
          </div>

          <div class="lp-tabs" role="tablist" aria-label="Product preview tabs">
            <button role="tab" aria-selected="${activeTab === 'queue'}" data-landing-tab="queue" class="${activeTab === 'queue' ? 'active' : ''}">${icon('inbox', 15)}<span>Case Queue</span></button>
            <button role="tab" aria-selected="${activeTab === 'analytics'}" data-landing-tab="analytics" class="${activeTab === 'analytics' ? 'active' : ''}">${icon('barChart', 15)}<span>Analytics</span></button>
            <button role="tab" aria-selected="${activeTab === 'playbooks'}" data-landing-tab="playbooks" class="${activeTab === 'playbooks' ? 'active' : ''}">${icon('bookOpen', 15)}<span>Playbooks</span></button>
          </div>

          <div class="lp-preview-shell">
            ${tabPanelHtml}
          </div>
        </div>
      </section>

      <!-- HOW IT WORKS -->
      <section id="workflow" class="landing-section">
        <div class="landing-container">
          <div class="section-heading">
            <span class="section-pill">How It Works</span>
            <h2>From intake to resolution in three clear steps</h2>
          </div>
          <div class="steps-grid">
            <div class="step-card">
              <div class="step-badge">01</div>
              <h3>Capture &amp; Prioritize</h3>
              <p>Log requests in seconds with category tagging, urgency levels, requester context, and automatic SLA target calculation.</p>
            </div>
            <div class="step-card">
              <div class="step-badge">02</div>
              <h3>Collaborate &amp; Triage</h3>
              <p>Assign specialists, track live status transitions, and post threaded resolution notes inside a sleek slide-over drawer.</p>
            </div>
            <div class="step-card">
              <div class="step-badge">03</div>
              <h3>Resolve &amp; Measure</h3>
              <p>Close cases cleanly, export CSV/JSON reports, monitor SLA performance, and turn solutions into reusable playbooks.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- TESTIMONIALS -->
      <section id="testimonials" class="landing-section landing-section-alt">
        <div class="landing-container">
          <div class="section-heading">
            <span class="section-pill">Customer Stories</span>
            <h2>Loved by service &amp; operations leaders</h2>
          </div>
          <div class="testimonial-grid">
            ${[
              {
                quote: '“RESOLVEA cut our urgent escalation triage time in half. Everything our team needs sits inside one calm, ultra-readable workspace.”',
                name: 'Elena Rostova',
                role: 'VP Operations, Northstar Logistics',
                initials: 'ER',
                av: 'avatar-navy'
              },
              {
                quote: '“The combination of Kanban triage, real-time SLA compliance, and searchable playbooks made onboarding new analysts effortless.”',
                name: 'Rohan Kulkarni',
                role: 'Head of Support, Bluewave Health',
                initials: 'RK',
                av: 'avatar-sky'
              },
              {
                quote: '“Cleanest operations dashboard we have used — crisp navy and light-blue clarity, instant keyboard search, and mobile friendly.”',
                name: 'Sophie Laurent',
                role: 'Director of CX, Meridian Energy',
                initials: 'SL',
                av: 'avatar-azure'
              }
            ].map((t) => `
              <article class="testimonial-card">
                <div class="star-row" aria-label="5 out of 5 stars">★★★★★</div>
                <p class="testimonial-quote">${t.quote}</p>
                <div class="testimonial-author">
                  <span class="avatar ${t.av}">${t.initials}</span>
                  <div>
                    <strong>${t.name}</strong>
                    <small>${t.role}</small>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- FINAL CTA BAND -->
      <section class="landing-section">
        <div class="landing-container">
          <div class="landing-cta-band">
            <div class="hero-orb hero-orb-cta" aria-hidden="true"></div>
            <span class="hero-eyebrow" style="margin-bottom:14px">
              <span class="sla-dot"></span>
              <span>Ready to launch · Zero setup</span>
            </span>
            <h2>Bring clarity to every resolution with RESOLVEA</h2>
            <p>Jump straight into the interactive web application to manage cases, explore live charts, and tailor your navy &amp; light-blue theme.</p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;position:relative;z-index:1">
              <a href="#dashboard" class="btn btn-sky btn-lg">
                <span>Launch Workspace</span>
                <span class="btn-icon">${icon('arrowRight', 18)}</span>
              </a>
              <a href="#cases" class="btn btn-outline-light btn-lg">Explore Live Cases</a>
            </div>
          </div>
        </div>
      </section>

      <!-- RICH MULTI-COLUMN FOOTER -->
      <footer class="landing-footer">
        <div class="landing-container">
          <div class="footer-top">
            <div class="footer-brand-col">
              <a href="#home" class="brand">
                <span class="brand-mark">
                  <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="36" height="36" rx="10" fill="#17365E" />
                    <path d="M11 25.5V10.5h7.6c3.7 0 6.2 2 6.2 5.2 0 2.3-1.3 4-3.4 4.8L25.5 25.5h-4.3l-3.6-4.6H15v4.6h-4zm4-7.9h3.4c1.6 0 2.6-.8 2.6-2.1 0-1.3-1-2.1-2.6-2.1H15v4.2z" fill="#FFFFFF" />
                    <circle cx="26.5" cy="9.5" r="3" fill="#38BDF8" />
                  </svg>
                </span>
                <span class="brand-text">
                  <span class="brand-name">RESOLVEA</span>
                  <span class="brand-sub">Resolution Cloud</span>
                </span>
              </a>
              <p class="footer-desc">Modern issue resolution and SLA operations platform built for clarity, velocity, and reliability across every team.</p>
              <div class="footer-status-pill">
                <span class="sla-dot"></span>
                <span>All systems operational · 99.98% uptime</span>
              </div>
              <div class="footer-socials" aria-label="Social links">
                <a href="javascript:void(0)" data-footer-toast="Connected to RESOLVEA community" aria-label="Globe">${icon('globe', 16)}</a>
                <a href="javascript:void(0)" data-footer-toast="Opening release updates" aria-label="Updates">${icon('sparkles', 16)}</a>
                <a href="javascript:void(0)" data-footer-toast="Contact ops@resolvea.io" aria-label="Contact">${icon('send', 16)}</a>
              </div>
            </div>

            <div class="footer-col">
              <h4>Product</h4>
              <a href="#dashboard">Dashboard</a>
              <a href="#cases">Case Queue</a>
              <a href="#analytics">Analytics</a>
              <a href="#knowledge">Playbooks</a>
              <a href="#settings">Theme Settings</a>
            </div>

            <div class="footer-col">
              <h4>Explore</h4>
              <a href="javascript:void(0)" data-scroll-to="features">Capabilities</a>
              <a href="javascript:void(0)" data-scroll-to="preview">Live Preview</a>
              <a href="javascript:void(0)" data-scroll-to="workflow">How It Works</a>
              <a href="javascript:void(0)" data-scroll-to="testimonials">Customers</a>
              <a href="#team">Team Directory</a>
            </div>

            <div class="footer-col footer-newsletter">
              <h4>Stay Updated</h4>
              <p>Receive product notes and operational best practices once a month.</p>
              <form id="newsletterForm" class="newsletter-form">
                <input id="newsletterEmail" type="email" placeholder="you@company.com" required aria-label="Email address" />
                <button type="submit" class="btn btn-sky btn-sm">Subscribe</button>
              </form>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© 2026 RESOLVEA. All rights reserved.</span>
            <div class="footer-legal">
              <a href="javascript:void(0)" data-footer-toast="Privacy policy summary ready">Privacy</a>
              <a href="javascript:void(0)" data-footer-toast="Terms of service summary ready">Terms</a>
              <a href="javascript:void(0)" data-footer-toast="SOC 2 security overview">Security</a>
              <a href="javascript:void(0)" data-scroll-to="top">Back to top ↑</a>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  /* ----------------------------------------------------------------------
     8. REGISTRATION PAGE (#register)
     ---------------------------------------------------------------------- */
  function register(state, ui) {
    const slaRate = getSlaRate(state.cases);
    const done = ui && ui.registeredAccount;

    return `
      <div class="auth-page">
        <!-- Left Navy Brand Showcase Panel -->
        <aside class="auth-side">
          <div class="hero-grid-bg" aria-hidden="true"></div>
          <div class="hero-orb hero-orb-1" aria-hidden="true"></div>
          <div class="auth-side-inner">
            <a href="#home" class="brand" aria-label="Back to RESOLVEA Home">
              <span class="brand-mark">
                <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="36" height="36" rx="10" fill="url(#regLogoG)" />
                  <path d="M11 25.5V10.5h7.6c3.7 0 6.2 2 6.2 5.2 0 2.3-1.3 4-3.4 4.8L25.5 25.5h-4.3l-3.6-4.6H15v4.6h-4zm4-7.9h3.4c1.6 0 2.6-.8 2.6-2.1 0-1.3-1-2.1-2.6-2.1H15v4.2z" fill="#FFFFFF" />
                  <circle cx="26.5" cy="9.5" r="3" fill="#38BDF8" />
                  <defs>
                    <linearGradient id="regLogoG" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#1E40AF" />
                      <stop offset="1" stop-color="#0A192F" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
              <span class="brand-text">
                <span class="brand-name">RESOLVEA</span>
                <span class="brand-sub">Resolution Cloud</span>
              </span>
            </a>

            <div class="auth-side-copy">
              <div class="hero-eyebrow">
                <span class="sla-dot"></span>
                <span>Free Workspace Setup</span>
              </div>
              <h1>Create your account &amp; start resolving smarter.</h1>
              <p>Join modern service and operations teams using RESOLVEA to track cases, safeguard SLAs, and turn complex issues into clear outcomes.</p>

              <ul class="auth-benefits">
                <li>
                  <span class="auth-benefit-icon">${icon('inbox', 17)}</span>
                  <div>
                    <strong>Unified Case Queue</strong>
                    <span>Table &amp; Kanban workflows synced instantly.</span>
                  </div>
                </li>
                <li>
                  <span class="auth-benefit-icon">${icon('shieldCheck', 17)}</span>
                  <div>
                    <strong>Smart SLA Monitoring</strong>
                    <span>Stay ahead of every urgent &amp; high-priority deadline.</span>
                  </div>
                </li>
                <li>
                  <span class="auth-benefit-icon">${icon('barChart', 17)}</span>
                  <div>
                    <strong>Actionable Analytics</strong>
                    <span>Real-time trends, throughput &amp; heatmap insights.</span>
                  </div>
                </li>
              </ul>
            </div>

            <div class="auth-trust-card">
              <div>
                <strong>${slaRate}%</strong>
                <span>Avg. SLA Compliance</span>
              </div>
              <div class="auth-trust-divider"></div>
              <div>
                <strong>18 min</strong>
                <span>Median First Response</span>
              </div>
              <div class="auth-trust-divider"></div>
              <div>
                <strong>50K+</strong>
                <span>Cases Resolved</span>
              </div>
            </div>
          </div>
        </aside>

        <!-- Right White Registration Form Panel -->
        <main class="auth-main">
          <div class="auth-top-bar">
            <a href="#home" class="auth-back-link">${icon('arrowLeft', 16)}<span>Back to Home</span></a>
            <a href="#dashboard" class="text-link">Skip to Demo Workspace →</a>
          </div>

          <div class="auth-card">
            ${done ? `
              <div class="auth-success">
                <div class="auth-success-icon">${icon('checkCircle', 34)}</div>
                <h2>Welcome to RESOLVEA, ${esc(done.name.split(' ')[0])}!</h2>
                <p>Your registration is complete and your profile is ready inside the workspace.</p>

                <div class="auth-summary">
                  <div class="auth-summary-row"><span>Full Name</span><strong>${esc(done.name)}</strong></div>
                  <div class="auth-summary-row"><span>Email</span><strong>${esc(done.email)}</strong></div>
                  <div class="auth-summary-row"><span>Mobile</span><strong>${esc(done.mobile)}</strong></div>
                  <div class="auth-summary-row"><span>Address</span><strong>${esc(done.address)}</strong></div>
                </div>

                <div class="auth-success-actions">
                  <a href="#dashboard" class="btn btn-sky btn-lg btn-block">
                    <span>Launch Workspace</span>
                    <span class="btn-icon">${icon('arrowRight', 18)}</span>
                  </a>
                  <button type="button" class="btn btn-outline btn-block" id="registerAnotherBtn">Register Another Account</button>
                </div>
              </div>
            ` : `
              <div class="auth-card-head">
                <h2>Create an Account</h2>
                <p>Fill in your details below to register for RESOLVEA.</p>
              </div>

              <form id="registerForm" class="reg-form" novalidate>
                <!-- Full Name -->
                <div class="form-field">
                  <label class="form-label" for="regName">Full Name <span class="req">*</span></label>
                  <div class="input-with-icon">
                    <span class="input-lead-icon">${icon('user', 16)}</span>
                    <input id="regName" name="name" class="input" type="text" placeholder="Enter your full name" autocomplete="name" required />
                  </div>
                  <span class="field-error" id="errName" role="alert"></span>
                </div>

                <!-- Email -->
                <div class="form-field">
                  <label class="form-label" for="regEmail">Email Address <span class="req">*</span></label>
                  <div class="input-with-icon">
                    <span class="input-lead-icon">${icon('mail', 16)}</span>
                    <input id="regEmail" name="email" class="input" type="email" placeholder="you@company.com" autocomplete="email" required />
                  </div>
                  <span class="field-error" id="errEmail" role="alert"></span>
                </div>

                <!-- Mobile Number -->
                <div class="form-field">
                  <label class="form-label" for="regMobile">Mobile Number <span class="req">*</span></label>
                  <div class="phone-group">
                    <select id="regCountryCode" class="select phone-code" aria-label="Country code">
                      <option value="+91" selected>+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                      <option value="+61">+61</option>
                      <option value="+65">+65</option>
                    </select>
                    <div class="input-with-icon" style="flex:1">
                      <span class="input-lead-icon">${icon('phone', 16)}</span>
                      <input id="regMobile" name="mobile" class="input tabular" type="tel" placeholder="9876543210" autocomplete="tel" inputmode="numeric" required />
                    </div>
                  </div>
                  <span class="field-error" id="errMobile" role="alert"></span>
                </div>

                <!-- Password -->
                <div class="form-field">
                  <label class="form-label" for="regPassword">Password <span class="req">*</span></label>
                  <div class="input-with-icon input-has-trail">
                    <span class="input-lead-icon">${icon('lock', 16)}</span>
                    <input id="regPassword" name="password" class="input" type="password" placeholder="Create a strong password" autocomplete="new-password" required />
                    <button type="button" class="input-trail-btn" id="togglePwdBtn" aria-label="Show password">${icon('eye', 16)}</button>
                  </div>
                  <div class="pwd-meter" aria-hidden="true">
                    <div class="pwd-bars">
                      <span id="pwdBar1"></span>
                      <span id="pwdBar2"></span>
                      <span id="pwdBar3"></span>
                      <span id="pwdBar4"></span>
                    </div>
                    <span id="pwdStrengthLabel" class="pwd-label">Enter password</span>
                  </div>
                  <div class="pwd-rules">
                    <span id="ruleLen">8+ chars</span>
                    <span id="ruleUpper">Uppercase</span>
                    <span id="ruleNum">Number / Symbol</span>
                  </div>
                  <span class="field-error" id="errPassword" role="alert"></span>
                </div>

                <!-- Address -->
                <div class="form-field">
                  <label class="form-label" for="regAddress">Address <span class="req">*</span></label>
                  <div class="input-with-icon textarea-with-icon">
                    <span class="input-lead-icon">${icon('mapPin', 16)}</span>
                    <textarea id="regAddress" name="address" class="textarea" rows="3" placeholder="Street address, city, state, postal code" autocomplete="street-address" required></textarea>
                  </div>
                  <span class="field-error" id="errAddress" role="alert"></span>
                </div>

                <!-- Terms -->
                <div class="form-field">
                  <label class="checkbox-row" for="regTerms">
                    <input id="regTerms" type="checkbox" required />
                    <span>I agree to RESOLVEA’s <a href="javascript:void(0)" data-footer-toast="Terms of service summary ready" class="text-link">Terms of Service</a> and <a href="javascript:void(0)" data-footer-toast="Privacy policy summary ready" class="text-link">Privacy Policy</a>.</span>
                  </label>
                  <span class="field-error" id="errTerms" role="alert"></span>
                </div>

                <button type="submit" id="regSubmitBtn" class="btn btn-primary btn-lg btn-block reg-submit-btn">
                  <span>Create Account</span>
                  <span class="btn-icon">${icon('arrowRight', 17)}</span>
                </button>
              </form>

              <p class="auth-foot-note">
                Already have an account? <a href="#login" class="text-link">Sign In</a>
              </p>
            `}
          </div>
        </main>
      </div>
    `;
  }

  /* ----------------------------------------------------------------------
     Shared Left Showcase Column for Auth Screens
     ---------------------------------------------------------------------- */
  function authAside(slaRate, eyebrow, title, copy) {
    return `
      <aside class="auth-side">
        <div class="hero-grid-bg" aria-hidden="true"></div>
        <div class="hero-orb hero-orb-1" aria-hidden="true"></div>
        <div class="auth-side-inner">
          <a href="#home" class="brand" aria-label="Back to RESOLVEA Home">
            <span class="brand-mark">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="36" height="36" rx="10" fill="url(#authLogoG)" />
                <path d="M11 25.5V10.5h7.6c3.7 0 6.2 2 6.2 5.2 0 2.3-1.3 4-3.4 4.8L25.5 25.5h-4.3l-3.6-4.6H15v4.6h-4zm4-7.9h3.4c1.6 0 2.6-.8 2.6-2.1 0-1.3-1-2.1-2.6-2.1H15v4.2z" fill="#FFFFFF" />
                <circle cx="26.5" cy="9.5" r="3" fill="#38BDF8" />
                <defs>
                  <linearGradient id="authLogoG" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#1E40AF" />
                    <stop offset="1" stop-color="#0A192F" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            <span class="brand-text">
              <span class="brand-name">RESOLVEA</span>
              <span class="brand-sub">Resolution Cloud</span>
            </span>
          </a>

          <div class="auth-side-copy">
            <div class="hero-eyebrow">
              <span class="sla-dot"></span>
              <span>${esc(eyebrow)}</span>
            </div>
            <h1>${esc(title)}</h1>
            <p>${esc(copy)}</p>

            <ul class="auth-benefits">
              <li>
                <span class="auth-benefit-icon">${icon('shieldCheck', 17)}</span>
                <div>
                  <strong>Salted PBKDF2-SHA256 Hashing</strong>
                  <span>100,000 iterations with per-user cryptographic salts.</span>
                </div>
              </li>
              <li>
                <span class="auth-benefit-icon">${icon('lock', 17)}</span>
                <div>
                  <strong>Brute-Force Lockout Protection</strong>
                  <span>Automatic cooldown after 5 consecutive failed attempts.</span>
                </div>
              </li>
              <li>
                <span class="auth-benefit-icon">${icon('key', 17)}</span>
                <div>
                  <strong>Expiring Single-Use Reset Codes</strong>
                  <span>CSPRNG 6-digit OTPs hashed &amp; auto-expiring in 10 minutes.</span>
                </div>
              </li>
            </ul>
          </div>

          <div class="auth-trust-card">
            <div>
              <strong>${slaRate}%</strong>
              <span>Avg. SLA Health</span>
            </div>
            <div class="auth-trust-divider"></div>
            <div>
              <strong>256-bit</strong>
              <span>Session Token</span>
            </div>
            <div class="auth-trust-divider"></div>
            <div>
              <strong>Zero</strong>
              <span>Plaintext Secrets</span>
            </div>
          </div>
        </div>
      </aside>
    `;
  }

  /* ----------------------------------------------------------------------
     9. SECURE LOGIN PAGE (#login)
     ---------------------------------------------------------------------- */
  function login(state, ui) {
    const slaRate = getSlaRate(state.cases);
    const notice = ui && ui.authNotice;
    return `
      <div class="auth-page">
        ${authAside(
          slaRate,
          'Protected Workspace Access',
          'Welcome back to your resolution command center.',
          'Sign in securely to access active queues, live SLA monitoring, team analytics, and standardized playbooks.'
        )}

        <main class="auth-main">
          <div class="auth-top-bar">
            <a href="#home" class="auth-back-link">${icon('arrowLeft', 16)}<span>Back to Home</span></a>
            <a href="#register" class="text-link">Create Account →</a>
          </div>

          <div class="auth-card">
            <div class="auth-card-head">
              <h2>Sign In to RESOLVEA</h2>
              <p>Enter your credentials to start a protected session.</p>
            </div>

            ${notice ? `<div class="auth-alert auth-alert-info" role="status">${icon('shieldCheck', 16)}<span>${esc(notice)}</span></div>` : ''}
            <div id="loginErrorBox" class="auth-alert auth-alert-error" role="alert" hidden></div>

            <form id="loginForm" class="reg-form" novalidate>
              <div class="form-field">
                <label class="form-label" for="loginEmail">Email Address</label>
                <div class="input-with-icon">
                  <span class="input-lead-icon">${icon('mail', 16)}</span>
                  <input id="loginEmail" class="input" type="email" placeholder="you@company.com" autocomplete="username" required />
                </div>
                <span class="field-error" id="errLoginEmail" role="alert"></span>
              </div>

              <div class="form-field">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <label class="form-label" for="loginPassword">Password</label>
                  <a href="#forgot" class="text-link" style="font-size:12px">Forgot password?</a>
                </div>
                <div class="input-with-icon input-has-trail">
                  <span class="input-lead-icon">${icon('lock', 16)}</span>
                  <input id="loginPassword" class="input" type="password" placeholder="Enter your password" autocomplete="current-password" required />
                  <button type="button" class="input-trail-btn" id="toggleLoginPwdBtn" aria-label="Show password">${icon('eye', 16)}</button>
                </div>
                <span class="field-error" id="errLoginPassword" role="alert"></span>
              </div>

              <label class="checkbox-row" for="loginRemember">
                <input id="loginRemember" type="checkbox" />
                <span>Keep me signed in for 7 days on this device</span>
              </label>

              <button type="submit" id="loginSubmitBtn" class="btn btn-primary btn-lg btn-block reg-submit-btn">
                <span class="btn-icon">${icon('logIn', 17)}</span>
                <span>Sign In Securely</span>
              </button>
            </form>

            <div class="demo-cred-box">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:12px;color:var(--navy-900);display:block">Demo Account</strong>
                  <span style="font-size:11.75px;color:var(--slate-500)">ananya@resolvea.io · Resolvea@2026</span>
                </div>
                <button type="button" id="fillDemoBtn" class="btn btn-outline btn-sm">Auto-Fill</button>
              </div>
            </div>

            <p class="auth-foot-note">
              Don’t have an account? <a href="#register" class="text-link">Register here</a>
            </p>
          </div>
        </main>
      </div>
    `;
  }

  /* ----------------------------------------------------------------------
     10. FORGOT / RESET PASSWORD PAGE (#forgot)
     ---------------------------------------------------------------------- */
  function forgot(state, ui) {
    const slaRate = getSlaRate(state.cases);
    const step = (ui && ui.forgotStep) || 'request';
    const resetEmail = (ui && ui.forgotEmail) || '';
    const demoCode = (ui && ui.forgotDemoCode) || null;

    return `
      <div class="auth-page">
        ${authAside(
          slaRate,
          'Account Recovery',
          'Regain access in two verified steps.',
          'Password resets generate a cryptographically random 6-digit code that expires in 10 minutes and invalidates previous sessions once used.'
        )}

        <main class="auth-main">
          <div class="auth-top-bar">
            <a href="#login" class="auth-back-link">${icon('arrowLeft', 16)}<span>Back to Sign In</span></a>
            <a href="#home" class="text-link">Home →</a>
          </div>

          <div class="auth-card">
            ${step === 'done' ? `
              <div class="auth-success">
                <div class="auth-success-icon">${icon('checkCircle', 34)}</div>
                <h2>Password Updated!</h2>
                <p>Your password has been securely rotated and all previous sessions were revoked for safety.</p>
                <a href="#login" class="btn btn-sky btn-lg btn-block">
                  <span>Sign In with New Password</span>
                  <span class="btn-icon">${icon('arrowRight', 18)}</span>
                </a>
              </div>
            ` : step === 'verify' ? `
              <div class="auth-card-head">
                <h2>Verify Code &amp; Reset</h2>
                <p>If an account matches <strong>${esc(resetEmail)}</strong>, a 6-digit verification code was issued (valid for 10 minutes).</p>
              </div>

              ${demoCode ? `
                <div class="auth-alert auth-alert-info" role="status">
                  ${icon('key', 16)}
                  <span><strong>Demo Inbox Preview:</strong> Your one-time code is <strong class="tabular" style="letter-spacing:0.14em;color:var(--navy-900)">${esc(demoCode)}</strong></span>
                </div>
              ` : `
                <div class="auth-alert auth-alert-info" role="status">
                  ${icon('mail', 16)}
                  <span>If this email is registered, check your inbox for your 6-digit code.</span>
                </div>
              `}
              <div id="forgotVerifyError" class="auth-alert auth-alert-error" role="alert" hidden></div>

              <form id="forgotVerifyForm" class="reg-form" novalidate>
                <div class="form-field">
                  <label class="form-label" for="resetCode">6-Digit Verification Code</label>
                  <div class="input-with-icon">
                    <span class="input-lead-icon">${icon('key', 16)}</span>
                    <input id="resetCode" class="input tabular otp-input" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" required />
                  </div>
                  <span class="field-error" id="errResetCode" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="resetNewPwd">New Password</label>
                  <div class="input-with-icon input-has-trail">
                    <span class="input-lead-icon">${icon('lock', 16)}</span>
                    <input id="resetNewPwd" class="input" type="password" placeholder="Create a new strong password" autocomplete="new-password" required />
                    <button type="button" class="input-trail-btn" id="toggleResetPwdBtn" aria-label="Show password">${icon('eye', 16)}</button>
                  </div>
                  <div class="pwd-meter" aria-hidden="true">
                    <div class="pwd-bars">
                      <span id="rpBar1"></span><span id="rpBar2"></span><span id="rpBar3"></span><span id="rpBar4"></span>
                    </div>
                    <span id="rpStrengthLabel" class="pwd-label">Enter password</span>
                  </div>
                  <div class="pwd-rules">
                    <span id="rpRuleLen">8+ chars</span>
                    <span id="rpRuleUpper">Uppercase</span>
                    <span id="rpRuleNum">Number / Symbol</span>
                  </div>
                  <span class="field-error" id="errResetPwd" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="resetConfirmPwd">Confirm New Password</label>
                  <div class="input-with-icon">
                    <span class="input-lead-icon">${icon('shieldCheck', 16)}</span>
                    <input id="resetConfirmPwd" class="input" type="password" placeholder="Re-enter your new password" autocomplete="new-password" required />
                  </div>
                  <span class="field-error" id="errResetConfirm" role="alert"></span>
                </div>

                <button type="submit" class="btn btn-primary btn-lg btn-block reg-submit-btn">
                  <span>Update Password</span>
                  <span class="btn-icon">${icon('check', 17)}</span>
                </button>
              </form>

              <p class="auth-foot-note">
                Need a different code? <button type="button" id="forgotRestartBtn" class="text-link">Start over</button>
              </p>
            ` : `
              <div class="auth-card-head">
                <h2>Forgot Password?</h2>
                <p>Enter your registered email address and we’ll generate a secure one-time verification code.</p>
              </div>

              <div id="forgotRequestError" class="auth-alert auth-alert-error" role="alert" hidden></div>

              <form id="forgotRequestForm" class="reg-form" novalidate>
                <div class="form-field">
                  <label class="form-label" for="forgotEmail">Registered Email Address</label>
                  <div class="input-with-icon">
                    <span class="input-lead-icon">${icon('mail', 16)}</span>
                    <input id="forgotEmail" class="input" type="email" placeholder="you@company.com" value="${esc(resetEmail)}" autocomplete="email" required />
                  </div>
                  <span class="field-error" id="errForgotEmail" role="alert"></span>
                </div>

                <button type="submit" class="btn btn-primary btn-lg btn-block reg-submit-btn">
                  <span>Send Verification Code</span>
                  <span class="btn-icon">${icon('arrowRight', 17)}</span>
                </button>
              </form>

              <p class="auth-foot-note">
                Remembered your password? <a href="#login" class="text-link">Sign In</a>
              </p>
            `}
          </div>
        </main>
      </div>
    `;
  }

  /* ----------------------------------------------------------------------
     11. GRIEVANCE CATEGORIES DIRECTORY (#categories)
     ---------------------------------------------------------------------- */
  function categories(state, ui) {
    const q = (ui.catQuery || '').trim().toLowerCase();
    const sort = ui.catSort || 'all';
    const layout = ui.catLayout || 'guide';

    let list = window.RSVData.CATEGORIES.map((cat) => {
      const matched = state.cases.filter((c) => c.category === cat.name);
      const active = matched.filter((c) => c.status !== 'resolved').length;
      const resolved = matched.filter((c) => c.status === 'resolved').length;
      return Object.assign({}, cat, { total: matched.length, active, resolved });
    });

    if (q) {
      list = list.filter((cat) => {
        const hay = [
          cat.name,
          cat.description,
          cat.examples.join(' '),
          (cat.eligibility || []).join(' '),
          cat.authorities ? `${cat.authorities.primary} ${cat.authorities.escalation} ${cat.authorities.contact}` : '',
          (cat.procedures || []).join(' ')
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }
    if (sort === 'active') list = list.filter((cat) => cat.active > 0);
    if (sort === 'volume') list.sort((a, b) => b.total - a.total);
    else if (sort === 'sla') list.sort((a, b) => a.slaHours - b.slaHours);

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Grievance Categories &amp; Resolution Guidelines</h1>
            <p>Full descriptions, eligibility requirements, responsible authorities, and step-by-step procedures across ${window.RSVData.CATEGORIES.length} categories.</p>
          </div>
          <div class="header-actions">
            <div class="segmented" role="group" aria-label="Categories display layout">
              <button data-cat-layout="guide" class="${layout === 'guide' ? 'active' : ''}">${icon('bookOpen', 14)}<span>Detailed Guide</span></button>
              <button data-cat-layout="cards" class="${layout === 'cards' ? 'active' : ''}">${icon('grid', 14)}<span>Cards</span></button>
            </div>
            <a href="#eligibility" class="btn btn-outline">
              <span class="btn-icon">${icon('checkCircle', 16)}</span>
              <span>Check Eligibility</span>
            </a>
            <button class="btn btn-primary" data-action="new-case">
              <span class="btn-icon">${icon('plus', 16)}</span>
              <span>Submit Grievance</span>
            </button>
          </div>
        </div>

        <div class="card toolbar">
          <div class="toolbar-search">
            ${icon('search', 16)}
            <input id="catSearchInput" class="input" type="search" placeholder="Search categories, eligibility, authorities, or procedures..." value="${esc(ui.catQuery || '')}" />
          </div>
          <div class="segmented" role="group" aria-label="Sort or filter categories">
            <button data-cat-sort="all" class="${sort === 'all' ? 'active' : ''}">All</button>
            <button data-cat-sort="active" class="${sort === 'active' ? 'active' : ''}">Active Only</button>
            <button data-cat-sort="volume" class="${sort === 'volume' ? 'active' : ''}">Highest Volume</button>
            <button data-cat-sort="sla" class="${sort === 'sla' ? 'active' : ''}">Fastest SLA</button>
          </div>
        </div>

        ${list.length === 0 ? `
          <div class="card empty-state">
            <div class="empty-icon">${icon('grid', 24)}</div>
            <h3>No categories match your search</h3>
            <p>Try a different keyword or switch back to all categories.</p>
          </div>
        ` : layout === 'cards' ? `
          <div class="categories-grid">
            ${list.map((cat) => `
              <article class="card category-card">
                <div class="cat-card-top">
                  <span class="cat-icon-box ${esc(cat.tone)}">${icon(cat.icon, 22)}</span>
                  <span class="cat-sla-pill">${icon('clock', 12)} ${cat.slaHours}h SLA</span>
                </div>

                <h3>${esc(cat.name)}</h3>
                <p class="cat-desc">${esc(cat.description)}</p>

                <div class="cat-authority-chip">
                  ${icon('shieldCheck', 13)}
                  <span>${esc(cat.authorities.primary.split('(')[0].trim())}</span>
                </div>

                <div class="cat-examples">
                  ${cat.examples.map((ex) => `<span class="tag">${esc(ex)}</span>`).join('')}
                </div>

                <div class="cat-metrics">
                  <div><strong>${cat.total}</strong><small>Total</small></div>
                  <div><strong style="color:var(--sky-700)">${cat.active}</strong><small>Active</small></div>
                  <div><strong style="color:#0f766e">${cat.resolved}</strong><small>Resolved</small></div>
                </div>

                <div class="cat-actions-3">
                  <button type="button" class="btn btn-outline btn-sm btn-block" data-open-category="${esc(cat.name)}">
                    <span class="btn-icon">${icon('bookOpen', 14)}</span>
                    <span>Eligibility, Authorities &amp; Procedures</span>
                  </button>
                  <div class="cat-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-filter-category="${esc(cat.name)}">View Queue</button>
                    <button type="button" class="btn btn-primary btn-sm" data-new-case-category="${esc(cat.name)}">
                      <span class="btn-icon">${icon('plus', 14)}</span>
                      <span>Submit Here</span>
                    </button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        ` : `
          <div class="cat-guide-list">
            ${list.map((cat) => `
              <article class="card cat-guide-card">
                <div class="cat-guide-head">
                  <div class="cat-guide-title-wrap">
                    <span class="cat-icon-box ${esc(cat.tone)}">${icon(cat.icon, 24)}</span>
                    <div>
                      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                        <h2>${esc(cat.name)}</h2>
                        <span class="cat-sla-pill">${icon('clock', 12)} ${cat.slaHours}h Target SLA</span>
                        <span class="badge status-open badge-no-dot">${cat.active} Active · ${cat.resolved} Resolved</span>
                      </div>
                      <p class="cat-guide-desc">${esc(cat.description)}</p>
                    </div>
                  </div>
                  <div class="cat-guide-head-actions">
                    <button type="button" class="btn btn-outline btn-sm" data-filter-category="${esc(cat.name)}">View Queue (${cat.total})</button>
                    <button type="button" class="btn btn-primary btn-sm" data-new-case-category="${esc(cat.name)}">
                      <span class="btn-icon">${icon('plus', 14)}</span>
                      <span>Submit Here</span>
                    </button>
                  </div>
                </div>

                <div class="cat-guide-cols">
                  <!-- Eligibility Requirements -->
                  <div class="cat-guide-section">
                    <div class="cat-sec-title">
                      <span class="cat-sec-icon">${icon('checkCircle', 15)}</span>
                      <h3>Eligibility Requirements</h3>
                    </div>
                    <ul class="cat-check-list">
                      ${cat.eligibility.map((item) => `<li>${esc(item)}</li>`).join('')}
                    </ul>
                  </div>

                  <!-- Responsible Authorities -->
                  <div class="cat-guide-section">
                    <div class="cat-sec-title">
                      <span class="cat-sec-icon navy">${icon('shieldCheck', 15)}</span>
                      <h3>Responsible Authorities</h3>
                    </div>
                    <div class="cat-auth-stack">
                      <div class="cat-auth-item">
                        <small>Primary Handling Authority</small>
                        <strong>${esc(cat.authorities.primary)}</strong>
                      </div>
                      <div class="cat-auth-item">
                        <small>Escalation Authority</small>
                        <strong>${esc(cat.authorities.escalation)}</strong>
                      </div>
                      <div class="cat-auth-item">
                        <small>Contact Desk &amp; Window</small>
                        <strong>${esc(cat.authorities.contact)}</strong>
                        <span>${esc(cat.authorities.reviewWindow)}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Standard Procedures -->
                  <div class="cat-guide-section">
                    <div class="cat-sec-title">
                      <span class="cat-sec-icon">${icon('layers', 15)}</span>
                      <h3>Resolution Procedures</h3>
                    </div>
                    <ol class="cat-step-list">
                      ${cat.procedures.map((step, idx) => `
                        <li>
                          <span class="cat-step-num">${idx + 1}</span>
                          <span>${esc(step)}</span>
                        </li>
                      `).join('')}
                    </ol>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        `}
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     12. INTERACTIVE GRIEVANCE ELIGIBILITY QUESTIONNAIRE (#eligibility)
     ---------------------------------------------------------------------- */
  function evaluateEligibility(answers) {
    const cat = window.RSVData.CATEGORIES.find((c) => c.name === answers.category) || window.RSVData.CATEGORIES[0];
    const checks = [];
    let score = 0;

    // 1. Role & Standing (30 pts)
    if (answers.role === 'external') {
      checks.push({ status: 'fail', title: 'Role & Standing', detail: 'External or unauthorized guests cannot submit directly without an active account owner or workspace sponsor.' });
    } else if (
      (cat.name === 'Security & Access' && answers.role === 'member') ||
      (cat.name === 'Billing & Accounts' && answers.role === 'member')
    ) {
      score += 20;
      checks.push({ status: 'warn', title: 'Role & Standing', detail: `${cat.name} requests normally require admin or designated billing contact approval.` });
    } else {
      score += 30;
      checks.push({ status: 'pass', title: 'Role & Standing', detail: `Your selected role is authorized to file grievances under ${cat.name}.` });
    }

    // 2. Timeframe Window (30 pts)
    if (answers.timeframe === '24h' || answers.timeframe === '30d') {
      score += 30;
      checks.push({ status: 'pass', title: 'Filing Timeframe', detail: 'Within the standard active resolution and SLA eligibility window.' });
    } else if (answers.timeframe === '60d') {
      if (cat.name === 'Billing & Accounts') {
        score += 30;
        checks.push({ status: 'pass', title: 'Filing Timeframe', detail: 'Billing disputes remain eligible for review up to 60 days from invoice issuance.' });
      } else {
        score += 15;
        checks.push({ status: 'warn', title: 'Filing Timeframe', detail: 'Outside the standard 30-day appeal/SLA window — eligible for exception review only.' });
      }
    } else {
      checks.push({ status: 'fail', title: 'Filing Timeframe', detail: 'Issues older than 60 days fall outside standard policy and require archival or executive exception approval.' });
    }

    // 3. Supporting Evidence (25 pts)
    const ev = Array.isArray(answers.evidence) ? answers.evidence : [];
    const realEv = ev.filter((x) => x !== 'none');
    if (realEv.length >= 2) {
      score += 25;
      checks.push({ status: 'pass', title: 'Supporting Documentation', detail: `${realEv.length} supporting items ready — enables rapid triage and verification.` });
    } else if (realEv.length === 1) {
      score += 14;
      checks.push({ status: 'warn', title: 'Supporting Documentation', detail: 'Partial evidence ready. Adding IDs or screenshots helps avoid pending delays.' });
    } else {
      checks.push({ status: 'warn', title: 'Supporting Documentation', detail: 'No supporting documentation selected yet — expect follow-up questions during triage.' });
    }

    // 4. Scope & Priority Impact (15 pts)
    const prioMap = { critical: 'urgent', high: 'high', moderate: 'medium', low: 'low' };
    const recPriority = prioMap[answers.impact] || 'medium';
    score += 15;
    checks.push({ status: 'pass', title: 'Impact Classification', detail: `Mapped to ${recPriority.toUpperCase()} priority under the ${cat.slaHours}h target SLA queue.` });

    let verdict = 'eligible';
    let verdictLabel = 'Eligible to Submit';
    let verdictDesc = `Your request meets RESOLVEA’s guidelines for ${cat.name} and can be submitted immediately for fast-track triage.`;
    if (score < 45 || answers.role === 'external' && answers.timeframe === 'older') {
      verdict = 'ineligible';
      verdictLabel = 'Not Eligible Under Standard Policy';
      verdictDesc = 'One or more core eligibility requirements were not met. Review the recommendations below or contact the responsible authority desk.';
    } else if (score < 80 || checks.some((c) => c.status === 'fail')) {
      verdict = 'conditional';
      verdictLabel = 'Conditionally Eligible';
      verdictDesc = 'Your grievance can be reviewed, though missing approvals, evidence, or timeframe rules may require secondary verification.';
    }

    return { cat, score, verdict, verdictLabel, verdictDesc, checks, recPriority };
  }

  function eligibility(state, ui) {
    const step = ui.eligStep || 1;
    const answers = ui.eligAnswers || {
      category: window.RSVData.CATEGORIES[0].name,
      role: 'member',
      timeframe: '24h',
      evidence: ['refs'],
      impact: 'moderate'
    };

    const stepsMeta = [
      { n: 1, lbl: 'Category' },
      { n: 2, lbl: 'Role' },
      { n: 3, lbl: 'Timeframe' },
      { n: 4, lbl: 'Evidence' },
      { n: 5, lbl: 'Impact' }
    ];

    if (step === 6) {
      const res = evaluateEligibility(answers);
      return `
        <section class="page-enter">
          <div class="page-header">
            <div>
              <h1>Eligibility Assessment Result</h1>
              <p>Based on your responses for <strong>${esc(res.cat.name)}</strong>.</p>
            </div>
            <button type="button" class="btn btn-outline" data-elig-reset>
              <span class="btn-icon">${icon('refresh', 15)}</span>
              <span>Retake Check</span>
            </button>
          </div>

          <div class="elig-result-wrap">
            <div class="card elig-verdict-card elig-verdict-${res.verdict}">
              <div class="elig-verdict-top">
                <div class="elig-verdict-icon">
                  ${icon(res.verdict === 'eligible' ? 'checkCircle' : res.verdict === 'conditional' ? 'alertTriangle' : 'x', 30)}
                </div>
                <div style="flex:1;min-width:0">
                  <span class="elig-verdict-pill">${esc(res.verdict === 'eligible' ? 'Approved Path' : res.verdict === 'conditional' ? 'Review Required' : 'Outside Standard Policy')}</span>
                  <h2>${esc(res.verdictLabel)}</h2>
                  <p>${esc(res.verdictDesc)}</p>
                </div>
                <div class="elig-score-ring">
                  <strong>${res.score}%</strong>
                  <small>Policy Match</small>
                </div>
              </div>

              <div class="elig-cta-bar">
                <button type="button" class="btn ${res.verdict === 'ineligible' ? 'btn-outline' : 'btn-sky'} btn-lg" data-elig-submit>
                  <span class="btn-icon">${icon('plus', 17)}</span>
                  <span>${res.verdict === 'ineligible' ? 'Submit Exception Request' : 'Proceed to Submit Grievance'}</span>
                </button>
                <button type="button" class="btn btn-outline btn-lg" data-elig-to-docs="${esc(res.cat.name)}">
                  <span class="btn-icon">${icon('fileCheck', 16)}</span>
                  <span>Review Required Documents</span>
                </button>
                <button type="button" class="btn btn-outline btn-lg" data-open-category="${esc(res.cat.name)}">
                  <span class="btn-icon">${icon('bookOpen', 16)}</span>
                  <span>View Full Category Guide</span>
                </button>
              </div>
            </div>

            <div class="elig-result-grid">
              <article class="card card-pad">
                <h3 style="font-size:16px;margin-bottom:14px">Criteria Breakdown</h3>
                <div class="elig-check-rows">
                  ${res.checks.map((ch) => `
                    <div class="elig-check-row elig-ch-${ch.status}">
                      <span class="elig-ch-badge">${icon(ch.status === 'pass' ? 'check' : ch.status === 'warn' ? 'alertTriangle' : 'x', 14)}</span>
                      <div>
                        <strong>${esc(ch.title)}</strong>
                        <p>${esc(ch.detail)}</p>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </article>

              <article class="card card-pad">
                <h3 style="font-size:16px;margin-bottom:14px">Routing &amp; Authority</h3>
                <div class="cat-auth-stack">
                  <div class="cat-auth-item">
                    <small>Matched Category &amp; Priority</small>
                    <strong style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:3px">
                      <span>${esc(res.cat.name)}</span>
                      ${prioBadge(res.recPriority)}
                    </strong>
                  </div>
                  <div class="cat-auth-item">
                    <small>Primary Handling Authority</small>
                    <strong>${esc(res.cat.authorities.primary)}</strong>
                  </div>
                  <div class="cat-auth-item">
                    <small>Escalation Authority</small>
                    <strong>${esc(res.cat.authorities.escalation)}</strong>
                  </div>
                  <div class="cat-auth-item">
                    <small>Contact Desk</small>
                    <strong>${esc(res.cat.authorities.contact)}</strong>
                    <span>${esc(res.cat.authorities.reviewWindow)}</span>
                  </div>
                </div>
              </article>
            </div>

            <article class="card card-pad">
              <h3 style="font-size:16px;margin-bottom:14px">Recommended Next Steps</h3>
              <ol class="elig-steps-grid">
                ${res.cat.procedures.map((p, i) => `
                  <li>
                    <span class="cat-step-num">${i + 1}</span>
                    <span>${esc(p)}</span>
                  </li>
                `).join('')}
              </ol>
            </article>
          </div>
        </section>
      `;
    }

    const activeCat = window.RSVData.CATEGORIES.find((c) => c.name === answers.category) || window.RSVData.CATEGORIES[0];
    const pct = Math.round(((step - 1) / 5) * 100);

    let stepBody = '';
    if (step === 1) {
      stepBody = `
        <h2 class="elig-q">Which category best matches your grievance?</h2>
        <p class="elig-q-sub">Select the domain closest to your issue so we can apply the right eligibility rules and SLA window.</p>
        <div class="elig-cat-grid">
          ${window.RSVData.CATEGORIES.map((c) => `
            <button type="button" class="elig-option ${answers.category === c.name ? 'selected' : ''}" data-elig-pick="category" data-elig-val="${esc(c.name)}">
              <span class="cat-icon-box ${esc(c.tone)}" style="width:38px;height:38px;border-radius:10px">${icon(c.icon, 18)}</span>
              <div style="text-align:left;min-width:0">
                <strong>${esc(c.name)}</strong>
                <small>${c.slaHours}h SLA · ${esc(c.examples[0])}</small>
              </div>
            </button>
          `).join('')}
        </div>
      `;
    } else if (step === 2) {
      stepBody = `
        <h2 class="elig-q">What is your role or standing for this request?</h2>
        <p class="elig-q-sub">Some categories (like Security or Billing) require designated admin or owner authorization.</p>
        <div class="elig-opt-list">
          ${[
            { val: 'admin', ic: 'shieldCheck', title: 'Workspace Admin / IT / Security Contact', sub: 'Authorized to approve tenant, role, and technical escalations.' },
            { val: 'billing', ic: 'creditCard', title: 'Billing Contact / Account Owner', sub: 'Designated owner for invoices, credits, contracts, and POs.' },
            { val: 'member', ic: 'user', title: 'Workspace Member / Affected User', sub: 'Regular user experiencing a workflow, latency, or service issue.' },
            { val: 'external', ic: 'globe', title: 'External / Unauthorized Guest', sub: 'No active workspace membership or sponsor approval yet.' }
          ].map((o) => `
            <button type="button" class="elig-option elig-option-row ${answers.role === o.val ? 'selected' : ''}" data-elig-pick="role" data-elig-val="${o.val}">
              <span class="elig-opt-ic">${icon(o.ic, 19)}</span>
              <div style="text-align:left"><strong>${o.title}</strong><small>${o.sub}</small></div>
            </button>
          `).join('')}
        </div>
      `;
    } else if (step === 3) {
      stepBody = `
        <h2 class="elig-q">When did this issue occur?</h2>
        <p class="elig-q-sub">Filing timelines determine whether your grievance qualifies for standard SLA handling or exception review.</p>
        <div class="elig-opt-list">
          ${[
            { val: '24h', ic: 'zap', title: 'Active right now / within 24 hours', sub: 'Qualifies for immediate active queue triage.' },
            { val: '30d', ic: 'clock', title: 'Within the past 30 days', sub: 'Eligible for full SLA, quality, and appeal reviews.' },
            { val: '60d', ic: 'barChart', title: '31 to 60 days ago', sub: 'Eligible for Billing disputes; exception review for other queues.' },
            { val: 'older', ic: 'alertTriangle', title: 'More than 60 days ago', sub: 'Outside standard policy window; archival review may be required.' }
          ].map((o) => `
            <button type="button" class="elig-option elig-option-row ${answers.timeframe === o.val ? 'selected' : ''}" data-elig-pick="timeframe" data-elig-val="${o.val}">
              <span class="elig-opt-ic">${icon(o.ic, 19)}</span>
              <div style="text-align:left"><strong>${o.title}</strong><small>${o.sub}</small></div>
            </button>
          `).join('')}
        </div>
      `;
    } else if (step === 4) {
      const ev = Array.isArray(answers.evidence) ? answers.evidence : [];
      stepBody = `
        <h2 class="elig-q">Which supporting details do you have ready?</h2>
        <p class="elig-q-sub">Select all that apply. Providing accurate context helps <strong>${esc(activeCat.authorities.primary.split('(')[0].trim())}</strong> resolve faster.</p>
        <div class="elig-opt-list">
          ${[
            { val: 'refs', title: 'IDs & Reference Numbers', sub: 'Tenant ID, invoice/PO number, event UUID, or prior RSV-XXXX case ID.' },
            { val: 'screenshots', title: 'Screenshots, Logs, or Timestamps', sub: 'Error banner screenshot, UTC time window, or sample export snippet.' },
            { val: 'approval', title: 'Manager or Account Owner Approval', sub: 'Written confirmation for role changes, credits, or escalations.' },
            { val: 'none', title: 'I don’t have supporting details ready yet', sub: 'You can still check conditional eligibility and gather items later.' }
          ].map((o) => `
            <button type="button" class="elig-option elig-option-row ${ev.includes(o.val) ? 'selected' : ''}" data-elig-toggle="evidence" data-elig-val="${o.val}">
              <span class="elig-check-box">${ev.includes(o.val) ? icon('check', 14) : ''}</span>
              <div style="text-align:left"><strong>${o.title}</strong><small>${o.sub}</small></div>
            </button>
          `).join('')}
        </div>
      `;
    } else {
      stepBody = `
        <h2 class="elig-q">How severe is the current impact?</h2>
        <p class="elig-q-sub">This recommends the right priority tier and SLA response window for your submission.</p>
        <div class="elig-opt-list">
          ${[
            { val: 'critical', prio: 'urgent', title: 'Critical — Outage, security risk, or all users blocked', sub: 'Routes immediately with Urgent priority escalation.' },
            { val: 'high', prio: 'high', title: 'High — Major workflow disrupted or active SLA risk', sub: 'Prioritized ahead of routine operational queues.' },
            { val: 'moderate', prio: 'medium', title: 'Moderate — Partial issue or temporary workaround exists', sub: 'Standard resolution window applies.' },
            { val: 'low', prio: 'low', title: 'Low — Minor mismatch, onboarding, or feedback', sub: 'Handled within standard scheduled queue.' }
          ].map((o) => `
            <button type="button" class="elig-option elig-option-row ${answers.impact === o.val ? 'selected' : ''}" data-elig-pick="impact" data-elig-val="${o.val}">
              <div style="text-align:left;flex:1"><strong>${o.title}</strong><small>${o.sub}</small></div>
              ${prioBadge(o.prio)}
            </button>
          `).join('')}
        </div>
      `;
    }

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Grievance Eligibility Questionnaire</h1>
            <p>Answer 5 quick questions to confirm eligibility, required evidence, handling authority, and priority.</p>
          </div>
          <a href="#categories" class="btn btn-outline">
            <span class="btn-icon">${icon('bookOpen', 15)}</span>
            <span>Browse Guidelines</span>
          </a>
        </div>

        <div class="elig-shell">
          <!-- Step Indicator -->
          <div class="card card-pad elig-progress-card">
            <div class="elig-stepper">
              ${stepsMeta.map((s) => `
                <button type="button" class="elig-step-dot ${step === s.n ? 'active' : step > s.n ? 'done' : ''}" data-elig-goto="${s.n}">
                  <span class="elig-dot-num">${step > s.n ? icon('check', 13) : s.n}</span>
                  <span class="hide-xs">${s.lbl}</span>
                </button>
              `).join('')}
            </div>
            <div class="elig-prog-bar"><span style="width:${pct}%"></span></div>
          </div>

          <!-- Active Question Card -->
          <div class="card elig-card">
            <div class="elig-step-kicker">Step ${step} of 5 · ${esc(stepsMeta[step - 1].lbl)}</div>
            ${stepBody}

            <div class="elig-nav-foot">
              <button type="button" class="btn btn-outline" data-elig-prev ${step === 1 ? 'disabled' : ''}>
                <span class="btn-icon">${icon('arrowLeft', 15)}</span>
                <span>Previous</span>
              </button>
              <button type="button" class="btn btn-primary" data-elig-next>
                <span>${step === 5 ? 'Check Eligibility' : 'Continue'}</span>
                <span class="btn-icon">${icon(step === 5 ? 'checkCircle' : 'arrowRight', 16)}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     13. REQUIRED DOCUMENTS CHECKLIST (#documents)
     ---------------------------------------------------------------------- */
  function documents(state, ui) {
    const selectedCat = ui.docCategory || window.RSVData.CATEGORIES[0].name;
    const filter = ui.docFilter || 'all';
    const checkedMap = state.docChecks || {};
    const customMap = state.customDocs || {};

    const baseDocs = window.RSVData.DOCUMENTS_BY_CATEGORY[selectedCat] || [];
    const customDocs = customMap[selectedCat] || [];
    const allDocs = [...baseDocs, ...customDocs];

    const isDone = (id) => Boolean(checkedMap[id]);
    const totalCount = allDocs.length;
    const doneCount = allDocs.filter((d) => isDone(d.id)).length;
    const reqDocs = allDocs.filter((d) => d.required);
    const reqDone = reqDocs.filter((d) => isDone(d.id)).length;
    const optDocs = allDocs.filter((d) => !d.required);
    const optDone = optDocs.filter((d) => isDone(d.id)).length;
    const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
    const reqReady = reqDocs.length > 0 && reqDone === reqDocs.length;

    const filteredDocs = allDocs.filter((d) => {
      if (filter === 'required') return d.required;
      if (filter === 'pending') return !isDone(d.id);
      if (filter === 'completed') return isDone(d.id);
      return true;
    });

    const activeCatMeta = window.RSVData.CATEGORIES.find((c) => c.name === selectedCat) || window.RSVData.CATEGORIES[0];

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Required Documents Checklist</h1>
            <p>Check off required evidence before filing so <strong>${esc(selectedCat)}</strong> grievances pass triage on the first review.</p>
          </div>
          <div class="header-actions">
            <a href="#eligibility" class="btn btn-outline">
              <span class="btn-icon">${icon('checkCircle', 15)}</span>
              <span>Eligibility Check</span>
            </a>
            <button type="button" class="btn btn-primary" data-doc-submit-case="${esc(selectedCat)}">
              <span class="btn-icon">${icon('plus', 16)}</span>
              <span>Submit Grievance</span>
            </button>
          </div>
        </div>

        <!-- Category Selector Pills with live mini completion badges -->
        <div class="doc-cat-strip">
          ${window.RSVData.CATEGORIES.map((cat) => {
            const cDocs = [...(window.RSVData.DOCUMENTS_BY_CATEGORY[cat.name] || []), ...(customMap[cat.name] || [])];
            const cDone = cDocs.filter((d) => isDone(d.id)).length;
            const cReq = cDocs.filter((d) => d.required);
            const cReqReady = cReq.length > 0 && cReq.every((d) => isDone(d.id));
            return `
              <button type="button" class="doc-cat-pill ${selectedCat === cat.name ? 'active' : ''}" data-doc-cat="${esc(cat.name)}">
                <span class="doc-cat-ic">${icon(cat.icon, 14)}</span>
                <span>${esc(cat.name)}</span>
                <span class="doc-cat-count ${cReqReady ? 'ready' : ''}">${cDone}/${cDocs.length}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Navy Completion Progress Banner -->
        <div class="doc-progress-banner">
          <div class="doc-prog-left">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
              <span class="cat-icon-box ${esc(activeCatMeta.tone)}" style="width:42px;height:42px;border:1px solid rgba(186,230,253,0.28)">${icon(activeCatMeta.icon, 20)}</span>
              <div>
                <h2 style="color:#fff;font-size:20px">${esc(selectedCat)}</h2>
                <span style="font-size:12.5px;color:var(--sky-200)">${reqReady ? 'All required documents are verified and ready!' : `${reqDocs.length - reqDone} required document${reqDocs.length - reqDone === 1 ? '' : 's'} remaining before submission`}</span>
              </div>
            </div>
            <div class="doc-prog-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Document completion percentage">
              <div class="doc-prog-fill ${reqReady ? 'ready' : ''}" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="doc-prog-stats">
            <div class="doc-stat-box">
              <strong>${pct}%</strong>
              <small>Completed</small>
            </div>
            <div class="doc-stat-box">
              <strong>${reqDone}/${reqDocs.length}</strong>
              <small>Required</small>
            </div>
            <div class="doc-stat-box">
              <strong>${optDone}/${optDocs.length}</strong>
              <small>Optional</small>
            </div>
          </div>
        </div>

        ${reqReady ? `
          <div class="doc-ready-callout">
            <div style="display:flex;align-items:center;gap:12px">
              <span class="elig-ch-badge" style="width:36px;height:36px;background:#ccfbf1;color:#0f766e;border-radius:10px">${icon('checkCircle', 19)}</span>
              <div>
                <strong style="color:var(--navy-900);display:block;font-size:14.5px">Checklist Ready for Submission</strong>
                <span style="font-size:13px;color:var(--slate-600)">You’ve checked off every required item for ${esc(selectedCat)}. Proceed to submit with your document list pre-filled.</span>
              </div>
            </div>
            <button type="button" class="btn btn-sky btn-sm" data-doc-submit-case="${esc(selectedCat)}">
              <span>Proceed to Submit</span>
              <span class="btn-icon">${icon('arrowRight', 15)}</span>
            </button>
          </div>
        ` : ''}

        <!-- Toolbar: Filter & Bulk Actions -->
        <div class="card toolbar" style="justify-content:space-between">
          <div class="segmented" role="group" aria-label="Filter documents">
            <button data-doc-filter="all" class="${filter === 'all' ? 'active' : ''}">All (${totalCount})</button>
            <button data-doc-filter="required" class="${filter === 'required' ? 'active' : ''}">Required (${reqDocs.length})</button>
            <button data-doc-filter="pending" class="${filter === 'pending' ? 'active' : ''}">Pending (${totalCount - doneCount})</button>
            <button data-doc-filter="completed" class="${filter === 'completed' ? 'active' : ''}">Completed (${doneCount})</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" data-doc-check-required="${esc(selectedCat)}">
              <span class="btn-icon">${icon('check', 14)}</span>
              <span>Check All Required</span>
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-doc-reset-cat="${esc(selectedCat)}">Reset</button>
          </div>
        </div>

        <!-- Checklist Items -->
        <div class="doc-list-card card">
          ${filteredDocs.length === 0 ? `
            <div class="empty-state" style="padding:36px 20px">
              <div class="empty-icon">${icon('fileCheck', 24)}</div>
              <h3>No documents in this filter</h3>
              <p>Switch back to <strong>All</strong> to view every item in the checklist.</p>
            </div>
          ` : filteredDocs.map((d) => {
            const done = isDone(d.id);
            return `
              <div class="doc-row ${done ? 'checked' : ''}" data-doc-toggle="${esc(d.id)}" role="checkbox" aria-checked="${done}" tabindex="0">
                <span class="doc-checkbox ${done ? 'on' : ''}" aria-hidden="true">${done ? icon('check', 14) : ''}</span>
                <div class="doc-row-main">
                  <div class="doc-row-head">
                    <span class="doc-title">${esc(d.title)}</span>
                    <span class="doc-badge ${d.required ? 'doc-req' : 'doc-opt'}">${d.required ? 'Required' : 'Optional'}</span>
                  </div>
                  <p class="doc-desc">${esc(d.description)}</p>
                </div>
                <div class="doc-row-meta">
                  <span class="tag">${esc(d.format)}</span>
                  <small>${esc(d.maxSize || 'Custom')}</small>
                  ${d.custom ? `<button type="button" class="icon-btn doc-del-btn" data-doc-delete="${esc(d.id)}" title="Remove custom item" aria-label="Remove custom document">${icon('trash', 15)}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}

          <!-- Add Custom Document Inline Form -->
          <form id="customDocForm" class="doc-add-form" data-doc-cat="${esc(selectedCat)}">
            <input id="customDocInput" class="input" type="text" placeholder="Add a custom document or note to this checklist..." required />
            <select id="customDocReq" class="select" style="width:auto;min-width:120px" aria-label="Document requirement level">
              <option value="optional">Optional</option>
              <option value="required">Required</option>
            </select>
            <button type="submit" class="btn btn-primary btn-sm">
              <span class="btn-icon">${icon('plus', 15)}</span>
              <span>Add Item</span>
            </button>
          </form>
        </div>
      </section>
    `;
  }

  /* ----------------------------------------------------------------------
     14. SUBMIT COMPLAINT FORM (#submit) — Details, Review & Verification
     ---------------------------------------------------------------------- */
  function submitStepper(activeStep) {
    const items = [
      { n: 1, lbl: 'Enter Details' },
      { n: 2, lbl: 'Review & Verify' },
      { n: 3, lbl: 'Submitted' }
    ];
    const pct = activeStep === 1 ? 0 : activeStep === 2 ? 50 : 100;
    return `
      <div class="card card-pad sub-stepper-card" aria-label="Submission progress">
        <div class="elig-stepper" style="margin-bottom:10px">
          ${items.map((it) => `
            <div class="elig-step-dot ${activeStep === it.n ? 'active' : activeStep > it.n ? 'done' : ''}" style="cursor:default">
              <span class="elig-dot-num">${activeStep > it.n ? icon('check', 13) : it.n}</span>
              <span>${it.lbl}</span>
            </div>
          `).join('')}
        </div>
        <div class="elig-prog-bar"><span style="width:${pct}%"></span></div>
      </div>
    `;
  }

  function submit(state, ui) {
    const submitted = ui && ui.lastSubmittedComplaint;
    if (submitted) {
      const m = window.RSVData.getMember(submitted.assigneeId);
      const files = Array.isArray(submitted.attachments) ? submitted.attachments : [];
      return `
        <section class="page-enter">
          <div class="sub-confirm-wrap">
            ${submitStepper(3)}
            <div class="card sub-confirm-card">
              <div class="auth-success-icon" style="width:72px;height:72px;margin:0 auto 16px">${icon('checkCircle', 36)}</div>
              <span class="section-pill" style="margin-bottom:10px">Complaint Logged Successfully</span>
              <h1>Reference ID: <span style="color:var(--sky-600)">${esc(submitted.id)}</span></h1>
              <p class="sub-confirm-sub">Your complaint and supporting details have been recorded and routed to <strong>${esc(m.name)}</strong> (${esc(submitted.category)}).</p>

              <div class="sub-confirm-grid">
                <div><small>Complaint Title</small><strong>${esc(submitted.title)}</strong></div>
                <div><small>Complainant</small><strong>${esc(submitted.complainantName || submitted.requester)}</strong></div>
                <div><small>Organization</small><strong>${esc(submitted.requester)}</strong></div>
                <div><small>Priority &amp; SLA</small><strong style="display:inline-flex;align-items:center;gap:8px">${prioBadge(submitted.priority)}<span>${esc(submitted.slaDue)}</span></strong></div>
                <div><small>Contact</small><strong>${esc(submitted.contactEmail || '—')}${submitted.contactPhone ? ` · ${esc(submitted.contactPhone)}` : ''}</strong></div>
                <div><small>Preferred Method</small><strong style="text-transform:capitalize">${esc(submitted.contactMethod || 'email')}</strong></div>
                ${submitted.incidentDate ? `<div><small>Incident Date</small><strong>${esc(submitted.incidentDate)}</strong></div>` : ''}
                ${submitted.region ? `<div><small>Affected System / Region</small><strong>${esc(submitted.region)}</strong></div>` : ''}
              </div>

              ${files.length ? `
                <div class="sub-confirm-files">
                  <small style="display:block;font-weight:700;color:var(--slate-500);text-transform:uppercase;font-size:11px;letter-spacing:0.05em;margin-bottom:8px">Encrypted Supporting Documents (${files.length})</small>
                  <div class="sub-file-chips">
                    ${files.map((f) => `<span class="tag">${icon(f.encrypted ? 'lock' : 'paperclip', 12)} ${esc(f.name)} (${esc(f.sizeLabel)})${f.encrypted ? ' · AES-256' : ''}</span>`).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="sub-confirm-actions">
                <button type="button" class="btn btn-sky btn-lg" data-open-case="${esc(submitted.id)}">
                  <span>Open Case Timeline</span>
                  <span class="btn-icon">${icon('arrowRight', 17)}</span>
                </button>
                <a href="#cases" class="btn btn-outline btn-lg">View All Cases</a>
                <button type="button" class="btn btn-ghost btn-lg" id="subNewAnotherBtn">Submit Another Complaint</button>
              </div>
            </div>
          </div>
        </section>
      `;
    }

    const d = (ui && ui.complaintDraft) || {};
    const user = state.currentUser || {};
    const selCat = d.category || window.RSVData.CATEGORIES[0].name;
    const selPrio = d.priority || 'medium';
    const selMethod = d.contactMethod || 'email';
    const attachments = Array.isArray(ui && ui.complaintAttachments) ? ui.complaintAttachments : [];
    const catMeta = window.RSVData.CATEGORIES.find((c) => c.name === selCat) || window.RSVData.CATEGORIES[0];

    // Document readiness from #documents
    const catDocs = [
      ...(window.RSVData.DOCUMENTS_BY_CATEGORY[selCat] || []),
      ...((state.customDocs && state.customDocs[selCat]) || [])
    ];
    const reqDocs = catDocs.filter((doc) => doc.required);
    const reqDone = reqDocs.filter((doc) => state.docChecks && state.docChecks[doc.id]).length;
    const docPct = reqDocs.length ? Math.round((reqDone / reqDocs.length) * 100) : 0;

    /* STEP 2: REVIEW & VERIFY BEFORE FINAL SUBMISSION */
    if (ui && ui.submitMode === 'review') {
      const assignedMember = d.assigneeId
        ? window.RSVData.getMember(d.assigneeId)
        : window.RSVData.TEAM.slice().sort((a, b) => a.capacity - b.capacity)[0];
      const links = (d.supportingLinks || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const methodLabel = selMethod === 'email' ? 'Email Updates' : selMethod === 'phone' ? 'Phone Call' : 'Portal Thread';
      const incidentFmt = d.incidentDate ? d.incidentDate.replace('T', ' ') : 'Not specified';

      return `
        <section class="page-enter">
          <div class="page-header">
            <div>
              <h1>Review &amp; Verify Grievance</h1>
              <p>Carefully inspect all entered details and supporting evidence before final submission.</p>
            </div>
            <button type="button" class="btn btn-outline" id="rvBackTopBtn">
              <span class="btn-icon">${icon('arrowLeft', 15)}</span>
              <span>Back to Edit</span>
            </button>
          </div>

          ${submitStepper(2)}

          <div class="rv-banner">
            <div class="rv-banner-main">
              <span class="rv-banner-icon">${icon('shieldCheck', 24)}</span>
              <div>
                <h2>Final Verification Required</h2>
                <p>Confirm the summary below is accurate. Once submitted, RESOLVEA generates a tracking ID and notifies the assigned authority desk immediately.</p>
              </div>
            </div>
            <div class="rv-banner-pills">
              <div class="rv-pill-box">
                <small>Category</small>
                <strong>${esc(catMeta.name)}</strong>
              </div>
              <div class="rv-pill-box">
                <small>Target SLA</small>
                <strong>${catMeta.slaHours}h</strong>
              </div>
              <div class="rv-pill-box">
                <small>Priority</small>
                <div>${prioBadge(selPrio)}</div>
              </div>
              <div class="rv-pill-box">
                <small>Assigned Specialist</small>
                <strong>${esc(assignedMember.name)}</strong>
              </div>
            </div>
          </div>

          <div class="rv-grid">
            <div class="rv-main-col">
              <!-- Card 1: Complainant & Contact -->
              <article class="card rv-card">
                <div class="rv-card-head">
                  <div class="sub-section-head" style="margin:0;padding:0;border:none">
                    <span class="sub-step-num">1</span>
                    <div>
                      <h2>Complainant &amp; Contact Information</h2>
                      <p>Primary contact details for status notifications</p>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-rv-edit="cpName">
                    <span>Edit</span>
                  </button>
                </div>
                <div class="rv-fields-grid">
                  <div class="rv-field"><small>Full Name</small><strong>${esc(d.complainantName)}</strong></div>
                  <div class="rv-field"><small>Organization / Department</small><strong>${esc(d.organization)}</strong></div>
                  <div class="rv-field"><small>Email Address</small><strong>${esc(d.contactEmail)}</strong></div>
                  <div class="rv-field"><small>Mobile / Phone Number</small><strong>${esc(d.contactPhone || 'Not provided')}</strong></div>
                  <div class="rv-field"><small>Preferred Contact Method</small><strong>${esc(methodLabel)}</strong></div>
                </div>
              </article>

              <!-- Card 2: Complaint Details -->
              <article class="card rv-card">
                <div class="rv-card-head">
                  <div class="sub-section-head" style="margin:0;padding:0;border:none">
                    <span class="sub-step-num">2</span>
                    <div>
                      <h2>Complaint Details</h2>
                      <p>Classification, timeline, and narrative summary</p>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-rv-edit="cpTitle">
                    <span>Edit</span>
                  </button>
                </div>
                <div class="rv-fields-grid">
                  <div class="rv-field rv-full"><small>Complaint Title</small><strong style="font-size:15.5px">${esc(d.title)}</strong></div>
                  <div class="rv-field"><small>Grievance Category</small><strong>${esc(selCat)}</strong></div>
                  <div class="rv-field"><small>Severity / Priority</small><div>${prioBadge(selPrio)}</div></div>
                  <div class="rv-field"><small>Date &amp; Time of Incident</small><strong class="tabular">${esc(incidentFmt)}</strong></div>
                  <div class="rv-field"><small>Affected Region / System</small><strong>${esc(d.region || 'Not specified')}</strong></div>
                  <div class="rv-field rv-full"><small>Prior Case / Reference ID</small><strong>${esc(d.referenceId || 'None provided')}</strong></div>
                  <div class="rv-field rv-full">
                    <small>Detailed Description</small>
                    <div class="rv-prose">${esc(d.description)}</div>
                  </div>
                  <div class="rv-field rv-full">
                    <small>Desired Resolution / Outcome</small>
                    <div class="rv-prose ${d.desiredOutcome ? '' : 'rv-muted'}">${esc(d.desiredOutcome || 'No specific outcome stated.')}</div>
                  </div>
                </div>
              </article>

              <!-- Card 3: Supporting Information & Evidence -->
              <article class="card rv-card">
                <div class="rv-card-head">
                  <div class="sub-section-head" style="margin:0;padding:0;border:none">
                    <span class="sub-step-num">3</span>
                    <div>
                      <h2>Supporting Information &amp; Evidence</h2>
                      <p>Encrypted attachments, reference URLs, and additional contacts</p>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-rv-edit="cpDropzone">
                    <span>Edit</span>
                  </button>
                </div>

                <div class="rv-evidence-block">
                  <small class="rv-mini-label">Uploaded Supporting Documents (${attachments.length})</small>
                  ${attachments.length ? `
                    <div class="sub-file-list" style="margin-top:6px">
                      ${attachments.map((f) => `
                        <div class="sub-file-row sec-file-row">
                          <span class="sub-file-ic">${icon(f.encrypted ? 'lock' : 'paperclip', 15)}</span>
                          <div style="flex:1;min-width:0">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                              <strong>${esc(f.name)}</strong>
                              ${f.encrypted ? `<span class="sec-pill sec-pill-enc">${icon('lock', 10)} AES-256-GCM</span>` : ''}
                              ${f.signatureVerified ? `<span class="sec-pill sec-pill-ok">${icon('check', 10)} Verified</span>` : ''}
                            </div>
                            <small>${esc(f.sizeLabel)} · ${esc(f.type || 'Document')}${f.shortHash ? ` · SHA-256: <span class="tabular">${esc(f.shortHash)}</span>` : ''}</small>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  ` : `<p class="rv-empty-note">No files attached. You can still upload encrypted documents later inside the case drawer.</p>`}
                </div>

                <div class="rv-fields-grid" style="margin-top:14px">
                  <div class="rv-field rv-full">
                    <small>Supporting Links / Log URLs</small>
                    ${links.length
                      ? `<div class="sub-file-chips" style="margin-top:4px">${links.map((lnk) => `<span class="tag">${esc(lnk)}</span>`).join('')}</div>`
                      : `<strong class="rv-muted">None provided</strong>`}
                  </div>
                  <div class="rv-field rv-full">
                    <small>Witness / Additional Contacts</small>
                    <strong class="${d.additionalContacts ? '' : 'rv-muted'}">${esc(d.additionalContacts || 'None provided')}</strong>
                  </div>
                </div>
              </article>
            </div>

            <!-- Right Verification Checklist Rail -->
            <aside class="sub-side-col">
              <div class="card sub-rail-card sub-rail-navy">
                <div class="sub-rail-kicker">Routing Preview</div>
                <div style="display:flex;align-items:center;gap:10px;margin:10px 0 12px">
                  <span class="cat-icon-box ${esc(catMeta.tone)}" style="width:40px;height:40px;border:1px solid rgba(186,230,253,0.28)">${icon(catMeta.icon, 18)}</span>
                  <div>
                    <strong style="color:#fff;font-size:15px;display:block">${esc(catMeta.name)}</strong>
                    <span style="color:var(--sky-300);font-size:12px;font-weight:600">${catMeta.slaHours}h Target Resolution SLA</span>
                  </div>
                </div>
                <div class="sub-rail-meta">
                  <div><small>Primary Desk</small><strong>${esc(catMeta.authorities.primary)}</strong></div>
                  <div><small>Escalation</small><strong>${esc(catMeta.authorities.escalation)}</strong></div>
                  <div><small>Assigned To</small><strong>${esc(assignedMember.name)} (${esc(assignedMember.role)})</strong></div>
                </div>
              </div>

              <div class="card sub-rail-card">
                <h3 style="font-size:14.5px;margin-bottom:12px">Pre-Submission Checks</h3>
                <div class="rv-checks-list">
                  <div class="rv-check-item pass">${icon('checkCircle', 16)}<span>Required complaint fields validated</span></div>
                  <div class="rv-check-item pass">${icon('shieldCheck', 16)}<span>Accuracy &amp; secret-redaction confirmed</span></div>
                  <div class="rv-check-item ${attachments.length ? 'pass' : 'info'}">
                    ${icon(attachments.length ? 'lock' : 'paperclip', 16)}
                    <span>${attachments.length ? `${attachments.length} file${attachments.length === 1 ? '' : 's'} encrypted & verified` : 'Optional attachments: none added'}</span>
                  </div>
                  <div class="rv-check-item ${docPct === 100 ? 'pass' : 'warn'}">
                    ${icon(docPct === 100 ? 'fileCheck' : 'alertTriangle', 16)}
                    <span>Checklist readiness: ${reqDone}/${reqDocs.length} required (${docPct}%)</span>
                  </div>
                </div>
              </div>

              <div class="card sub-rail-card">
                <label class="checkbox-row" for="rvFinalConfirm" style="margin-bottom:14px">
                  <input id="rvFinalConfirm" type="checkbox" checked />
                  <span>I have verified every detail above and want to submit this grievance to <strong>${esc(catMeta.authorities.primary.split('(')[0].trim())}</strong>.</span>
                </label>
                <span class="field-error" id="errRvConfirm" role="alert" style="display:block;margin-bottom:10px"></span>
                <button type="button" id="rvConfirmSubmitBtn" class="btn btn-sky btn-lg btn-block">
                  <span class="btn-icon">${icon('send', 16)}</span>
                  <span>Confirm &amp; Submit</span>
                </button>
                <button type="button" id="rvBackBtn" class="btn btn-outline btn-block" style="margin-top:8px">
                  <span class="btn-icon">${icon('arrowLeft', 15)}</span>
                  <span>Go Back &amp; Edit</span>
                </button>
              </div>
            </aside>
          </div>
        </section>
      `;
    }

    return `
      <section class="page-enter">
        <div class="page-header">
          <div>
            <h1>Submit a Complaint</h1>
            <p>Provide clear complaint details and supporting information. You will review everything before final submission.</p>
          </div>
          <div class="header-actions">
            <a href="#eligibility" class="btn btn-outline">
              <span class="btn-icon">${icon('checkCircle', 15)}</span>
              <span>Eligibility Check</span>
            </a>
            <a href="#documents" class="btn btn-outline">
              <span class="btn-icon">${icon('fileCheck', 15)}</span>
              <span>Documents Checklist</span>
            </a>
          </div>
        </div>

        ${submitStepper(1)}

        <div class="sub-layout">
          <!-- Main Complaint Form -->
          <form id="complaintForm" class="sub-form-col" novalidate>
            <!-- Section 1: Complainant & Contact -->
            <div class="card sub-section">
              <div class="sub-section-head">
                <span class="sub-step-num">1</span>
                <div>
                  <h2>Complainant &amp; Contact Information</h2>
                  <p>Who is filing this complaint and how should our authority desk reach you?</p>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-field">
                  <label class="form-label" for="cpName">Full Name <span class="req">*</span></label>
                  <input id="cpName" class="input" type="text" placeholder="e.g., Ananya Menon" value="${esc(d.complainantName !== undefined ? d.complainantName : (user.name || ''))}" required />
                  <span class="field-error" id="errCpName" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpOrg">Organization / Department <span class="req">*</span></label>
                  <input id="cpOrg" class="input" type="text" placeholder="e.g., Northstar Logistics" value="${esc(d.organization || '')}" required />
                  <span class="field-error" id="errCpOrg" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpEmail">Email Address <span class="req">*</span></label>
                  <input id="cpEmail" class="input" type="email" placeholder="you@company.com" value="${esc(d.contactEmail !== undefined ? d.contactEmail : (user.email || ''))}" required />
                  <span class="field-error" id="errCpEmail" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpPhone">Mobile / Phone Number</label>
                  <input id="cpPhone" class="input tabular" type="tel" placeholder="+91 9876543210" value="${esc(d.contactPhone !== undefined ? d.contactPhone : (user.mobile || ''))}" />
                  <span class="field-error" id="errCpPhone" role="alert"></span>
                </div>

                <div class="form-field full">
                  <span class="form-label">Preferred Contact Method</span>
                  <div class="sub-radio-row" role="radiogroup" aria-label="Preferred contact method">
                    ${['email', 'phone', 'portal'].map((m) => `
                      <label class="sub-radio-pill ${selMethod === m ? 'active' : ''}">
                        <input type="radio" name="cpContactMethod" value="${m}" ${selMethod === m ? 'checked' : ''} />
                        <span>${m === 'email' ? 'Email Updates' : m === 'phone' ? 'Phone Call' : 'Portal Thread'}</span>
                      </label>
                    `).join('')}
                  </div>
                </div>
              </div>
            </div>

            <!-- Section 2: Complaint Details -->
            <div class="card sub-section">
              <div class="sub-section-head">
                <span class="sub-step-num">2</span>
                <div>
                  <h2>Complaint Details</h2>
                  <p>Describe what happened, the category, urgency, and when the issue occurred.</p>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-field full">
                  <label class="form-label" for="cpTitle">Complaint Title <span class="req">*</span></label>
                  <input id="cpTitle" class="input" type="text" maxlength="120" placeholder="Short, specific summary (e.g., Duplicate invoice webhook retries on EU tenant)" value="${esc(d.title || '')}" required />
                  <span class="field-error" id="errCpTitle" role="alert"></span>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpCategory">Grievance Category <span class="req">*</span></label>
                  <select id="cpCategory" class="select">
                    ${window.RSVData.CATEGORIES.map((c) => `<option value="${esc(c.name)}" ${selCat === c.name ? 'selected' : ''}>${esc(c.name)} (${c.slaHours}h SLA)</option>`).join('')}
                  </select>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpAssignee">Assign To Specialist</label>
                  <select id="cpAssignee" class="select">
                    <option value="">Auto-assign by workload</option>
                    ${window.RSVData.TEAM.map((tm) => `<option value="${tm.id}" ${d.assigneeId === tm.id ? 'selected' : ''}>${esc(tm.name)} (${esc(tm.specialty)})</option>`).join('')}
                  </select>
                </div>

                <div class="form-field full">
                  <span class="form-label">Priority / Severity <span class="req">*</span></span>
                  <div class="sub-prio-grid" role="radiogroup" aria-label="Priority level">
                    ${[
                      { v: 'urgent', lbl: 'Urgent', desc: 'Outage / critical risk' },
                      { v: 'high', lbl: 'High', desc: 'Major disruption' },
                      { v: 'medium', lbl: 'Medium', desc: 'Partial impact' },
                      { v: 'low', lbl: 'Low', desc: 'Minor / routine' }
                    ].map((p) => `
                      <label class="sub-prio-card ${selPrio === p.v ? 'active' : ''}" data-prio="${p.v}">
                        <input type="radio" name="cpPriority" value="${p.v}" ${selPrio === p.v ? 'checked' : ''} />
                        <strong>${p.lbl}</strong>
                        <small>${p.desc}</small>
                      </label>
                    `).join('')}
                  </div>
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpIncidentDate">Date &amp; Time of Incident</label>
                  <input id="cpIncidentDate" class="input" type="datetime-local" value="${esc(d.incidentDate || '')}" />
                </div>

                <div class="form-field">
                  <label class="form-label" for="cpRegion">Affected Region / System</label>
                  <input id="cpRegion" class="input" type="text" placeholder="e.g., EU-West, Billing Portal, APAC" value="${esc(d.region || '')}" />
                </div>

                <div class="form-field full">
                  <label class="form-label" for="cpRefId">Prior Case / Reference ID (optional)</label>
                  <input id="cpRefId" class="input" type="text" placeholder="e.g., RSV-1042, Invoice #8821, PO-4402" value="${esc(d.referenceId || '')}" />
                </div>

                <div class="form-field full">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <label class="form-label" for="cpDesc">Detailed Description <span class="req">*</span></label>
                    <span id="cpDescCounter" class="sub-char-count">${(d.description || '').length} / 2000</span>
                  </div>
                  <textarea id="cpDesc" class="textarea" rows="5" maxlength="2000" placeholder="Include what happened, steps to reproduce, impacted users/accounts, and any troubleshooting already attempted..." required>${esc(d.description || '')}</textarea>
                  <span class="field-error" id="errCpDesc" role="alert"></span>
                </div>

                <div class="form-field full">
                  <label class="form-label" for="cpOutcome">Desired Resolution / Outcome</label>
                  <textarea id="cpOutcome" class="textarea" rows="2" placeholder="Describe what a satisfactory resolution looks like (e.g., metadata refresh, credit note issued, root-cause note)..." >${esc(d.desiredOutcome || '')}</textarea>
                </div>
              </div>
            </div>

            <!-- Section 3: Supporting Information & Evidence -->
            <div class="card sub-section">
              <div class="sub-section-head">
                <span class="sub-step-num">3</span>
                <div>
                  <h2>Supporting Information &amp; Evidence</h2>
                  <p>Attach screenshots, sanitized logs, PDFs, or paste reference links to accelerate review.</p>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-field full">
                  <span class="form-label">Secure File Upload <span style="font-weight:500;color:var(--slate-400)">(up to 5 files · max 10 MB each · AES-256-GCM encrypted)</span></span>
                  <div class="sec-upload-bar" aria-label="Security protections enabled">
                    <span>${icon('shieldCheck', 13)} Allowlist &amp; Double-Ext Block</span>
                    <span>${icon('checkCircle', 13)} Magic-Byte Verify</span>
                    <span>${icon('eyeOff', 13)} Secret Leak Scan</span>
                    <span>${icon('lock', 13)} AES-256-GCM + SHA-256</span>
                  </div>
                  <div id="cpDropzone" class="sub-dropzone" tabindex="0" role="button" aria-label="Upload supporting files securely">
                    <input id="cpFileInput" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.xml,.log,.zip,.xlsx,.doc,.docx" hidden />
                    <span class="sub-drop-icon">${icon('lock', 21)}</span>
                    <strong>Drag &amp; drop supporting documents, or <span style="color:var(--sky-600);text-decoration:underline">browse securely</span></strong>
                    <small>Accepted: PDF, PNG, JPG, WEBP, CSV, JSON, XML, TXT, LOG, XLSX, DOC, DOCX, ZIP — encrypted before local vault storage</small>
                  </div>
                  <div id="cpUploadStatus" class="sec-upload-status" role="status" hidden></div>
                  <span class="field-error" id="errCpFiles" role="alert"></span>

                  <div id="cpFileList" class="sub-file-list">
                    ${attachments.map((f, idx) => `
                      <div class="sub-file-row sec-file-row">
                        <span class="sub-file-ic">${icon(f.encrypted ? 'lock' : 'paperclip', 15)}</span>
                        <div style="flex:1;min-width:0">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                            <strong>${esc(f.name)}</strong>
                            ${f.encrypted ? `<span class="sec-pill sec-pill-enc">${icon('lock', 10)} AES-256-GCM</span>` : ''}
                            ${f.signatureVerified ? `<span class="sec-pill sec-pill-ok">${icon('check', 10)} Verified</span>` : ''}
                          </div>
                          <small>${esc(f.sizeLabel)} · ${esc(f.type || 'Document')}${f.shortHash ? ` · SHA-256: <span class="tabular">${esc(f.shortHash)}</span>` : ''}</small>
                        </div>
                        <button type="button" class="icon-btn doc-del-btn" data-cp-remove-file="${idx}" aria-label="Remove ${esc(f.name)}">${icon('trash', 15)}</button>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <div class="form-field full">
                  <label class="form-label" for="cpLinks">Supporting Links / Log URLs</label>
                  <textarea id="cpLinks" class="textarea" rows="2" placeholder="Paste one URL per line (e.g., status dashboard link, shared folder, ticket thread)...">${esc(d.supportingLinks || '')}</textarea>
                </div>

                <div class="form-field full">
                  <label class="form-label" for="cpWitness">Witness / Additional Contacts</label>
                  <input id="cpWitness" class="input" type="text" placeholder="Names or emails of colleagues to keep informed" value="${esc(d.additionalContacts || '')}" />
                </div>

                <div class="form-field full">
                  <label class="checkbox-row" for="cpConfirm">
                    <input id="cpConfirm" type="checkbox" ${d.confirmed ? 'checked' : ''} required />
                    <span>I confirm that the information submitted is accurate and that passwords, API secrets, or private keys have been redacted from all attachments and descriptions.</span>
                  </label>
                  <span class="field-error" id="errCpConfirm" role="alert"></span>
                </div>
              </div>
            </div>

            <!-- Action Bar -->
            <div class="sub-action-bar">
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-outline" id="cpSaveDraftBtn">Save Draft</button>
                <button type="button" class="btn btn-ghost" id="cpClearBtn">Clear Form</button>
              </div>
              <button type="submit" class="btn btn-sky btn-lg">
                <span class="btn-icon">${icon('shieldCheck', 16)}</span>
                <span>Review &amp; Verify</span>
              </button>
            </div>
          </form>

          <!-- Sticky Right Guidance Rail -->
          <aside class="sub-side-col">
            <div class="card sub-rail-card sub-rail-navy">
              <div class="sub-rail-kicker">Matched Authority &amp; SLA</div>
              <div style="display:flex;align-items:center;gap:10px;margin:8px 0 12px">
                <span class="cat-icon-box ${esc(catMeta.tone)}" style="width:40px;height:40px;border:1px solid rgba(186,230,253,0.28)">${icon(catMeta.icon, 18)}</span>
                <div>
                  <strong style="color:#fff;font-size:15px;display:block">${esc(catMeta.name)}</strong>
                  <span style="color:var(--sky-300);font-size:12px;font-weight:600">${catMeta.slaHours}h Target Resolution SLA</span>
                </div>
              </div>
              <div class="sub-rail-meta">
                <div><small>Primary Desk</small><strong>${esc(catMeta.authorities.primary)}</strong></div>
                <div><small>Escalation</small><strong>${esc(catMeta.authorities.escalation)}</strong></div>
                <div><small>Contact</small><strong>${esc(catMeta.authorities.contact)}</strong></div>
              </div>
            </div>

            <div class="card sub-rail-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <h3 style="font-size:14.5px">Required Documents</h3>
                <span class="tag">${reqDone}/${reqDocs.length}</span>
              </div>
              <div class="sla-bar" style="background:var(--ice-100);margin:6px 0 10px">
                <div class="sla-bar-fill" style="width:${docPct}%;background:${docPct === 100 ? '#14b8a6' : 'linear-gradient(90deg, var(--navy-900), var(--sky-400))'}"></div>
              </div>
              <p style="font-size:12.5px;color:var(--slate-500);margin-bottom:12px">
                ${docPct === 100 ? 'All required documents for this category are checked off.' : `Complete ${reqDocs.length - reqDone} more required item${reqDocs.length - reqDone === 1 ? '' : 's'} in your checklist for faster triage.`}
              </p>
              <button type="button" class="btn btn-outline btn-sm btn-block" data-elig-to-docs="${esc(selCat)}">
                <span class="btn-icon">${icon('fileCheck', 14)}</span>
                <span>Open Documents Checklist</span>
              </button>
            </div>

            <div class="card sub-rail-card">
              <h3 style="font-size:14.5px;margin-bottom:10px">Submission Tips</h3>
              <ul class="cat-check-list">
                <li>Write a specific title mentioning the affected system or tenant.</li>
                <li>Include timestamps with timezone (e.g., UTC or IST).</li>
                <li>Redact passwords, bearer tokens, or private keys before uploading.</li>
                <li>Save a draft anytime if you still need logs or manager approval.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  return {
    dashboard,
    cases,
    categories,
    eligibility,
    evaluateEligibility,
    documents,
    submit,
    analytics,
    team,
    knowledge,
    settings,
    home,
    register,
    login,
    forgot,
    statusBadge,
    prioBadge,
    getSlaRate
  };
})();
