// SmartCal festive occasion theme.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

// ====== FESTIVE OCCASION AUTO-THEME, DYNAMIC ICONS & AMBIENT PARTICLES ======
function getAutoFestiveThemeId() {
  try {
    // 1. User's Birthday (highest personal priority)
    if (typeof birthCfg !== "undefined" && birthCfg && tod.jm === birthCfg.m && tod.jd === birthCfg.d) {
      return "birthday";
    }
    // 2. Nowruz (Esfand 29/30 to Farvardin 13)
    if ((tod.jm === 12 && tod.jd >= 29) || (tod.jm === 1 && tod.jd <= 13)) {
      return "nowruz";
    }
    // 3. Yalda Night (Azar 29-30)
    if (tod.jm === 9 && (tod.jd === 29 || tod.jd === 30)) {
      return "yalda";
    }
    // 4. Christmas & Gregorian New Year (Dec 24 - Jan 2)
    const g = toG(tod.jy, tod.jm, tod.jd);
    if ((g.gm === 12 && g.gd >= 24) || (g.gm === 1 && g.gd <= 2)) {
      return "christmas";
    }
  } catch (e) {}
  return null;
}

const DEFAULT_NAV_SVGS = {
  cal: '<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><rect x="8" y="14" width="3" height="3" rx="0.5" fill="currentColor"/>',
  mkt: '<circle cx="9" cy="9" r="6"/><path d="M15 9a6 6 0 1 1-6 6"/><path d="M9 7v4m-1.5-2h3"/>',
  fal: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>',
  notes: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
  tod: '<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="12" cy="15" r="1.5" fill="currentColor"/>'
};

const FESTIVE_NAV_SVGS = {
  nowruz: {
    cal: '<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 3c2 2.5 2 5 0 6.5C10 8 10 5.5 12 3z"/><path d="M12 21c-2-2.5-2-5 0-6.5 2 1.5 2 4 0 6.5z"/><path d="M3 12c2.5-2 5-2 6.5 0C8 14 5.5 14 3 12z"/><path d="M21 12c-2.5 2-5 2-6.5 0 1.5-2 4-2 6.5 0z"/>',
    mkt: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 4v2m0 12v2m8-8h-2M6 12H4"/>',
    fal: '<path d="M12 2c2 5 6 7 6 12a6 6 0 1 1-12 0c0-5 4-7 6-12z"/><path d="M12 10v8"/>',
    notes: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M12 7c1 1.5 1 3 0 4-1-1-1-2.5 0-4z"/>',
    tod: '<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-3.2-6.8-2.1 2.1M8.3 15.7l-2.1 2.1m0-12.6 2.1 2.1m7.4 7.4 2.1 2.1"/>'
  },
  christmas: {
    cal: '<polygon points="12 2 5 11 9 11 4 18 20 18 15 11 19 11 12 2"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="9" y1="22" x2="15" y2="22"/>',
    mkt: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    fal: '<polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9 12 2"/>',
    notes: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    tod: '<line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="4.9" y2="19.1"/>'
  },
  yalda: {
    cal: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    mkt: '<circle cx="12" cy="13" r="7"/><path d="M9 6l1.5-2.5L12 5l1.5-1.5L15 6"/><circle cx="10" cy="13" r="1" fill="currentColor"/><circle cx="14" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="15.5" r="1" fill="currentColor"/>',
    fal: '<path d="M12 2c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z"/><rect x="9" y="13" width="6" height="8" rx="1"/>',
    notes: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    tod: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  },
  birthday: {
    cal: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M12 7v4"/><path d="M12 3c1 1.5 1 2.5 0 3.5-1-1-1-2 0-3.5z"/>',
    mkt: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>',
    fal: '<polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9 12 2"/>',
    notes: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>',
    tod: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M12 7v4"/>'
  }
};

function applyFestiveVisuals(activeUi) {
  const isFest = !!(FESTIVE_NAV_SVGS[activeUi]);
  const pack = isFest ? FESTIVE_NAV_SVGS[activeUi] : DEFAULT_NAV_SVGS;
  [["#nav-cal svg", "cal"], ["#nav-mkt svg", "mkt"], ["#nav-fal svg", "fal"], ["#nav-notes svg", "notes"], ["#todBtn svg", "tod"]].forEach(([sel, key]) => {
    const el = document.querySelector(sel);
    if (el && pack[key]) el.innerHTML = pack[key];
  });

  // Lightweight ambient particles (max 10 elements, pure CSS GPU animation)
  let layer = document.getElementById("festiveAmbientLayer");
  if (!isFest) {
    if (layer) { layer.classList.remove("show"); layer.innerHTML = ""; }
    return;
  }
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "festiveAmbientLayer";
    document.body.appendChild(layer);
  }
  if (layer.getAttribute("data-fest") !== activeUi) {
    layer.setAttribute("data-fest", activeUi);
    const glyphMap = { nowruz: ["🌸", "🌿", "✨"], christmas: ["❄️", "✨", "⭐"], yalda: ["✨", "🍉", "🕯️"], birthday: ["🎉", "✨", "🎈"] };
    const glyphs = glyphMap[activeUi] || ["✨"];
    let pHtml = "";
    for (let i = 0; i < 10; i++) {
      const g = glyphs[i % glyphs.length];
      const leftPct = (i * 10 + 4) % 96;
      const dur = 9 + (i % 5) * 2.4;
      const delay = -(i * 1.3);
      const sz = 12 + (i % 3) * 4;
      pHtml += `<span class="fest-p" style="left:${leftPct}%;font-size:${sz}px;animation-duration:${dur}s;animation-delay:${delay}s">${g}</span>`;
    }
    layer.innerHTML = pHtml;
  }
  layer.classList.add("show");
}
