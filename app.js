// ===== ProjeKontrol — App Logic =====
(function () {
  'use strict';

  // ─── Storage ────────────────────────────────────────────────
  const STORAGE_KEY = 'proje_kontrol_data';
  function loadData() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { projects: [] };
    } catch { return { projects: [] }; }
  }
  function saveData(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

  let data = loadData();
  let currentProjectId = null;
  let currentView = 'dashboard';

  // ─── DOM References ─────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const navBtns = $$('.nav-btn');
  const views = $$('.view');
  const projectListEl = $('#project-list');
  const dashboardGrid = $('#dashboard-grid');
  const emptyDashboard = $('#empty-dashboard');
  const statsBar = $('#stats-bar');
  const taskList = $('#task-list');
  const emptyTasks = $('#empty-tasks');
  const notesGrid = $('#notes-grid');
  const emptyNotes = $('#empty-notes');
  const modalOverlay = $('#modal-overlay');

  // ─── Navigation ─────────────────────────────────────────────
  function switchView(viewName) {
    currentView = viewName;
    views.forEach(v => v.classList.remove('active'));
    navBtns.forEach(b => {
      b.classList.remove('active');
      if (b.dataset.view === viewName) b.classList.add('active');
    });
    const target = $(`#view-${viewName}`);
    if (target) target.classList.add('active');

    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'graph') renderGraph();
    if (viewName === 'analytics') renderAnalytics();
    if (viewName === 'ai') renderAI();
    if (viewName === 'project') renderProjectDetail();
  }

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // ─── ID Generator ──────────────────────────────────────────
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ─── Sidebar Project List ──────────────────────────────────
  function renderSidebar() {
    projectListEl.innerHTML = '';
    data.projects.forEach(p => {
      const li = document.createElement('li');
      li.dataset.id = p.id;
      if (currentView === 'project' && currentProjectId === p.id) li.classList.add('active');
      const done = p.tasks.filter(t => t.done).length;
      li.innerHTML = `
        <span class="project-dot" style="background:${p.color}"></span>
        <span class="project-list-name">${esc(p.name)}</span>
        <span class="project-list-count">${done}/${p.tasks.length}</span>
      `;
      li.addEventListener('click', () => openProject(p.id));
      projectListEl.appendChild(li);
    });
  }

  // ─── Dashboard ──────────────────────────────────────────────
  function renderDashboard() {
    // Stats
    const total = data.projects.length;
    const active = data.projects.filter(p => p.status === 'active').length;
    const allTasks = data.projects.reduce((s, p) => s + p.tasks.length, 0);
    const doneTasks = data.projects.reduce((s, p) => s + p.tasks.filter(t => t.done).length, 0);
    statsBar.innerHTML = `
      <div class="stat-card"><span class="stat-value">${total}</span><span class="stat-label">Proje</span></div>
      <div class="stat-card"><span class="stat-value">${active}</span><span class="stat-label">Aktif</span></div>
      <div class="stat-card"><span class="stat-value">${allTasks}</span><span class="stat-label">Görev</span></div>
      <div class="stat-card"><span class="stat-value">${doneTasks}</span><span class="stat-label">Tamamlanan</span></div>
    `;

    // Cards
    if (total === 0) {
      dashboardGrid.innerHTML = '';
      emptyDashboard.style.display = 'flex';
      return;
    }
    emptyDashboard.style.display = 'none';
    dashboardGrid.innerHTML = data.projects.map(p => {
      const done = p.tasks.filter(t => t.done).length;
      const pct = p.tasks.length ? Math.round(done / p.tasks.length * 100) : 0;
      const statusClass = `status-${p.status}`;
      const statusText = { active: 'Aktif', paused: 'Beklemede', done: 'Tamamlandı' }[p.status];
      return `
        <div class="dash-card" style="--card-accent:${p.color}" data-id="${p.id}">
          <div class="dash-card-title">${esc(p.name)}</div>
          <div class="dash-card-desc">${esc(p.description || '')}</div>
          <div class="dash-card-footer">
            <span class="dash-card-status ${statusClass}">${statusText}</span>
            <span>${done}/${p.tasks.length} görev</span>
          </div>
          <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%;background:${p.color}"></div></div>
        </div>`;
    }).join('');

    dashboardGrid.querySelectorAll('.dash-card').forEach(card => {
      card.addEventListener('click', () => openProject(card.dataset.id));
    });
  }

  // ─── Open Project Detail ────────────────────────────────────
  function openProject(id) {
    currentProjectId = id;
    switchView('project');
    renderSidebar();
  }

  // ─── Project Detail ─────────────────────────────────────────
  function renderProjectDetail() {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (!p) { switchView('dashboard'); return; }

    $('#project-detail-title').textContent = p.name;
    const badge = $('#project-detail-badge');
    const statusText = { active: 'Aktif', paused: 'Beklemede', done: 'Tamamlandı' }[p.status];
    badge.textContent = statusText;
    badge.className = 'project-badge status-' + p.status;
    badge.style.background = '';
    badge.style.color = '';

    $('#project-detail-desc').value = p.description || '';
    $('#project-detail-status').value = p.status;
    $('#project-detail-color').value = p.color;

    // Build link selector
    const linkSelect = $('#project-detail-link');
    linkSelect.innerHTML = data.projects
      .filter(x => x.id !== p.id)
      .map(x => `<option value="${x.id}" ${(p.links || []).includes(x.id) ? 'selected' : ''}>${esc(x.name)}</option>`)
      .join('');

    // Ensure notes array exists (for projects created before this feature)
    if (!p.notes) p.notes = [];

    renderTasks(p);
    renderNotes(p);
  }

  // Detail event listeners
  $('#project-detail-title').addEventListener('blur', () => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (p) { p.name = $('#project-detail-title').textContent.trim() || p.name; save(); }
  });
  $('#project-detail-desc').addEventListener('input', () => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (p) { p.description = $('#project-detail-desc').value; save(); }
  });
  $('#project-detail-status').addEventListener('change', (e) => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (p) { p.status = e.target.value; save(); renderProjectDetail(); }
  });
  $('#project-detail-color').addEventListener('input', (e) => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (p) { p.color = e.target.value; save(); renderSidebar(); }
  });
  $('#project-detail-link').addEventListener('change', () => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (p) {
      p.links = Array.from($('#project-detail-link').selectedOptions).map(o => o.value);
      save();
    }
  });
  $('#btn-back').addEventListener('click', () => switchView('dashboard'));
  $('#btn-delete-project').addEventListener('click', () => {
    if (!confirm('Bu projeyi silmek istediğinize emin misiniz?')) return;
    data.projects = data.projects.filter(x => x.id !== currentProjectId);
    // Remove links pointing to deleted project
    data.projects.forEach(p => { p.links = (p.links || []).filter(l => l !== currentProjectId); });
    currentProjectId = null;
    save();
    switchView('dashboard');
  });

  // ─── Tasks ──────────────────────────────────────────────────
  const PRIORITIES = ['low', 'mid', 'high'];
  const PRIORITY_LABELS = { low: 'Düşük', mid: 'Orta', high: 'Yüksek' };

  function renderTasks(project) {
    if (project.tasks.length === 0) {
      taskList.innerHTML = '';
      emptyTasks.style.display = 'block';
      return;
    }
    emptyTasks.style.display = 'none';

    // Sort: undone first, then by priority
    const prioOrder = { high: 0, mid: 1, low: 2 };
    const sorted = [...project.tasks].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (prioOrder[a.priority] || 2) - (prioOrder[b.priority] || 2);
    });

    taskList.innerHTML = sorted.map(t => `
      <li class="task-item ${t.done ? 'done' : ''}" data-id="${t.id}">
        <div class="task-checkbox ${t.done ? 'checked' : ''}" data-id="${t.id}"></div>
        <input class="task-text" value="${esc(t.text)}" data-id="${t.id}" />
        <span class="task-priority priority-${t.priority}" data-id="${t.id}">${PRIORITY_LABELS[t.priority]}</span>
        <button class="task-delete" data-id="${t.id}" title="Sil">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </li>
    `).join('');

    // Checkbox toggle
    taskList.querySelectorAll('.task-checkbox').forEach(cb => {
      cb.addEventListener('click', () => {
        const task = project.tasks.find(t => t.id === cb.dataset.id);
        if (task) { task.done = !task.done; save(); renderTasks(project); renderSidebar(); }
      });
    });
    // Text edit
    taskList.querySelectorAll('.task-text').forEach(input => {
      input.addEventListener('change', () => {
        const task = project.tasks.find(t => t.id === input.dataset.id);
        if (task) { task.text = input.value; save(); }
      });
    });
    // Priority cycle
    taskList.querySelectorAll('.task-priority').forEach(badge => {
      badge.addEventListener('click', () => {
        const task = project.tasks.find(t => t.id === badge.dataset.id);
        if (task) {
          const idx = PRIORITIES.indexOf(task.priority);
          task.priority = PRIORITIES[(idx + 1) % PRIORITIES.length];
          save(); renderTasks(project);
        }
      });
    });
    // Delete task
    taskList.querySelectorAll('.task-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        project.tasks = project.tasks.filter(t => t.id !== btn.dataset.id);
        save(); renderTasks(project); renderSidebar();
      });
    });
  }

  $('#btn-add-task').addEventListener('click', () => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (!p) return;
    p.tasks.push({ id: uid(), text: 'Yeni görev', done: false, priority: 'low' });
    save(); renderTasks(p); renderSidebar();
    // Focus the new task text
    const inputs = taskList.querySelectorAll('.task-text');
    if (inputs.length) {
      const last = inputs[inputs.length - 1];
      last.focus();
      last.select();
    }
  });

  // ─── Notes ─────────────────────────────────────────────────
  function formatNoteDate(ts) {
    const d = new Date(ts);
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }

  function renderNotes(project) {
    if (!project.notes || project.notes.length === 0) {
      notesGrid.innerHTML = '';
      emptyNotes.style.display = 'block';
      return;
    }
    emptyNotes.style.display = 'none';

    // Sort newest first
    const sorted = [...project.notes].sort((a, b) => b.updatedAt - a.updatedAt);

    notesGrid.innerHTML = sorted.map(n => `
      <div class="note-card" data-id="${n.id}">
        <input class="note-title" value="${esc(n.title)}" placeholder="Başlık..." data-id="${n.id}" />
        <textarea class="note-body" placeholder="Notunuzu yazın..." data-id="${n.id}">${esc(n.body)}</textarea>
        <div class="note-footer">
          <span class="note-date">${formatNoteDate(n.updatedAt)}</span>
          <button class="note-delete" data-id="${n.id}" title="Sil">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    `).join('');

    // Title edit
    notesGrid.querySelectorAll('.note-title').forEach(input => {
      input.addEventListener('change', () => {
        const note = project.notes.find(n => n.id === input.dataset.id);
        if (note) { note.title = input.value; note.updatedAt = Date.now(); save(); }
      });
    });
    // Body edit
    notesGrid.querySelectorAll('.note-body').forEach(ta => {
      ta.addEventListener('input', () => {
        const note = project.notes.find(n => n.id === ta.dataset.id);
        if (note) { note.body = ta.value; note.updatedAt = Date.now(); save(); }
      });
    });
    // Delete
    notesGrid.querySelectorAll('.note-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        project.notes = project.notes.filter(n => n.id !== btn.dataset.id);
        save(); renderNotes(project);
      });
    });
  }

  $('#btn-add-note').addEventListener('click', () => {
    const p = data.projects.find(x => x.id === currentProjectId);
    if (!p) return;
    if (!p.notes) p.notes = [];
    const now = Date.now();
    p.notes.push({ id: uid(), title: '', body: '', createdAt: now, updatedAt: now });
    save(); renderNotes(p);
    // Focus the new note title
    const inputs = notesGrid.querySelectorAll('.note-title');
    if (inputs.length) inputs[0].focus();
  });

  // ─── Modal: New Project ─────────────────────────────────────
  function openModal() { modalOverlay.classList.add('open'); $('#input-project-name').focus(); }
  function closeModal() {
    modalOverlay.classList.remove('open');
    $('#input-project-name').value = '';
    $('#input-project-desc').value = '';
    $('#input-project-color').value = '#6c5ce7';
  }
  $('#btn-add-project').addEventListener('click', openModal);
  $('#btn-empty-add').addEventListener('click', openModal);
  $('#btn-cancel-modal').addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

  $('#btn-create-project').addEventListener('click', () => {
    const name = $('#input-project-name').value.trim();
    if (!name) { $('#input-project-name').focus(); return; }
    data.projects.push({
      id: uid(),
      name,
      description: $('#input-project-desc').value.trim(),
      color: $('#input-project-color').value,
      status: 'active',
      tasks: [],
      notes: [],
      links: [],
      createdAt: Date.now()
    });
    save();
    closeModal();
    switchView('dashboard');
  });

  // Enter key in modal
  $('#input-project-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('#btn-create-project').click(); }
  });

  // ─── Graph View (Obsidian-style) ───────────────────────────
  let graphNodes = [];
  let graphEdges = [];
  let animFrame = null;
  let dragging = null;
  let mouse = { x: 0, y: 0 };

  function renderGraph() {
    const canvas = $('#graph-canvas');
    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;

    // Resize
    function resize() {
      canvas.width = container.clientWidth * window.devicePixelRatio;
      canvas.height = container.clientHeight * window.devicePixelRatio;
      canvas.style.width = container.clientWidth + 'px';
      canvas.style.height = container.clientHeight + 'px';
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    resize();
    window.addEventListener('resize', resize);

    const W = container.clientWidth;
    const H = container.clientHeight;

    // Build nodes
    graphNodes = data.projects.map((p, i) => {
      const angle = (2 * Math.PI * i) / Math.max(data.projects.length, 1);
      const radius = Math.min(W, H) * 0.3;
      const tasksDone = p.tasks.filter(t => t.done).length;
      const taskCount = p.tasks.length;
      return {
        id: p.id,
        label: p.name,
        color: p.color,
        x: W / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 40,
        y: H / 2 + Math.sin(angle) * radius + (Math.random() - 0.5) * 40,
        vx: 0, vy: 0,
        r: 24 + taskCount * 3,
        tasksDone,
        taskCount,
        status: p.status
      };
    });

    // Build edges from links
    graphEdges = [];
    data.projects.forEach(p => {
      (p.links || []).forEach(linkId => {
        if (data.projects.find(x => x.id === linkId)) {
          graphEdges.push({ from: p.id, to: linkId });
        }
      });
    });

    // Add task nodes
    const taskNodes = [];
    data.projects.forEach(p => {
      const pNode = graphNodes.find(n => n.id === p.id);
      if (!pNode) return;
      p.tasks.forEach((t, ti) => {
        const a = (2 * Math.PI * ti) / Math.max(p.tasks.length, 1);
        const tr = 70 + Math.random() * 20;
        const tn = {
          id: t.id,
          label: t.text.length > 18 ? t.text.slice(0, 16) + '…' : t.text,
          color: t.done ? '#2ecc71' : p.color,
          x: pNode.x + Math.cos(a) * tr,
          y: pNode.y + Math.sin(a) * tr,
          vx: 0, vy: 0,
          r: 10,
          isTask: true,
          done: t.done,
          parentId: p.id
        };
        taskNodes.push(tn);
        graphEdges.push({ from: p.id, to: t.id, light: true });
      });
    });
    graphNodes = graphNodes.concat(taskNodes);

    // Physics simulation
    function simulate() {
      const k = 0.005; // spring
      const repulsion = 3000;
      const damping = 0.85;
      const centerPull = 0.002;

      graphNodes.forEach(n => {
        // Pull to center
        n.vx += (W / 2 - n.x) * centerPull;
        n.vy += (H / 2 - n.y) * centerPull;
      });

      // Repulsion between all nodes
      for (let i = 0; i < graphNodes.length; i++) {
        for (let j = i + 1; j < graphNodes.length; j++) {
          const a = graphNodes[i], b = graphNodes[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          let dist = Math.sqrt(dx * dx + dy * dy) || 1;
          let force = repulsion / (dist * dist);
          let fx = (dx / dist) * force;
          let fy = (dy / dist) * force;
          a.vx -= fx; a.vy -= fy;
          b.vx += fx; b.vy += fy;
        }
      }

      // Spring forces on edges
      graphEdges.forEach(e => {
        const a = graphNodes.find(n => n.id === e.from);
        const b = graphNodes.find(n => n.id === e.to);
        if (!a || !b) return;
        let dx = b.x - a.x, dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const idealLen = e.light ? 80 : 160;
        let force = (dist - idealLen) * k;
        let fx = (dx / dist) * force;
        let fy = (dy / dist) * force;
        a.vx += fx; a.vy += fy;
        b.vx -= fx; b.vy -= fy;
      });

      // Update positions
      graphNodes.forEach(n => {
        if (dragging && n.id === dragging.id) return;
        n.vx *= damping;
        n.vy *= damping;
        n.x += n.vx;
        n.y += n.vy;
        // Bounds
        n.x = Math.max(n.r, Math.min(W - n.r, n.x));
        n.y = Math.max(n.r, Math.min(H - n.r, n.y));
      });
    }

    // Draw
    function draw() {
      ctx.clearRect(0, 0, W, H);

      // Draw faint grid
      ctx.strokeStyle = 'rgba(255,255,255,0.02)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Edges
      graphEdges.forEach(e => {
        const a = graphNodes.find(n => n.id === e.from);
        const b = graphNodes.find(n => n.id === e.to);
        if (!a || !b) return;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = e.light ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.15)';
        ctx.lineWidth = e.light ? 1 : 1.5;
        ctx.stroke();
      });

      // Nodes
      graphNodes.forEach(n => {
        // Glow
        if (!n.isTask) {
          const gradient = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 2.5);
          gradient.addColorStop(0, n.color + '30');
          gradient.addColorStop(1, 'transparent');
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.isTask ? (n.done ? '#2ecc7140' : n.color + '30') : n.color + '60';
        ctx.fill();
        ctx.strokeStyle = n.color;
        ctx.lineWidth = n.isTask ? 1 : 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = '#e4e4ed';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (n.isTask) {
          ctx.font = '10px Inter, sans-serif';
          ctx.fillText(n.label, n.x, n.y + n.r + 14);
        } else {
          ctx.font = '600 13px Inter, sans-serif';
          ctx.fillText(n.label, n.x, n.y + n.r + 18);
          // Task count
          ctx.font = '11px Inter, sans-serif';
          ctx.fillStyle = '#7f7f9a';
          ctx.fillText(`${n.tasksDone}/${n.taskCount}`, n.x, n.y);
        }
      });
    }

    function loop() {
      simulate();
      draw();
      animFrame = requestAnimationFrame(loop);
    }
    if (animFrame) cancelAnimationFrame(animFrame);
    loop();

    // Interaction: Drag nodes
    canvas.onmousedown = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      dragging = graphNodes.find(n => {
        const dx = n.x - mouse.x, dy = n.y - mouse.y;
        return Math.sqrt(dx * dx + dy * dy) < n.r + 5;
      });
    };
    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      if (dragging) { dragging.x = mouse.x; dragging.y = mouse.y; dragging.vx = 0; dragging.vy = 0; }
      // Cursor
      const hover = graphNodes.find(n => {
        const dx = n.x - mouse.x, dy = n.y - mouse.y;
        return Math.sqrt(dx * dx + dy * dy) < n.r + 5;
      });
      canvas.style.cursor = hover ? 'grab' : 'default';
    };
    canvas.onmouseup = () => {
      if (dragging && !dragging.isTask) {
        // Double click to open
      }
      dragging = null;
    };
    // Double-click to open project
    canvas.ondblclick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const node = graphNodes.find(n => {
        if (n.isTask) return false;
        const dx = n.x - mx, dy = n.y - my;
        return Math.sqrt(dx * dx + dy * dy) < n.r + 5;
      });
      if (node) openProject(node.id);
    };
  }

  // ─── Analytics (Chart.js) ──────────────────────────────────
  let chartInstances = {};
  let analyticsTab = 'general'; // 'general' or project id

  function destroyCharts() {
    Object.values(chartInstances).forEach(c => { if (c) c.destroy(); });
    chartInstances = {};
  }

  function renderAnalytics() {
    destroyCharts();

    // Check if Chart.js is available
    if (typeof Chart === 'undefined') {
      const contentEl = $('#analytics-tab-content');
      contentEl.innerHTML = `<div class="empty-state"><p>Chart.js yüklenemedi. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.</p></div>`;
      return;
    }

    try {
      Chart.defaults.color = '#7f7f9a';
      Chart.defaults.font.family = 'Inter, sans-serif';
    } catch(e) { console.error('Chart.js init error:', e); }

    // ── Build tab bar ──
    const tabsEl = $('#analytics-tabs');
    const contentEl = $('#analytics-tab-content');

    tabsEl.innerHTML = `<button class="analytics-tab-btn ${analyticsTab === 'general' ? 'active' : ''}" data-tab="general">📊 Genel</button>` +
      data.projects.map(p =>
        `<button class="analytics-tab-btn ${analyticsTab === p.id ? 'active' : ''}" data-tab="${p.id}">` +
        `<span class="tab-dot" style="background:${p.color}"></span>${esc(p.name)}</button>`
      ).join('');

    tabsEl.querySelectorAll('.analytics-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        analyticsTab = btn.dataset.tab;
        renderAnalytics();
      });
    });

    // ── Render content based on tab ──
    if (analyticsTab === 'general') {
      renderGeneralAnalytics(contentEl);
    } else {
      const project = data.projects.find(p => p.id === analyticsTab);
      if (project) {
        renderProjectAnalytics(contentEl, project);
      } else {
        analyticsTab = 'general';
        renderGeneralAnalytics(contentEl);
      }
    }
  }

  // ── General Analytics (all projects) ──
  function renderGeneralAnalytics(container) {
    const totalProjects = data.projects.length;
    const activeCount = data.projects.filter(p => p.status === 'active').length;
    const totalTasks = data.projects.reduce((s, p) => s + p.tasks.length, 0);
    const doneTasks = data.projects.reduce((s, p) => s + p.tasks.filter(t => t.done).length, 0);
    const pausedCount = data.projects.filter(p => p.status === 'paused').length;
    const doneProjectCount = data.projects.filter(p => p.status === 'done').length;
    const pendingTasks = totalTasks - doneTasks;

    container.innerHTML = `
      <div class="analytics-summary">
        <div class="stat-card"><span class="stat-value">${totalProjects}</span><span class="stat-label">Toplam Proje</span></div>
        <div class="stat-card"><span class="stat-value">${activeCount}</span><span class="stat-label">Aktif Proje</span></div>
        <div class="stat-card"><span class="stat-value">${totalTasks}</span><span class="stat-label">Toplam Görev</span></div>
        <div class="stat-card"><span class="stat-value">${totalTasks > 0 ? Math.round(doneTasks / totalTasks * 100) : 0}%</span><span class="stat-label">Tamamlanma</span></div>
      </div>
      <div class="analytics-grid">
        <div class="chart-card">
          <h3>Proje Durumları</h3>
          <div class="chart-wrap"><canvas id="chart-project-status"></canvas></div>
        </div>
        <div class="chart-card">
          <h3>Görev Tamamlanma</h3>
          <div class="chart-wrap"><canvas id="chart-task-completion"></canvas></div>
        </div>
        <div class="chart-card chart-wide">
          <h3>Proje Bazlı İlerleme</h3>
          <div class="chart-wrap chart-wrap-wide"><canvas id="chart-per-project"></canvas></div>
        </div>
        <div class="chart-card">
          <h3>Öncelik Dağılımı</h3>
          <div class="chart-wrap"><canvas id="chart-priority"></canvas></div>
        </div>
      </div>`;

    try {
    // 1) Project Status Doughnut
    chartInstances.projectStatus = new Chart($('#chart-project-status'), {
      type: 'doughnut',
      data: {
        labels: ['Aktif', 'Beklemede', 'Tamamlandı'],
        datasets: [{
          data: [activeCount, pausedCount, doneProjectCount],
          backgroundColor: ['#6c5ce7', '#f39c12', '#2ecc71'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });

    // 2) Task Completion Doughnut
    chartInstances.taskCompletion = new Chart($('#chart-task-completion'), {
      type: 'doughnut',
      data: {
        labels: ['Tamamlanan', 'Bekleyen'],
        datasets: [{
          data: [doneTasks, pendingTasks],
          backgroundColor: ['#2ecc71', '#e74c5c'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });

    // 3) Per-Project Bar Chart
    const projectNames = data.projects.map(p => p.name.length > 14 ? p.name.slice(0, 12) + '…' : p.name);
    const projectDone = data.projects.map(p => p.tasks.filter(t => t.done).length);
    const projectPending = data.projects.map(p => p.tasks.filter(t => !t.done).length);
    chartInstances.perProject = new Chart($('#chart-per-project'), {
      type: 'bar',
      data: {
        labels: projectNames,
        datasets: [
          { label: 'Tamamlanan', data: projectDone, backgroundColor: '#2ecc71', borderRadius: 4 },
          { label: 'Bekleyen', data: projectPending, backgroundColor: '#e74c5c80', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: {
          x: { grid: { color: '#2a2a3a40' }, stacked: true },
          y: { grid: { color: '#2a2a3a40' }, stacked: true, beginAtZero: true, ticks: { stepSize: 1 } }
        },
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });

    // 4) Priority Doughnut
    const lowP = data.projects.reduce((s, p) => s + p.tasks.filter(t => t.priority === 'low').length, 0);
    const midP = data.projects.reduce((s, p) => s + p.tasks.filter(t => t.priority === 'mid').length, 0);
    const highP = data.projects.reduce((s, p) => s + p.tasks.filter(t => t.priority === 'high').length, 0);
    chartInstances.priority = new Chart($('#chart-priority'), {
      type: 'doughnut',
      data: {
        labels: ['Düşük', 'Orta', 'Yüksek'],
        datasets: [{
          data: [lowP, midP, highP],
          backgroundColor: ['#2ecc71', '#f39c12', '#e74c5c'],
          borderWidth: 2,
          borderColor: '#18181f',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '55%',
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });
    } catch(e) { console.error('General analytics chart error:', e); }
  }

  // ── Per-Project Analytics ──
  function renderProjectAnalytics(container, project) {
    const totalTasks = project.tasks.length;
    const doneTasks = project.tasks.filter(t => t.done).length;
    const pendingTasks = totalTasks - doneTasks;
    const pct = totalTasks > 0 ? Math.round(doneTasks / totalTasks * 100) : 0;
    const statusText = { active: 'Aktif', paused: 'Beklemede', done: 'Tamamlandı' }[project.status];
    const lowP = project.tasks.filter(t => t.priority === 'low').length;
    const midP = project.tasks.filter(t => t.priority === 'mid').length;
    const highP = project.tasks.filter(t => t.priority === 'high').length;

    container.innerHTML = `
      <div class="analytics-summary">
        <div class="stat-card"><span class="stat-value">${statusText}</span><span class="stat-label">Durum</span></div>
        <div class="stat-card"><span class="stat-value">${totalTasks}</span><span class="stat-label">Toplam Görev</span></div>
        <div class="stat-card"><span class="stat-value">${doneTasks}</span><span class="stat-label">Tamamlanan</span></div>
        <div class="stat-card"><span class="stat-value">${pct}%</span><span class="stat-label">Tamamlanma</span></div>
      </div>
      <div class="analytics-grid">
        <div class="chart-card">
          <h3>Görev Durumu</h3>
          <div class="chart-wrap"><canvas id="chart-proj-task-status"></canvas></div>
        </div>
        <div class="chart-card">
          <h3>Öncelik Dağılımı</h3>
          <div class="chart-wrap"><canvas id="chart-proj-priority"></canvas></div>
        </div>
        <div class="chart-card chart-wide">
          <h3>Görev Detayları</h3>
          <div class="chart-wrap chart-wrap-wide"><canvas id="chart-proj-task-detail"></canvas></div>
        </div>
      </div>`;

    try {
    // 1) Task Status Doughnut
    chartInstances.projTaskStatus = new Chart($('#chart-proj-task-status'), {
      type: 'doughnut',
      data: {
        labels: ['Tamamlanan', 'Bekleyen'],
        datasets: [{
          data: [doneTasks, pendingTasks],
          backgroundColor: ['#2ecc71', '#e74c5c'],
          borderWidth: 2,
          borderColor: '#18181f',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });

    // 2) Priority Doughnut
    chartInstances.projPriority = new Chart($('#chart-proj-priority'), {
      type: 'doughnut',
      data: {
        labels: ['Düşük', 'Orta', 'Yüksek'],
        datasets: [{
          data: [lowP, midP, highP],
          backgroundColor: ['#2ecc71', '#f39c12', '#e74c5c'],
          borderWidth: 2,
          borderColor: '#18181f',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '55%',
        plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
      }
    });

    // 3) Task Detail Horizontal Bar (per task: done/undone with priority color)
    const taskLabels = project.tasks.map(t => t.text.length > 20 ? t.text.slice(0, 18) + '…' : t.text);
    const taskDoneData = project.tasks.map(t => t.done ? 1 : 0);
    const taskPendingData = project.tasks.map(t => t.done ? 0 : 1);
    const prioColors = { low: '#2ecc71', mid: '#f39c12', high: '#e74c5c' };
    const taskBgColors = project.tasks.map(t => t.done ? '#2ecc7180' : (prioColors[t.priority] || '#e74c5c') + '60');
    const taskBorderColors = project.tasks.map(t => t.done ? '#2ecc71' : (prioColors[t.priority] || '#e74c5c'));

    if (project.tasks.length > 0) {
      chartInstances.projTaskDetail = new Chart($('#chart-proj-task-detail'), {
        type: 'bar',
        data: {
          labels: taskLabels,
          datasets: [
            {
              label: 'Tamamlanan',
              data: taskDoneData,
              backgroundColor: '#2ecc71',
              borderRadius: 4
            },
            {
              label: 'Bekleyen',
              data: taskPendingData,
              backgroundColor: taskBgColors,
              borderColor: taskBorderColors,
              borderWidth: 1,
              borderRadius: 4
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true, maintainAspectRatio: false,
          scales: {
            x: { grid: { color: '#2a2a3a40' }, stacked: true, display: false, max: 1 },
            y: { grid: { color: '#2a2a3a40' }, stacked: true }
          },
          plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
        }
      });
    }
    } catch(e) { console.error('Project analytics chart error:', e); }
  }

  // ─── AI Assistant (Local Rule Engine) ──────────────────────
  function renderAI() {
    const tips = generateTips();
    const tipsEl = $('#ai-tips');
    if (tips.length === 0) {
      tipsEl.innerHTML = `
        <div class="ai-tip-card">
          <div class="ai-tip-icon tip-info">\ud83d\udca1</div>
          <div class="ai-tip-content">
            <div class="ai-tip-title">Hen\u00fcz veri yok</div>
            <div class="ai-tip-text">Proje ve g\u00f6rev ekledik\u00e7e, AI asistan size ki\u015fiselle\u015ftirilmi\u015f \u00f6neriler sunacak.</div>
          </div>
        </div>`;
      return;
    }
    // Shuffle and take up to 6 tips
    const shuffled = tips.sort(() => Math.random() - 0.5).slice(0, 6);
    tipsEl.innerHTML = shuffled.map(t => `
      <div class="ai-tip-card">
        <div class="ai-tip-icon ${t.iconClass}">${t.icon}</div>
        <div class="ai-tip-content">
          <div class="ai-tip-title">${t.title}</div>
          <div class="ai-tip-text">${t.text}</div>
        </div>
      </div>
    `).join('');
  }

  $('#btn-ai-refresh').addEventListener('click', () => renderAI());

  function generateTips() {
    const tips = [];
    const projects = data.projects;
    if (projects.length === 0) return tips;

    const totalTasks = projects.reduce((s, p) => s + p.tasks.length, 0);
    const doneTasks = projects.reduce((s, p) => s + p.tasks.filter(t => t.done).length, 0);
    const activeProjects = projects.filter(p => p.status === 'active');
    const pausedProjects = projects.filter(p => p.status === 'paused');
    const doneProjects = projects.filter(p => p.status === 'done');
    const completionRate = totalTasks > 0 ? Math.round(doneTasks / totalTasks * 100) : 0;

    // 1. Completion rate feedback
    if (completionRate >= 80) {
      tips.push({ icon: '\ud83c\udf1f', iconClass: 'tip-star', title: 'Harika ilerleme!', text: `G\u00f6revlerinizin %${completionRate}'\u0131n\u0131 tamamlad\u0131n\u0131z. Bu m\u00fcthi\u015f bir oran \u2014 b\u00f6yle devam edin!` });
    } else if (completionRate >= 50) {
      tips.push({ icon: '\ud83d\udcaa', iconClass: 'tip-info', title: 'Yar\u0131 yolda!', text: `Tamamlanma oran\u0131n\u0131z %${completionRate}. G\u00fcnl\u00fck k\u00fc\u00e7\u00fck ad\u0131mlar at\u0131n, hedeflerinize daha \u00e7abuk ula\u015f\u0131rs\u0131n\u0131z.` });
    } else if (completionRate > 0) {
      tips.push({ icon: '\u26a0\ufe0f', iconClass: 'tip-warning', title: 'Biraz daha odaklan\u0131n', text: `Tamamlanma oran\u0131n\u0131z %${completionRate}. G\u00f6revleri \u00f6ncelik s\u0131ras\u0131na koyun ve en \u00f6nemlilere odaklan\u0131n.` });
    }

    // 2. Too many active projects
    if (activeProjects.length > 5) {
      tips.push({ icon: '\ud83c\udfaf', iconClass: 'tip-warning', title: '\u00c7ok fazla aktif proje', text: `${activeProjects.length} aktif projeniz var. Odaklanmak i\u00e7in baz\u0131lar\u0131n\u0131 \u201cBeklemede\u201d durumuna al\u0131p 2-3 projeye yo\u011funla\u015fman\u0131z daha verimli olabilir.` });
    }

    // 3. Paused projects
    if (pausedProjects.length > 0) {
      const names = pausedProjects.map(p => p.name).join(', ');
      tips.push({ icon: '\u23f8\ufe0f', iconClass: 'tip-info', title: 'Bekleyen projeler var', text: `\u015eu projeler beklemede: ${names}. Bunlar\u0131 tekrar aktifle\u015ftirmeyi veya tamam\u0131yla b\u0131rakmay\u0131 de\u011ferlendirin.` });
    }

    // 4. Projects with no tasks
    const noTaskProjects = projects.filter(p => p.tasks.length === 0 && p.status !== 'done');
    if (noTaskProjects.length > 0) {
      tips.push({ icon: '\ud83d\udcdd', iconClass: 'tip-warning', title: 'G\u00f6revsiz projeler', text: `\u201c${noTaskProjects[0].name}\u201d projesinde hen\u00fcz g\u00f6rev yok. Projeyi k\u00fc\u00e7\u00fck g\u00f6revlere b\u00f6lmek ba\u015flamay\u0131 kolayla\u015ft\u0131r\u0131r.` });
    }

    // 5. High priority tasks
    const highPrioTasks = projects.reduce((s, p) => s + p.tasks.filter(t => t.priority === 'high' && !t.done).length, 0);
    if (highPrioTasks > 3) {
      tips.push({ icon: '\ud83d\udd25', iconClass: 'tip-danger', title: '\u00c7ok fazla y\u00fcksek \u00f6ncelikli g\u00f6rev', text: `${highPrioTasks} y\u00fcksek \u00f6ncelikli g\u00f6rev bekliyor. Her \u015fey \u00f6ncelikli olunca hi\u00e7bir \u015fey \u00f6ncelikli olmaz \u2014 en kritik 1-2 tanesini se\u00e7ip odaklan\u0131n.` });
    } else if (highPrioTasks > 0) {
      tips.push({ icon: '\u2757', iconClass: 'tip-danger', title: '\u00d6ncelikli g\u00f6revler', text: `${highPrioTasks} y\u00fcksek \u00f6ncelikli g\u00f6rev var. Bunlar\u0131 g\u00fcn\u00fcn en enerjik saatinde halletmeye \u00e7al\u0131\u015f\u0131n.` });
    }

    // 6. Completed projects celebration
    if (doneProjects.length > 0) {
      tips.push({ icon: '\ud83c\udfc6', iconClass: 'tip-success', title: 'Tebrikler!', text: `${doneProjects.length} proje tamamland\u0131. Ba\u015far\u0131lar\u0131n\u0131z\u0131 kutlamay\u0131 unutmay\u0131n \u2014 motivasyon i\u00e7in \u00f6nemli!` });
    }

    // 7. Projects almost done
    projects.forEach(p => {
      if (p.tasks.length >= 3 && p.status !== 'done') {
        const pDone = p.tasks.filter(t => t.done).length;
        const pct = Math.round(pDone / p.tasks.length * 100);
        if (pct >= 80 && pct < 100) {
          tips.push({ icon: '\ud83d\ude80', iconClass: 'tip-success', title: `\u201c${p.name}\u201d neredeyse bitti!`, text: `Bu projede %${pct} ilerleme var. Son birka\u00e7 g\u00f6revi tamamlayarak projeyi bitirebilirsiniz.` });
        }
      }
    });

    // 8. Unlinked projects
    const unlinked = projects.filter(p => !p.links || p.links.length === 0);
    if (unlinked.length > 1 && projects.length > 2) {
      tips.push({ icon: '\ud83d\udd17', iconClass: 'tip-info', title: 'Projeleri ba\u011flay\u0131n', text: 'Projeler aras\u0131 ba\u011flant\u0131lar kurmak, graf g\u00f6r\u00fcn\u00fcm\u00fcnde ili\u015fkileri g\u00f6rmenize ve b\u00fcy\u00fck resmi anlamam\u0131za yard\u0131mc\u0131 olur.' });
    }

    // 9. Note-less projects
    const noNoteProjects = projects.filter(p => (!p.notes || p.notes.length === 0) && p.status === 'active');
    if (noNoteProjects.length > 0) {
      tips.push({ icon: '\ud83d\uddd2\ufe0f', iconClass: 'tip-info', title: 'Not ekleyin', text: `\u201c${noNoteProjects[0].name}\u201d projesine not eklemek fikirleri kaydetmeye ve sonu\u00e7 d\u00f6n\u00fc\u015f\u00fcm\u00fc yapmaya yard\u0131mc\u0131 olur.` });
    }

    // 10. General productivity tips (always available)
    const generalTips = [
      { icon: '\u23f0', iconClass: 'tip-info', title: 'Pomodoro Tekni\u011fi', text: '25 dakika \u00e7al\u0131\u015f, 5 dakika mola verin. Her 4 turda 15-30 dakika uzun mola yap\u0131n. Odaklanma ve verimlilik artar.' },
      { icon: '\ud83c\udf05', iconClass: 'tip-star', title: 'Sabah Rutini', text: 'G\u00fcne ba\u015flarken en zor g\u00f6revi ilk yap\u0131n (\u201cEat the Frog\u201d y\u00f6ntemi). G\u00fcn i\u00e7inde motivasyonunuz artacak.' },
      { icon: '\ud83d\udcca', iconClass: 'tip-info', title: 'Haftal\u0131k G\u00f6zden Ge\u00e7irme', text: 'Her hafta sonu 15 dakika ay\u0131r\u0131p projelerinizi g\u00f6zden ge\u00e7irin. Tamamlanmayan g\u00f6revleri ertelemek yerine b\u00f6l\u00fcn.' },
      { icon: '\ud83e\udde0', iconClass: 'tip-star', title: '2 Dakika Kural\u0131', text: 'E\u011fer bir g\u00f6rev 2 dakikadan az s\u00fcrece\u011fse, hemen yap\u0131n. Ertelemek daha fazla enerji harcat\u0131r.' },
      { icon: '\ud83d\udcdd', iconClass: 'tip-info', title: '\u00d6\u011frenilmi\u015f Dersler', text: 'Tamamlanan projelere bir \u201c\u00d6\u011frendiklerim\u201d notu ekleyin. Gelecekte benzer projelerde size rehber olacak.' },
      { icon: '\ud83c\udfaf', iconClass: 'tip-warning', title: 'SMART Hedefler', text: 'G\u00f6revlerinizi Spesifik, \u00d6l\u00e7\u00fclebilir, Ula\u015f\u0131labilir, \u0130lgili ve Zamanl\u0131 (SMART) olarak tan\u0131mlay\u0131n.' }
    ];
    // Pick 1-2 general tips
    const gt = generalTips.sort(() => Math.random() - 0.5).slice(0, 2);
    tips.push(...gt);

    return tips;
  }

  // ─── Save Helper ───────────────────────────────────────────
  function save() {
    saveData(data);
    renderSidebar();
  }

  // ─── Escape HTML ───────────────────────────────────────────
  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  // ─── Export / Import Data ──────────────────────────────────
  $('#btn-export-data').addEventListener('click', () => {
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proje_kontrol_yedek_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  $('#btn-import-data').addEventListener('click', () => {
    $('#input-import-data').click();
  });

  $('#input-import-data').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        if (importedData && Array.isArray(importedData.projects)) {
          data = importedData;
          saveData(data);
          renderSidebar();
          switchView('dashboard');
          alert('Veriler başarıyla içe aktarıldı.');
        } else {
          alert('Geçersiz dosya formatı. Lütfen doğru bir JSON dosyası seçin.');
        }
      } catch (err) {
        console.error('Import error:', err);
        alert('Dosya okunurken bir hata oluştu.');
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  });

  // ─── Init ──────────────────────────────────────────────────
  renderSidebar();
  switchView('dashboard');

  // ─── Keyboard Shortcuts ────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    // Ctrl+N: New project
    if (e.ctrlKey && e.key === 'n') { e.preventDefault(); openModal(); }
    // Escape: Close modal or go back
    if (e.key === 'Escape') {
      if (modalOverlay.classList.contains('open')) closeModal();
      else if (currentView === 'project') switchView('dashboard');
    }
  });

})();
