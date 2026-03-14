const STORAGE_KEY = "wbv_data";
const SESSION_KEY = "wbv_session";

const defaultData = {
  admin: { email: "admin@wastebin.ai", password: "admin123", name: "Administrator" },
  cleaners: [
    { id: "c1", name: "Cleaner 1", email: "cleaner1@wastebin.ai", password: "clean1", team: "Team A", available: false, resolved: 0 },
    { id: "c2", name: "Cleaner 2", email: "cleaner2@wastebin.ai", password: "clean2", team: "Team A", available: false, resolved: 0 },
    { id: "c3", name: "Cleaner 3", email: "cleaner3@wastebin.ai", password: "clean3", team: "Team B", available: false, resolved: 0 },
    { id: "c4", name: "Cleaner 4", email: "cleaner4@wastebin.ai", password: "clean4", team: "Team B", available: true, resolved: 1 }
  ],
  bins: [
    { id: "b1", name: "Bin A - Entrance Hall", location: "Floor 1 - Main Entrance", fillLevel: 94, confidence: 95.5 },
    { id: "b2", name: "Bin B - Cafeteria", location: "Floor 2 - Cafeteria", fillLevel: 88, confidence: 93.7 },
    { id: "b3", name: "Bin C - Office Wing", location: "Floor 3 - Office Area", fillLevel: 48, confidence: 96.1 },
    { id: "b4", name: "Bin D - Parking", location: "Basement - Parking Lot", fillLevel: 22, confidence: 93.6 },
    { id: "b5", name: "Bin E - Rooftop", location: "Floor 5 - Rooftop", fillLevel: 83, confidence: 88.8 }
  ],
  alerts: [
    { id: 7, bin: "Bin A - Entrance Hall", level: "CRITICAL", message: "Bin 1 est CRITICAL (94%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:21" },
    { id: 6, bin: "Bin B - Cafeteria", level: "FULL", message: "Bin 2 est FULL (88%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:20" },
    { id: 5, bin: "Bin C - Office Wing", level: "CRITICAL", message: "Bin 8 est CRITICAL (99%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:17" },
    { id: 4, bin: "Bin A - Entrance Hall", level: "FULL", message: "Bin 6 est FULL (85%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:17" },
    { id: 3, bin: "Bin E - Rooftop", level: "FULL", message: "Bin 5 est FULL (84%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:16" },
    { id: 2, bin: "Bin C - Office Wing", level: "CRITICAL", message: "Bin 3 est CRITICAL (97%).", status: "pending", assignedTo: null, createdAt: "2026-03-07 16:16" },
    { id: 1, bin: "Bin E - Rooftop", level: "CRITICAL", message: "Bin 10 est CRITICAL (100%).", status: "in_progress", assignedTo: "c4", createdAt: "2026-03-07 16:15" }
  ]
};

const statusLabel = {
  pending: "En attente",
  in_progress: "En cours",
  done: "Terminée"
};

function getData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
    return structuredClone(defaultData);
  }
  return JSON.parse(raw);
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

function setSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function levelToBadge(level) {
  const v = level.toLowerCase();
  const map = { critical: "badge-critical", full: "badge-full", high: "badge-high", medium: "badge-medium", low: "badge-low", empty: "badge-empty" };
  return map[v] || "badge-low";
}

function statusToBadge(status) {
  if (status === "done") return "badge-done";
  if (status === "in_progress") return "badge-progress";
  return "badge-pending";
}

function initialOf(name) {
  return String(name || "C").trim().charAt(0).toUpperCase();
}

function setupLogout() {
  const btn = document.getElementById("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    clearSession();
    location.href = "index.html";
  });
}

function setupNav(titleElementId) {
  const titleEl = document.getElementById(titleElementId);
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(x => x.classList.remove("active"));
      btn.classList.add("active");

      document.querySelectorAll(".page-section").forEach(sec => sec.classList.remove("active"));
      const target = btn.getAttribute("data-target");
      document.getElementById(target)?.classList.add("active");

      if (titleEl) {
        titleEl.textContent = btn.textContent.trim();
      }
    });
  });
}

function loginPage() {
  const form = document.getElementById("loginForm");
  const errorEl = document.getElementById("loginError");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = getData();
    const email = String(form.email.value).toLowerCase().trim();
    const password = String(form.password.value);

    if (email === data.admin.email && password === data.admin.password) {
      setSession({ role: "admin", id: "admin", name: data.admin.name });
      location.href = "admin.html";
      return;
    }

    const cleaner = data.cleaners.find(c => c.email.toLowerCase() === email && c.password === password);
    if (cleaner) {
      setSession({ role: "cleaner", id: cleaner.id, name: cleaner.name });
      location.href = "cleaner.html";
      return;
    }

    errorEl.textContent = "Identifiants invalides.";
  });
}

function renderAdmin() {
  const session = getSession();
  if (!session || session.role !== "admin") {
    location.href = "index.html";
    return;
  }

  setupLogout();
  setupNav("sectionTitle");
  const db = getData();

  const critical = db.bins.filter(b => b.fillLevel >= 85).length;
  const openAlerts = db.alerts.filter(a => a.status !== "done").length;
  const available = db.cleaners.filter(c => c.available).length;

  const statsCards = document.getElementById("statsCards");
  statsCards.innerHTML = [
    { label: "Total Bins", value: db.bins.length },
    { label: "Critical Bins", value: critical },
    { label: "Open Alerts", value: openAlerts },
    { label: "Team Available", value: available }
  ].map(s => `<div class="stat"><p>${s.label}</p><strong>${s.value}</strong></div>`).join("");

  document.getElementById("binOverview").innerHTML = db.bins.map(bin => `
    <div class="list-item">
      <strong>${bin.name}</strong>
      <small>${bin.location}</small>
      <div class="progress"><span style="width:${bin.fillLevel}%"></span></div>
      <small>${bin.fillLevel}%</small>
    </div>
  `).join("");

  document.getElementById("recentAlerts").innerHTML = db.alerts.slice(0, 5).map(alert => `
    <div class="list-item" style="border-left-color:${alert.level === "CRITICAL" ? "#ef4444" : "#f59e0b"}">
      <strong>${alert.bin}</strong>
      <small>${alert.message}</small>
      <span class="badge ${statusToBadge(alert.status)}">${statusLabel[alert.status]}</span>
    </div>
  `).join("");

  document.getElementById("monitoringGrid").innerHTML = db.bins.map(bin => {
    const label = bin.fillLevel >= 90 ? "CRITICAL" : bin.fillLevel >= 80 ? "FULL" : bin.fillLevel >= 50 ? "MEDIUM" : bin.fillLevel >= 20 ? "LOW" : "EMPTY";
    return `
      <div class="monitor-card">
        <strong>${bin.name}</strong>
        <small>${bin.location}</small>
        <div class="progress"><span style="width:${bin.fillLevel}%"></span></div>
        <div class="inline-actions">
          <span class="badge ${levelToBadge(label)}">${label}</span>
          <span>${bin.fillLevel}%</span>
          <span>Conf. ${bin.confidence}%</span>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("predictionRows").innerHTML = db.bins.map((bin, idx) => {
    const label = bin.fillLevel >= 90 ? "CRITICAL" : bin.fillLevel >= 80 ? "FULL" : bin.fillLevel >= 50 ? "MEDIUM" : bin.fillLevel >= 20 ? "LOW" : "EMPTY";
    return `
      <tr>
        <td>#${50 - idx}</td>
        <td>${bin.name}</td>
        <td>${bin.fillLevel}%</td>
        <td><span class="badge ${levelToBadge(label)}">${label}</span></td>
        <td>${bin.confidence}%</td>
      </tr>
    `;
  }).join("");

  const cleanersOptions = db.cleaners
    .map(c => `<option value="${c.id}">${c.name} (${c.team})</option>`)
    .join("");

  const alertRows = document.getElementById("alertRows");
  alertRows.innerHTML = db.alerts.map(alert => {
    const assigned = db.cleaners.find(c => c.id === alert.assignedTo);
    return `
      <tr>
        <td>#${alert.id}</td>
        <td>${alert.bin}</td>
        <td><span class="badge ${levelToBadge(alert.level)}">${alert.level}</span></td>
        <td>${alert.message}</td>
        <td><span class="badge ${statusToBadge(alert.status)}">${statusLabel[alert.status]}</span></td>
        <td>${assigned ? assigned.name : "Non assigné"}</td>
        <td>
          <div class="inline-actions">
            <select id="assign-${alert.id}">
              <option value="">Choisir cleaner</option>
              ${cleanersOptions}
            </select>
            <button class="small-btn" data-action="assign" data-alert-id="${alert.id}">Assigner</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  alertRows.querySelectorAll("button[data-action='assign']").forEach(btn => {
    btn.addEventListener("click", () => {
      const alertId = Number(btn.getAttribute("data-alert-id"));
      const select = document.getElementById(`assign-${alertId}`);
      const cleanerId = select.value;
      if (!cleanerId) return;

      const data = getData();
      const alert = data.alerts.find(a => a.id === alertId);
      if (!alert) return;

      alert.assignedTo = cleanerId;
      if (alert.status === "pending") alert.status = "in_progress";
      saveData(data);
      renderAdmin();
    });
  });

  const teamRows = document.getElementById("teamRows");
  teamRows.innerHTML = db.cleaners.map(c => {
    const active = db.alerts.filter(a => a.assignedTo === c.id && a.status !== "done").length;
    return `
      <tr>
        <td>${c.name}</td>
        <td>${c.email}</td>
        <td>${c.team}</td>
        <td><span class="badge ${c.available ? "badge-available" : "badge-unavailable"}">${c.available ? "Available" : "Unavailable"}</span></td>
        <td>${active}</td>
        <td>${c.resolved}</td>
        <td><button class="small-btn" data-toggle-cleaner="${c.id}">${c.available ? "Set Unavailable" : "Set Available"}</button></td>
      </tr>
    `;
  }).join("");

  teamRows.querySelectorAll("button[data-toggle-cleaner]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-toggle-cleaner");
      const data = getData();
      const cleaner = data.cleaners.find(c => c.id === id);
      if (!cleaner) return;
      cleaner.available = !cleaner.available;
      saveData(data);
      renderAdmin();
    });
  });

  document.getElementById("profileCards").innerHTML = db.cleaners.map(c => {
    const active = db.alerts.filter(a => a.assignedTo === c.id && a.status !== "done").length;
    return `
      <div class="profile-card">
        <div class="self-card-top">
          <div class="avatar">${initialOf(c.name)}</div>
          <div>
            <strong>${c.name}</strong><br>
            <small>${c.email}</small>
          </div>
        </div>
        <p>Team: <strong>${c.team}</strong></p>
        <p>Disponibilité: <span class="badge ${c.available ? "badge-available" : "badge-unavailable"}">${c.available ? "Available" : "Unavailable"}</span></p>
        <p>Alertes actives: ${active}</p>
        <p>Résolues: ${c.resolved}</p>
      </div>
    `;
  }).join("");
}

function renderCleaner() {
  const session = getSession();
  if (!session || session.role !== "cleaner") {
    location.href = "index.html";
    return;
  }

  setupLogout();
  setupNav("cleanerTitle");

  const db = getData();
  const cleaner = db.cleaners.find(c => c.id === session.id);
  if (!cleaner) {
    clearSession();
    location.href = "index.html";
    return;
  }

  document.getElementById("cleanerNameSidebar").textContent = cleaner.name;

  const selfCard = document.getElementById("selfCard");
  selfCard.innerHTML = `
    <div class="card-header"><h3>${cleaner.name}</h3></div>
    <div class="self-card-top">
      <div class="avatar">${initialOf(cleaner.name)}</div>
      <div>
        <p>${cleaner.team}</p>
        <small>${cleaner.email}</small>
      </div>
    </div>
    <p>Disponibilité actuelle: <span class="badge ${cleaner.available ? "badge-available" : "badge-unavailable"}">${cleaner.available ? "Available" : "Unavailable"}</span></p>
    <button id="toggleMe" class="btn-primary">${cleaner.available ? "Me rendre indisponible" : "Me rendre disponible"}</button>
  `;

  document.getElementById("toggleMe")?.addEventListener("click", () => {
    const data = getData();
    const me = data.cleaners.find(c => c.id === cleaner.id);
    if (!me) return;
    me.available = !me.available;
    saveData(data);
    renderCleaner();
  });

  const myAlerts = db.alerts.filter(a => a.assignedTo === cleaner.id);
  const myAlertRows = document.getElementById("myAlertRows");

  if (!myAlerts.length) {
    myAlertRows.innerHTML = `<tr><td colspan="6">Aucune alerte assignée pour le moment.</td></tr>`;
  } else {
    myAlertRows.innerHTML = myAlerts.map(alert => `
      <tr>
        <td>#${alert.id}</td>
        <td>${alert.bin}</td>
        <td><span class="badge ${levelToBadge(alert.level)}">${alert.level}</span></td>
        <td>${alert.message}</td>
        <td><span class="badge ${statusToBadge(alert.status)}">${statusLabel[alert.status]}</span></td>
        <td>
          <select data-alert-status="${alert.id}">
            <option value="pending" ${alert.status === "pending" ? "selected" : ""}>En attente</option>
            <option value="in_progress" ${alert.status === "in_progress" ? "selected" : ""}>En cours</option>
            <option value="done" ${alert.status === "done" ? "selected" : ""}>Terminée</option>
          </select>
        </td>
      </tr>
    `).join("");

    myAlertRows.querySelectorAll("select[data-alert-status]").forEach(select => {
      select.addEventListener("change", () => {
        const alertId = Number(select.getAttribute("data-alert-status"));
        const nextStatus = select.value;

        const data = getData();
        const target = data.alerts.find(a => a.id === alertId && a.assignedTo === cleaner.id);
        const me = data.cleaners.find(c => c.id === cleaner.id);
        if (!target || !me) return;

        const wasDone = target.status === "done";
        target.status = nextStatus;
        if (!wasDone && nextStatus === "done") me.resolved += 1;
        if (wasDone && nextStatus !== "done") me.resolved = Math.max(0, me.resolved - 1);

        saveData(data);
        renderCleaner();
      });
    });
  }

  document.getElementById("myProfileCard").innerHTML = `
    <div class="card-header"><h3>Mon Profil</h3></div>
    <div class="self-card-top">
      <div class="avatar">${initialOf(cleaner.name)}</div>
      <div>
        <strong>${cleaner.name}</strong><br>
        <small>${cleaner.email}</small>
      </div>
    </div>
    <p>Team: <strong>${cleaner.team}</strong></p>
    <p>Disponibilité: <span class="badge ${cleaner.available ? "badge-available" : "badge-unavailable"}">${cleaner.available ? "Available" : "Unavailable"}</span></p>
    <p>Alertes terminées: <strong>${cleaner.resolved}</strong></p>
  `;
}

function bootstrap() {
  const page = document.body.getAttribute("data-page");
  if (page === "login") return loginPage();
  if (page === "admin") return renderAdmin();
  if (page === "cleaner") return renderCleaner();
}

bootstrap();
