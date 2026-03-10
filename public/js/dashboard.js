let links = [];

const linksBody = document.getElementById("links-body");
const cardsView = document.getElementById("cards-view");
const emptyState = document.getElementById("empty-state");
const createResult = document.getElementById("create-result");
const resultLink = document.getElementById("result-link");
const toast = document.getElementById("toast");

// Load links on page load
loadLinks();

// Logout
document.getElementById("btn-logout").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  window.location.href = "/admin";
});

// Create link
document.getElementById("btn-create").addEventListener("click", async () => {
  const url = document.getElementById("original-url").value.trim();
  if (!url) return;

  const customCode = document.getElementById("custom-code").value.trim();
  const expiresAt = document.getElementById("expires-at").value;

  const body = { url };
  if (customCode) body.custom_code = customCode;
  if (expiresAt) body.expires_at = new Date(expiresAt).toISOString();

  const res = await fetch("/api/admin/create", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (res.ok) {
    resultLink.textContent = data.short_url;
    resultLink.href = data.short_url;
    createResult.style.display = "flex";

    // Clear form
    document.getElementById("original-url").value = "";
    document.getElementById("custom-code").value = "";
    document.getElementById("expires-at").value = "";

    loadLinks();
    showToast("Link created");
  } else {
    showToast(data.error || "Failed to create", true);
  }
});

// Copy result
document.getElementById("btn-copy-result").addEventListener("click", () => {
  navigator.clipboard.writeText(resultLink.textContent);
  showToast("Copied to clipboard");
});

// Edit modal
const editModal = document.getElementById("edit-modal");

document.getElementById("btn-cancel-edit").addEventListener("click", () => {
  editModal.classList.remove("active");
});

editModal.addEventListener("click", (e) => {
  if (e.target === editModal) editModal.classList.remove("active");
});

document.getElementById("btn-save-edit").addEventListener("click", async () => {
  const shortCode = document.getElementById("edit-code").value;
  const originalUrl = document.getElementById("edit-url").value;
  const expiresAt = document.getElementById("edit-expires").value;
  const isActive = document.getElementById("edit-active").value === "1";

  const body = {
    short_code: shortCode,
    original_url: originalUrl,
    is_active: isActive,
  };

  if (expiresAt) {
    body.expires_at = new Date(expiresAt).toISOString();
  } else {
    body.expires_at = null;
  }

  const res = await fetch("/api/admin/update", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (res.ok) {
    editModal.classList.remove("active");
    loadLinks();
    showToast("Link updated");
  } else {
    const data = await res.json();
    showToast(data.error || "Failed to update", true);
  }
});

// Functions
async function loadLinks() {
  const res = await fetch("/api/admin/links");
  if (res.status === 401) {
    window.location.href = "/admin";
    return;
  }
  links = await res.json();
  renderLinks();
}

function renderLinks() {
  if (links.length === 0) {
    emptyState.style.display = "block";
    linksBody.innerHTML = "";
    cardsView.innerHTML = "";
    return;
  }

  emptyState.style.display = "none";

  // Table (desktop)
  linksBody.innerHTML = links.map((link) => {
    const status = getStatus(link);
    const shortUrl = `${window.location.origin}/${link.short_code}`;
    const created = new Date(link.created_at).toLocaleDateString();

    return `<tr>
      <td><a class="short-link" href="${shortUrl}" target="_blank">/${link.short_code}</a></td>
      <td class="url-cell" title="${escapeHtml(link.original_url)}">${escapeHtml(link.original_url)}</td>
      <td>${created}</td>
      <td>${link.clicks}</td>
      <td><span class="badge badge-${status.class}">${status.label}</span></td>
      <td class="actions">
        <button class="btn-action" onclick="copyLink('${link.short_code}')">Copy</button>
        <button class="btn-action" onclick="editLink('${link.short_code}')">Edit</button>
        <button class="btn-action" onclick="revokeLink('${link.short_code}')">Revoke</button>
        <button class="btn-action danger" onclick="deleteLink('${link.short_code}')">Delete</button>
      </td>
    </tr>`;
  }).join("");

  // Cards (mobile)
  cardsView.innerHTML = links.map((link) => {
    const status = getStatus(link);
    const shortUrl = `${window.location.origin}/${link.short_code}`;

    return `<div class="card">
      <div class="card-header">
        <a class="short-link" href="${shortUrl}" target="_blank">/${link.short_code}</a>
        <span class="badge badge-${status.class}">${status.label}</span>
      </div>
      <div class="card-url" title="${escapeHtml(link.original_url)}">${escapeHtml(link.original_url)}</div>
      <div class="card-footer">
        <span class="card-clicks">${link.clicks} clicks</span>
        <div class="actions">
          <button class="btn-action" onclick="copyLink('${link.short_code}')">Copy</button>
          <button class="btn-action" onclick="editLink('${link.short_code}')">Edit</button>
          <button class="btn-action danger" onclick="deleteLink('${link.short_code}')">Del</button>
        </div>
      </div>
    </div>`;
  }).join("");
}

function getStatus(link) {
  if (!link.is_active) return { label: "Revoked", class: "revoked" };
  if (link.expires_at && new Date(link.expires_at) < new Date()) return { label: "Expired", class: "expired" };
  return { label: "Active", class: "active" };
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function copyLink(code) {
  const url = `${window.location.origin}/${code}`;
  await navigator.clipboard.writeText(url);
  showToast("Copied to clipboard");
}

function editLink(code) {
  const link = links.find((l) => l.short_code === code);
  if (!link) return;

  document.getElementById("edit-code").value = link.short_code;
  document.getElementById("edit-url").value = link.original_url;
  document.getElementById("edit-active").value = link.is_active ? "1" : "0";

  if (link.expires_at) {
    const d = new Date(link.expires_at);
    document.getElementById("edit-expires").value = d.toISOString().slice(0, 16);
  } else {
    document.getElementById("edit-expires").value = "";
  }

  editModal.classList.add("active");
}

async function revokeLink(code) {
  if (!confirm("Revoke this link?")) return;

  const res = await fetch("/api/admin/revoke", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ short_code: code }),
  });

  if (res.ok) {
    loadLinks();
    showToast("Link revoked");
  }
}

async function deleteLink(code) {
  if (!confirm("Delete this link permanently?")) return;

  const res = await fetch("/api/admin/delete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ short_code: code }),
  });

  if (res.ok) {
    loadLinks();
    showToast("Link deleted");
  }
}

function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.style.borderColor = isError ? "var(--red)" : "var(--border)";
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}
