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

  pad.querySelectorAll("[data-chip]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const row = chip.parentElement;
      if (!row) return;
      row.querySelectorAll("[data-chip]").forEach((c) => c.classList.toggle("is-on", c === chip));
    });
  });

  const recent = document.getElementById("pad-recent");
  pad.querySelectorAll("[data-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = Number(btn.getAttribute("data-scroll")) || 1;
      recent?.scrollBy({ left: dir * 360, behavior: "smooth" });
    });
  });

  const chatName = pad.querySelector(".pad__chat-h .pad__fname");
  const chatStatus = pad.querySelector(".pad__chat-h .pad__fstatus");
  const chatFav = pad.querySelector(".pad__chat-h .pad__fav");
  const chatInput = pad.querySelector(".pad__chat-compose input");
  pad.querySelectorAll("[data-friend]").forEach((row) => {
    row.addEventListener("click", () => {
      pad.querySelectorAll("[data-friend]").forEach((r) => r.classList.toggle("is-sel", r === row));
      const name = row.querySelector(".pad__fname")?.textContent?.trim() || "Friend";
      const status = row.querySelector(".pad__fstatus");
      const initial = row.querySelector(".pad__fav")?.textContent?.trim() || "?";
      if (chatName) chatName.textContent = name;
      if (chatFav) chatFav.textContent = initial;
      if (chatStatus && status) {
        chatStatus.className = status.className;
        chatStatus.innerHTML = status.innerHTML;
      }
      if (chatInput) chatInput.placeholder = `Message ${name}`;
    });
  });

  [
    document.getElementById("taste-name"),
    document.getElementById("taste-persona"),
    document.getElementById("taste-friends-me"),
  ]
    .filter(Boolean)
    .forEach((el) => {
      el.textContent = "Player";
    });

  setView(pad.dataset.view || "library");

  // Mirrors THEME_PRESETS in the launcher (src/types/theme.ts).
  const THEMES = {
    slifer: { accent: "#e11d2e", glow: "#ff3b4e", gold: "#e8c36a", ivory: "#f6f1ea", void: "#07060a" },
    obsidian: { accent: "#94a3b8", glow: "#cbd5e1", gold: "#e2e8f0", ivory: "#f1f5f9", void: "#0a0c10" },
    void: { accent: "#8b5cf6", glow: "#a78bfa", gold: "#c4b5fd", ivory: "#f3e8ff", void: "#08060f" },
    ember: { accent: "#ea580c", glow: "#fb923c", gold: "#fbbf24", ivory: "#fff7ed", void: "#0c0806" },
    aurora: { accent: "#0d9488", glow: "#2dd4bf", gold: "#67e8f9", ivory: "#ecfeff", void: "#061014" },
  };
  const THEME_KEY = "slifer-site-theme";
  const rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  };
  const themeButtons = [...document.querySelectorAll("[data-theme]")];

  function applyTheme(id) {
    const t = THEMES[id] || THEMES.slifer;
    pad.style.setProperty("--accent-rgb", rgb(t.accent));
    pad.style.setProperty("--accent-glow-rgb", rgb(t.glow));
    pad.style.setProperty("--gold-rgb", rgb(t.gold));
    pad.style.setProperty("--void-rgb", rgb(t.void));
    pad.style.setProperty("--ivory", t.ivory);
    const root = document.documentElement.style;
    root.setProperty("--accent", t.accent);
    root.setProperty("--accent-ink", t.glow);
    themeButtons.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.theme === id)));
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
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const i = themeButtons.indexOf(btn);
      const next = themeButtons[(i + (e.key === "ArrowRight" ? 1 : -1) + themeButtons.length) % themeButtons.length];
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
