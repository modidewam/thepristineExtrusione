const adminUserLine = document.getElementById("adminUserLine");
const logoutBtn = document.getElementById("logoutBtn");
const goUsersBtn = document.getElementById("goUsersBtn");
const adminTitlePill = document.getElementById("adminTitlePill");
const tabAll = document.getElementById("tabAll");
const tabVisitor = document.getElementById("tabVisitor");
const tabInward = document.getElementById("tabInward");
const tabOutward = document.getElementById("tabOutward");
const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const adminLogsBody = document.getElementById("adminLogsBody");

let activeFilter = "all";

function setActiveTab(filter) {
  activeFilter = filter;
  const title = filter === "all" ? "All Entry Logs" : `${filter} Entry Logs`;
  if (adminTitlePill) adminTitlePill.textContent = title;

  const tabs = [
    [tabAll, "all"],
    [tabVisitor, "Visitor"],
    [tabInward, "Inward"],
    [tabOutward, "Outward"],
  ];
  tabs.forEach(([el, value]) => {
    if (!el) return;
    el.classList.toggle("active", value === filter);
  });

  renderAdminLogs();
}

async function loadAllLogs() {
  try {
    const res = await fetch("/api/entries?action=list&type=all");
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

function printSingleEntry(serialNo, type, details, createdAt, photoData) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) return;

  const photoHtml = photoData
    ? `<div class="photo-block">
        <div class="label">Photo:</div>
        <img class="photo" src="${photoData}" alt="Captured photo" />
      </div>`
    : "";

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Single Entry Print</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
        h1 { margin: 0 0 14px; font-size: 24px; }
        .card { border: 1px solid #ccc; border-radius: 8px; padding: 16px; }
        .row { margin-bottom: 10px; line-height: 1.5; }
        .label { font-weight: 700; }
        .photo-block { margin-top: 14px; }
        .photo { display: block; margin-top: 8px; width: 260px; max-width: 100%; border: 1px solid #ddd; border-radius: 8px; }
      </style>
    </head>
    <body>
      <h1>Security Management Entry</h1>
      <div class="card">
        <div class="row"><span class="label">Sr No:</span> ${serialNo}</div>
        <div class="row"><span class="label">Type:</span> ${type}</div>
        <div class="row"><span class="label">Details:</span> ${details}</div>
        <div class="row"><span class="label">Created At:</span> ${createdAt}</div>
        ${photoHtml}
      </div>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

async function renderAdminLogs() {
  if (!adminLogsBody) return;
  const filter = activeFilter || "all";

  const allRows = await loadAllLogs();
  const rows = allRows.filter((r) => {
    if (filter === "all") return true;
    return r.type === filter.toLowerCase();
  });

  rows.sort((a, b) => {
    return (b.id || 0) - (a.id || 0);
  });

  adminLogsBody.innerHTML = "";
  if (!rows.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="6" class="empty-row">No logs found.</td>`;
    adminLogsBody.appendChild(tr);
    return;
  }

  rows.forEach((r) => {
    const tr = document.createElement("tr");
    const typeLabel = (r.type || "").charAt(0).toUpperCase() + (r.type || "").slice(1);
    const photo = (r.photoData || r.photo_data)
      ? `<img class="photo-thumb" src="${r.photoData || r.photo_data}" alt="Photo" />`
      : `<span style="color:#6f7d95;">No photo</span>`;
    tr.innerHTML = `
      <td>${typeLabel}</td>
      <td>${r.serialNo ?? r.serial_no ?? ""}</td>
      <td>${r.details ?? ""}</td>
      <td>${r.createdAt ?? r.created_at ?? ""}</td>
      <td>${photo}</td>
      <td class="no-print">
        <button type="button" class="row-print-btn admin-print-btn">Print</button>
      </td>
    `;
    tr.dataset.serialNo = String(r.serialNo ?? r.serial_no ?? "");
    tr.dataset.type = typeLabel;
    tr.dataset.details = r.details ?? "";
    tr.dataset.createdAt = r.createdAt ?? r.created_at ?? "";
    tr.dataset.photoData = r.photoData ?? r.photo_data ?? "";
    adminLogsBody.appendChild(tr);
  });
}

const session = typeof authRequireLoginOrRedirect === "function" ? authRequireLoginOrRedirect() : null;
if (!session) {
  // redirected
} else if (session.role !== "admin") {
  window.location.href = "login.html";
} else {
  if (adminUserLine) {
    adminUserLine.textContent = `Logged in as: ${session.username} (admin)`;
  }
  setActiveTab("all");
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    authLogoutToLogin();
  });
}

if (goUsersBtn) {
  goUsersBtn.addEventListener("click", () => {
    window.location.href = "admin-users.html";
  });
}

if (tabAll) tabAll.addEventListener("click", () => setActiveTab("all"));
if (tabVisitor) tabVisitor.addEventListener("click", () => setActiveTab("Visitor"));
if (tabInward) tabInward.addEventListener("click", () => setActiveTab("Inward"));
if (tabOutward) tabOutward.addEventListener("click", () => setActiveTab("Outward"));

if (exportBtn) {
  exportBtn.addEventListener("click", async () => {
    const allRows = await loadAllLogs();
    const logs = { visitor: [], inward: [], outward: [] };
    allRows.forEach((r) => {
      const key = (r.type || "").toLowerCase();
      if (logs[key]) {
        logs[key].push({
          serialNo: r.serialNo ?? r.serial_no,
          details: r.details,
          createdAt: r.createdAt ?? r.created_at,
          photoData: r.photoData ?? r.photo_data,
        });
      }
    });
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "security-dashboard-logs.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}

if (clearBtn) {
  clearBtn.addEventListener("click", async () => {
    if (!confirm("Clear ALL logs (Visitor/Inward/Outward)?")) return;
    try {
      await fetch("/api/entries?action=clear", { method: "POST" });
    } catch {
      alert("Failed to clear logs.");
    }
    renderAdminLogs();
  });
}

if (adminLogsBody) {
  adminLogsBody.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.classList.contains("admin-print-btn")) return;

    const row = target.closest("tr");
    if (!row) return;
    printSingleEntry(
      row.dataset.serialNo || "",
      row.dataset.type || "Entry",
      row.dataset.details || "",
      row.dataset.createdAt || "",
      row.dataset.photoData || ""
    );
  });
}
