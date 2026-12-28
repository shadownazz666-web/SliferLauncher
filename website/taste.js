(() => {
  const pad = document.getElementById("pad");
  if (!pad) return;

  const panels = [...pad.querySelectorAll("[data-panel]")];

  function setView(view) {
    pad.dataset.view = view;
    panels.forEach((p) => {
      p.hidden = p.dataset.panel !== view;
    });
    pad.querySelectorAll(".pad__nav-link[data-nav]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.nav === "library" && view === "library");
    });
  }

  pad.querySelectorAll("[data-view]").forEach((btn) => {
    if (btn.disabled) return;
    btn.addEventListener("click", () => {
      const view = btn.getAttribute("data-view");
      if (view) setView(view);
    });
  });

  const friends = document.getElementById("pad-friends");
  const friendsToggle = pad.querySelector("[data-friends-toggle]");
  friendsToggle?.setAttribute("aria-controls", "pad-friends");
  friendsToggle?.setAttribute("aria-expanded", "false");
  function setFriendsOpen(open) {
    if (!friends) return;
    const wasOpen = !friends.hidden;
    friends.hidden = !open;
    pad.dataset.friends = open ? "open" : "closed";
    friendsToggle?.setAttribute("aria-expanded", String(open));
    if (open && !wasOpen) {
      (friends.querySelector("[data-friend].is-sel") || friends.querySelector("[data-friends-close]"))?.focus();
    } else if (!open && wasOpen && friends.contains(document.activeElement)) {
      friendsToggle?.focus();
    }
  }
  friendsToggle?.addEventListener("click", () => {
    setFriendsOpen(Boolean(friends?.hidden));
  });
  pad.querySelector("[data-friends-close]")?.addEventListener("click", () => setFriendsOpen(false));
  friends?.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    setFriendsOpen(false);
  });

  // Launcher shows the season link for all of December (UTC).
  const season = document.getElementById("pad-season");
  if (season) season.hidden = new Date().getUTCMonth() !== 11;

  pad.querySelectorAll("[data-chip]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const group = chip.dataset.chip;
      pad.querySelectorAll(`[data-chip="${group}"]`).forEach((c) => c.classList.toggle("is-on", c === chip));
    });
  });

  pad.querySelectorAll("[data-group-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rows = btn.closest(".pad__group")?.querySelector(".pad__rows");
      const open = btn.getAttribute("aria-expanded") !== "true";
      const label = btn.closest(".pad__group-h")?.querySelector(".pad__group-label")?.textContent?.trim() || "";
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${label}`);
      if (rows) rows.hidden = !open;
    });
  });

  pad.querySelectorAll(".pad__row").forEach((row) => {
    row.addEventListener("click", () => {
      pad.querySelectorAll(".pad__row").forEach((r) => r.classList.toggle("is-active", r === row));
    });
  });

  pad.querySelectorAll("[data-section-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const section = btn.closest("section");
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      section?.querySelectorAll(".pad__recent-row, .pad__grid, .pad__scroll-btns").forEach((el) => {
        el.hidden = !open;
      });
    });
  });

  const recent = document.getElementById("pad-recent");
  pad.querySelectorAll("[data-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = Number(btn.getAttribute("data-scroll")) || 1;
      recent?.scrollBy({ left: dir * 420, behavior: "smooth" });
    });
  });

  const chat = pad.querySelector(".fw__chat");
  const chatAv = document.getElementById("fw-chat-av");
  const chatName = document.getElementById("fw-chat-name");
  const chatSub = document.getElementById("fw-chat-sub");
  const chatInput = document.getElementById("fw-chat-input");
  pad.querySelectorAll("[data-friend]").forEach((row) => {
    row.addEventListener("click", () => {
      pad.querySelectorAll("[data-friend]").forEach((r) => r.classList.toggle("is-sel", r === row));
      const name = row.querySelector(".fw__name")?.textContent?.trim() || "Friend";
      const av = row.querySelector(".fw__av");
      if (chat) chat.dataset.tone = row.dataset.tone || "on";
      if (chatAv && av) {
        chatAv.textContent = av.textContent;
        chatAv.style.cssText = av.style.cssText;
      }
      if (chatName) chatName.textContent = name;
      if (chatSub) chatSub.textContent = `@${row.dataset.handle} · ${row.dataset.sub}`;
      if (chatInput) chatInput.placeholder = `Message ${name}`;
    });
  });

  setView(pad.dataset.view || "library");

  // Mirrors THEME_PRESETS in the launcher (src/types/theme.ts).
  const THEMES = {
    slifer: { accent: "#e11d2e", glow: "#ff3b4e", gold: "#e8c36a", ivory: "#f6f1ea", void: "#07060a", opacity: 0.28, blur: 42 },
    obsidian: { accent: "#94a3b8", glow: "#cbd5e1", gold: "#e2e8f0", ivory: "#f1f5f9", void: "#0a0c10", opacity: 0.32, blur: 36 },
    void: { accent: "#8b5cf6", glow: "#a78bfa", gold: "#c4b5fd", ivory: "#f3e8ff", void: "#08060f", opacity: 0.34, blur: 40 },
    ember: { accent: "#ea580c", glow: "#fb923c", gold: "#fbbf24", ivory: "#fff7ed", void: "#0c0806", opacity: 0.3, blur: 34 },
    aurora: { accent: "#0d9488", glow: "#2dd4bf", gold: "#67e8f9", ivory: "#ecfeff", void: "#061014", opacity: 0.3, blur: 38 },
  };
  const THEME_KEY = "slifer-site-theme";
  const rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  };
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const themeButtons = [...document.querySelectorAll("[data-theme]")];

  // Same derivation as applyThemeToDocument in the launcher (src/lib/theme.ts).
  function applyTheme(id) {
    const t = THEMES[id] || THEMES.slifer;
    pad.style.setProperty("--accent-rgb", rgb(t.accent));
    pad.style.setProperty("--accent-glow-rgb", rgb(t.glow));
    pad.style.setProperty("--gold-rgb", rgb(t.gold));
    pad.style.setProperty("--void-rgb", rgb(t.void));
    pad.style.setProperty("--ivory", t.ivory);
    pad.style.setProperty("--glass-blur", `${t.blur}px`);
    pad.style.setProperty("--glass-sidebar-opacity", String(clamp(t.opacity + 0.12, 0.2, 0.9)));
    pad.style.setProperty("--glass-header-opacity", String(clamp(t.opacity - 0.14, 0.1, 0.7)));
    const root = document.documentElement.style;
    root.setProperty("--accent", t.accent);
    root.setProperty("--accent-ink", t.glow);
    themeButtons.forEach((b) => {
      const on = b.dataset.theme === id;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }

  function pickTheme(id) {
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {}
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) {
      document.startViewTransition(() => applyTheme(id));
    } else {
      applyTheme(id);
    }
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => pickTheme(btn.dataset.theme));
    btn.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const i = themeButtons.indexOf(btn);
      const next = themeButtons[(i + step + themeButtons.length) % themeButtons.length];
      next.focus();
      pickTheme(next.dataset.theme);
    });
  });

  let saved = "slifer";
  try {
    saved = localStorage.getItem(THEME_KEY) || "slifer";
  } catch {}
  applyTheme(THEMES[saved] ? saved : "slifer");
})();
