/* ==========================================================================
   RESOLVEA — Seed Data & Persistent LocalStorage Store
   ========================================================================== */
window.RSVData = (function () {
  const STORAGE_KEY = 'resolvea_workspace_v1';

  const TEAM = [
    { id: 'ananya', name: 'Ananya Menon', initials: 'AM', role: 'Operations Lead', avatarClass: 'avatar-sky', status: 'online', specialty: 'SLA & Escalations', avgHours: 2.1, capacity: 78 },
    { id: 'marcus', name: 'Marcus Hale', initials: 'MH', role: 'Senior Technical Analyst', avatarClass: 'avatar-navy', status: 'online', specialty: 'API & Integrations', avgHours: 2.8, capacity: 84 },
    { id: 'claire', name: 'Claire Donovan', initials: 'CD', role: 'Resolution Specialist', avatarClass: 'avatar-azure', status: 'busy', specialty: 'Billing & Accounts', avgHours: 1.9, capacity: 66 },
    { id: 'david', name: 'David Park', initials: 'DP', role: 'Security Coordinator', avatarClass: 'avatar-teal', status: 'online', specialty: 'Access & SSO', avgHours: 3.2, capacity: 72 },
    { id: 'nina', name: 'Nina Patel', initials: 'NP', role: 'Client Success Partner', avatarClass: 'avatar-ice', status: 'away', specialty: 'Onboarding & Training', avgHours: 2.4, capacity: 54 },
    { id: 'lucas', name: 'Lucas Weber', initials: 'LW', role: 'Platform Engineer', avatarClass: 'avatar-navy', status: 'online', specialty: 'Performance & Uptime', avgHours: 3.0, capacity: 88 }
  ];

  const INITIAL_CASES = [
    {
      id: 'RSV-1048',
      title: 'Enterprise SSO SAML metadata refresh failing',
      requester: 'Northstar Logistics',
      category: 'Security & Access',
      priority: 'urgent',
      status: 'in-progress',
      assigneeId: 'david',
      createdAt: '2026-12-24T09:15:00Z',
      updatedAt: '2026-12-24T11:20:00Z',
      slaDue: '1h 40m',
      description: 'Customer IdP rotated their signing certificate early this morning. Users on the EU tenant see an invalid signature banner during sign-in.',
      comments: [
        { author: 'David Park', time: '42m ago', text: 'Confirmed stale cert thumbprint cached on edge node eu-west-2. Clearing metadata cache now.' },
        { author: 'Ananya Menon', time: '18m ago', text: 'Flagged as priority broadcast for Northstar account contact. Standing by for verification.' }
      ]
    },
    {
      id: 'RSV-1047',
      title: 'Automated invoice webhook retrying duplicates',
      requester: 'Bluewave Health',
      category: 'API & Integrations',
      priority: 'high',
      status: 'open',
      assigneeId: 'marcus',
      createdAt: '2026-12-24T08:40:00Z',
      updatedAt: '2026-12-24T10:55:00Z',
      slaDue: '3h 15m',
      description: 'Billing webhook endpoint returned 504 timeouts during batch export, causing three duplicate event deliveries for invoice batch #8821.',
      comments: [
        { author: 'Marcus Hale', time: '1h ago', text: 'Pulling idempotency key logs for batch #8821 to isolate retry trigger.' }
      ]
    },
    {
      id: 'RSV-1046',
      title: 'Annual seat upgrade proration adjustment',
      requester: 'Crestline Advisory',
      category: 'Billing & Accounts',
      priority: 'medium',
      status: 'pending',
      assigneeId: 'claire',
      createdAt: '2026-12-23T16:10:00Z',
      updatedAt: '2026-12-24T09:30:00Z',
      slaDue: '6h 20m',
      description: 'Customer upgraded from 45 to 75 seats mid-cycle and requested updated credit note reflecting their contracted tier discount.',
      comments: [
        { author: 'Claire Donovan', time: '2h ago', text: 'Updated quote PDF sent for finance sign-off. Awaiting PO number.' }
      ]
    },
    {
      id: 'RSV-1045',
      title: 'Quarterly analytics CSV export column mismatch',
      requester: 'Harborview Retail',
      category: 'Reporting',
      priority: 'medium',
      status: 'in-progress',
      assigneeId: 'lucas',
      createdAt: '2026-12-23T14:25:00Z',
      updatedAt: '2026-12-24T08:45:00Z',
      slaDue: '5h 05m',
      description: 'Scheduled export is shifting the SLA Variance column by one header position when custom fields are toggled on.',
      comments: [
        { author: 'Lucas Weber', time: '3h ago', text: 'Reproduced locally — patch strips empty optional headers before serialization.' }
      ]
    },
    {
      id: 'RSV-1044',
      title: 'New regional team onboarding workspace setup',
      requester: 'Meridian Energy',
      category: 'Onboarding',
      priority: 'low',
      status: 'resolved',
      assigneeId: 'nina',
      createdAt: '2026-12-22T11:00:00Z',
      updatedAt: '2026-12-23T17:10:00Z',
      slaDue: 'Met',
      description: 'Provisioned APAC sandbox environment, configured role templates, and hosted live walkthrough for 18 team leads.',
      comments: [
        { author: 'Nina Patel', time: 'Yesterday', text: 'Completed provisioning and shared quick-start playbook. Customer confirmed ready.' }
      ]
    },
    {
      id: 'RSV-1043',
      title: 'Audit log retention policy export request',
      requester: 'Summit Capital',
      category: 'Security & Access',
      priority: 'high',
      status: 'open',
      assigneeId: 'david',
      createdAt: '2026-12-23T10:12:00Z',
      updatedAt: '2026-12-23T15:40:00Z',
      slaDue: '4h 10m',
      description: 'Annual compliance audit requires signed JSON archive of all role changes across the past 12 months.',
      comments: []
    },
    {
      id: 'RSV-1042',
      title: 'Mobile push alerts delayed beyond 10 minutes',
      requester: 'Clearpath Transit',
      category: 'Performance',
      priority: 'high',
      status: 'resolved',
      assigneeId: 'lucas',
      createdAt: '2026-12-22T07:50:00Z',
      updatedAt: '2026-12-23T12:15:00Z',
      slaDue: 'Met',
      description: 'On-call dispatchers noticed queue backlog alerts arriving late during morning peak hours.',
      comments: [
        { author: 'Lucas Weber', time: 'Yesterday', text: 'Scaled worker concurrency from 8 to 20. Median delivery latency dropped to 1.8s.' }
      ]
    },
    {
      id: 'RSV-1041',
      title: 'Bulk archive filter returning resolved disputes',
      requester: 'Polaris Media',
      category: 'Reporting',
      priority: 'low',
      status: 'resolved',
      assigneeId: 'ananya',
      createdAt: '2026-12-21T15:05:00Z',
      updatedAt: '2026-12-22T14:22:00Z',
      slaDue: 'Met',
      description: 'Archive date filter defaulted to UTC midnight instead of workspace timezone.',
      comments: [
        { author: 'Ananya Menon', time: '2d ago', text: 'Timezone offset normalized and verified by reporting lead.' }
      ]
    },
    {
      id: 'RSV-1040',
      title: 'Custom SLA escalation rules for VIP accounts',
      requester: 'Vanguard Bio',
      category: 'Onboarding',
      priority: 'medium',
      status: 'pending',
      assigneeId: 'nina',
      createdAt: '2026-12-21T09:30:00Z',
      updatedAt: '2026-12-22T11:05:00Z',
      slaDue: '8h 45m',
      description: 'Configuring 30-minute urgent response tier and automatic Slack alert routing for clinical operations.',
      comments: [
        { author: 'Nina Patel', time: '2d ago', text: 'Awaiting final escalation contact matrix from client ops manager.' }
      ]
    },
    {
      id: 'RSV-1039',
      title: 'OAuth token rotation warning in sandbox',
      requester: 'Cobalt Systems',
      category: 'API & Integrations',
      priority: 'medium',
      status: 'open',
      assigneeId: 'marcus',
      createdAt: '2026-12-24T06:20:00Z',
      updatedAt: '2026-12-24T07:00:00Z',
      slaDue: '9h 30m',
      description: 'Sandbox integration clients received early token expiration notifications 72 hours ahead of schedule.',
      comments: []
    },
    {
      id: 'RSV-1038',
      title: 'Refund receipt branding missing light-blue accent',
      requester: 'Oakridge Studios',
      category: 'Billing & Accounts',
      priority: 'low',
      status: 'resolved',
      assigneeId: 'claire',
      createdAt: '2026-12-20T12:15:00Z',
      updatedAt: '2026-12-21T16:45:00Z',
      slaDue: 'Met',
      description: 'PDF receipt header rendered grayscale logo after stylesheet update.',
      comments: []
    },
    {
      id: 'RSV-1037',
      title: 'Multi-region failover readiness verification',
      requester: 'Helios Cloud',
      category: 'Performance',
      priority: 'urgent',
      status: 'resolved',
      assigneeId: 'lucas',
      createdAt: '2026-12-19T18:00:00Z',
      updatedAt: '2026-12-20T11:30:00Z',
      slaDue: 'Met',
      description: 'Executed quarterly active-passive failover drill across US-East and EU-Central regions with zero data loss.',
      comments: [
        { author: 'Lucas Weber', time: '4d ago', text: 'RTO measured at 48 seconds; full compliance packet uploaded.' }
      ]
    }
  ];

  const INITIAL_KB = [
    {
      id: 'kb-1',
      title: 'Diagnosing SSO SAML Certificate Rotation Issues',
      category: 'Security & Access',
      readTime: '4 min read',
      views: 1248,
      votes: 94,
      updated: 'Dec 20, 2026',
      summary: 'Step-by-step runbook for clearing stale IdP metadata caches and verifying assertion signatures without downtime.',
      steps: [
        'Open the Tenant Security Console and inspect the active X.509 certificate fingerprint.',
        'Compare the SHA-256 thumbprint against the customer Identity Provider metadata XML.',
        'Trigger a forced metadata refresh on the affected regional edge nodes.',
        'Ask one test user to authenticate via an incognito session and confirm token claims in the audit log.'
      ]
    },
    {
      id: 'kb-2',
      title: 'Configuring Smart SLA Escalation Tiers',
      category: 'Operations',
      readTime: '5 min read',
      views: 980,
      votes: 81,
      updated: 'Dec 18, 2026',
      summary: 'Define response and resolution windows by priority, account tier, and business-hours calendars.',
      steps: [
        'Navigate to Settings → SLA Rules and select your target priority band.',
        'Set first-response thresholds and automated reminder percentages (e.g., 75% elapsed).',
        'Bind escalation channels to the appropriate operations team leads.',
        'Run a simulation check on last week’s resolved cases to validate target realism.'
      ]
    },
    {
      id: 'kb-3',
      title: 'Handling Duplicate Webhook Retries Safely',
      category: 'API & Integrations',
      readTime: '6 min read',
      views: 842,
      votes: 76,
      updated: 'Dec 15, 2026',
      summary: 'Best practices for idempotency keys, exponential backoff inspection, and safe replay of failed events.',
      steps: [
        'Locate the event delivery UUID and verify the corresponding HTTP status code.',
        'Ensure downstream listeners store processed idempotency keys for at least 72 hours.',
        'Deduplicate pending retry payloads before manually re-dispatching the batch.',
        'Confirm zero duplicate ledger records and close the case with the correlation ID attached.'
      ]
    },
    {
      id: 'kb-4',
      title: 'Mid-Cycle Seat Upgrade & Proration Guide',
      category: 'Billing & Accounts',
      readTime: '3 min read',
      views: 675,
      votes: 58,
      updated: 'Dec 12, 2026',
      summary: 'How to calculate accurate prorated credits, issue revised invoices, and attach customer PO numbers.',
      steps: [
        'Confirm the effective upgrade date and contracted annual seat rate.',
        'Generate a draft credit note covering the remaining billing cycle days.',
        'Collect written approval or purchase order reference from the billing contact.',
        'Publish the final invoice and mark the case resolved with the receipt link.'
      ]
    },
    {
      id: 'kb-5',
      title: 'Zero-Downtime Regional Failover Checklist',
      category: 'Performance',
      readTime: '7 min read',
      views: 1105,
      votes: 109,
      updated: 'Dec 09, 2026',
      summary: 'Quarterly readiness verification steps for multi-region queue routing, replication lag, and DNS health.',
      steps: [
        'Verify database replica lag remains under 150ms across primary and secondary regions.',
        'Notify on-call leads and open the live incident status timeline.',
        'Shift 10% canary traffic first, confirm error rates stay below 0.1%, then complete cutover.',
        'Record measured RTO/RPO metrics and archive the compliance summary.'
      ]
    },
    {
      id: 'kb-6',
      title: 'Exporting Clean Executive SLA Reports',
      category: 'Reporting',
      readTime: '3 min read',
      views: 530,
      votes: 45,
      updated: 'Dec 05, 2026',
      summary: 'Align custom fields, workspace timezones, and chart snapshots before exporting CSV or board decks.',
      steps: [
        'Set the reporting window and verify timezone matches the executive region.',
        'Toggle off internal draft columns to keep CSV headers aligned across sheets.',
        'Preview sample rows before sharing scheduled weekly snapshots.'
      ]
    }
  ];

  const INITIAL_NOTIFICATIONS = [
    { id: 'n1', title: 'Urgent SLA Alert — RSV-1048', body: 'Northstar Logistics SSO case has 1h 40m remaining.', time: '12 min ago', unread: true, caseId: 'RSV-1048' },
    { id: 'n2', title: 'New Comment on RSV-1047', body: 'Marcus Hale posted idempotency findings.', time: '38 min ago', unread: true, caseId: 'RSV-1047' },
    { id: 'n3', title: 'Case Resolved — RSV-1044', body: 'Meridian Energy onboarding marked complete by Nina.', time: 'Yesterday', unread: true, caseId: 'RSV-1044' },
    { id: 'n4', title: 'Weekly Digest Ready', body: 'SLA compliance reached 96.4% (+1.8% vs last week).', time: '2 days ago', unread: false, caseId: null }
  ];

  const INITIAL_ACTIVITY = [
    { icon: 'shieldCheck', text: '<strong>David Park</strong> cleared EU edge metadata cache for <strong>RSV-1048</strong>', time: '18 min ago' },
    { icon: 'messageSquare', text: '<strong>Marcus Hale</strong> added diagnostic notes to <strong>RSV-1047</strong>', time: '1 hr ago' },
    { icon: 'checkCircle', text: '<strong>Nina Patel</strong> resolved onboarding case <strong>RSV-1044</strong>', time: 'Yesterday' },
    { icon: 'zap', text: '<strong>Lucas Weber</strong> scaled alert workers, reducing latency to 1.8s', time: 'Yesterday' },
    { icon: 'bookOpen', text: 'Playbook <strong>SSO Certificate Rotation</strong> reached 94 helpful votes', time: '2 days ago' }
  ];

  const INITIAL_SETTINGS = {
    workspaceName: 'RESOLVEA Operations HQ',
    supportEmail: 'ops@resolvea.io',
    timezone: 'Asia/Kolkata (IST)',
    theme: 'classic',
    slaUrgent: 2,
    slaHigh: 6,
    slaMedium: 12,
    slaLow: 24,
    emailAlerts: true,
    slaReminders: true,
    autoAssign: true,
    weeklyDigest: false
  };

  function getTrendSeries(range) {
    if (range === '30d') {
      return {
        labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'],
        opened: [42, 49, 44, 53, 47, 38],
        resolved: [38, 46, 48, 51, 50, 44],
        sla: [93.2, 94.1, 95.0, 94.8, 95.9, 96.4],
        avgHours: 2.5
      };
    }
    if (range === '90d') {
      return {
        labels: ['Oct W1', 'Oct W3', 'Nov W1', 'Nov W3', 'Dec W1', 'Dec W3'],
        opened: [128, 141, 132, 118, 136, 112],
        resolved: [121, 135, 139, 125, 142, 120],
        sla: [91.5, 92.4, 93.8, 94.6, 95.7, 96.4],
        avgHours: 2.7
      };
    }
    return {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      opened: [18, 24, 19, 27, 22, 11, 9],
      resolved: [16, 22, 23, 25, 26, 14, 12],
      sla: [94.8, 95.2, 96.1, 95.7, 96.8, 97.1, 96.4],
      avgHours: 2.3
    };
  }

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function defaultState() {
    return {
      cases: clone(INITIAL_CASES),
      kb: clone(INITIAL_KB),
      votedKb: [],
      notifications: clone(INITIAL_NOTIFICATIONS),
      activity: clone(INITIAL_ACTIVITY),
      settings: clone(INITIAL_SETTINGS),
      nextCaseNum: 1049
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch {
      return defaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  const CATEGORIES = [
    {
      name: 'Security & Access',
      icon: 'shieldCheck',
      tone: 'cat-navy',
      slaHours: 2,
      description: 'Authentication issues, SSO/SAML certificate refreshes, MFA resets, role permissions, and compliance audit exports.',
      examples: ['SSO cert refresh', 'Role access', 'Audit logs']
    },
    {
      name: 'API & Integrations',
      icon: 'zap',
      tone: 'cat-sky',
      slaHours: 4,
      description: 'Webhook delivery failures, retry loops, OAuth token rotations, rate limits, and third-party connector sync errors.',
      examples: ['Webhook retries', 'OAuth tokens', 'Rate limits']
    },
    {
      name: 'Billing & Accounts',
      icon: 'creditCard',
      tone: 'cat-azure',
      slaHours: 12,
      description: 'Invoice adjustments, seat upgrades, proration credits, refund receipts, subscription renewals, and PO verification.',
      examples: ['Seat proration', 'Refund receipts', 'PO updates']
    },
    {
      name: 'Performance',
      icon: 'trendingUp',
      tone: 'cat-teal',
      slaHours: 2,
      description: 'Slow load times, delayed push notifications, queue backlog spikes, timeout incidents, and failover readiness checks.',
      examples: ['Alert latency', 'Failover drills', 'Queue spikes']
    },
    {
      name: 'Reporting',
      icon: 'barChart',
      tone: 'cat-sky',
      slaHours: 12,
      description: 'CSV/PDF export mismatches, timezone offsets, scheduled digest failures, custom field alignment, and SLA discrepancies.',
      examples: ['CSV alignment', 'Timezone offset', 'SLA digests']
    },
    {
      name: 'Onboarding',
      icon: 'users',
      tone: 'cat-navy',
      slaHours: 24,
      description: 'New workspace provisioning, regional team rollouts, role template setup, custom SLA rules, and admin walkthroughs.',
      examples: ['Sandbox setup', 'VIP SLA rules', 'Team training']
    },
    {
      name: 'Service Quality',
      icon: 'messageSquare',
      tone: 'cat-azure',
      slaHours: 6,
      description: 'Response delays, escalation handoff reviews, communication gaps, SLA breach appeals, and satisfaction follow-ups.',
      examples: ['Escalation review', 'SLA appeals', 'CSAT feedback']
    },
    {
      name: 'Infrastructure',
      icon: 'globe',
      tone: 'cat-teal',
      slaHours: 2,
      description: 'Regional availability incidents, DNS routing alerts, SSL certificate renewals, and planned maintenance coordination.',
      examples: ['Regional uptime', 'DNS routing', 'SSL alerts']
    }
  ];

  function getMember(id) {
    return TEAM.find((m) => m.id === id) || TEAM[0];
  }

  return {
    TEAM,
    CATEGORIES,
    load,
    save,
    defaultState,
    getMember,
    getTrendSeries
  };
})();
