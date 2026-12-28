(() => {
  const A = window.SliferAuth;
  if (!A) return;

  const gate = document.getElementById("staff-gate");
  const gateMsg = document.getElementById("staff-gate-msg");
  const body = document.getElementById("staff-body");
  const appsList = document.getElementById("apps-list");
  const appsHint = document.getElementById("apps-hint");
  const rolesSection = document.getElementById("roles-section");
  const unlockSection = document.getElementById("unlock-section");
  const membersList = document.getElementById("members-list");
  const roleForm = document.getElementById("role-form");
  const roleResult = document.getElementById("role-result");
  const roleError = document.getElementById("role-error");
  const roleOk = document.getElementById("role-ok");
  const lookupBtn = document.getElementById("role-lookup");
  const unlockForm = document.getElementById("unlock-form");
  const unlockResult = document.getElementById("unlock-result");
  const unlockError = document.getElementById("unlock-error");
  const unlockOk = document.getElementById("unlock-ok");
  const unlockLookupBtn = document.getElementById("unlock-lookup");
  const unlockClear2faBtn = document.getElementById("unlock-clear-2fa");
  const unlockSetTempBtn = document.getElementById("unlock-set-temp");
  const unlockNukeBtn = document.getElementById("unlock-nuke");
  const unlockNukeZone = document.getElementById("unlock-nuke-zone");
  const signinBtn = document.getElementById("staff-signin");
  const pills = document.querySelectorAll(".filter-pill");
  const railBtns = document.querySelectorAll("[data-desk-panel]");
  const railRoles = document.getElementById("rail-roles");
  const railUnlock = document.getElementById("rail-unlock");
  const deskStatPending = document.getElementById("desk-stat-pending");
  const deskStatOnline = document.getElementById("desk-stat-online");
  const deskStatDownloads = document.getElementById("desk-stat-downloads");
  const deskRoleChip = document.getElementById("desk-role-chip");
  const deskUserChip = document.getElementById("desk-user-chip");

  let filterStatus = "pending";
  let lookupUser = null;
  let unlockUser = null;
  let activePanel = "apps";

  function panelAllowed(pane) {
    if (!pane) return false;
    if (pane.id === "apps-panel") return true;
    return pane.getAttribute("data-staff-allowed") === "1";
  }

  function setDeskPanel(panelId) {
    const target =
      panelId === "roles" && !panelAllowed(rolesSection)
        ? "apps"
        : panelId === "unlock" && !panelAllowed(unlockSection)
          ? "apps"
          : panelId;
    activePanel = target;

    railBtns.forEach((btn) => {
      const on = btn.getAttribute("data-desk-panel") === target;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });

    document.querySelectorAll("[data-desk-panel-pane]").forEach((pane) => {
      const id = pane.getAttribute("data-desk-panel-pane");
      const allowed = panelAllowed(pane);
      const on = allowed && id === target;
      pane.classList.toggle("is-active", on);
      pane.hidden = !on;
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showMsg(el, message) {
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = message;
  }

  function media(url) {
    return A.mediaUrl(url);
  }

  function avatarHtml(user) {
    const src = media(user.avatarUrl);
    if (src) {
      return `<img class="app-card__avatar" src="${escapeHtml(src)}" alt="" />`;
    }
    const initials = A.initials(user.displayName || user.username || "?");
    return `<span class="app-card__fallback" aria-hidden="true">${escapeHtml(initials)}</span>`;
  }

  function formatWhen(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return iso;
    }
  }

  async function reviewApp(id, status) {
    const session = A.loadSession();
    if (!session?.token) return;
    const note =
      status === "denied"
        ? window.prompt("Optional note for the applicant:", "") || null
        : null;
    try {
      await A.apiFetch(`/staff/applications/${encodeURIComponent(id)}/review`, {
        method: "POST",
        token: session.token,
        body: { status, note },
      });
      await loadApps();
    } catch (err) {
      window.alert(err?.message || "Review failed");
    }
  }

  function setAppsHint(message, isError) {
    if (!appsHint) return;
    if (!message) {
      appsHint.hidden = true;
      appsHint.textContent = "";
      appsHint.classList.remove("desk__flash--ok");
      return;
    }
    appsHint.hidden = false;
    appsHint.textContent = message;
    appsHint.classList.toggle("desk__flash--ok", !isError);
  }

  function renderApps(applications) {
    if (!appsList) return;
    if (filterStatus === "pending" && deskStatPending) {
      deskStatPending.textContent = String(applications.length);
    }
    if (!applications.length) {
      appsList.innerHTML = "";
      setAppsHint(
        filterStatus === "pending"
          ? "No pending applications — queue is clear."
          : "Nothing in this filter yet.",
        false,
      );
      return;
    }
    setAppsHint("", false);
    appsList.innerHTML = applications
      .map((app) => {
        const handle = app.username ? `@${app.username}` : "no username";
        const portfolio = /^https?:\/\//i.test(app.portfolioUrl || "")
          ? `<a class="app-card__link" href="${escapeHtml(
              app.portfolioUrl,
            )}" target="_blank" rel="noopener noreferrer">Portfolio</a>`
          : "";
        const actions =
          app.status === "pending"
            ? `<div class="app-card__actions">
                <button type="button" class="pill-btn pill-btn--ok" data-review="approved" data-id="${escapeHtml(
                  app.id,
                )}">Approve</button>
                <button type="button" class="pill-btn pill-btn--danger" data-review="denied" data-id="${escapeHtml(
                  app.id,
                )}">Deny</button>
              </div>`
            : `<p class="app-card__meta glass-text">${escapeHtml(
                app.status,
              )} · ${escapeHtml(formatWhen(app.reviewedAt || app.createdAt))}</p>`;

        return `
          <article class="app-card glass-panel glass-panel--sm" data-reveal>
            <div class="app-card__head">
              ${avatarHtml(app)}
              <div class="app-card__who">
                <h3 class="app-card__name">${escapeHtml(app.displayName)}</h3>
                <p class="app-card__handle glass-text">${escapeHtml(handle)} · ${escapeHtml(
                  app.contactEmail,
                )}</p>
              </div>
              <span class="status-chip status-chip--${escapeHtml(app.status)}">${escapeHtml(
                app.status,
              )}</span>
            </div>
            <p class="app-card__pitch">${escapeHtml(app.pitch)}</p>
            <div class="app-card__foot">
              ${portfolio}
              <span class="app-card__when glass-text">${escapeHtml(
                formatWhen(app.createdAt),
              )}</span>
            </div>
            ${actions}
          </article>
        `;
      })
      .join("");

    appsList.querySelectorAll("[data-review]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const status = btn.getAttribute("data-review");
        if (id && status) reviewApp(id, status);
      });
    });
  }

  async function loadApps() {
    const session = A.loadSession();
    if (!session?.token) return;
    try {
      const data = await A.apiFetch(
        `/staff/applications?status=${encodeURIComponent(filterStatus)}`,
        { token: session.token },
      );
      const apps = data?.applications || [];
      if (filterStatus !== "pending" && deskStatPending && deskStatPending.textContent === "—") {
        // keep placeholder until a pending fetch fills it
      }
      renderApps(apps);
      if (filterStatus === "pending" && deskStatPending) {
        deskStatPending.textContent = String(apps.length);
      }
    } catch (err) {
      setAppsHint(err?.message || "Could not load applications", true);
      if (filterStatus === "pending" && deskStatPending) {
        deskStatPending.textContent = "!";
      }
    }
  }

  function renderMembers(members) {
    if (!membersList) return;
    if (!members.length) {
      membersList.innerHTML = `<p class="desk__hint glass-text">No staff members yet.</p>`;
      return;
    }
    membersList.innerHTML = members
      .map((m) => {
        const handle = m.username ? `@${m.username}` : m.email;
        const canEdit = m.role !== "owner";
        const select = canEdit
          ? `<select class="role-select" data-user-id="${escapeHtml(m.id)}" aria-label="Role for ${escapeHtml(
              m.displayName,
            )}">
              ${["player", "dev", "mod", "admin"]
                .map(
                  (r) =>
                    `<option value="${r}" ${m.role === r ? "selected" : ""}>${A.roleLabel(
                      r,
                    )}</option>`,
                )
                .join("")}
            </select>`
          : `<span class="status-chip status-chip--owner">Owner</span>`;
        return `
          <article class="member-card glass-panel glass-panel--sm">
            <div class="member-card__who">
              ${avatarHtml(m)}
              <div>
                <h3 class="app-card__name">${escapeHtml(m.displayName)}</h3>
                <p class="app-card__handle glass-text">${escapeHtml(handle)}</p>
              </div>
            </div>
            ${select}
          </article>
        `;
      })
      .join("");

    membersList.querySelectorAll(".role-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const userId = sel.getAttribute("data-user-id");
        const role = sel.value;
        const session = A.loadSession();
        if (!session?.token || !userId) return;
        try {
          await A.apiFetch("/staff/members/role", {
            method: "POST",
            token: session.token,
            body: { userId, role },
          });
          await loadMembers();
        } catch (err) {
          window.alert(err?.message || "Role update failed");
          await loadMembers();
        }
      });
    });
  }

  async function loadMembers() {
    const session = A.loadSession();
    if (!session?.token) return;
    try {
      const data = await A.apiFetch("/staff/members", { token: session.token });
      renderMembers(data?.members || []);
    } catch (err) {
      if (membersList) {
        membersList.innerHTML = `<p class="auth-error">${escapeHtml(
          err?.message || "Could not load members",
        )}</p>`;
      }
    }
  }

  function renderLookup(user) {
    if (!roleResult) return;
    if (!user) {
      roleResult.hidden = true;
      roleResult.innerHTML = "";
      return;
    }
    roleResult.hidden = false;
    roleResult.innerHTML = `
      <div class="lookup-card">
        ${avatarHtml(user)}
        <div class="lookup-card__meta">
          <strong>${escapeHtml(user.displayName)}</strong>
          <span class="glass-text">@${escapeHtml(user.username || "—")} · ${escapeHtml(
            A.roleLabel(user.role),
          )}</span>
        </div>
        <select class="role-select" id="lookup-role" ${
          user.role === "owner" ? "disabled" : ""
        }>
          ${["player", "dev", "mod", "admin"]
            .map(
              (r) =>
                `<option value="${r}" ${user.role === r ? "selected" : ""}>${A.roleLabel(
                  r,
                )}</option>`,
            )
            .join("")}
        </select>
        <button type="button" class="pill-btn pill-btn--ok" id="lookup-assign" ${
          user.role === "owner" ? "disabled" : ""
        }>Assign</button>
      </div>
    `;
    document.getElementById("lookup-assign")?.addEventListener("click", async () => {
      const role = document.getElementById("lookup-role")?.value;
      const session = A.loadSession();
      if (!session?.token || !role || !lookupUser) return;
      showMsg(roleError, "");
      showMsg(roleOk, "");
      try {
        await A.apiFetch("/staff/members/role", {
          method: "POST",
          token: session.token,
          body: { userId: lookupUser.id, role },
        });
        showMsg(roleOk, `Set ${lookupUser.username || lookupUser.displayName} to ${A.roleLabel(role)}`);
        lookupUser = { ...lookupUser, role };
        await loadMembers();
        renderLookup(lookupUser);
      } catch (err) {
        showMsg(roleError, err?.message || "Assign failed");
      }
    });
  }

  async function doLookup() {
    const session = A.loadSession();
    if (!session?.token || !roleForm) return;
    showMsg(roleError, "");
    showMsg(roleOk, "");
    const username = String(new FormData(roleForm).get("username") || "").trim();
    if (username.length < 2) {
      showMsg(roleError, "Enter a username");
      return;
    }
    try {
      const data = await A.apiFetch(
        `/staff/users/lookup?username=${encodeURIComponent(username)}`,
        { token: session.token },
      );
      lookupUser = data?.user || null;
      renderLookup(lookupUser);
    } catch (err) {
      lookupUser = null;
      renderLookup(null);
      showMsg(roleError, err?.message || "User not found");
    }
  }

  async function loadOpsStats(token) {
    try {
      const stats = await A.apiFetch("/staff/stats", { token });
      if (deskStatOnline) {
        deskStatOnline.textContent = String(stats?.online ?? 0);
      }
      if (deskStatDownloads) {
        deskStatDownloads.textContent = String(stats?.websiteDownloads ?? 0);
      }
      if (deskStatPending && stats?.pendingApplications != null) {
        deskStatPending.textContent = String(stats.pendingApplications);
      }
    } catch {
      if (deskStatOnline) deskStatOnline.textContent = "—";
      if (deskStatDownloads) deskStatDownloads.textContent = "—";
    }
  }

  async function load() {
    const session = A.loadSession();
    if (!session?.token) {
      if (gate) gate.hidden = false;
      if (gateMsg) gateMsg.textContent = "Sign in with an Admin or Owner account.";
      if (body) body.hidden = true;
      if (deskRoleChip) deskRoleChip.textContent = "—";
      if (deskUserChip) deskUserChip.textContent = "Staff session";
      if (deskStatPending) deskStatPending.textContent = "—";
      if (deskStatOnline) deskStatOnline.textContent = "—";
      if (deskStatDownloads) deskStatDownloads.textContent = "—";
      return;
    }

    let user = session.user;
    try {
      user = await A.enrichSession(session.token, session.user);
    } catch {
      // keep
    }

    if (!user?.canReviewApps) {
      if (gate) gate.hidden = false;
      if (gateMsg) {
        gateMsg.textContent = "This desk is for Admins and the Owner.";
      }
      if (body) body.hidden = true;
      return;
    }

    if (gate) gate.hidden = true;
    if (body) body.hidden = false;

    if (deskRoleChip) {
      deskRoleChip.textContent = A.roleLabel(user.role || "admin");
    }
    if (deskUserChip) {
      deskUserChip.textContent =
        user.username || user.displayName || user.email || "Staff session";
    }

    const canRoles = Boolean(user.canManageStaff);
    const canUnlock = Boolean(user.canUnlockAccounts);
    if (railRoles) railRoles.hidden = !canRoles;
    if (railUnlock) railUnlock.hidden = !canUnlock;
    if (rolesSection) {
      rolesSection.setAttribute("data-staff-allowed", canRoles ? "1" : "0");
      rolesSection.hidden = !canRoles || activePanel !== "roles";
    }
    if (unlockSection) {
      unlockSection.setAttribute("data-staff-allowed", canUnlock ? "1" : "0");
      unlockSection.hidden = !canUnlock || activePanel !== "unlock";
    }

    if (
      (activePanel === "roles" && !canRoles) ||
      (activePanel === "unlock" && !canUnlock)
    ) {
      setDeskPanel("apps");
    } else {
      setDeskPanel(activePanel);
    }

    await Promise.all([
      loadOpsStats(session.token),
      loadApps(),
      canRoles ? loadMembers() : Promise.resolve(),
    ]);
  }

  function renderUnlock(user) {
    if (!unlockResult) return;
    if (!user) {
      unlockResult.hidden = true;
      unlockResult.innerHTML = "";
      if (unlockNukeZone) unlockNukeZone.hidden = true;
      return;
    }
    unlockResult.hidden = false;
    if (unlockNukeZone) {
      const canNuke = user.role !== "owner";
      unlockNukeZone.hidden = !canNuke;
    }
    unlockResult.innerHTML = `
      <div class="lookup-card">
        ${avatarHtml(user)}
        <div class="lookup-card__meta">
          <strong>${escapeHtml(user.displayName)}</strong>
          <span class="glass-text">@${escapeHtml(user.username || "—")} · ${escapeHtml(
            A.roleLabel(user.role),
          )}</span>
          <span class="glass-text">2FA: ${user.totpEnabled ? "on" : "off"}${
            user.mustChangePassword ? " · must change password" : ""
          }</span>
        </div>
      </div>
    `;
  }

  async function doUnlockLookup() {
    const session = A.loadSession();
    if (!session?.token || !unlockForm) return;
    showMsg(unlockError, "");
    showMsg(unlockOk, "");
    const username = String(new FormData(unlockForm).get("username") || "").trim();
    if (username.length < 2) {
      showMsg(unlockError, "Enter a username");
      return;
    }
    try {
      const data = await A.apiFetch(
        `/staff/users/lookup?username=${encodeURIComponent(username)}`,
        { token: session.token },
      );
      unlockUser = data?.user || null;
      renderUnlock(unlockUser);
    } catch (err) {
      unlockUser = null;
      renderUnlock(null);
      showMsg(unlockError, err?.message || "User not found");
    }
  }

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      pills.forEach((p) => p.classList.remove("is-active"));
      pill.classList.add("is-active");
      filterStatus = pill.getAttribute("data-status") || "pending";
      loadApps();
    });
  });

  railBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.hidden) return;
      const panel = btn.getAttribute("data-desk-panel");
      if (panel) setDeskPanel(panel);
    });
  });

  signinBtn?.addEventListener("click", () => {
    document.getElementById("account-btn")?.click();
  });

  lookupBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    doLookup();
  });

  roleForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    doLookup();
  });

  unlockLookupBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    doUnlockLookup();
  });

  unlockForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    doUnlockLookup();
  });

  unlockClear2faBtn?.addEventListener("click", async () => {
    const session = A.loadSession();
    const username =
      unlockUser?.username ||
      String(new FormData(unlockForm).get("username") || "").trim();
    if (!session?.token || !username) {
      showMsg(unlockError, "Look up a user first");
      return;
    }
    if (!window.confirm(`Clear 2FA for @${username}?`)) return;
    showMsg(unlockError, "");
    showMsg(unlockOk, "");
    try {
      await A.apiFetch("/staff/users/clear-2fa", {
        method: "POST",
        token: session.token,
        body: { username },
      });
      showMsg(unlockOk, `Cleared 2FA for @${username}`);
      await doUnlockLookup();
    } catch (err) {
      showMsg(unlockError, err?.message || "Clear 2FA failed");
    }
  });

  unlockSetTempBtn?.addEventListener("click", async () => {
    const session = A.loadSession();
    if (!session?.token || !unlockForm) return;
    const fd = new FormData(unlockForm);
    const username =
      unlockUser?.username || String(fd.get("username") || "").trim();
    const password = String(fd.get("tempPassword") || "").trim();
    const clear2fa = Boolean(fd.get("clear2fa"));
    if (!username) {
      showMsg(unlockError, "Look up a user first");
      return;
    }
    if (password.length < 6) {
      showMsg(unlockError, "Temp password must be at least 6 characters");
      return;
    }
    if (
      !window.confirm(
        `Set a temporary password for @${username}?${
          clear2fa ? "\n2FA will also be cleared." : ""
        }`,
      )
    ) {
      return;
    }
    showMsg(unlockError, "");
    showMsg(unlockOk, "");
    try {
      await A.apiFetch("/staff/users/set-temp-password", {
        method: "POST",
        token: session.token,
        body: { username, password, clear2fa },
      });
      showMsg(
        unlockOk,
        `Temp password set for @${username}. They must change it after sign-in.`,
      );
      await doUnlockLookup();
    } catch (err) {
      showMsg(unlockError, err?.message || "Set password failed");
    }
  });

  unlockNukeBtn?.addEventListener("click", async () => {
    const session = A.loadSession();
    const username =
      unlockUser?.username ||
      String(new FormData(unlockForm).get("username") || "").trim();
    if (!session?.token || !username) {
      showMsg(unlockError, "Look up a user first");
      return;
    }
    if (unlockUser?.role === "owner") {
      showMsg(unlockError, "Owner accounts cannot be deleted");
      return;
    }
    if (
      !window.confirm(
        `NUKE @${username}?\n\nThis permanently deletes the account and related social data. This cannot be undone.`,
      )
    ) {
      return;
    }
    const typed = window.prompt(
      `Type the username exactly to confirm deletion:`,
      "",
    );
    if (!typed || typed.trim().toLowerCase() !== username.toLowerCase()) {
      showMsg(unlockError, "Nuke cancelled — username confirmation did not match");
      return;
    }
    showMsg(unlockError, "");
    showMsg(unlockOk, "");
    try {
      await A.apiFetch("/staff/users/nuke", {
        method: "POST",
        token: session.token,
        body: { username, confirmUsername: typed.trim() },
      });
      unlockUser = null;
      renderUnlock(null);
      if (unlockForm) unlockForm.reset();
      showMsg(unlockOk, `Nuked @${username}. Account is gone.`);
      await loadMembers().catch(() => undefined);
    } catch (err) {
      showMsg(unlockError, err?.message || "Nuke failed");
    }
  });

  window.addEventListener("slifer:session", () => {
    load();
  });

  // Keep online / download digits fresh while the desk is open.
  window.setInterval(() => {
    const session = A.loadSession();
    if (!session?.token || body?.hidden) return;
    void loadOpsStats(session.token);
  }, 15_000);

  load();
})();
