/* ==========================================================================
   RESOLVEA — Interactive Application Controller & State Manager
   ========================================================================== */
(function () {
  const ROUTE_TITLES = {
    dashboard: 'Dashboard',
    cases: 'Cases',
    categories: 'Categories',
    eligibility: 'Eligibility Check',
    documents: 'Documents',
    submit: 'Submit Complaint',
    analytics: 'Analytics',
    team: 'Team',
    knowledge: 'Knowledge Base',
    settings: 'Settings',
    home: 'Brand Home',
    register: 'Register',
    login: 'Sign In',
    forgot: 'Forgot Password'
  };

  const PUBLIC_ROUTES = new Set(['home', 'login', 'register', 'forgot']);

  let state = window.RSVData.load();
  let ui = {
    route: 'home',
    landingTab: 'queue',
    registeredAccount: null,
    authNotice: null,
    forgotStep: 'request',
    forgotEmail: '',
    forgotDemoCode: null,
    dashRange: '7d',
    activityFilter: 'all',
    analyticsRange: '7d',
    caseView: 'table',
    caseQuery: '',
    caseStatus: 'all',
    casePriority: 'all',
    caseCategory: 'all',
    caseAssignee: 'all',
    catQuery: '',
    catSort: 'all',
    catLayout: 'guide',
    eligStep: 1,
    docCategory: 'Security & Access',
    docFilter: 'all',
    submitMode: 'edit',
    complaintDraft: null,
    complaintAttachments: [],
    lastSubmittedComplaint: null,
    eligAnswers: {
      category: 'Security & Access',
      role: 'admin',
      timeframe: '24h',
      evidence: ['refs'],
      impact: 'moderate'
    },
    kbQuery: '',
    kbCategory: 'All',
    activeCaseId: null,
    lastDeleted: null
  };

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const icon = (n, sz) => window.RSVIcons.get(n, sz);

  /* Elements */
  const appShell = document.getElementById('appShell');
  const landingShell = document.getElementById('landingShell');
  const mainContent = document.getElementById('mainContent');
  const pageTitle = document.getElementById('pageTitle');
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const caseDrawer = document.getElementById('caseDrawer');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalDialog = document.getElementById('modalDialog');
  const commandBackdrop = document.getElementById('commandBackdrop');
  const commandInput = document.getElementById('commandInput');
  const commandResults = document.getElementById('commandResults');
  const notifBtn = document.getElementById('notifBtn');
  const notifPopover = document.getElementById('notifPopover');
  const notifList = document.getElementById('notifList');
  const notifDot = document.getElementById('notifDot');

  function persist() {
    window.RSVData.save(state);
    updateShellBadges();
  }

  function applyTheme(theme) {
    document.body.dataset.theme = theme || 'classic';
  }

  function updateShellBadges() {
    const openCount = state.cases.filter((c) => c.status !== 'resolved').length;
    const openBadge = document.getElementById('navOpenBadge');
    if (openBadge) openBadge.textContent = String(openCount);

    const slaVal = window.RSVViews.getSlaRate(state.cases);
    const slaEl = document.getElementById('sidebarSlaValue');
    const slaFill = document.getElementById('sidebarSlaFill');
    if (slaEl) slaEl.textContent = `${slaVal}%`;
    if (slaFill) slaFill.style.width = `${slaVal}%`;

    const unread = state.notifications.filter((n) => n.unread).length;
    if (notifDot) {
      notifDot.textContent = String(unread);
      notifDot.classList.toggle('empty', unread === 0);
    }
    renderNotifications();
  }

  function renderNotifications() {
    if (!notifList) return;
    notifList.innerHTML = state.notifications.map((n) => `
      <div class="notif-item ${n.unread ? 'unread' : ''}" data-notif-id="${esc(n.id)}" data-notif-case="${esc(n.caseId || '')}">
        <span class="notif-dot"></span>
        <div>
          <div class="notif-title">${esc(n.title)}</div>
          <div class="notif-body">${esc(n.body)}</div>
          <div class="notif-time">${esc(n.time)}</div>
        </div>
      </div>
    `).join('');
  }

  function showToast(message, actionLabel, onAction) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="color:var(--sky-300);display:inline-flex">${icon('checkCircle', 16)}</span><span>${esc(message)}</span>`;
    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        el.remove();
      });
      el.appendChild(btn);
    }
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  /* Routing */
  function parseHash() {
    const raw = window.location.hash.replace(/^#/, '').trim();
    return ROUTE_TITLES[raw] ? raw : 'home';
  }

  function navigate(route) {
    if (window.location.hash !== `#${route}`) {
      window.location.hash = `#${route}`;
    } else {
      renderRoute(route);
    }
    closeMobileSidebar();
  }

  function renderRoute(route) {
    // Route guard for protected workspace views
    if (!PUBLIC_ROUTES.has(route) && !window.RSVAuth.isAuthenticated()) {
      ui.authNotice = 'Please sign in to access the RESOLVEA workspace.';
      if (window.location.hash !== '#login') {
        window.location.hash = '#login';
        return;
      }
      route = 'login';
    }

    ui.route = route;
    applyTheme(state.settings.theme);

    if (route === 'home') {
      appShell.hidden = true;
      landingShell.hidden = false;
      landingShell.innerHTML = window.RSVViews.home(state, ui);
      bindLandingControls();
      return;
    }

    if (route === 'register') {
      appShell.hidden = true;
      landingShell.hidden = false;
      landingShell.innerHTML = window.RSVViews.register(state, ui);
      bindRegisterControls();
      return;
    }

    if (route === 'login') {
      appShell.hidden = true;
      landingShell.hidden = false;
      landingShell.innerHTML = window.RSVViews.login(state, ui);
      ui.authNotice = null;
      bindLoginControls();
      return;
    }

    if (route === 'forgot') {
      appShell.hidden = true;
      landingShell.hidden = false;
      landingShell.innerHTML = window.RSVViews.forgot(state, ui);
      bindForgotControls();
      return;
    }

    landingShell.hidden = true;
    appShell.hidden = false;
    pageTitle.textContent = ROUTE_TITLES[route] || 'Dashboard';

    document.querySelectorAll('[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === route);
    });

    const viewFn = window.RSVViews[route] || window.RSVViews.dashboard;
    mainContent.innerHTML = viewFn(state, ui);
    mainContent.querySelectorAll('[data-chart-box]').forEach((box) => {
      window.RSVCharts.bindTooltips(box);
    });

    bindViewInputs();
    updateShellBadges();
  }

  function bindViewInputs() {
    const caseSearch = document.getElementById('caseSearchInput');
    if (caseSearch) {
      caseSearch.addEventListener('input', (e) => {
        ui.caseQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderRoute('cases');
        const next = document.getElementById('caseSearchInput');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    const kbSearch = document.getElementById('kbSearchInput');
    if (kbSearch) {
      kbSearch.addEventListener('input', (e) => {
        ui.kbQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderRoute('knowledge');
        const next = document.getElementById('kbSearchInput');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    const catSearch = document.getElementById('catSearchInput');
    if (catSearch) {
      catSearch.addEventListener('input', (e) => {
        ui.catQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderRoute('categories');
        const next = document.getElementById('catSearchInput');
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      });
    }

    const fStatus = document.getElementById('filterStatus');
    if (fStatus) fStatus.addEventListener('change', (e) => { ui.caseStatus = e.target.value; renderRoute('cases'); });
    const fPrio = document.getElementById('filterPriority');
    if (fPrio) fPrio.addEventListener('change', (e) => { ui.casePriority = e.target.value; renderRoute('cases'); });
    const fCat = document.getElementById('filterCategory');
    if (fCat) fCat.addEventListener('change', (e) => { ui.caseCategory = e.target.value; renderRoute('cases'); });
    const fAssignee = document.getElementById('filterAssignee');
    if (fAssignee) fAssignee.addEventListener('change', (e) => { ui.caseAssignee = e.target.value; renderRoute('cases'); });

    const customDocForm = document.getElementById('customDocForm');
    if (customDocForm) {
      customDocForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('customDocInput');
        const reqSel = document.getElementById('customDocReq');
        const title = inp ? inp.value.trim() : '';
        if (!title) return;
        const cat = customDocForm.dataset.docCat || ui.docCategory;
        if (!state.customDocs) state.customDocs = {};
        if (!Array.isArray(state.customDocs[cat])) state.customDocs[cat] = [];
        state.customDocs[cat].push({
          id: `cdoc-${Date.now()}`,
          title,
          description: 'Custom checklist item added for your submission.',
          format: 'Custom',
          maxSize: 'Any',
          required: reqSel ? reqSel.value === 'required' : false,
          custom: true
        });
        persist();
        renderRoute('documents');
        showToast('Custom document added');
      });
    }

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        state.settings.workspaceName = document.getElementById('setWsName').value.trim() || state.settings.workspaceName;
        state.settings.supportEmail = document.getElementById('setEmail').value.trim() || state.settings.supportEmail;
        state.settings.timezone = document.getElementById('setTz').value;
        state.settings.slaUrgent = Number(document.getElementById('setSlaUrgent').value) || 2;
        state.settings.slaHigh = Number(document.getElementById('setSlaHigh').value) || 6;
        persist();
        showToast('Workspace preferences saved');
      });
    }

    bindComplaintForm();
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function readComplaintFormFields() {
    const methodEl = document.querySelector('input[name="cpContactMethod"]:checked');
    const prioEl = document.querySelector('input[name="cpPriority"]:checked');
    return {
      complainantName: document.getElementById('cpName')?.value || '',
      organization: document.getElementById('cpOrg')?.value || '',
      contactEmail: document.getElementById('cpEmail')?.value || '',
      contactPhone: document.getElementById('cpPhone')?.value || '',
      contactMethod: methodEl ? methodEl.value : 'email',
      title: document.getElementById('cpTitle')?.value || '',
      category: document.getElementById('cpCategory')?.value || window.RSVData.CATEGORIES[0].name,
      assigneeId: document.getElementById('cpAssignee')?.value || '',
      priority: prioEl ? prioEl.value : 'medium',
      incidentDate: document.getElementById('cpIncidentDate')?.value || '',
      region: document.getElementById('cpRegion')?.value || '',
      referenceId: document.getElementById('cpRefId')?.value || '',
      description: document.getElementById('cpDesc')?.value || '',
      desiredOutcome: document.getElementById('cpOutcome')?.value || '',
      supportingLinks: document.getElementById('cpLinks')?.value || '',
      additionalContacts: document.getElementById('cpWitness')?.value || '',
      confirmed: Boolean(document.getElementById('cpConfirm')?.checked)
    };
  }

  function bindComplaintForm() {
    const anotherBtn = document.getElementById('subNewAnotherBtn');
    if (anotherBtn) {
      anotherBtn.addEventListener('click', () => {
        ui.lastSubmittedComplaint = null;
        ui.submitMode = 'edit';
        ui.complaintDraft = state.complaintDraft || null;
        ui.complaintAttachments = [];
        renderRoute('submit');
      });
      return;
    }

    /* Step 2: Review & Verify Screen Handlers */
    if (ui.submitMode === 'review') {
      const goBack = (focusId) => {
        ui.submitMode = 'edit';
        renderRoute('submit');
        if (focusId) {
          setTimeout(() => {
            const el = document.getElementById(focusId);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              if (typeof el.focus === 'function') el.focus();
            }
          }, 40);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };

      document.getElementById('rvBackBtn')?.addEventListener('click', () => goBack());
      document.getElementById('rvBackTopBtn')?.addEventListener('click', () => goBack());
      document.querySelectorAll('[data-rv-edit]').forEach((btn) => {
        btn.addEventListener('click', () => goBack(btn.dataset.rvEdit));
      });

      document.getElementById('rvConfirmSubmitBtn')?.addEventListener('click', () => {
        const finalCheck = document.getElementById('rvFinalConfirm');
        const errBox = document.getElementById('errRvConfirm');
        if (finalCheck && !finalCheck.checked) {
          if (errBox) errBox.textContent = 'Please confirm that you have verified all details before submitting.';
          showToast('Please check the verification confirmation box');
          return;
        }
        if (errBox) errBox.textContent = '';

        const data = ui.complaintDraft;
        if (!data) { goBack(); return; }

        const catMeta = window.RSVData.CATEGORIES.find((c) => c.name === data.category) || window.RSVData.CATEGORIES[0];
        const assigneeId = data.assigneeId || (
          window.RSVData.TEAM.slice().sort((a, b) => a.capacity - b.capacity)[0].id
        );
        const id = `RSV-${state.nextCaseNum++}`;
        const newCase = {
          id,
          title: data.title.trim(),
          requester: data.organization.trim(),
          complainantName: data.complainantName.trim(),
          contactEmail: data.contactEmail.trim(),
          contactPhone: data.contactPhone.trim(),
          contactMethod: data.contactMethod,
          category: data.category,
          priority: data.priority,
          status: 'open',
          assigneeId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          slaDue: `${catMeta.slaHours}h 00m`,
          incidentDate: data.incidentDate ? data.incidentDate.replace('T', ' ') : '',
          region: data.region.trim(),
          referenceId: data.referenceId.trim(),
          description: data.description.trim(),
          desiredOutcome: data.desiredOutcome.trim(),
          supportingLinks: data.supportingLinks.split('\n').map((s) => s.trim()).filter(Boolean),
          additionalContacts: data.additionalContacts.trim(),
          attachments: [...(ui.complaintAttachments || [])],
          comments: []
        };

        state.cases.unshift(newCase);
        state.activity.unshift({
          icon: 'fileText',
          text: `<strong>${esc(newCase.complainantName)}</strong> verified &amp; submitted complaint <strong>${id}</strong> (${esc(newCase.category)})`,
          time: 'Just now'
        });
        state.notifications.unshift({
          id: `n-${Date.now()}`,
          title: `New Complaint — ${id}`,
          body: newCase.title,
          time: 'Just now',
          unread: true,
          caseId: id
        });

        delete state.complaintDraft;
        ui.complaintDraft = null;
        ui.complaintAttachments = [];
        ui.submitMode = 'edit';
        ui.lastSubmittedComplaint = newCase;
        persist();
        renderRoute('submit');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(`Complaint ${id} verified & submitted`);
      });
      return;
    }

    const form = document.getElementById('complaintForm');
    if (!form) return;

    // Load saved draft if none in memory
    if (!ui.complaintDraft && state.complaintDraft) {
      ui.complaintDraft = state.complaintDraft;
    }

    const catSel = document.getElementById('cpCategory');
    if (catSel) {
      catSel.addEventListener('change', () => {
        ui.complaintDraft = readComplaintFormFields();
        renderRoute('submit');
      });
    }

    // Visual state for radio pills & priority cards
    form.querySelectorAll('input[name="cpContactMethod"]').forEach((r) => {
      r.addEventListener('change', () => {
        form.querySelectorAll('.sub-radio-pill').forEach((lbl) => lbl.classList.remove('active'));
        r.closest('.sub-radio-pill')?.classList.add('active');
      });
    });

    form.querySelectorAll('input[name="cpPriority"]').forEach((r) => {
      r.addEventListener('change', () => {
        form.querySelectorAll('.sub-prio-card').forEach((lbl) => lbl.classList.remove('active'));
        r.closest('.sub-prio-card')?.classList.add('active');
      });
    });

    const descEl = document.getElementById('cpDesc');
    const counterEl = document.getElementById('cpDescCounter');
    if (descEl && counterEl) {
      descEl.addEventListener('input', () => {
        counterEl.textContent = `${descEl.value.length} / 2000`;
      });
    }

    // File Drag & Drop / Browse
    const dropzone = document.getElementById('cpDropzone');
    const fileInput = document.getElementById('cpFileInput');
    const errFiles = document.getElementById('errCpFiles');

    async function addFiles(fileList) {
      if (errFiles) errFiles.textContent = '';
      const statusBox = document.getElementById('cpUploadStatus');
      const cur = Array.isArray(ui.complaintAttachments) ? [...ui.complaintAttachments] : [];
      const errors = [];
      const files = Array.from(fileList || []);
      if (!files.length) return;

      if (statusBox) {
        statusBox.hidden = false;
        statusBox.textContent = `Scanning & encrypting ${files.length} file${files.length === 1 ? '' : 's'} with AES-256-GCM…`;
      }

      const uploader = (state.currentUser && state.currentUser.name) || 'Current User';
      for (const f of files) {
        try {
          const res = await window.RSVUploads.secureUpload(f, cur.length, uploader);
          if (!res.ok) {
            errors.push(res.error);
            continue;
          }
          if (cur.some((x) => x.sha256 && x.sha256 === res.meta.sha256)) {
            await window.RSVUploads.removeEncryptedRecord(res.meta.storageKey);
            errors.push(`"${res.meta.name}" is already attached (duplicate SHA-256).`);
            continue;
          }
          cur.push(res.meta);
        } catch (err) {
          errors.push(err.message || `Failed to encrypt "${f.name}".`);
        }
      }

      ui.complaintDraft = readComplaintFormFields();
      ui.complaintAttachments = cur;
      renderRoute('submit');
      if (errors.length) {
        const nextErr = document.getElementById('errCpFiles');
        if (nextErr) nextErr.textContent = errors.join(' ');
        showToast(errors[0]);
      } else {
        showToast(`Encrypted & verified ${files.length} document${files.length === 1 ? '' : 's'}`);
      }
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener('change', (e) => {
        addFiles(e.target.files);
        e.target.value = '';
      });
      ['dragenter', 'dragover'].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.remove('dragover');
        });
      });
      dropzone.addEventListener('drop', (e) => {
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      });
    }

    form.querySelectorAll('[data-cp-remove-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.cpRemoveFile);
        const removed = ui.complaintAttachments[idx];
        if (removed && removed.storageKey) {
          await window.RSVUploads.removeEncryptedRecord(removed.storageKey);
        }
        ui.complaintDraft = readComplaintFormFields();
        ui.complaintAttachments.splice(idx, 1);
        renderRoute('submit');
        showToast('Encrypted document removed from vault');
      });
    });

    // Save Draft
    document.getElementById('cpSaveDraftBtn')?.addEventListener('click', () => {
      const data = readComplaintFormFields();
      ui.complaintDraft = data;
      state.complaintDraft = data;
      persist();
      showToast('Complaint draft saved locally');
    });

    // Clear Form
    document.getElementById('cpClearBtn')?.addEventListener('click', async () => {
      for (const f of (ui.complaintAttachments || [])) {
        if (f && f.storageKey) await window.RSVUploads.removeEncryptedRecord(f.storageKey);
      }
      ui.complaintDraft = null;
      ui.complaintAttachments = [];
      delete state.complaintDraft;
      persist();
      renderRoute('submit');
      showToast('Complaint form cleared');
    });

    // Submit Validation & Case Creation
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = readComplaintFormFields();
      let valid = true;

      function setErr(inputId, errId, msg) {
        const el = document.getElementById(inputId);
        const err = document.getElementById(errId);
        if (err) err.textContent = msg || '';
        if (el && el.type !== 'checkbox') el.classList.toggle('invalid', Boolean(msg));
        if (msg) valid = false;
      }

      setErr('cpName', 'errCpName', data.complainantName.trim().length < 2 ? 'Please enter your full name.' : '');
      setErr('cpOrg', 'errCpOrg', data.organization.trim().length < 2 ? 'Please enter your organization or department.' : '');
      setErr('cpEmail', 'errCpEmail', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.contactEmail.trim()) ? 'Please enter a valid email address.' : '');
      if (data.contactPhone.trim()) {
        const digits = data.contactPhone.replace(/\D/g, '');
        setErr('cpPhone', 'errCpPhone', (digits.length < 7 || digits.length > 15) ? 'Enter a valid phone number (7–15 digits).' : '');
      } else setErr('cpPhone', 'errCpPhone', '');

      setErr('cpTitle', 'errCpTitle', data.title.trim().length < 5 ? 'Please provide a descriptive title (at least 5 characters).' : '');
      setErr('cpDesc', 'errCpDesc', data.description.trim().length < 20 ? 'Please describe the complaint in at least 20 characters.' : '');
      setErr('cpConfirm', 'errCpConfirm', !data.confirmed ? 'Please confirm accuracy and secret redaction before submitting.' : '');

      if (!valid) {
        showToast('Please review the highlighted fields');
        return;
      }

      // Save validated fields and open the Review & Verify step before final submission
      ui.complaintDraft = data;
      state.complaintDraft = data;
      ui.submitMode = 'review';
      persist();
      renderRoute('submit');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Please verify your grievance details before submitting');
    });
  }

  /* Case Slide-Over Drawer */
  function openCaseDrawer(caseId) {
    const c = state.cases.find((item) => item.id === caseId);
    if (!c) return;
    ui.activeCaseId = c.id;
    const m = window.RSVData.getMember(c.assigneeId);

    caseDrawer.innerHTML = `
      <div class="drawer-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <span class="case-id" style="font-size:13.5px">${esc(c.id)}</span>
            ${window.RSVViews.prioBadge(c.priority)}
            ${window.RSVViews.statusBadge(c.status)}
          </div>
          <h2 style="font-size:18px;line-height:1.3">${esc(c.title)}</h2>
          <p style="font-size:12.5px;color:var(--slate-500);margin-top:4px">${esc(c.requester)} · ${esc(c.category)}</p>
        </div>
        <button class="icon-btn" data-close-drawer aria-label="Close case details">${icon('x', 19)}</button>
      </div>

      <div class="drawer-body">
        <div class="drawer-meta-grid">
          <div class="form-field">
            <label class="form-label" for="drStatus">Status</label>
            <select id="drStatus" class="select">
              <option value="open" ${c.status === 'open' ? 'selected' : ''}>Open</option>
              <option value="in-progress" ${c.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="pending" ${c.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="resolved" ${c.status === 'resolved' ? 'selected' : ''}>Resolved</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="drPriority">Priority</label>
            <select id="drPriority" class="select">
              <option value="urgent" ${c.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
              <option value="high" ${c.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="medium" ${c.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="low" ${c.priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="drAssignee">Assignee</label>
            <select id="drAssignee" class="select">
              ${window.RSVData.TEAM.map((tm) => `<option value="${tm.id}" ${c.assigneeId === tm.id ? 'selected' : ''}>${esc(tm.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label">SLA Target</label>
            <div style="padding:9px 12px;border-radius:9px;background:var(--white);border:1px solid var(--ice-200);font-weight:700;color:${c.status === 'resolved' ? '#0f766e' : 'var(--navy-900)'}">${esc(c.slaDue)}</div>
          </div>
        </div>

        <div>
          <h3 style="font-size:13.5px;margin-bottom:6px">Case Description</h3>
          <p style="font-size:13.5px;color:var(--slate-600);line-height:1.6">${esc(c.description)}</p>
        </div>

        ${(c.desiredOutcome || c.contactEmail || c.incidentDate || c.region || c.referenceId || (c.attachments && c.attachments.length) || (c.supportingLinks && c.supportingLinks.length)) ? `
          <div class="drawer-sup-box">
            <h3 style="font-size:12.5px;text-transform:uppercase;letter-spacing:0.05em;color:var(--sky-700);margin-bottom:2px">Supporting Details</h3>
            ${c.complainantName ? `<div><strong>Complainant:</strong> ${esc(c.complainantName)}${c.contactEmail ? ` (${esc(c.contactEmail)})` : ''}</div>` : (c.contactEmail ? `<div><strong>Contact:</strong> ${esc(c.contactEmail)}</div>` : '')}
            ${c.contactPhone ? `<div><strong>Phone:</strong> ${esc(c.contactPhone)} · Prefers ${esc(c.contactMethod || 'email')}</div>` : ''}
            ${c.incidentDate ? `<div><strong>Incident Time:</strong> ${esc(c.incidentDate)}</div>` : ''}
            ${c.region ? `<div><strong>System / Region:</strong> ${esc(c.region)}</div>` : ''}
            ${c.referenceId ? `<div><strong>Reference ID:</strong> ${esc(c.referenceId)}</div>` : ''}
            ${c.desiredOutcome ? `<div><strong>Desired Outcome:</strong> ${esc(c.desiredOutcome)}</div>` : ''}
            ${c.additionalContacts ? `<div><strong>Additional Contacts:</strong> ${esc(c.additionalContacts)}</div>` : ''}
            ${c.supportingLinks && c.supportingLinks.length ? `<div><strong>Links:</strong> ${c.supportingLinks.map((lnk) => `<span class="tag" style="margin:2px 4px 0 0">${esc(lnk)}</span>`).join('')}</div>` : ''}
          </div>
        ` : ''}

        <!-- Secure Supporting Document Vault -->
        <div class="drawer-vault-box">
          <div class="drawer-vault-head">
            <div>
              <h3 style="font-size:13px;display:flex;align-items:center;gap:6px;color:var(--navy-900)">${icon('lock', 14)} Secure Supporting Documents (${(c.attachments || []).length}/5)</h3>
              <small style="font-size:11px;color:var(--slate-500)">AES-256-GCM encrypted · SHA-256 integrity verified</small>
            </div>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">
              <span class="btn-icon">${icon('upload', 14)}</span>
              <span>Upload</span>
              <input id="drawerFileInput" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.xml,.log,.zip,.xlsx,.doc,.docx" hidden />
            </label>
          </div>
          <div id="drawerUploadErr" class="field-error" role="alert"></div>
          ${(c.attachments && c.attachments.length) ? c.attachments.map((f, idx) => `
            <div class="drawer-doc-row">
              <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1">
                <span class="sub-file-ic" style="width:28px;height:28px">${icon(f.encrypted ? 'lock' : 'paperclip', 13)}</span>
                <div style="min-width:0">
                  <strong style="display:block;font-size:12.5px;color:var(--navy-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(f.name)}</strong>
                  <small style="display:block;font-size:11px;color:var(--slate-500)">${esc(f.sizeLabel)}${f.shortHash ? ` · ${esc(f.shortHash)}` : ''}</small>
                </div>
              </div>
              <div class="drawer-doc-actions">
                ${f.encrypted ? `<button type="button" class="icon-btn" data-dr-verify-doc="${idx}" title="Verify SHA-256 integrity" aria-label="Verify integrity">${icon('shieldCheck', 15)}</button>` : ''}
                ${f.encrypted ? `<button type="button" class="icon-btn" data-dr-dl-doc="${idx}" title="Download decrypted copy" aria-label="Download document">${icon('download', 15)}</button>` : ''}
                <button type="button" class="icon-btn doc-del-btn" data-dr-del-doc="${idx}" title="Delete securely" aria-label="Delete document">${icon('trash', 14)}</button>
              </div>
            </div>
          `).join('') : `<p style="font-size:12.5px;color:var(--slate-400);margin:2px 0">No supporting documents attached yet. Click <strong>Upload</strong> to add encrypted files.</p>`}
        </div>

        <div>
          <h3 style="font-size:13.5px;margin-bottom:10px">Resolution Thread (${c.comments.length})</h3>
          <div class="comment-list">
            ${c.comments.length ? c.comments.map((cm) => `
              <div class="comment-item">
                <div class="comment-head">
                  <strong style="color:var(--navy-900)">${esc(cm.author)}</strong>
                  <span style="color:var(--slate-400);font-size:11.5px">${esc(cm.time)}</span>
                </div>
                <div class="comment-text">${esc(cm.text)}</div>
              </div>
            `).join('') : `<p style="font-size:13px;color:var(--slate-400)">No comments yet. Add an update below.</p>`}
          </div>

          <form id="drawerCommentForm" style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            <textarea id="drawerCommentInput" class="textarea" placeholder="Add internal note or resolution update for ${esc(m.name)}..." required></textarea>
            <div style="display:flex;justify-content:flex-end">
              <button type="submit" class="btn btn-primary btn-sm">
                <span class="btn-icon">${icon('send', 14)}</span>
                <span>Post Update</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="drawer-footer">
        <button class="btn btn-danger btn-sm" data-delete-case="${esc(c.id)}">
          <span class="btn-icon">${icon('trash', 15)}</span>
          <span>Delete</span>
        </button>
        <div style="display:flex;gap:8px">
          ${c.status !== 'resolved' ? `
            <button class="btn btn-sky btn-sm" data-quick-resolve="${esc(c.id)}">
              <span class="btn-icon">${icon('check', 15)}</span>
              <span>Mark Resolved</span>
            </button>
          ` : `<button class="btn btn-outline btn-sm" data-reopen-case="${esc(c.id)}">Reopen Case</button>`}
        </div>
      </div>
    `;

    drawerBackdrop.hidden = false;
    caseDrawer.hidden = false;

    document.getElementById('drStatus').addEventListener('change', (e) => {
      updateCaseField(c.id, { status: e.target.value, slaDue: e.target.value === 'resolved' ? 'Met' : c.slaDue === 'Met' ? '4h 00m' : c.slaDue });
    });
    document.getElementById('drPriority').addEventListener('change', (e) => updateCaseField(c.id, { priority: e.target.value }));
    document.getElementById('drAssignee').addEventListener('change', (e) => updateCaseField(c.id, { assigneeId: e.target.value }));

    // Secure Drawer Document Upload / Verify / Download / Delete
    const drFileInput = document.getElementById('drawerFileInput');
    if (drFileInput) {
      drFileInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        if (!Array.isArray(c.attachments)) c.attachments = [];
        const uploader = (state.currentUser && state.currentUser.name) || 'Ananya Menon';
        const errors = [];
        for (const f of files) {
          try {
            const res = await window.RSVUploads.secureUpload(f, c.attachments.length, uploader);
            if (!res.ok) { errors.push(res.error); continue; }
            c.attachments.push(res.meta);
          } catch (err) {
            errors.push(err.message || `Failed to upload "${f.name}".`);
          }
        }
        persist();
        openCaseDrawer(c.id);
        if (errors.length) {
          const errBox = document.getElementById('drawerUploadErr');
          if (errBox) errBox.textContent = errors.join(' ');
          showToast(errors[0]);
        } else {
          state.activity.unshift({ icon: 'lock', text: `Encrypted ${files.length} document${files.length === 1 ? '' : 's'} attached to <strong>${esc(c.id)}</strong>`, time: 'Just now' });
          persist();
          showToast(`Uploaded & encrypted ${files.length} document${files.length === 1 ? '' : 's'}`);
        }
      });
    }

    caseDrawer.querySelectorAll('[data-dr-verify-doc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const f = c.attachments[Number(btn.dataset.drVerifyDoc)];
        try {
          const res = await window.RSVUploads.verifyAndDecrypt(f);
          if (!res.ok) showToast(res.error);
          else showToast(`Integrity verified: ${res.name} (SHA-256 match)`);
        } catch (err) {
          showToast(err.message || 'Verification failed');
        }
      });
    });

    caseDrawer.querySelectorAll('[data-dr-dl-doc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const f = c.attachments[Number(btn.dataset.drDlDoc)];
        try {
          const res = await window.RSVUploads.verifyAndDecrypt(f);
          if (!res.ok) { showToast(res.error); return; }
          const blob = new Blob([res.buffer], { type: res.mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = res.name;
          a.rel = 'noopener noreferrer';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast(`Downloaded verified copy: ${res.name}`);
        } catch (err) {
          showToast(err.message || 'Download failed');
        }
      });
    });

    caseDrawer.querySelectorAll('[data-dr-del-doc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.drDelDoc);
        const f = c.attachments[idx];
        if (f && f.storageKey) await window.RSVUploads.removeEncryptedRecord(f.storageKey);
        c.attachments.splice(idx, 1);
        persist();
        openCaseDrawer(c.id);
        showToast('Document deleted securely');
      });
    });

    document.getElementById('drawerCommentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('drawerCommentInput');
      const txt = input.value.trim();
      if (!txt) return;
      c.comments.push({ author: 'Ananya Menon', time: 'Just now', text: txt });
      state.activity.unshift({ icon: 'messageSquare', text: `<strong>Ananya Menon</strong> commented on <strong>${esc(c.id)}</strong>`, time: 'Just now' });
      persist();
      openCaseDrawer(c.id);
      showToast(`Update added to ${c.id}`);
    });
  }

  function updateCaseField(caseId, patch) {
    const c = state.cases.find((item) => item.id === caseId);
    if (!c) return;
    Object.assign(c, patch, { updatedAt: new Date().toISOString() });
    persist();
    renderRoute(ui.route);
    openCaseDrawer(caseId);
    showToast(`Updated ${caseId}`);
  }

  function closeCaseDrawer() {
    drawerBackdrop.hidden = true;
    caseDrawer.hidden = true;
    ui.activeCaseId = null;
  }

  /* Modals */
  function openModal(html) {
    modalDialog.innerHTML = html;
    modalBackdrop.hidden = false;
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    modalDialog.innerHTML = '';
  }

  function openNewCaseModal(defaultCategory, defaultPriority, defaultDesc) {
    const preselect = typeof defaultCategory === 'string' ? defaultCategory : '';
    const prePrio = typeof defaultPriority === 'string' ? defaultPriority : 'medium';
    const preDesc = typeof defaultDesc === 'string' ? defaultDesc : '';
    openModal(`
      <div class="modal-head">
        <h2 id="modalTitle">Create New Case</h2>
        <button class="icon-btn" data-close-modal aria-label="Close modal">${icon('x', 18)}</button>
      </div>
      <form id="newCaseForm">
        <div class="modal-body form-grid">
          <div class="form-field full">
            <label class="form-label" for="ncTitle">Case Title *</label>
            <input id="ncTitle" class="input" type="text" placeholder="e.g., Webhook signature mismatch on EU tenant" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="ncRequester">Requester / Organization *</label>
            <input id="ncRequester" class="input" type="text" placeholder="e.g., Northstar Logistics" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="ncCategory">Category</label>
            <select id="ncCategory" class="select">
              ${window.RSVData.CATEGORIES.map((cat) => `<option value="${esc(cat.name)}" ${preselect === cat.name ? 'selected' : ''}>${esc(cat.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="ncPriority">Priority</label>
            <select id="ncPriority" class="select">
              <option value="urgent" ${prePrio === 'urgent' ? 'selected' : ''}>Urgent</option>
              <option value="high" ${prePrio === 'high' ? 'selected' : ''}>High</option>
              <option value="medium" ${prePrio === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="low" ${prePrio === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="ncAssignee">Assign To</label>
            <select id="ncAssignee" class="select">
              ${window.RSVData.TEAM.map((m) => `<option value="${m.id}">${esc(m.name)} (${esc(m.specialty)})</option>`).join('')}
            </select>
          </div>
          <div class="form-field full">
            <label class="form-label" for="ncDesc">Description</label>
            <textarea id="ncDesc" class="textarea" placeholder="Describe impact, reproduction steps, or urgency context...">${esc(preDesc)}</textarea>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Create Case</button>
        </div>
      </form>
    `);

    document.getElementById('ncTitle').focus();
    document.getElementById('newCaseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const prio = document.getElementById('ncPriority').value;
      const slaMap = { urgent: `${state.settings.slaUrgent}h 00m`, high: `${state.settings.slaHigh}h 00m`, medium: `${state.settings.slaMedium}h 00m`, low: `${state.settings.slaLow}h 00m` };
      const id = `RSV-${state.nextCaseNum++}`;
      const newCase = {
        id,
        title: document.getElementById('ncTitle').value.trim(),
        requester: document.getElementById('ncRequester').value.trim(),
        category: document.getElementById('ncCategory').value,
        priority: prio,
        status: 'open',
        assigneeId: document.getElementById('ncAssignee').value,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        slaDue: slaMap[prio] || '12h 00m',
        description: document.getElementById('ncDesc').value.trim() || 'No additional description provided.',
        comments: []
      };
      state.cases.unshift(newCase);
      state.activity.unshift({ icon: 'plus', text: `New case <strong>${id}</strong> created for <strong>${esc(newCase.requester)}</strong>`, time: 'Just now' });
      state.notifications.unshift({ id: `n-${Date.now()}`, title: `New ${prio.toUpperCase()} Case — ${id}`, body: newCase.title, time: 'Just now', unread: true, caseId: id });
      persist();
      closeModal();
      if (ui.route === 'home') navigate('cases');
      else renderRoute(ui.route);
      showToast(`Case ${id} created`);
    });
  }

  function openKbModal(kbId) {
    const a = state.kb.find((x) => x.id === kbId);
    if (!a) return;
    const voted = state.votedKb.includes(a.id);
    openModal(`
      <div class="modal-head">
        <div>
          <span class="tag" style="margin-bottom:6px">${esc(a.category)}</span>
          <h2 id="modalTitle">${esc(a.title)}</h2>
        </div>
        <button class="icon-btn" data-close-modal aria-label="Close playbook">${icon('x', 18)}</button>
      </div>
      <div class="modal-body" style="display:flex;flex-direction:column;gap:14px">
        <p style="color:var(--slate-600);font-size:14px;line-height:1.6">${esc(a.summary)}</p>
        <div style="background:var(--ice-50);border:1px solid var(--ice-200);border-radius:12px;padding:16px">
          <h3 style="font-size:13.5px;margin-bottom:10px">Resolution Checklist</h3>
          <ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;color:var(--slate-700);font-size:13.5px">
            ${a.steps.map((st) => `<li>${esc(st)}</li>`).join('')}
          </ol>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:var(--slate-500)">
          <span>${esc(a.readTime)} · Updated ${esc(a.updated)}</span>
          <span>${a.views.toLocaleString()} views</span>
        </div>
      </div>
      <div class="modal-foot" style="justify-content:space-between">
        <button class="btn ${voted ? 'btn-sky' : 'btn-outline'} btn-sm" id="kbVoteBtn">
          <span class="btn-icon">${icon('thumbsUp', 15)}</span>
          <span>${voted ? 'Helpful' : 'Mark Helpful'} (${a.votes})</span>
        </button>
        <button class="btn btn-primary btn-sm" data-close-modal>Done Reading</button>
      </div>
    `);

    document.getElementById('kbVoteBtn').addEventListener('click', () => {
      const idx = state.votedKb.indexOf(a.id);
      if (idx === -1) {
        state.votedKb.push(a.id);
        a.votes += 1;
      } else {
        state.votedKb.splice(idx, 1);
        a.votes -= 1;
      }
      persist();
      renderRoute(ui.route);
      openKbModal(a.id);
    });
  }

  function openCategoryModal(catName) {
    const cat = window.RSVData.CATEGORIES.find((c) => c.name === catName);
    if (!cat) return;
    openModal(`
      <div class="modal-head">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="cat-icon-box ${esc(cat.tone)}" style="width:42px;height:42px">${icon(cat.icon, 20)}</span>
          <div>
            <h2 id="modalTitle">${esc(cat.name)}</h2>
            <span class="cat-sla-pill" style="margin-top:4px">${icon('clock', 12)} ${cat.slaHours}h Target SLA</span>
          </div>
        </div>
        <button class="icon-btn" data-close-modal aria-label="Close category guide">${icon('x', 18)}</button>
      </div>
      <div class="modal-body" style="display:flex;flex-direction:column;gap:16px">
        <p style="font-size:14px;color:var(--slate-600);line-height:1.6">${esc(cat.description)}</p>
        <div class="cat-guide-section">
          <div class="cat-sec-title"><span class="cat-sec-icon">${icon('checkCircle', 15)}</span><h3>Eligibility Requirements</h3></div>
          <ul class="cat-check-list">${cat.eligibility.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </div>
        <div class="cat-guide-section">
          <div class="cat-sec-title"><span class="cat-sec-icon navy">${icon('shieldCheck', 15)}</span><h3>Responsible Authorities</h3></div>
          <div class="cat-auth-stack">
            <div class="cat-auth-item"><small>Primary Handling Authority</small><strong>${esc(cat.authorities.primary)}</strong></div>
            <div class="cat-auth-item"><small>Escalation Authority</small><strong>${esc(cat.authorities.escalation)}</strong></div>
            <div class="cat-auth-item"><small>Contact Desk &amp; Window</small><strong>${esc(cat.authorities.contact)}</strong><span>${esc(cat.authorities.reviewWindow)}</span></div>
          </div>
        </div>
        <div class="cat-guide-section">
          <div class="cat-sec-title"><span class="cat-sec-icon">${icon('layers', 15)}</span><h3>Resolution Procedures</h3></div>
          <ol class="cat-step-list">${cat.procedures.map((s, i) => `<li><span class="cat-step-num">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-outline" data-close-modal>Close</button>
        <button type="button" class="btn btn-primary" data-modal-new-cat="${esc(cat.name)}">
          <span class="btn-icon">${icon('plus', 15)}</span>
          <span>Submit Grievance Here</span>
        </button>
      </div>
    `);
    const goBtn = modalDialog.querySelector('[data-modal-new-cat]');
    if (goBtn) {
      goBtn.addEventListener('click', () => {
        closeModal();
        openNewCaseModal(goBtn.dataset.modalNewCat);
      });
    }
  }

  function openNewKbModal() {
    openModal(`
      <div class="modal-head">
        <h2 id="modalTitle">Add Resolution Playbook</h2>
        <button class="icon-btn" data-close-modal aria-label="Close modal">${icon('x', 18)}</button>
      </div>
      <form id="newKbForm">
        <div class="modal-body form-grid">
          <div class="form-field full">
            <label class="form-label" for="nkbTitle">Playbook Title *</label>
            <input id="nkbTitle" class="input" type="text" placeholder="e.g., Resolving API Rate Limit Spikes" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="nkbCat">Category</label>
            <select id="nkbCat" class="select">
              <option>Operations</option>
              <option>Security & Access</option>
              <option>API & Integrations</option>
              <option>Billing & Accounts</option>
              <option>Performance</option>
              <option>Reporting</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="nkbTime">Read Time</label>
            <input id="nkbTime" class="input" type="text" value="4 min read" />
          </div>
          <div class="form-field full">
            <label class="form-label" for="nkbSummary">Summary *</label>
            <textarea id="nkbSummary" class="textarea" placeholder="Brief overview of when to use this playbook..." required></textarea>
          </div>
          <div class="form-field full">
            <label class="form-label" for="nkbSteps">Checklist Steps (one per line)</label>
            <textarea id="nkbSteps" class="textarea" placeholder="Check service logs&#10;Verify API keys&#10;Confirm resolution with requester"></textarea>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Publish Playbook</button>
        </div>
      </form>
    `);

    document.getElementById('newKbForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const rawSteps = document.getElementById('nkbSteps').value.split('\n').map((s) => s.trim()).filter(Boolean);
      state.kb.unshift({
        id: `kb-${Date.now()}`,
        title: document.getElementById('nkbTitle').value.trim(),
        category: document.getElementById('nkbCat').value,
        readTime: document.getElementById('nkbTime').value.trim() || '4 min read',
        views: 1,
        votes: 1,
        updated: 'Just now',
        summary: document.getElementById('nkbSummary').value.trim(),
        steps: rawSteps.length ? rawSteps : ['Review case details and verify scope.', 'Apply standard remediation steps.', 'Confirm resolution and log summary.']
      });
      persist();
      closeModal();
      renderRoute('knowledge');
      showToast('Playbook published');
    });
  }

  /* Command Palette */
  function openCommandPalette() {
    commandBackdrop.hidden = false;
    commandInput.value = '';
    renderCommandResults('');
    setTimeout(() => commandInput.focus(), 20);
  }

  function closeCommandPalette() {
    commandBackdrop.hidden = true;
  }

  function renderCommandResults(query) {
    const q = query.trim().toLowerCase();
    const actions = [
      { label: 'Create New Case', sub: 'Action', ic: 'plus', run: () => openNewCaseModal() },
      { label: 'Go to Dashboard', sub: 'View', ic: 'layoutDashboard', run: () => navigate('dashboard') },
      { label: 'Go to Cases Queue', sub: 'View', ic: 'inbox', run: () => navigate('cases') },
      { label: 'Go to Grievance Categories', sub: 'View', ic: 'grid', run: () => navigate('categories') },
      { label: 'Check Grievance Eligibility', sub: 'Quiz', ic: 'checkCircle', run: () => navigate('eligibility') },
      { label: 'Required Documents Checklist', sub: 'Docs', ic: 'fileCheck', run: () => navigate('documents') },
      { label: 'Submit a Complaint', sub: 'Form', ic: 'fileText', run: () => { ui.lastSubmittedComplaint = null; ui.submitMode = 'edit'; navigate('submit'); } },
      { label: 'Go to Analytics', sub: 'View', ic: 'barChart', run: () => navigate('analytics') },
      { label: 'Go to Team Directory', sub: 'View', ic: 'users', run: () => navigate('team') },
      { label: 'Go to Knowledge Base', sub: 'View', ic: 'bookOpen', run: () => navigate('knowledge') },
      { label: 'View Brand Landing Site', sub: 'View', ic: 'globe', run: () => navigate('home') },
      { label: 'Open Workspace Settings', sub: 'View', ic: 'settings', run: () => navigate('settings') }
    ].filter((a) => !q || a.label.toLowerCase().includes(q));

    const matchedCases = state.cases
      .filter((c) => !q || `${c.id} ${c.title} ${c.requester}`.toLowerCase().includes(q))
      .slice(0, q ? 6 : 4);

    const matchedKb = state.kb
      .filter((a) => !q || `${a.title} ${a.category}`.toLowerCase().includes(q))
      .slice(0, 3);

    const items = [];
    if (actions.length) {
      items.push(`<div class="cmd-group">Quick Navigation & Actions</div>`);
      actions.forEach((a, i) => {
        items.push(`<button class="cmd-item" data-cmd-type="action" data-cmd-idx="${i}">${icon(a.ic, 16)}<span>${esc(a.label)}</span><span class="cmd-item-sub">${esc(a.sub)}</span></button>`);
      });
    }
    if (matchedCases.length) {
      items.push(`<div class="cmd-group">Cases</div>`);
      matchedCases.forEach((c) => {
        items.push(`<button class="cmd-item" data-cmd-type="case" data-cmd-id="${esc(c.id)}">${icon('inbox', 16)}<span><strong style="color:var(--sky-700)">${esc(c.id)}</strong> · ${esc(c.title)}</span><span class="cmd-item-sub">${esc(c.status)}</span></button>`);
      });
    }
    if (matchedKb.length) {
      items.push(`<div class="cmd-group">Playbooks</div>`);
      matchedKb.forEach((a) => {
        items.push(`<button class="cmd-item" data-cmd-type="kb" data-cmd-id="${esc(a.id)}">${icon('bookOpen', 16)}<span>${esc(a.title)}</span><span class="cmd-item-sub">${esc(a.category)}</span></button>`);
      });
    }

    commandResults.innerHTML = items.length ? items.join('') : `<div style="padding:24px;text-align:center;color:var(--slate-400);font-size:13px">No results for "${esc(query)}"</div>`;
    commandResults.querySelectorAll('[data-cmd-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeCommandPalette();
        if (btn.dataset.cmdType === 'action') actions[Number(btn.dataset.cmdIdx)].run();
        else if (btn.dataset.cmdType === 'case') openCaseDrawer(btn.dataset.cmdId);
        else if (btn.dataset.cmdType === 'kb') openKbModal(btn.dataset.cmdId);
      });
    });
  }

  /* Exports */
  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = ['ID', 'Title', 'Requester', 'Category', 'Priority', 'Status', 'Assignee', 'SLA'];
    const rows = state.cases.map((c) => {
      const m = window.RSVData.getMember(c.assigneeId);
      return [c.id, c.title, c.requester, c.category, c.priority, c.status, m.name, c.slaDue]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    downloadFile('resolvea-cases.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
    showToast('Exported resolvea-cases.csv');
  }

  function exportJson() {
    downloadFile('resolvea-workspace.json', JSON.stringify(state, null, 2), 'application/json');
    showToast('Exported resolvea-workspace.json');
  }

  /* Sidebar Controls */
  function openMobileSidebar() {
    sidebar.classList.add('open');
    sidebarBackdrop.classList.add('open');
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('open');
  }

  /* Global Delegated Clicks */
  document.addEventListener('click', (e) => {
    const target = e.target;

    // Smooth scroll within the landing page
    const scrollTarget = target.closest('[data-scroll-to]');
    if (scrollTarget) {
      e.preventDefault();
      const mobMenu = document.getElementById('landingMobileMenu');
      const mobBtn = document.getElementById('landingMenuBtn');
      if (mobMenu) mobMenu.hidden = true;
      if (mobBtn) mobBtn.setAttribute('aria-expanded', 'false');
      const el = document.getElementById(scrollTarget.dataset.scrollTo);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const landingTab = target.closest('[data-landing-tab]');
    if (landingTab) {
      ui.landingTab = landingTab.dataset.landingTab;
      renderRoute('home');
      return;
    }

    const footerToast = target.closest('[data-footer-toast]');
    if (footerToast) {
      showToast(footerToast.dataset.footerToast);
      return;
    }

    // Close notification popover if clicking outside
    if (!notifPopover.hidden && !target.closest('.notif-wrapper')) {
      notifPopover.hidden = true;
      notifBtn.setAttribute('aria-expanded', 'false');
    }

    const notifItem = target.closest('[data-notif-id]');
    if (notifItem) {
      const n = state.notifications.find((x) => x.id === notifItem.dataset.notifId);
      if (n) n.unread = false;
      persist();
      notifPopover.hidden = true;
      if (notifItem.dataset.notifCase) openCaseDrawer(notifItem.dataset.notifCase);
      return;
    }

    const dashRange = target.closest('[data-dash-range]');
    if (dashRange) { ui.dashRange = dashRange.dataset.dashRange; renderRoute('dashboard'); return; }

    const actFilterBtn = target.closest('[data-activity-filter]');
    if (actFilterBtn) { ui.activityFilter = actFilterBtn.dataset.activityFilter; renderRoute('dashboard'); return; }

    const dashStatusEl = target.closest('[data-dash-filter-status]');
    if (dashStatusEl) {
      ui.caseStatus = dashStatusEl.dataset.dashFilterStatus;
      ui.casePriority = 'all';
      ui.caseAssignee = 'all';
      ui.caseView = 'table';
      navigate('cases');
      return;
    }

    const anRange = target.closest('[data-analytics-range]');
    if (anRange) { ui.analyticsRange = anRange.dataset.analyticsRange; renderRoute('analytics'); return; }

    const caseView = target.closest('[data-case-view]');
    if (caseView) { ui.caseView = caseView.dataset.caseView; renderRoute('cases'); return; }

    const kbCat = target.closest('[data-kb-cat]');
    if (kbCat) { ui.kbCategory = kbCat.dataset.kbCat; renderRoute('knowledge'); return; }

    const catSortBtn = target.closest('[data-cat-sort]');
    if (catSortBtn) { ui.catSort = catSortBtn.dataset.catSort; renderRoute('categories'); return; }

    const catLayoutBtn = target.closest('[data-cat-layout]');
    if (catLayoutBtn) { ui.catLayout = catLayoutBtn.dataset.catLayout; renderRoute('categories'); return; }

    const openCatBtn = target.closest('[data-open-category]');
    if (openCatBtn) { openCategoryModal(openCatBtn.dataset.openCategory); return; }

    /* Eligibility Questionnaire Controls */
    const eligPick = target.closest('[data-elig-pick]');
    if (eligPick) {
      ui.eligAnswers[eligPick.dataset.eligPick] = eligPick.dataset.eligVal;
      renderRoute('eligibility');
      return;
    }

    const eligToggle = target.closest('[data-elig-toggle]');
    if (eligToggle) {
      const val = eligToggle.dataset.eligVal;
      let cur = Array.isArray(ui.eligAnswers.evidence) ? [...ui.eligAnswers.evidence] : [];
      if (val === 'none') {
        cur = ['none'];
      } else {
        cur = cur.filter((x) => x !== 'none');
        if (cur.includes(val)) cur = cur.filter((x) => x !== val);
        else cur.push(val);
      }
      ui.eligAnswers.evidence = cur;
      renderRoute('eligibility');
      return;
    }

    const eligGoto = target.closest('[data-elig-goto]');
    if (eligGoto) {
      ui.eligStep = Number(eligGoto.dataset.eligGoto) || 1;
      renderRoute('eligibility');
      return;
    }

    if (target.closest('[data-elig-prev]')) {
      ui.eligStep = Math.max(1, (ui.eligStep || 1) - 1);
      renderRoute('eligibility');
      return;
    }

    if (target.closest('[data-elig-next]')) {
      ui.eligStep = Math.min(6, (ui.eligStep || 1) + 1);
      renderRoute('eligibility');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.closest('[data-elig-reset]')) {
      ui.eligStep = 1;
      ui.eligAnswers = { category: window.RSVData.CATEGORIES[0].name, role: 'admin', timeframe: '24h', evidence: ['refs'], impact: 'moderate' };
      renderRoute('eligibility');
      return;
    }

    if (target.closest('[data-elig-submit]')) {
      const res = window.RSVViews.evaluateEligibility(ui.eligAnswers);
      const summary = `[Eligibility Check: ${res.verdictLabel} (${res.score}% match) | Role: ${ui.eligAnswers.role} | Timeframe: ${ui.eligAnswers.timeframe}]`;
      openNewCaseModal(res.cat.name, res.recPriority, `${summary}\n\n`);
      return;
    }

    const eligDocsBtn = target.closest('[data-elig-to-docs]');
    if (eligDocsBtn) {
      ui.docCategory = eligDocsBtn.dataset.eligToDocs;
      ui.docFilter = 'all';
      navigate('documents');
      return;
    }

    /* Required Documents Checklist Controls */
    const docCatBtn = target.closest('[data-doc-cat]');
    if (docCatBtn) {
      ui.docCategory = docCatBtn.dataset.docCat;
      ui.docFilter = 'all';
      renderRoute('documents');
      return;
    }

    const docFilterBtn = target.closest('[data-doc-filter]');
    if (docFilterBtn) {
      ui.docFilter = docFilterBtn.dataset.docFilter;
      renderRoute('documents');
      return;
    }

    const docDelBtn = target.closest('[data-doc-delete]');
    if (docDelBtn) {
      e.stopPropagation();
      const delId = docDelBtn.dataset.docDelete;
      const cat = ui.docCategory;
      if (state.customDocs && Array.isArray(state.customDocs[cat])) {
        state.customDocs[cat] = state.customDocs[cat].filter((d) => d.id !== delId);
      }
      if (state.docChecks && state.docChecks[delId]) delete state.docChecks[delId];
      persist();
      renderRoute('documents');
      showToast('Custom item removed');
      return;
    }

    const docToggleRow = target.closest('[data-doc-toggle]');
    if (docToggleRow) {
      const id = docToggleRow.dataset.docToggle;
      if (!state.docChecks) state.docChecks = {};
      state.docChecks[id] = !state.docChecks[id];
      persist();
      renderRoute('documents');
      return;
    }

    const docCheckReqBtn = target.closest('[data-doc-check-required]');
    if (docCheckReqBtn) {
      const cat = docCheckReqBtn.dataset.docCheckRequired;
      const docs = [
        ...(window.RSVData.DOCUMENTS_BY_CATEGORY[cat] || []),
        ...((state.customDocs && state.customDocs[cat]) || [])
      ];
      if (!state.docChecks) state.docChecks = {};
      docs.filter((d) => d.required).forEach((d) => { state.docChecks[d.id] = true; });
      persist();
      renderRoute('documents');
      showToast(`All required items marked ready for ${cat}`);
      return;
    }

    const docResetBtn = target.closest('[data-doc-reset-cat]');
    if (docResetBtn) {
      const cat = docResetBtn.dataset.docResetCat;
      const docs = [
        ...(window.RSVData.DOCUMENTS_BY_CATEGORY[cat] || []),
        ...((state.customDocs && state.customDocs[cat]) || [])
      ];
      if (state.docChecks) {
        docs.forEach((d) => { delete state.docChecks[d.id]; });
      }
      persist();
      renderRoute('documents');
      showToast(`Checklist reset for ${cat}`);
      return;
    }

    const docSubmitBtn = target.closest('[data-doc-submit-case]');
    if (docSubmitBtn) {
      const cat = docSubmitBtn.dataset.docSubmitCase;
      const docs = [
        ...(window.RSVData.DOCUMENTS_BY_CATEGORY[cat] || []),
        ...((state.customDocs && state.customDocs[cat]) || [])
      ];
      const checked = docs.filter((d) => state.docChecks && state.docChecks[d.id]).map((d) => `- ${d.title}`);
      const note = checked.length ? `Documents Prepared:\n${checked.join('\n')}\n\n` : '';
      openNewCaseModal(cat, 'medium', note);
      return;
    }

    const filterCatBtn = target.closest('[data-filter-category]');
    if (filterCatBtn) {
      ui.caseCategory = filterCatBtn.dataset.filterCategory;
      ui.caseStatus = 'all';
      ui.casePriority = 'all';
      ui.caseAssignee = 'all';
      ui.caseView = 'table';
      navigate('cases');
      return;
    }

    const newCaseCatBtn = target.closest('[data-new-case-category]');
    if (newCaseCatBtn) {
      openNewCaseModal(newCaseCatBtn.dataset.newCaseCategory);
      return;
    }

    const memberBtn = target.closest('[data-filter-member]');
    if (memberBtn) {
      ui.caseAssignee = memberBtn.dataset.filterMember;
      ui.caseStatus = 'all';
      ui.casePriority = 'all';
      navigate('cases');
      return;
    }

    const themeBtn = target.closest('[data-theme-pick]');
    if (themeBtn) {
      state.settings.theme = themeBtn.dataset.themePick;
      applyTheme(state.settings.theme);
      persist();
      renderRoute('settings');
      showToast('Theme palette updated');
      return;
    }

    const openCaseEl = target.closest('[data-open-case]');
    if (openCaseEl) { openCaseDrawer(openCaseEl.dataset.openCase); return; }

    const openKbEl = target.closest('[data-open-kb]');
    if (openKbEl) { openKbModal(openKbEl.dataset.openKb); return; }

    if (target.closest('[data-close-drawer]')) { closeCaseDrawer(); return; }
    if (target.closest('[data-close-modal]')) { closeModal(); return; }

    const quickResolve = target.closest('[data-quick-resolve]');
    if (quickResolve) {
      const id = quickResolve.dataset.quickResolve;
      state.activity.unshift({ icon: 'checkCircle', text: `<strong>Ananya Menon</strong> resolved case <strong>${esc(id)}</strong>`, time: 'Just now' });
      updateCaseField(id, { status: 'resolved', slaDue: 'Met' });
      return;
    }

    const reopenBtn = target.closest('[data-reopen-case]');
    if (reopenBtn) {
      updateCaseField(reopenBtn.dataset.reopenCase, { status: 'open', slaDue: '6h 00m' });
      return;
    }

    const delBtn = target.closest('[data-delete-case]');
    if (delBtn) {
      const id = delBtn.dataset.deleteCase;
      const idx = state.cases.findIndex((c) => c.id === id);
      if (idx !== -1) {
        const [removed] = state.cases.splice(idx, 1);
        ui.lastDeleted = { item: removed, idx };
        persist();
        closeCaseDrawer();
        renderRoute(ui.route);
        showToast(`Deleted ${id}`, 'Undo', () => {
          if (ui.lastDeleted) {
            state.cases.splice(ui.lastDeleted.idx, 0, ui.lastDeleted.item);
            ui.lastDeleted = null;
            persist();
            renderRoute(ui.route);
            showToast('Case restored');
          }
        });
      }
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.dataset.action;
      if (act === 'new-case') openNewCaseModal();
      else if (act === 'go-kanban') {
        ui.caseStatus = 'all';
        ui.casePriority = 'all';
        ui.caseView = 'board';
        navigate('cases');
      } else if (act === 'filter-urgent') {
        ui.caseStatus = 'all';
        ui.casePriority = 'urgent';
        ui.caseAssignee = 'all';
        ui.caseView = 'table';
        navigate('cases');
      } else if (act === 'go-analytics') {
        navigate('analytics');
      } else if (act === 'new-kb') openNewKbModal();
      else if (act === 'export-csv') exportCsv();
      else if (act === 'export-json') exportJson();
      else if (act === 'clear-filters') {
        ui.caseQuery = '';
        ui.caseStatus = 'all';
        ui.casePriority = 'all';
        ui.caseCategory = 'all';
        ui.caseAssignee = 'all';
        renderRoute('cases');
      } else if (act === 'logout') {
        performLogout();
      } else if (act === 'reset-data') {
        state = window.RSVData.defaultState();
        persist();
        applyTheme(state.settings.theme);
        renderRoute('settings');
        showToast('Demo workspace restored');
      }
    }
  });

  document.addEventListener('change', (e) => {
    const toggle = e.target.closest('[data-setting-toggle]');
    if (toggle) {
      state.settings[toggle.dataset.settingToggle] = toggle.checked;
      persist();
      showToast('Preference updated');
    }
  });

  /* Shell Static Listeners */
  document.getElementById('mobileMenuBtn').innerHTML = icon('menu', 20);
  document.getElementById('sidebarCloseBtn').innerHTML = icon('x', 19);
  document.getElementById('mobileMenuBtn').addEventListener('click', openMobileSidebar);
  document.getElementById('sidebarCloseBtn').addEventListener('click', closeMobileSidebar);
  sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  document.getElementById('collapseSidebarBtn').addEventListener('click', () => {
    appShell.classList.toggle('sidebar-collapsed');
  });

  const logoutBtn = document.getElementById('sidebarLogoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', performLogout);

  document.getElementById('sidebarNewCaseBtn').addEventListener('click', openNewCaseModal);
  document.getElementById('topbarNewCaseBtn').addEventListener('click', openNewCaseModal);
  document.getElementById('mobileQuickCreateBtn').addEventListener('click', openNewCaseModal);

  document.getElementById('commandSearchBtn').addEventListener('click', openCommandPalette);
  document.getElementById('commandCloseBtn').addEventListener('click', closeCommandPalette);
  commandInput.addEventListener('input', (e) => renderCommandResults(e.target.value));
  commandBackdrop.addEventListener('click', (e) => { if (e.target === commandBackdrop) closeCommandPalette(); });

  drawerBackdrop.addEventListener('click', closeCaseDrawer);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  notifBtn.addEventListener('click', () => {
    const next = !notifPopover.hidden;
    notifPopover.hidden = next;
    notifBtn.setAttribute('aria-expanded', String(!next));
  });

  document.getElementById('markAllReadBtn').addEventListener('click', () => {
    state.notifications.forEach((n) => (n.unread = false));
    persist();
    showToast('All notifications marked read');
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (commandBackdrop.hidden) openCommandPalette();
      else closeCommandPalette();
    }
    if (e.key === 'Escape') {
      closeCommandPalette();
      closeModal();
      closeCaseDrawer();
      closeMobileSidebar();
      notifPopover.hidden = true;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches('[data-doc-toggle]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  function syncActiveUserCard() {
    const user = state.currentUser;
    if (!user) return;
    const parts = user.name.trim().split(/\s+/);
    const initials = parts.slice(0, 2).map((p) => p[0] ? p[0].toUpperCase() : '').join('') || 'RS';
    const av = document.querySelector('.sidebar-footer .user-card .avatar');
    const nm = document.querySelector('.sidebar-footer .user-name');
    const rl = document.querySelector('.sidebar-footer .user-role');
    if (av) av.textContent = initials;
    if (nm) nm.textContent = user.name;
    if (rl) rl.textContent = 'Registered Member';
  }

  function bindRegisterControls() {
    const anotherBtn = document.getElementById('registerAnotherBtn');
    if (anotherBtn) {
      anotherBtn.addEventListener('click', () => {
        ui.registeredAccount = null;
        renderRoute('register');
      });
      return;
    }

    const form = document.getElementById('registerForm');
    if (!form) return;

    const nameEl = document.getElementById('regName');
    const emailEl = document.getElementById('regEmail');
    const codeEl = document.getElementById('regCountryCode');
    const mobileEl = document.getElementById('regMobile');
    const pwdEl = document.getElementById('regPassword');
    const addrEl = document.getElementById('regAddress');
    const termsEl = document.getElementById('regTerms');
    const toggleBtn = document.getElementById('togglePwdBtn');

    function setErr(fieldEl, errId, msg) {
      const errEl = document.getElementById(errId);
      if (errEl) errEl.textContent = msg || '';
      if (fieldEl && fieldEl.type !== 'checkbox') {
        fieldEl.classList.toggle('invalid', Boolean(msg));
      }
    }

    if (toggleBtn && pwdEl) {
      toggleBtn.addEventListener('click', () => {
        const isPwd = pwdEl.type === 'password';
        pwdEl.type = isPwd ? 'text' : 'password';
        toggleBtn.innerHTML = icon(isPwd ? 'eyeOff' : 'eye', 16);
        toggleBtn.setAttribute('aria-label', isPwd ? 'Hide password' : 'Show password');
      });
    }

    if (mobileEl) {
      mobileEl.addEventListener('input', () => {
        mobileEl.value = mobileEl.value.replace(/[^\d\s-]/g, '').slice(0, 15);
        setErr(mobileEl, 'errMobile', '');
      });
    }

    if (pwdEl) {
      pwdEl.addEventListener('input', () => {
        const v = pwdEl.value;
        const hasLen = v.length >= 8;
        const hasUpper = /[A-Z]/.test(v);
        const hasNumSym = /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v);
        const hasMix = /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[^A-Za-z\d]/.test(v);

        document.getElementById('ruleLen')?.classList.toggle('met', hasLen);
        document.getElementById('ruleUpper')?.classList.toggle('met', hasUpper);
        document.getElementById('ruleNum')?.classList.toggle('met', hasNumSym);

        let score = 0;
        if (hasLen) score += 1;
        if (hasUpper) score += 1;
        if (hasNumSym) score += 1;
        if (hasMix && v.length >= 10) score += 1;

        const clsMap = ['', 's-weak', 's-fair', 's-good', 's-strong'];
        const lblMap = ['Enter password', 'Weak', 'Fair', 'Good', 'Strong'];
        for (let i = 1; i <= 4; i++) {
          const bar = document.getElementById(`pwdBar${i}`);
          if (bar) bar.className = i <= score ? clsMap[score] : '';
        }
        const lbl = document.getElementById('pwdStrengthLabel');
        if (lbl) lbl.textContent = v.length ? lblMap[Math.max(1, score)] : lblMap[0];
        setErr(pwdEl, 'errPassword', '');
      });
    }

    [
      [nameEl, 'errName'],
      [emailEl, 'errEmail'],
      [addrEl, 'errAddress'],
      [termsEl, 'errTerms']
    ].forEach(([el, errId]) => {
      if (!el) return;
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => setErr(el, errId, ''));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;

      const name = nameEl.value.trim();
      const email = emailEl.value.trim().toLowerCase();
      const digits = mobileEl.value.replace(/\D/g, '');
      const mobile = `${codeEl ? codeEl.value : '+91'} ${digits}`;
      const pwd = pwdEl.value;
      const address = addrEl.value.trim();

      if (name.length < 2) {
        setErr(nameEl, 'errName', 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else setErr(nameEl, 'errName', '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        setErr(emailEl, 'errEmail', 'Please enter a valid email address.');
        valid = false;
      } else setErr(emailEl, 'errEmail', '');

      if (digits.length < 7 || digits.length > 15) {
        setErr(mobileEl, 'errMobile', 'Please enter a valid mobile number (7–15 digits).');
        valid = false;
      } else setErr(mobileEl, 'errMobile', '');

      if (!window.RSVAuth.isStrongPassword(pwd)) {
        setErr(pwdEl, 'errPassword', 'Use 8+ characters with an uppercase letter and a number or symbol.');
        valid = false;
      } else setErr(pwdEl, 'errPassword', '');

      if (address.length < 10) {
        setErr(addrEl, 'errAddress', 'Please enter a complete address (at least 10 characters).');
        valid = false;
      } else setErr(addrEl, 'errAddress', '');

      if (!termsEl.checked) {
        setErr(termsEl, 'errTerms', 'Please accept the Terms of Service and Privacy Policy.');
        valid = false;
      } else setErr(termsEl, 'errTerms', '');

      if (!valid) {
        showToast('Please fix the highlighted fields');
        return;
      }

      const submitBtn = document.getElementById('regSubmitBtn');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const res = await window.RSVAuth.register({ name, email, mobile, password: pwd, address });
        pwdEl.value = '';
        if (!res.ok) {
          if (res.field === 'email') setErr(emailEl, 'errEmail', res.error);
          else if (res.field === 'password') setErr(pwdEl, 'errPassword', res.error);
          showToast(res.error);
          return;
        }
        state.currentUser = res.user;
        state.activity.unshift({
          icon: 'users',
          text: `<strong>${esc(res.user.name)}</strong> registered a new RESOLVEA account`,
          time: 'Just now'
        });
        ui.registeredAccount = res.user;
        persist();
        syncActiveUserCard();
        renderRoute('register');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(`Account created & signed in as ${res.user.name}`);
      } catch (err) {
        pwdEl.value = '';
        showToast(err.message || 'Unable to register account securely');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  function performLogout() {
    const prev = window.RSVAuth.logout();
    closeCaseDrawer();
    closeModal();
    closeCommandPalette();
    closeMobileSidebar();
    if (prev) {
      state.activity.unshift({
        icon: 'logOut',
        text: `<strong>${esc(prev.name)}</strong> signed out securely`,
        time: 'Just now'
      });
      persist();
    }
    ui.authNotice = 'You have been signed out securely.';
    navigate('login');
    showToast('Signed out securely');
  }

  function bindPwdMeter(inputEl, barPrefix, labelId, ruleIds) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => {
      const v = inputEl.value;
      const hasLen = v.length >= 8;
      const hasUpper = /[A-Z]/.test(v);
      const hasNumSym = /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v);
      const hasMix = /[a-z]/.test(v) && hasUpper && /\d/.test(v) && /[^A-Za-z\d]/.test(v);

      document.getElementById(ruleIds[0])?.classList.toggle('met', hasLen);
      document.getElementById(ruleIds[1])?.classList.toggle('met', hasUpper);
      document.getElementById(ruleIds[2])?.classList.toggle('met', hasNumSym);

      let score = 0;
      if (hasLen) score += 1;
      if (hasUpper) score += 1;
      if (hasNumSym) score += 1;
      if (hasMix && v.length >= 10) score += 1;

      const clsMap = ['', 's-weak', 's-fair', 's-good', 's-strong'];
      const lblMap = ['Enter password', 'Weak', 'Fair', 'Good', 'Strong'];
      for (let i = 1; i <= 4; i++) {
        const bar = document.getElementById(`${barPrefix}${i}`);
        if (bar) bar.className = i <= score ? clsMap[score] : '';
      }
      const lbl = document.getElementById(labelId);
      if (lbl) lbl.textContent = v.length ? lblMap[Math.max(1, score)] : lblMap[0];
    });
  }

  function bindLoginControls() {
    const form = document.getElementById('loginForm');
    if (!form) return;
    const emailEl = document.getElementById('loginEmail');
    const pwdEl = document.getElementById('loginPassword');
    const remEl = document.getElementById('loginRemember');
    const toggleBtn = document.getElementById('toggleLoginPwdBtn');
    const demoBtn = document.getElementById('fillDemoBtn');
    const errBox = document.getElementById('loginErrorBox');
    const submitBtn = document.getElementById('loginSubmitBtn');

    function showErr(msg) {
      if (!errBox) return;
      errBox.innerHTML = `${icon('alertTriangle', 16)}<span>${esc(msg)}</span>`;
      errBox.hidden = false;
    }

    if (toggleBtn && pwdEl) {
      toggleBtn.addEventListener('click', () => {
        const isPwd = pwdEl.type === 'password';
        pwdEl.type = isPwd ? 'text' : 'password';
        toggleBtn.innerHTML = icon(isPwd ? 'eyeOff' : 'eye', 16);
        toggleBtn.setAttribute('aria-label', isPwd ? 'Hide password' : 'Show password');
      });
    }

    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        emailEl.value = 'ananya@resolvea.io';
        pwdEl.value = 'Resolvea@2026';
        if (errBox) errBox.hidden = true;
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errBox) errBox.hidden = true;
      const email = emailEl.value.trim();
      const password = pwdEl.value;
      const errEmail = document.getElementById('errLoginEmail');
      const errPwd = document.getElementById('errLoginPassword');
      if (errEmail) errEmail.textContent = '';
      if (errPwd) errPwd.textContent = '';

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        if (errEmail) errEmail.textContent = 'Please enter a valid email address.';
        return;
      }
      if (!password) {
        if (errPwd) errPwd.textContent = 'Please enter your password.';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await window.RSVAuth.login({ email, password, remember: remEl ? remEl.checked : false });
        pwdEl.value = '';
        if (!res.ok) {
          showErr(res.error);
          return;
        }
        state.currentUser = res.user;
        state.activity.unshift({
          icon: 'shieldCheck',
          text: `<strong>${esc(res.user.name)}</strong> signed in securely`,
          time: 'Just now'
        });
        persist();
        syncActiveUserCard();
        showToast(`Welcome back, ${res.user.name.split(' ')[0]}`);
        navigate('dashboard');
      } catch (err) {
        pwdEl.value = '';
        showErr(err.message || 'Unable to sign in securely.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  function bindForgotControls() {
    const reqForm = document.getElementById('forgotRequestForm');
    if (reqForm) {
      reqForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailEl = document.getElementById('forgotEmail');
        const errEl = document.getElementById('errForgotEmail');
        const errBox = document.getElementById('forgotRequestError');
        if (errEl) errEl.textContent = '';
        if (errBox) errBox.hidden = true;

        try {
          const res = await window.RSVAuth.requestPasswordReset(emailEl.value.trim());
          if (!res.ok) {
            if (errEl) errEl.textContent = res.error;
            return;
          }
          ui.forgotStep = 'verify';
          ui.forgotEmail = res.email;
          ui.forgotDemoCode = res.demoCode;
          renderRoute('forgot');
          showToast('Verification code issued');
        } catch (err) {
          if (errBox) {
            errBox.innerHTML = `${icon('alertTriangle', 16)}<span>${esc(err.message)}</span>`;
            errBox.hidden = false;
          }
        }
      });
      return;
    }

    const restartBtn = document.getElementById('forgotRestartBtn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        ui.forgotStep = 'request';
        ui.forgotDemoCode = null;
        renderRoute('forgot');
      });
    }

    const verifyForm = document.getElementById('forgotVerifyForm');
    if (!verifyForm) return;
    const codeEl = document.getElementById('resetCode');
    const pwdEl = document.getElementById('resetNewPwd');
    const confirmEl = document.getElementById('resetConfirmPwd');
    const toggleBtn = document.getElementById('toggleResetPwdBtn');
    const errBox = document.getElementById('forgotVerifyError');

    if (codeEl) {
      codeEl.addEventListener('input', () => {
        codeEl.value = codeEl.value.replace(/\D/g, '').slice(0, 6);
      });
    }

    if (toggleBtn && pwdEl) {
      toggleBtn.addEventListener('click', () => {
        const isPwd = pwdEl.type === 'password';
        pwdEl.type = isPwd ? 'text' : 'password';
        toggleBtn.innerHTML = icon(isPwd ? 'eyeOff' : 'eye', 16);
      });
    }

    bindPwdMeter(pwdEl, 'rpBar', 'rpStrengthLabel', ['rpRuleLen', 'rpRuleUpper', 'rpRuleNum']);

    verifyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errBox) errBox.hidden = true;
      const errCode = document.getElementById('errResetCode');
      const errPwd = document.getElementById('errResetPwd');
      const errConf = document.getElementById('errResetConfirm');
      if (errCode) errCode.textContent = '';
      if (errPwd) errPwd.textContent = '';
      if (errConf) errConf.textContent = '';

      if (pwdEl.value !== confirmEl.value) {
        if (errConf) errConf.textContent = 'Passwords do not match.';
        return;
      }

      try {
        const res = await window.RSVAuth.confirmPasswordReset({
          email: ui.forgotEmail,
          code: codeEl.value,
          newPassword: pwdEl.value
        });
        pwdEl.value = '';
        confirmEl.value = '';
        if (!res.ok) {
          if (res.field === 'code' && errCode) errCode.textContent = res.error;
          else if (res.field === 'password' && errPwd) errPwd.textContent = res.error;
          else if (errBox) {
            errBox.innerHTML = `${icon('alertTriangle', 16)}<span>${esc(res.error)}</span>`;
            errBox.hidden = false;
          }
          return;
        }
        ui.forgotStep = 'done';
        ui.forgotDemoCode = null;
        renderRoute('forgot');
        showToast('Password reset successfully');
      } catch (err) {
        pwdEl.value = '';
        confirmEl.value = '';
        if (errBox) {
          errBox.innerHTML = `${icon('alertTriangle', 16)}<span>${esc(err.message)}</span>`;
          errBox.hidden = false;
        }
      }
    });
  }

  function bindLandingControls() {
    const menuBtn = document.getElementById('landingMenuBtn');
    const mobileMenu = document.getElementById('landingMobileMenu');
    if (menuBtn && mobileMenu) {
      menuBtn.addEventListener('click', () => {
        const nextOpen = mobileMenu.hidden;
        mobileMenu.hidden = !nextOpen;
        menuBtn.setAttribute('aria-expanded', String(nextOpen));
      });
    }

    const nlForm = document.getElementById('newsletterForm');
    if (nlForm) {
      nlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('newsletterEmail');
        const email = emailInput ? emailInput.value.trim() : '';
        if (!email) return;
        showToast(`Subscribed ${email} to RESOLVEA updates`);
        nlForm.reset();
      });
    }
  }

  window.addEventListener('scroll', () => {
    const nav = document.getElementById('landingNav');
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    const next = parseHash();
    if (next === 'forgot') {
      ui.forgotStep = 'request';
      ui.forgotDemoCode = null;
    }
    renderRoute(next);
    if (PUBLIC_ROUTES.has(next)) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  /* Initial Boot */
  (async function boot() {
    window.RSVIcons.hydrate(document);
    applyTheme(state.settings.theme);
    await window.RSVAuth.init();
    const active = window.RSVAuth.getSessionUser();
    if (active) state.currentUser = active.user;
    syncActiveUserCard();
    updateShellBadges();
    renderRoute(parseHash());
  })();
})();
