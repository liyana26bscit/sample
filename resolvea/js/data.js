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
      examples: ['SSO cert refresh', 'Role access', 'Audit logs'],
      eligibility: [
        'Active workspace member, IT administrator, or authorized security contact.',
        'Tenant ID, affected user email(s), or IdP metadata file must be referenced.',
        'Escalation requests for role changes require manager or account owner approval.'
      ],
      authorities: {
        primary: 'Identity & Security Operations Team (Lead: David Park)',
        escalation: 'Chief Information Security Officer (CISO) Desk',
        contact: 'security@resolvea.io · 24/7 Pager Queue',
        reviewWindow: 'First response within 15 min · Resolution SLA 2h'
      },
      procedures: [
        'Submit the grievance with tenant ID, error banner screenshot, and affected region.',
        'Security Ops validates requester authorization and checks active certificate/audit logs.',
        'Apply metadata refresh, access revocation, or MFA reset and verify with a test sign-in.',
        'Deliver post-incident summary and archive signed audit evidence on case closure.'
      ]
    },
    {
      name: 'API & Integrations',
      icon: 'zap',
      tone: 'cat-sky',
      slaHours: 4,
      description: 'Webhook delivery failures, retry loops, OAuth token rotations, rate limits, and third-party connector sync errors.',
      examples: ['Webhook retries', 'OAuth tokens', 'Rate limits'],
      eligibility: [
        'Developer, integration engineer, or technical account owner with API access.',
        'Must include delivery UUID, HTTP status code, or timestamp window (UTC).',
        'Applies to supported REST endpoints, webhooks, and certified marketplace connectors.'
      ],
      authorities: {
        primary: 'API & Integrations Engineering (Lead: Marcus Hale)',
        escalation: 'VP of Platform Engineering',
        contact: 'integrations@resolvea.io · Technical Triage Desk',
        reviewWindow: 'First response within 30 min · Resolution SLA 4h'
      },
      procedures: [
        'Log the failing endpoint, event UUID, and sanitized request/response headers.',
        'Technical Analyst reproduces the retry behavior and inspects idempotency logs.',
        'Replay deduplicated payloads or issue rotated sandbox/production OAuth credentials.',
        'Verify clean downstream ingestion and share prevention notes for future syncs.'
      ]
    },
    {
      name: 'Billing & Accounts',
      icon: 'creditCard',
      tone: 'cat-azure',
      slaHours: 12,
      description: 'Invoice adjustments, seat upgrades, proration credits, refund receipts, subscription renewals, and PO verification.',
      examples: ['Seat proration', 'Refund receipts', 'PO updates'],
      eligibility: [
        'Designated billing contact, finance manager, or organization account owner.',
        'Invoice number, purchase order (PO) reference, or billing cycle dates required.',
        'Disputes must be filed within 60 days of invoice issuance for credit consideration.'
      ],
      authorities: {
        primary: 'Billing & Revenue Operations (Lead: Claire Donovan)',
        escalation: 'Finance Controller & Commercial Legal Team',
        contact: 'billing@resolvea.io · Mon–Fri, 09:00–19:00 IST',
        reviewWindow: 'First response within 2h · Resolution SLA 12h'
      },
      procedures: [
        'Submit invoice reference, contracted seat count, and requested credit or adjustment.',
        'Billing Specialist reconciles tier discounts, effective upgrade dates, and tax fields.',
        'Send draft revised quote or credit note for customer finance approval and PO number.',
        'Publish final corrected invoice/receipt PDF and close the grievance with ledger ID.'
      ]
    },
    {
      name: 'Performance',
      icon: 'trendingUp',
      tone: 'cat-teal',
      slaHours: 2,
      description: 'Slow load times, delayed push notifications, queue backlog spikes, timeout incidents, and failover readiness checks.',
      examples: ['Alert latency', 'Failover drills', 'Queue spikes'],
      eligibility: [
        'Any user experiencing sustained latency (>3s), delayed alerts, or timeout errors.',
        'Include affected region, approximate time window, and frequency of occurrence.',
        'Planned failover drills require 48-hour advance coordination via account lead.'
      ],
      authorities: {
        primary: 'Platform Reliability Engineering (Lead: Lucas Weber)',
        escalation: 'Head of Site Reliability & Incident Commander',
        contact: 'sre@resolvea.io · Real-Time Alert Channel',
        reviewWindow: 'First response within 15 min · Resolution SLA 2h'
      },
      procedures: [
        'Report affected workflow, observed delay/error rate, and tenant region.',
        'SRE inspects queue depth, worker saturation, and regional replication latency.',
        'Scale affected worker pools, reroute traffic, or execute rollback stabilization.',
        'Confirm baseline latency restored and share root-cause summary within 24 hours.'
      ]
    },
    {
      name: 'Reporting',
      icon: 'barChart',
      tone: 'cat-sky',
      slaHours: 12,
      description: 'CSV/PDF export mismatches, timezone offsets, scheduled digest failures, custom field alignment, and SLA discrepancies.',
      examples: ['CSV alignment', 'Timezone offset', 'SLA digests'],
      eligibility: [
        'Workspace analysts, operations leads, or executives with reporting permissions.',
        'Attach exported sample snippet or note the report name and selected date range.',
        'Discrepancy claims should specify the expected vs. displayed metric values.'
      ],
      authorities: {
        primary: 'Analytics & Operations Reporting Team (Lead: Ananya Menon)',
        escalation: 'Director of Operations Intelligence',
        contact: 'reporting@resolvea.io · Business Hours Queue',
        reviewWindow: 'First response within 2h · Resolution SLA 12h'
      },
      procedures: [
        'Submit report title, date filters, workspace timezone, and toggled custom fields.',
        'Analyst compares raw event records against export schema and header mapping.',
        'Normalize timezone offsets, patch missing column definitions, and re-run export.',
        'Deliver validated CSV/PDF snapshot and confirm stakeholder sign-off.'
      ]
    },
    {
      name: 'Onboarding',
      icon: 'users',
      tone: 'cat-navy',
      slaHours: 24,
      description: 'New workspace provisioning, regional team rollouts, role template setup, custom SLA rules, and admin walkthroughs.',
      examples: ['Sandbox setup', 'VIP SLA rules', 'Team training'],
      eligibility: [
        'Newly subscribed organizations or existing teams launching a new department/region.',
        'Must provide target go-live date, user count, and designated workspace admins.',
        'Custom VIP escalation matrices require approved contact lists prior to activation.'
      ],
      authorities: {
        primary: 'Client Success & Enablement Team (Lead: Nina Patel)',
        escalation: 'VP of Customer Success',
        contact: 'onboarding@resolvea.io · Guided Launch Desk',
        reviewWindow: 'First response within 4h · Resolution SLA 24h'
      },
      procedures: [
        'Submit rollout scope, team roster, preferred timezone, and SLA policy goals.',
        'Success Partner provisions sandbox/production environment and configures roles.',
        'Conduct live admin walkthrough covering intake, Kanban triage, and playbooks.',
        'Complete readiness sign-off and transition account into steady-state monitoring.'
      ]
    },
    {
      name: 'Service Quality',
      icon: 'messageSquare',
      tone: 'cat-azure',
      slaHours: 6,
      description: 'Response delays, escalation handoff reviews, communication gaps, SLA breach appeals, and satisfaction follow-ups.',
      examples: ['Escalation review', 'SLA appeals', 'CSAT feedback'],
      eligibility: [
        'Any customer or internal stakeholder dissatisfied with handling or response speed.',
        'Reference the original case ID (RSV-XXXX) and brief timeline of concern.',
        'SLA credit or appeal reviews must be raised within 30 days of case closure.'
      ],
      authorities: {
        primary: 'Service Quality & Escalations Office (Lead: Ananya Menon)',
        escalation: 'Chief Operating Officer (COO) Ombudsperson Desk',
        contact: 'quality@resolvea.io · Executive Review Line',
        reviewWindow: 'First response within 1h · Resolution SLA 6h'
      },
      procedures: [
        'Log the prior case reference, specific communication or SLA gap, and expected outcome.',
        'Escalations Lead conducts an impartial audit of timestamps, handoffs, and tone.',
        'Meet with requester if needed and issue corrective coaching or SLA remediation.',
        'Record preventive action items and request updated satisfaction confirmation.'
      ]
    },
    {
      name: 'Infrastructure',
      icon: 'globe',
      tone: 'cat-teal',
      slaHours: 2,
      description: 'Regional availability incidents, DNS routing alerts, SSL certificate renewals, and planned maintenance coordination.',
      examples: ['Regional uptime', 'DNS routing', 'SSL alerts'],
      eligibility: [
        'Enterprise admins, network teams, or automated uptime monitoring escalations.',
        'Include affected domain/region, DNS trace or status probe output if available.',
        'Emergency outage reports bypass standard intake queues for immediate paging.'
      ],
      authorities: {
        primary: 'Cloud Infrastructure & Network Ops (Lead: Lucas Weber)',
        escalation: 'VP of Infrastructure & Global Operations',
        contact: 'infra@resolvea.io · 24/7 NOC Hotline',
        reviewWindow: 'First response within 10 min · Resolution SLA 2h'
      },
      procedures: [
        'Open incident with impacted region, domain hostname, and monitoring probe timestamp.',
        'NOC verifies DNS propagation, load-balancer health, and TLS certificate validity.',
        'Execute automated regional failover or certificate renewal across edge nodes.',
        'Publish all-clear status note and attach formal post-mortem uptime metrics.'
      ]
    }
  ];

  const DOCUMENTS_BY_CATEGORY = {
    'Security & Access': [
      { id: 'sec-1', title: 'Tenant ID & Affected User List', description: 'Workspace identifier along with emails of users experiencing SSO or access errors.', format: 'TXT / CSV', maxSize: '5 MB', required: true },
      { id: 'sec-2', title: 'Error Banner Screenshot', description: 'Clear capture showing the authentication error message and timestamp (UTC).', format: 'PNG / JPG', maxSize: '10 MB', required: true },
      { id: 'sec-3', title: 'IdP Metadata / Certificate XML', description: 'Updated SAML signing metadata file or SHA-256 thumbprint from your Identity Provider.', format: 'XML / PEM', maxSize: '5 MB', required: true },
      { id: 'sec-4', title: 'Manager / Security Owner Approval', description: 'Written confirmation if requesting elevated role grants or MFA bypass resets.', format: 'PDF / Email', maxSize: '5 MB', required: false }
    ],
    'API & Integrations': [
      { id: 'api-1', title: 'Webhook Delivery / Event UUID', description: 'Unique event identifier(s) linked to the failed or duplicated webhook retries.', format: 'TXT / JSON', maxSize: '5 MB', required: true },
      { id: 'api-2', title: 'Sanitized Request & Response Logs', description: 'HTTP status codes, timestamps, and headers (with API secrets/tokens redacted).', format: 'LOG / JSON', maxSize: '10 MB', required: true },
      { id: 'api-3', title: 'Endpoint & Retry Configuration', description: 'Target callback URL, timeout threshold, and idempotency key policy details.', format: 'TXT / MD', maxSize: '2 MB', required: true },
      { id: 'api-4', title: 'Minimal Reproduction Script', description: 'Optional cURL command or sample payload demonstrating the sync discrepancy.', format: 'TXT / SH', maxSize: '2 MB', required: false }
    ],
    'Billing & Accounts': [
      { id: 'bil-1', title: 'Invoice Number / PDF Copy', description: 'Original invoice document or reference ID covering the disputed billing cycle.', format: 'PDF', maxSize: '10 MB', required: true },
      { id: 'bil-2', title: 'Purchase Order (PO) Reference', description: 'Approved PO number matching your organization’s finance authorization.', format: 'PDF / TXT', maxSize: '5 MB', required: true },
      { id: 'bil-3', title: 'Seat Count & Upgrade Effective Date', description: 'Written summary confirming contracted tier, seat delta, and effective change date.', format: 'CSV / PDF', maxSize: '5 MB', required: true },
      { id: 'bil-4', title: 'Tax Exemption / Billing Entity Notice', description: 'Updated VAT/GST certificate or legal entity name change documentation.', format: 'PDF / PNG', maxSize: '5 MB', required: false }
    ],
    'Performance': [
      { id: 'prf-1', title: 'Incident Time Window & Region', description: 'Start/end timestamps (UTC) and affected tenant region where latency occurred.', format: 'TXT / CSV', maxSize: '2 MB', required: true },
      { id: 'prf-2', title: 'Latency / Error Rate Capture', description: 'Screenshot or chart showing response delays, timeouts, or missed SLA alerts.', format: 'PNG / PDF', maxSize: '10 MB', required: true },
      { id: 'prf-3', title: 'Affected Workflow Steps', description: 'Brief list of exact screens, queues, or API routes experiencing slowness.', format: 'TXT / MD', maxSize: '2 MB', required: true },
      { id: 'prf-4', title: 'Browser HAR / Network Trace', description: 'Optional sanitized HAR trace to help isolate frontend vs. backend bottlenecks.', format: 'HAR / JSON', maxSize: '15 MB', required: false }
    ],
    'Reporting': [
      { id: 'rep-1', title: 'Exported CSV / PDF Sample', description: 'Snippet of the generated report highlighting misaligned columns or offsets.', format: 'CSV / PDF', maxSize: '10 MB', required: true },
      { id: 'rep-2', title: 'Applied Filters & Timezone Note', description: 'Date range, toggled custom fields, and expected workspace timezone.', format: 'TXT / PNG', maxSize: '5 MB', required: true },
      { id: 'rep-3', title: 'Expected vs. Displayed Metric Sheet', description: 'Side-by-side comparison of incorrect figures vs. source records.', format: 'XLSX / CSV', maxSize: '5 MB', required: true },
      { id: 'rep-4', title: 'Scheduled Digest Recipient List', description: 'Optional list of recipients missing scheduled executive snapshots.', format: 'TXT / CSV', maxSize: '2 MB', required: false }
    ],
    'Onboarding': [
      { id: 'onb-1', title: 'Workspace Roster & Role Sheet', description: 'List of team members, email addresses, and assigned operational roles.', format: 'CSV / XLSX', maxSize: '5 MB', required: true },
      { id: 'onb-2', title: 'Target Go-Live Timeline', description: 'Preferred kickoff date, sandbox testing window, and rollout milestones.', format: 'PDF / TXT', maxSize: '5 MB', required: true },
      { id: 'onb-3', title: 'SLA Escalation Contact Matrix', description: 'Primary and backup owners for urgent and high-priority escalation tiers.', format: 'PDF / CSV', maxSize: '5 MB', required: true },
      { id: 'onb-4', title: 'Custom Branding Assets', description: 'Optional logo SVG/PNG and preferred navy/light-blue theme preset.', format: 'SVG / PNG', maxSize: '5 MB', required: false }
    ],
    'Service Quality': [
      { id: 'qty-1', title: 'Original Case Reference (RSV-XXXX)', description: 'Prior grievance ticket ID associated with the delay or service concern.', format: 'TXT', maxSize: '1 MB', required: true },
      { id: 'qty-2', title: 'Timeline of Concern', description: 'Key dates, missed commitments, or communication gaps observed.', format: 'TXT / PDF', maxSize: '5 MB', required: true },
      { id: 'qty-3', title: 'Supporting Correspondence', description: 'Relevant email threads or chat excerpts documenting the handoff issue.', format: 'PDF / PNG', maxSize: '10 MB', required: true },
      { id: 'qty-4', title: 'Requested Remediation / Outcome', description: 'Optional note specifying desired SLA credit, follow-up call, or corrective step.', format: 'TXT', maxSize: '2 MB', required: false }
    ],
    'Infrastructure': [
      { id: 'inf-1', title: 'Impacted Domain & Region', description: 'Exact hostname, edge region, or tenant endpoint affected by the outage/alert.', format: 'TXT', maxSize: '2 MB', required: true },
      { id: 'inf-2', title: 'DNS / Uptime Probe Output', description: 'Traceroute, status check log, or SSL expiration alert output.', format: 'LOG / TXT', maxSize: '5 MB', required: true },
      { id: 'inf-3', title: 'On-Call Technical Contact', description: 'Direct contact details for real-time coordination during cutover or recovery.', format: 'TXT', maxSize: '1 MB', required: true },
      { id: 'inf-4', title: 'Maintenance Window Preferences', description: 'Optional approved downtime slot for planned failover or certificate swaps.', format: 'TXT / PDF', maxSize: '2 MB', required: false }
    ]
  };

  function getMember(id) {
    return TEAM.find((m) => m.id === id) || TEAM[0];
  }

  return {
    TEAM,
    CATEGORIES,
    DOCUMENTS_BY_CATEGORY,
    load,
    save,
    defaultState,
    getMember,
    getTrendSeries
  };
})();
