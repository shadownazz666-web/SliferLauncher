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
})();
