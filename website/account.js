(() => {
  // Site accent follows the launcher theme last picked in the homepage demo (taste.js).
  const ACCENTS = {
    obsidian: ["#94a3b8", "#cbd5e1"],
    void: ["#8b5cf6", "#a78bfa"],
    ember: ["#ea580c", "#fb923c"],
    aurora: ["#0d9488", "#2dd4bf"],
  };
  try {
    const picked = ACCENTS[localStorage.getItem("slifer-site-theme")];
    if (picked) {
      document.documentElement.style.setProperty("--accent", picked[0]);
      document.documentElement.style.setProperty("--accent-ink", picked[1]);
    }
  } catch {}
})();

(() => {
  const A = window.SliferAuth;
  if (!A) return;

  const accountBtn = document.getElementById("account-btn");
  const accountMenu = document.getElementById("account-menu");
  const accountAvatar = document.getElementById("account-avatar");
  const accountFallback = document.getElementById("account-fallback");
  const accountName = document.getElementById("account-name");
  const accountEmail = document.getElementById("account-email");
  const accountRole = document.getElementById("account-role");
  const menuApply = document.getElementById("menu-apply");
  const menuStaff = document.getElementById("menu-staff");
  const menuDev = document.getElementById("menu-dev");
  const overlay = document.getElementById("auth-overlay");
  const closeBtn = document.getElementById("auth-close");
  const titleEl = document.getElementById("auth-title");
  const gateEl = document.getElementById("auth-gate");
  const passwordEl = document.getElementById("auth-password");
  const forgotEl = document.getElementById("auth-forgot");
  const loginForm = document.getElementById("auth-login");
  const registerForm = document.getElementById("auth-register");
  const passwordForm = document.getElementById("auth-password-form");
  const forgotRequestForm = document.getElementById("auth-forgot-request");
  const forgotResetForm = document.getElementById("auth-forgot-reset");
  const loginError = document.getElementById("login-error");
  const registerError = document.getElementById("register-error");
  const passwordError = document.getElementById("password-error");
  const passwordOk = document.getElementById("password-ok");
  const forgotError = document.getElementById("forgot-error");
  const forgotOk = document.getElementById("forgot-ok");
  const tabs = document.querySelectorAll("[data-auth-tab]");
  let pending2faToken = null;
  let twoFaEl = null;
  let twoFaForm = null;
  let twoFaError = null;

  if (!accountBtn || !overlay) return;

  function ensureTwoFaPanel() {
    if (twoFaEl) return twoFaEl;
    const modal = overlay.querySelector(".auth-modal");
    if (!modal) return null;
    twoFaEl = document.createElement("div");
    twoFaEl.id = "auth-2fa";
    twoFaEl.hidden = true;
    twoFaEl.innerHTML = `
      <h2 class="auth-modal__title chrome-type">Two-factor code</h2>
      <p class="auth-modal__hint glass-text">Enter the code from your authenticator app, or a recovery code.</p>
      <form class="auth-form" id="auth-2fa-form" autocomplete="one-time-code">
        <label class="auth-field">
          <span>Authenticator code</span>
          <input name="code" type="text" required minlength="4" maxlength="24" autocomplete="one-time-code" inputmode="numeric" />
        </label>
        <p class="auth-error" id="twofa-error" role="alert" hidden></p>
        <button type="submit" class="cta cta-glow auth-submit">
          <span class="cta__label">Verify</span>
          <span class="cta__shine" aria-hidden="true"></span>
        </button>
        <button type="button" class="auth-text-link" id="twofa-back">Back to sign in</button>
      </form>
    `;
    modal.appendChild(twoFaEl);
    twoFaForm = twoFaEl.querySelector("#auth-2fa-form");
    twoFaError = twoFaEl.querySelector("#twofa-error");
    twoFaEl.querySelector("#twofa-back")?.addEventListener("click", () => {
      pending2faToken = null;
      openOverlay("gate");
    });
    twoFaForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError(twoFaError, "");
      if (!pending2faToken) {
        showError(twoFaError, "Sign in again to continue");
        return;
      }
      const fd = new FormData(twoFaForm);
      const code = String(fd.get("code") || "").trim();
      const submit = twoFaForm.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        const data = await A.apiFetch("/auth/login-2fa", {
          method: "POST",
          body: { pendingToken: pending2faToken, code },
        });
        pending2faToken = null;
        await A.enrichSession(data.token, data.user);
        refreshAccountChrome();
        closeOverlay();
        window.dispatchEvent(new CustomEvent("slifer:session", { detail: A.loadSession() }));
      } catch (err) {
        showError(twoFaError, err instanceof Error ? err.message : String(err));
      } finally {
        if (submit) submit.disabled = false;
      }
    });
    return twoFaEl;
  }

  function showError(el, message) {
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = message;
  }

  function menuIsOpen() {
    return Boolean(accountMenu?.classList.contains("is-open"));
  }

  function closeMenu(restoreFocus = false) {
    if (!accountMenu) return;
    if (restoreFocus && accountMenu.contains(document.activeElement)) accountBtn.focus();
    accountMenu.classList.remove("is-open");
    accountMenu.hidden = true;
    accountBtn.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    if (!accountMenu) return;
    accountMenu.hidden = false;
    accountMenu.classList.add("is-open");
    accountBtn.setAttribute("aria-expanded", "true");
  }

  function refreshAccountChrome() {
    const session = A.loadSession();
    if (session) {
      accountBtn.dataset.signedIn = "1";
      accountBtn.setAttribute("aria-label", `Account: ${A.displayName(session.user)}`);
      accountBtn.removeAttribute("aria-haspopup");
      if (accountName) {
        accountName.hidden = false;
        accountName.textContent = A.displayName(session.user);
      }
      if (accountEmail) {
        const email = session.user?.email || "";
        accountEmail.hidden = !email;
        accountEmail.textContent = email;
      }
      if (accountRole) {
        const role = session.user?.role || "player";
        accountRole.hidden = false;
        accountRole.textContent = A.roleLabel(role);
      }
      if (menuApply) {
        const role = session.user?.role || "player";
        const showApply =
          role === "player" || role === "mod";
        menuApply.hidden = !showApply;
      }
      {
        const role = String(session.user?.role || "player").toLowerCase();
        const staffOk = role === "owner" || role === "admin";
        const devOk = role === "dev" || role === "owner" || role === "admin";
        if (menuStaff) menuStaff.hidden = !staffOk;
        if (menuDev) {
          menuDev.hidden = !devOk;
          if (A.DEV_PORTAL_URL) menuDev.setAttribute("href", A.DEV_PORTAL_URL);
        }
      }
      A.paintAvatarPair(accountAvatar, accountFallback, session.user);
    } else {
      delete accountBtn.dataset.signedIn;
      accountBtn.setAttribute("aria-label", "Account");
      accountBtn.setAttribute("aria-haspopup", "dialog");
      closeMenu();
      if (accountName) {
        accountName.hidden = true;
        accountName.textContent = "";
      }
      if (accountEmail) {
        accountEmail.hidden = true;
        accountEmail.textContent = "";
      }
      if (accountRole) {
        accountRole.hidden = true;
        accountRole.textContent = "";
      }
      if (menuApply) menuApply.hidden = true;
      if (menuStaff) menuStaff.hidden = true;
      if (menuDev) menuDev.hidden = true;
      if (accountAvatar) {
        accountAvatar.hidden = true;
        accountAvatar.removeAttribute("src");
      }
      if (accountFallback) {
        accountFallback.hidden = true;
        accountFallback.textContent = "";
      }
    }
  }

  function setTab(which) {
    const isLogin = which === "login";
    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-auth-tab") === which;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
    });
    if (titleEl) titleEl.textContent = isLogin ? "Sign in" : "Create account";
    if (loginForm) loginForm.hidden = !isLogin;
    if (registerForm) registerForm.hidden = isLogin;
    showError(loginError, "");
    showError(registerError, "");
  }

  function showOverlayPanel(panel) {
    ensureTwoFaPanel();
    if (gateEl) gateEl.hidden = panel !== "gate";
    if (passwordEl) passwordEl.hidden = panel !== "password";
    if (forgotEl) forgotEl.hidden = panel !== "forgot";
    if (twoFaEl) twoFaEl.hidden = panel !== "2fa";
  }

  const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]';
  const focusablesIn = (root, selector = FOCUSABLE) =>
    [...root.querySelectorAll(selector)].filter(
      (el) => el.getClientRects().length > 0 && !el.disabled && el.tabIndex >= 0,
    );
  let opener = null;

  function setBackgroundInert(on) {
    [...document.body.children].forEach((el) => {
      if (el !== overlay && el.tagName !== "SCRIPT") el.inert = on;
    });
  }

  const pwToggles = [];
  document.querySelectorAll('.auth-field input[type="password"]').forEach((input, i) => {
    const caption = input.closest("label")?.querySelector("span");
    if (caption) {
      caption.id ||= `auth-pw-label-${i}`;
      input.setAttribute("aria-labelledby", caption.id);
    }
    const wrap = document.createElement("span");
    wrap.className = "auth-pw";
    input.replaceWith(wrap);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "auth-pw__toggle";
    const set = (show) => {
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    };
    set(false);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      set(input.type === "password");
      input.focus();
    });
    wrap.append(input, btn);
    pwToggles.push(() => set(false));
  });

  function openOverlay(panel) {
    if (overlay.hidden) {
      const active = document.activeElement;
      opener = active instanceof HTMLElement && active !== document.body ? active : null;
    }
    closeMenu();
    pwToggles.forEach((hide) => hide());
    showOverlayPanel(panel);
    if (panel === "gate") setTab("login");
    if (panel === "password") {
      showError(passwordError, "");
      showError(passwordOk, "");
      passwordForm?.reset();
    }
    if (panel === "forgot") {
      showError(forgotError, "");
      showError(forgotOk, "");
      forgotRequestForm?.reset();
      forgotResetForm?.reset();
      if (forgotRequestForm) forgotRequestForm.hidden = false;
      if (forgotResetForm) forgotResetForm.hidden = true;
      const session = A.loadSession();
      const emailInput = forgotRequestForm?.querySelector('input[name="email"]');
      if (emailInput && session?.user?.email) {
        emailInput.value = session.user.email;
      }
    }
    overlay.hidden = false;
    document.body.classList.add("auth-open");
    setBackgroundInert(true);
    const first =
      focusablesIn(overlay, 'input:not([type="hidden"])')[0] || focusablesIn(overlay)[0];
    first?.focus();
  }

  function closeOverlay() {
    overlay.hidden = true;
    document.body.classList.remove("auth-open");
    setBackgroundInert(false);
    const prev = opener;
    opener = null;
    // Session listeners may hide the opener (e.g. the apply gate) right after close.
    queueMicrotask(() => {
      const target = prev && prev.isConnected && prev.getClientRects().length > 0 ? prev : accountBtn;
      target.focus();
    });
  }

  function signOut() {
    A.clearSession();
    closeMenu();
    closeOverlay();
    refreshAccountChrome();
    window.dispatchEvent(new CustomEvent("slifer:session", { detail: null }));
    const path = location.pathname;
    if (
      path.endsWith("/profile.html") ||
      path.endsWith("/profile") ||
      path.endsWith("/staff.html") ||
      path.endsWith("/staff") ||
      path.endsWith("/apply.html") ||
      path.endsWith("/apply")
    ) {
      // Stay on page — gate UI reloads via session event / refresh.
    }
  }

  accountBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (A.loadSession()) {
      if (menuIsOpen()) closeMenu();
      else openMenu();
      return;
    }
    openOverlay("gate");
  });

  accountMenu?.addEventListener("click", (e) => {
    // Keep menu open for in-menu controls; links navigate normally.
    e.stopPropagation();
  });

  document.querySelectorAll("[data-account-action]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const action = btn.getAttribute("data-account-action");
      if (action === "signout") {
        signOut();
        return;
      }
      if (action === "password") {
        openOverlay("password");
        return;
      }
      if (action === "forgot") {
        openOverlay("forgot");
      }
    });
  });

  document.querySelectorAll("[data-open-forgot]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      openOverlay("forgot");
    });
  });

  closeBtn?.addEventListener("click", closeOverlay);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeOverlay();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!overlay.hidden) closeOverlay();
      else closeMenu(true);
      return;
    }
    if (e.key === "Tab" && !overlay.hidden) {
      const items = focusablesIn(overlay);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  // Ignore clicks inside the chip/menu so open isn't instantly closed.
  addEventListener("click", (e) => {
    const t = e.target;
    if (t instanceof Element && t.closest(".account-wrap")) return;
    closeMenu();
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setTab(tab.getAttribute("data-auth-tab") || "login");
    });
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const list = [...tabs];
      const step = e.key === "ArrowRight" ? 1 : -1;
      const next = list[(list.indexOf(tab) + step + list.length) % list.length];
      setTab(next.getAttribute("data-auth-tab") || "login");
      next.focus();
    });
  });

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(loginError, "");
    const fd = new FormData(loginForm);
    const identifier = String(fd.get("identifier") || "").trim();
    const password = String(fd.get("password") || "");
    const submit = loginForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      const looksEmail = identifier.includes("@");
      const data = looksEmail
        ? await A.apiFetch("/auth/login", {
            method: "POST",
            body: { email: identifier.toLowerCase(), password },
          })
        : await A.apiFetch("/auth/login-username", {
            method: "POST",
            body: { username: identifier, password },
          });
      if (data?.requires2fa && data?.pendingToken) {
        pending2faToken = data.pendingToken;
        ensureTwoFaPanel();
        twoFaForm?.reset();
        showError(twoFaError, "");
        showOverlayPanel("2fa");
        twoFaForm?.querySelector("input")?.focus?.();
        return;
      }
      if (!data?.token || !data?.user) {
        throw new Error("Sign in failed");
      }
      await A.enrichSession(data.token, data.user);
      refreshAccountChrome();
      closeOverlay();
      window.dispatchEvent(new CustomEvent("slifer:session", { detail: A.loadSession() }));
    } catch (err) {
      showError(loginError, err instanceof Error ? err.message : String(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(registerError, "");
    const fd = new FormData(registerForm);
    const username = String(fd.get("username") || "").trim();
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");
    const submit = registerForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      const data = await A.apiFetch("/auth/register-player", {
        method: "POST",
        body: { username, email, password },
      });
      await A.enrichSession(data.token, data.user);
      refreshAccountChrome();
      closeOverlay();
      window.dispatchEvent(new CustomEvent("slifer:session", { detail: A.loadSession() }));
    } catch (err) {
      showError(registerError, err instanceof Error ? err.message : String(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  passwordForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(passwordError, "");
    showError(passwordOk, "");
    const session = A.loadSession();
    if (!session) {
      openOverlay("gate");
      return;
    }
    const fd = new FormData(passwordForm);
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const currentPassword = String(fd.get("currentPassword") || "");
    const newPassword = String(fd.get("newPassword") || "");
    const submit = passwordForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      await A.apiFetch("/auth/me/password", {
        method: "PATCH",
        token: session.token,
        body: { email, currentPassword, newPassword },
      });
      showError(passwordOk, "Password updated.");
      passwordForm.reset();
    } catch (err) {
      showError(passwordError, err instanceof Error ? err.message : String(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  forgotRequestForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(forgotError, "");
    showError(forgotOk, "");
    const fd = new FormData(forgotRequestForm);
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const submit = forgotRequestForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      const data = await A.apiFetch("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      showError(forgotOk, data?.message || "If that email is registered, a reset code was sent.");
      if (forgotRequestForm) forgotRequestForm.hidden = true;
      if (forgotResetForm) {
        forgotResetForm.hidden = false;
        const emailField = forgotResetForm.querySelector('input[name="email"]');
        if (emailField) emailField.value = email;
      }
    } catch (err) {
      showError(forgotError, err instanceof Error ? err.message : String(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  forgotResetForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(forgotError, "");
    showError(forgotOk, "");
    const fd = new FormData(forgotResetForm);
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const code = String(fd.get("code") || "").trim();
    const newPassword = String(fd.get("newPassword") || "");
    const submit = forgotResetForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      await A.apiFetch("/auth/reset-password", {
        method: "POST",
        body: { email, code, newPassword },
      });
      showError(forgotOk, "Password reset. You can sign in now.");
      forgotResetForm.reset();
      setTimeout(() => openOverlay("gate"), 700);
    } catch (err) {
      showError(forgotError, err instanceof Error ? err.message : String(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  refreshAccountChrome();
  const existing = A.loadSession();
  if (existing) {
    A.enrichSession(existing.token, existing.user).then(() => {
      refreshAccountChrome();
      window.dispatchEvent(new CustomEvent("slifer:session", { detail: A.loadSession() }));
    });
  }

  window.SliferAccount = { refreshAccountChrome, openOverlay, closeOverlay };
})();
