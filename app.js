(function () {
  "use strict";

  const CFG = window.STUDY_CONFIG || {
    title: "Tüm Bölümler",
    sectionSlug: null,
    defaultKind: "panel",
    pageMode: "atlas"
  };

  const ALL_RAW = window.ANATOMI_CARDS || [];
  const Mem = window.AnatMemory;
  const PREFS_KEY = "anat_io_prefs_v1";

  const SECTIONS = [
    { slug: "01_cor_et_pericardium", title: "01 Cor et Pericardium" },
    { slug: "02_arteriae_capitis_et_colli", title: "02 Arteriae Capitis et Colli" },
    { slug: "03_arteriae_thoracis_et_membri_superioris", title: "03 Arteriae Thoracis et Membri Superioris" },
    { slug: "04_arteriae_abdominis_et_vena_portae", title: "04 Arteriae Abdominis et Vena Portae" },
    { slug: "05_vasa_pelvis", title: "05 Vasa Pelvis" },
    { slug: "06_vasa_membri_inferioris", title: "06 Vasa Membri Inferioris" },
    { slug: "07_venae_capitis_colli_et_thoracis", title: "07 Venae Capitis Colli et Thoracis" },
    { slug: "08_cavitas_nasi_et_sinus_paranasales", title: "08 Cavitas Nasi et Sinus Paranasales" },
    { slug: "09_mediastinum_et_paries_thoracis", title: "09 Mediastinum et Paries Thoracis" },
    { slug: "10_larynx", title: "10 Larynx" },
    { slug: "11_trachea_et_pulmones", title: "11 Trachea et Pulmones" },
    { slug: "12_hepar", title: "12 Hepar" },
    { slug: "13_paries_abdominis", title: "13 Paries Abdominis" }
  ];

  const isTouchDevice =
    (typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches));

  let prefs = {
    typingMode: true,
    blocksMode: false,
    autoFocus: !isTouchDevice,
    hideOthers: false,
    exploreMode: false,
    needleMode: false
  };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    if (typeof saved.typingMode === "boolean") prefs.typingMode = saved.typingMode;
    if (typeof saved.blocksMode === "boolean") prefs.blocksMode = saved.blocksMode;
    if (typeof saved.autoFocus === "boolean") prefs.autoFocus = saved.autoFocus;
    if (typeof saved.hideOthers === "boolean") prefs.hideOthers = saved.hideOthers;
    if (typeof saved.exploreMode === "boolean") prefs.exploreMode = saved.exploreMode;
    if (typeof saved.needleMode === "boolean") prefs.needleMode = saved.needleMode;
  } catch (e) {}

  const CUSTOM_PINS_KEY = "anat_io_custom_v1";
  const DRAW_STORE_KEY = "anat_io_draw_v1";

  function loadCustomPins() {
    try {
      const list = JSON.parse(localStorage.getItem(CUSTOM_PINS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }
  const customPins = loadCustomPins();
  if (customPins.length) {
    for (const cp of customPins) ALL_RAW.push(cp);
  }

  const CLINICAL_NOTES = window.ANATOMI_CLINICAL_NOTES || {};
  function getClinicalNote(la) {
    const raw = norm((la || "").replace(/\([^)]*\)/g, " "));
    if (!raw) return "";
    const lookupOne = (term) => {
      if (!term) return "";
      if (CLINICAL_NOTES[term]) return CLINICAL_NOTES[term];
      const noSide = norm(term.replace(/\b(dextra|dexter|dextrum|dextri|dextro|sinistra|sinister|sinistrum|sinistri|sinistro)\b/g, ""));
      if (CLINICAL_NOTES[noSide]) return CLINICAL_NOTES[noSide];
      const singular = noSide
        .replace(/\barteriae\b/g, "arteria")
        .replace(/\bvenae\b/g, "vena")
        .replace(/\bnervi\b/g, "nervus")
        .replace(/\bmusculi\b/g, "musculus")
        .replace(/\bligamenta\b/g, "ligamentum")
        .replace(/\bcartilagines\b/g, "cartilago")
        .replace(/\brami\b/g, "ramus")
        .replace(/\bplicae\b/g, "plica")
        .replace(/\bfissurae\b/g, "fissura")
        .replace(/\bimpressiones\b/g, "impressio")
        .replace(/\bsulci\b/g, "sulcus")
        .replace(/\bglandulae\b/g, "glandula")
        .replace(/\bfossae\b/g, "fossa")
        .replace(/\bprocessus\b/g, "processus")
        .replace(/\btubercula\b/g, "tuberculum")
        .replace(/\bforamina\b/g, "foramen");
      if (CLINICAL_NOTES[singular]) return CLINICAL_NOTES[singular];
      const stripRegion = norm(singular.replace(/\b(cordis|hepatis|pulmonis|gastris|nasalis|tracheae|oesophagea|oesophagei|thoracica|thoracicus|thoracis|abdominalis|pelvica|pelvicus)\b/g, ""));
      if (stripRegion && CLINICAL_NOTES[stripRegion]) return CLINICAL_NOTES[stripRegion];
      return "";
    };

    const direct = lookupOne(raw);
    if (direct) return direct;

    // Compound phrases ("A et B" / "A cum B")
    const parts = raw.split(/\s+(?:et|cum)\s+/).map(p => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      const notes = [];
      for (const part of parts) {
        let hit = lookupOne(part);
        if (!hit) {
          // Inherit leading anatomical noun (e.g. "musculus X et Y")
          const lead = parts[0].split(" ")[0];
          if (lead && !part.startsWith(lead)) hit = lookupOne(lead + " " + part);
        }
        if (hit && !notes.includes(hit)) notes.push(hit);
      }
      if (notes.length) return notes.slice(0, 2).join(" ");
    }
    return "";
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function norm(s) {
    return (s || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function escHtml(s) {
    return (s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const ANAT_SYNONYMS = [
    ["valva atrioventricularis dextra", "valva tricuspidalis", "trikuspid kapak"],
    ["valva atrioventricularis sinistra", "valva mitralis", "mitral kapak"],
    ["tuba auditiva", "tuba pharyngotympanica", "ostaki borusu", "eustachian tube"],
    ["ductus choledochus", "koledok", "ductus biliaris"],
    ["arteria gastroomentalis", "arteria gastroepiploica"],
    ["arteria gastroomentalis dextra", "arteria gastroepiploica dextra"],
    ["arteria gastroomentalis sinistra", "arteria gastroepiploica sinistra"],
    ["vesica biliaris", "vesica fellea"],
    ["glandula suprarenalis", "adrenal bez"],
    ["valva trunci pulmonalis", "valva pulmonalis"],
    ["plica vocalis", "gercek ses teli", "ligamentum vocale"],
    ["ductus submandibularis", "wharton kanali"],
    ["ductus parotideus", "stenon kanali", "stensen kanali"],
    ["ductus pancreaticus", "wirsung kanali"]
  ];

  function expandAbbr(s) {
    return norm(s)
      .replace(/\baa\.\s*/g, "arteriae ")
      .replace(/\ba\.\s*/g, "arteria ")
      .replace(/\bvv\.\s*/g, "venae ")
      .replace(/\bv\.\s*/g, "vena ")
      .replace(/\bnn\.\s*/g, "nervi ")
      .replace(/\bn\.\s*/g, "nervus ")
      .replace(/\bmm\.\s*/g, "musculi ")
      .replace(/\bm\.\s*/g, "musculus ")
      .replace(/\bligg\.\s*/g, "ligamenta ")
      .replace(/\blig\.\s*/g, "ligamentum ")
      .replace(/\brr\.\s*/g, "rami ")
      .replace(/\br\.\s*/g, "ramus ")
      .replace(/\bgland\.\s*/g, "glandula ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchesLatin(typed, target) {
    const nt = expandAbbr(typed);
    if (!nt) return false;
    const nl = norm(target);
    if (nt === nl || expandAbbr(nl) === nt) return true;
    if (nl.includes("(")) {
      const stripped = expandAbbr(nl.replace(/\([^)]*\)/g, " "));
      if (stripped && nt === stripped) return true;
      const m = nl.match(/\(([^)]+)\)/);
      if (m && expandAbbr(m[1]) === nt) return true;
    }
    const nlExp = expandAbbr(nl);
    for (const grp of ANAT_SYNONYMS) {
      if (grp.includes(nlExp) && grp.includes(nt)) return true;
    }
    return false;
  }

  function getModality(c) {
    if (!c) return "atlas";
    if (c.k === "n") return "note";
    const ti = (c.ti || "").toLowerCase();
    if (/\b(mri|radiograph|ct\b|angiograph|tomograph|echocardi)/.test(ti)) return "radyoloji";
    const boxes = c.boxes || [];
    const smallCnt = boxes.filter(b => (b[2] - b[0]) < 48 && (b[3] - b[1]) < 42).length;
    if (ti.includes("dissect") || ti.includes("kadavra") || (boxes.length > 0 && smallCnt / boxes.length < 0.35)) {
      return "kadavra";
    }
    return "atlas";
  }

  function modalityLabel(mod) {
    if (mod === "note") return "El Yazısı Not";
    if (mod === "radyoloji") return "🩻 Radyoloji (MRI/CT)";
    if (mod === "kadavra") return "🔬 Kadavra (Diseksiyon)";
    return "📐 Atlas / Şema";
  }

  function speakLatin(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      const expanded = expandAbbr((text || "").replace(/\([^)]*\)/g, " "));
      if (!expanded) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(expanded);
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const pick =
        voices.find(v => /^it/i.test(v.lang)) ||
        voices.find(v => /^es/i.test(v.lang)) ||
        voices.find(v => /^en/i.test(v.lang));
      if (pick) u.voice = pick;
      u.lang = pick ? pick.lang : "en-US";
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function charDiff(typed, target) {
    const a = Array.from(typed);
    const b = Array.from(target);
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Int16Array(n + 1));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] =
          a[i - 1].toLowerCase() === b[j - 1].toLowerCase()
            ? dp[i - 1][j - 1] + 1
            : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    let i = m;
    let j = n;
    const res = [];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1].toLowerCase() === b[j - 1].toLowerCase()) {
        res.push({ t: "ok", c: b[j - 1] });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        res.push({ t: "miss", c: b[j - 1] });
        j--;
      } else {
        res.push({ t: "bad", c: a[i - 1] });
        i--;
      }
    }
    res.reverse();
    return res
      .map(x => `<span class="ch-${x.t}">${escHtml(x.c === " " ? "\u00A0" : x.c)}</span>`)
      .join("");
  }

  const CARDS_BY_IM = new Map();
  const CARDS_BY_LA = new Map();
  function indexCardInMaps(c) {
    if (!CARDS_BY_IM.has(c.im)) CARDS_BY_IM.set(c.im, []);
    CARDS_BY_IM.get(c.im).push(c);
    const key = expandAbbr((c.la || "").replace(/\([^)]*\)/g, " "));
    if (key) {
      if (!CARDS_BY_LA.has(key)) CARDS_BY_LA.set(key, []);
      CARDS_BY_LA.get(key).push(c);
    }
  }
  for (const c of ALL_RAW) indexCardInMaps(c);

  function findOtherAngles(card) {
    if (!card) return [];
    const key = expandAbbr((card.la || "").replace(/\([^)]*\)/g, " "));
    const matches = CARDS_BY_LA.get(key) || [];
    const seenIm = new Set([card.im]);
    const out = [];
    for (const m of matches) {
      if (seenIm.has(m.im)) continue;
      seenIm.add(m.im);
      out.push(m);
      if (out.length >= 12) break;
    }
    return out;
  }

  function findRelatedTermsInNote(clinText, currentLa) {
    if (!clinText) return [];
    const curKey = expandAbbr((currentLa || "").replace(/\([^)]*\)/g, " "));
    const low = expandAbbr(clinText);
    const hits = [];
    for (const [k, list] of CARDS_BY_LA.entries()) {
      if (!k || k === curKey || k.length < 7) continue;
      if (low.includes(k)) {
        hits.push({ term: list[0].la, card: list[0] });
        if (hits.length >= 6) break;
      }
    }
    return hits;
  }

  const SECTION_MAP = Object.fromEntries(SECTIONS.map(s => [s.slug, s.title]));
  function getSectionTitle(slug) {
    return SECTION_MAP[slug] || "Anatomi";
  }

  let queue = [];
  let idx = 0;
  let revealed = false;
  let hintLevel = 0;
  let sessionOk = 0;
  let sessionBad = 0;
  let isListMode = false;
  let isShuffled = false;
  let listLimit = 80;
  let isFullscreen = false;

  // Drawing & Interactive Spot Game & Custom Pin state
  let drawMode = false;
  let drawColor = "#ff4d4f";
  let drawStrokesCache = null;
  let spotGameActive = false;
  let spotTargets = [];
  let spotIdx = 0;
  let spotOk = 0;
  let spotBad = 0;

  // Zilli Sinav (30s Bell Exam) state
  let examActive = false;
  let examTotal = 20;
  let examDurationSec = 30;
  let examSound = true;
  let examAutoNext = true;
  let examTimerId = null;
  let examStartedAt = 0;
  let examDeadline = 0;
  let examResults = [];
  let audioCtx = null;

  const $ = id => document.getElementById(id);
  const typeFilter = $("typeFilter");
  const secFilter = $("secFilter");
  const shuffleBtn = $("shuffleBtn");
  const modeBtn = $("modeBtn");
  const examBtn = $("examBtn");
  const syncBtn = $("syncBtn");
  const guideBtn = $("guideBtn");
  const resetBtn = $("resetBtn");
  const writeModeBtn = $("writeModeBtn");
  const fastModeBtn = $("fastModeBtn");
  const exploreModeBtn = $("exploreModeBtn");
  const autoFocusChk = $("autoFocusChk");
  const drawCanvas = $("drawCanvas");
  const drawToggleBtn = $("drawToggleBtn");
  const spotGameBtn = $("spotGameBtn");
  const addCustomPinBtn = $("addCustomPinBtn");

  const counterBtn = $("counterBtn");
  const scoreText = $("scoreText");
  const progFill = $("progFill");

  const studyView = $("studyView");
  const listView = $("listView");
  const cardKindBadge = $("cardKindBadge");
  const cardStarBadge = $("cardStarBadge");
  const cardSrsBadge = $("cardSrsBadge");
  const cardTitle = $("cardTitle");
  const cardSrc = $("cardSrc");

  const ioStage = $("ioStage");
  const ioZoomCanvas = $("ioZoomCanvas");
  const ioWrap = $("ioWrap");
  const cardImg = $("cardImg");
  const svgLayer = $("svgLayer");
  const zoomLabel = $("zoomLabel");

  const boxPickerWrap = $("boxPickerWrap");
  const boxPickerHint = $("boxPickerHint");
  const boxChips = $("boxChips");

  const typeForm = $("typeForm");
  const ansInput = $("ansInput");
  const checkBtn = $("checkBtn");
  const hintBtn = $("hintBtn");
  const typeRevealBtn = $("typeRevealBtn");
  const quickRevealWrap = $("quickRevealWrap");
  const quickRevealBtn = $("quickRevealBtn");
  const hintBox = $("hintBox");

  const resultBox = $("resultBox");
  const statusBadge = $("statusBadge");
  const diffOut = $("diffOut");
  const latinOut = $("latinOut");
  const notesOut = $("notesOut");

  const prevBtn = $("prevBtn");
  const nextBtn = $("nextBtn");

  const searchInput = $("searchInput");
  const statusFilter = $("statusFilter");
  const galleryGrid = $("galleryGrid");
  const loadMoreWrap = $("loadMoreWrap");
  const loadMoreBtn = $("loadMoreBtn");

  const fsModal = $("fsModal");
  const fsTitle = $("fsTitle");
  const fsStage = $("fsStage");
  const fsZoomCanvas = $("fsZoomCanvas");
  const fsWrap = $("fsWrap");
  const fsImg = $("fsImg");
  const fsSvgLayer = $("fsSvgLayer");
  const fsZoomLabel = $("fsZoomLabel");
  const fsRevealBtn = $("fsRevealBtn");
  const fsAnswerBanner = $("fsAnswerBanner");

  const jumpDialog = $("jumpDialog");
  const jumpInput = $("jumpInput");
  const jumpGoBtn = $("jumpGoBtn");
  const jumpCancelBtn = $("jumpCancelBtn");

  if (secFilter) {
    if (CFG.sectionSlug) {
      secFilter.classList.add("hidden");
    } else {
      SECTIONS.forEach(s => {
        const opt = document.createElement("option");
        opt.value = s.slug;
        opt.textContent = s.title;
        secFilter.appendChild(opt);
      });
    }
  }

  const params = new URLSearchParams(window.location.search);
  const urlSec = params.get("sec");
  const urlFilter = params.get("filter");
  const urlIm = params.get("im");
  const urlCid = params.get("cid");
  const urlQuery = params.get("q");
  const urlList = params.get("list");

  if (typeFilter) {
    if (!Array.from(typeFilter.options).some(o => o.value === "songece")) {
      const sgOpt = document.createElement("option");
      sgOpt.value = "songece";
      sgOpt.textContent = "⚡ Son Gece Acil (Top 60)";
      typeFilter.appendChild(sgOpt);
    }
    if (urlFilter && Array.from(typeFilter.options).some(o => o.value === urlFilter)) {
      typeFilter.value = urlFilter;
    } else {
      typeFilter.value = CFG.defaultKind || "panel";
    }
  }
  if (secFilter && !CFG.sectionSlug && urlSec) {
    secFilter.value = urlSec;
  }

  function getScopeCards() {
    const activeSec = CFG.sectionSlug || (secFilter ? secFilter.value : "");
    return ALL_RAW.filter(c => !activeSec || c.sec === activeSec);
  }

  function getBaseKindPool(scopeCards) {
    const f = typeFilter ? typeFilter.value : (CFG.defaultKind || "panel");
    if (f === "panel") return scopeCards.filter(c => c.k === "p");
    if (f === "note") return scopeCards.filter(c => c.k === "n");
    if (f === "all") return scopeCards;
    if (CFG.pageMode === "notes") return scopeCards.filter(c => c.k === "n");
    return scopeCards.filter(c => c.k === "p");
  }

  function applyFilter(shuffle = false, keepImage = null, keepCid = null) {
    isShuffled = shuffle;
    const progress = Mem.getProgress();
    const now = Date.now();
    const scope = getScopeCards();
    const basePool = getBaseKindPool(scope);
    const f = typeFilter ? typeFilter.value : (CFG.defaultKind || "panel");

    if (f === "songece") {
      const V = window.ANAT_VASCULAR;
      const scored = [];
      for (const c of basePool) {
        let pri = 0;
        if (progress[c.id] === "wrong") pri += 200;
        pri += (c.st || 0) * 20;
        if (V) {
          const vid = V.resolveNodeIdExactOnly(c.la);
          const vn = vid && V.NODE_MAP.get(vid);
          if (vn && (vn.root || (vn.up && vn.up.length))) pri += 35;
        }
        if (pri >= 35) scored.push({ c, pri });
      }
      scored.sort((a, b) => b.pri - a.pri);
      queue = scored.slice(0, 60).map(x => x.c);
    } else {
      queue = basePool.filter(c => {
        if (f === "wrong") return progress[c.id] === "wrong";
        if (f === "unlearned") return progress[c.id] !== "ok";
        if (f === "highyield") return (c.st || 0) >= 1;
        if (f === "top") return (c.st || 0) >= 6;
        if (f === "due") return Mem.isDue(c.id, now);
        if (f === "kadavra") return getModality(c) === "kadavra";
        if (f === "atlas_schema") return getModality(c) === "atlas";
        if (f === "radyoloji") return getModality(c) === "radyoloji";
        return true;
      });
    }

    if (f === "highyield" || f === "top") {
      // Show highest-star structures first when sequential
      queue.sort((a, b) => (b.st || 0) - (a.st || 0));
    }

    if (shuffle) {
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      if (shuffleBtn) shuffleBtn.classList.add("pill-active");
    } else {
      if (shuffleBtn) shuffleBtn.classList.remove("pill-active");
    }

    idx = 0;
    if (keepCid) {
      const byCid = queue.findIndex(c => c.id === keepCid);
      if (byCid >= 0) idx = byCid;
    } else if (keepImage) {
      const found = queue.findIndex(c => c.im === keepImage);
      if (found >= 0) idx = found;
    }

    listLimit = 80;
    renderCard();
    if (isListMode) renderGallery();
  }

  function updateStats() {
    const progress = Mem.getProgress();
    const scope = getScopeCards();
    const pool = getBaseKindPool(scope);
    const learned = pool.filter(c => progress[c.id] === "ok").length;
    if (examActive) {
      if (counterBtn) {
        counterBtn.textContent = queue.length ? `İstasyon ${idx + 1} / ${queue.length}` : "İstasyon 0 / 0";
      }
      if (scoreText) {
        scoreText.textContent = "🔔 Zilli Sınav Modu · Sonuçlar sınav sonunda açıklanır";
      }
      if (progFill) {
        progFill.style.width = queue.length ? `${(((idx + 1) * 100) / queue.length).toFixed(1)}%` : "0%";
      }
      return;
    }
    if (counterBtn) {
      counterBtn.textContent = queue.length ? `Kart ${idx + 1} / ${queue.length} ▾` : "Kart 0 / 0";
    }
    if (scoreText) {
      scoreText.textContent = `Doğru: ${sessionOk} · Yanlış: ${sessionBad} · Öğrenilen: ${learned}/${pool.length}`;
    }
    if (progFill) {
      progFill.style.width = pool.length ? `${((learned * 100) / pool.length).toFixed(1)}%` : "0%";
    }
  }

  function syncWritingModeUI() {
    const isExplore = !!prefs.exploreMode && !examActive;
    const isBlocks = !!prefs.blocksMode && !isExplore;
    const isTyping = !!prefs.typingMode && !isExplore && !isBlocks;
    if (writeModeBtn) writeModeBtn.classList.toggle("active", isTyping);
    if (fastModeBtn) fastModeBtn.classList.toggle("active", !isExplore && !isBlocks && !prefs.typingMode);
    const blocksBtn = $("blocksModeBtn");
    if (blocksBtn) blocksBtn.classList.toggle("active", isBlocks);
    if (exploreModeBtn) exploreModeBtn.classList.toggle("active", isExplore);
    if (autoFocusChk) autoFocusChk.checked = !!prefs.autoFocus;
    const needleChk = $("needleModeChk");
    if (needleChk) needleChk.checked = !!prefs.needleMode;

    if (checkBtn) {
      checkBtn.textContent = examActive ? "Kaydet & Geç →" : "Kontrol Et";
    }

    const inspectBox = $("atlasInspectBox");
    if (inspectBox) inspectBox.classList.toggle("hidden", !isExplore || !queue.length || spotGameActive);

    const blocksWrap = $("wordBlocksWrap");
    if (blocksWrap) blocksWrap.classList.toggle("hidden", !isBlocks || revealed || !queue.length || spotGameActive);

    if (spotGameActive) {
      typeForm.classList.add("hidden");
      quickRevealWrap.classList.add("hidden");
      resultBox.classList.add("hidden");
      return;
    }

    if (isExplore && queue.length) {
      typeForm.classList.add("hidden");
      quickRevealWrap.classList.add("hidden");
      resultBox.classList.add("hidden");
    } else if (!revealed && queue.length) {
      if (isBlocks) {
        typeForm.classList.add("hidden");
        quickRevealWrap.classList.add("hidden");
      } else if (examActive) {
        typeForm.classList.toggle("hidden", !isTyping);
        quickRevealWrap.classList.add("hidden");
      } else {
        typeForm.classList.toggle("hidden", !isTyping);
        quickRevealWrap.classList.toggle("hidden", isTyping);
      }
    } else if (!queue.length) {
      typeForm.classList.add("hidden");
      quickRevealWrap.classList.add("hidden");
    }
  }

  // ---------- Zoom & Pan Controller ----------
  function createZoomController(stageEl, canvasEl, wrapEl, labelEl, onTapNoDrag) {
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let lastTapTime = 0;
    let pointers = new Map();
    let dragStart = null;
    let pinchStart = null;

    function clampPan() {
      if (scale <= 1.01) {
        scale = 1;
        tx = 0;
        ty = 0;
        return;
      }
      const sw = stageEl.clientWidth || 300;
      const sh = stageEl.clientHeight || 300;
      const maxX = Math.max(40, (wrapEl.offsetWidth * scale - sw) * 0.55 + 40);
      const maxY = Math.max(40, (wrapEl.offsetHeight * scale - sh) * 0.55 + 40);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }

    function applyTransform(animate = false) {
      clampPan();
      canvasEl.style.transition = animate ? "transform 0.18s ease-out" : "none";
      canvasEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      stageEl.classList.toggle("zoomed", scale > 1.01);
      if (labelEl) labelEl.textContent = `${Math.round(scale * 100)}%`;
    }

    function setZoom(nextScale, animate = true) {
      scale = Math.max(1, Math.min(4, nextScale));
      if (scale === 1) {
        tx = 0;
        ty = 0;
      }
      applyTransform(animate);
    }

    function reset(animate = false) {
      scale = 1;
      tx = 0;
      ty = 0;
      applyTransform(animate);
    }

    function getDist(p1, p2) {
      return Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }

    stageEl.addEventListener("pointerdown", e => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragStart = {
          x: e.clientX,
          y: e.clientY,
          tx,
          ty,
          moved: 0,
          target: e.target
        };
        pinchStart = null;
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        pinchStart = { dist: getDist(pts[0], pts[1]), scale };
        dragStart = null;
      }
    });

    stageEl.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && pinchStart) {
        e.preventDefault();
        const pts = Array.from(pointers.values());
        const d = getDist(pts[0], pts[1]);
        if (pinchStart.dist > 5) {
          scale = Math.max(1, Math.min(4, pinchStart.scale * (d / pinchStart.dist)));
          applyTransform(false);
        }
      } else if (pointers.size === 1 && dragStart) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        dragStart.moved = Math.max(dragStart.moved, Math.hypot(dx, dy));
        if (scale > 1.01) {
          e.preventDefault();
          tx = dragStart.tx + dx;
          ty = dragStart.ty + dy;
          applyTransform(false);
        }
      }
    });

    function onPointerEnd(e) {
      const hadOne = pointers.size === 1 && dragStart;
      const moved = dragStart ? dragStart.moved : 999;
      const target = dragStart ? dragStart.target : null;
      pointers.delete(e.pointerId);

      if (pointers.size < 2) pinchStart = null;
      if (pointers.size === 0) {
        if (hadOne && moved < 9) {
          const hitEl = target && target.closest ? target.closest("[data-box-idx]") : null;
          if (hitEl && onTapNoDrag) {
            onTapNoDrag(Number(hitEl.dataset.boxIdx));
            dragStart = null;
            return;
          }
          const now = Date.now();
          if (now - lastTapTime < 280) {
            lastTapTime = 0;
            if (scale > 1.05) {
              setZoom(1, true);
            } else {
              const rect = stageEl.getBoundingClientRect();
              const ox = (e.clientX - rect.left - rect.width / 2) * -0.8;
              const oy = (e.clientY - rect.top - rect.height / 2) * -0.8;
              scale = 2.2;
              tx = ox;
              ty = oy;
              applyTransform(true);
            }
          } else {
            lastTapTime = now;
          }
        }
        dragStart = null;
      }
    }

    stageEl.addEventListener("pointerup", onPointerEnd);
    stageEl.addEventListener("pointercancel", onPointerEnd);

    stageEl.addEventListener(
      "wheel",
      e => {
        if (e.ctrlKey || stageEl === fsStage) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.25 : -0.25;
          setZoom(scale + delta, false);
        }
      },
      { passive: false }
    );

    return {
      getScale: () => scale,
      zoomIn: () => setZoom(scale + 0.5, true),
      zoomOut: () => setZoom(scale - 0.5, true),
      reset
    };
  }

  function fitImageWrap(stageEl, wrapEl, card, maxHRatio) {
    if (!card || !card.sz) return;
    const [w, h] = card.sz;
    const availW = Math.max(200, (stageEl.clientWidth || 320) - 14);
    const maxH = Math.max(220, Math.floor(window.innerHeight * maxHRatio));
    const ratio = w / h;
    let fitW = availW;
    let fitH = fitW / ratio;
    if (fitH > maxH) {
      fitH = maxH;
      fitW = fitH * ratio;
    }
    wrapEl.style.width = `${Math.round(fitW)}px`;
    wrapEl.style.height = `${Math.round(fitH)}px`;
  }

  function fitActiveWraps() {
    if (!queue.length) return;
    const c = queue[idx];
    const isDesktopSplit = window.innerWidth >= 960;
    fitImageWrap(ioStage, ioWrap, c, isDesktopSplit ? 0.64 : 0.39);
    if (isFullscreen) {
      fitImageWrap(fsStage, fsWrap, c, 0.8);
    }
  }

  window.addEventListener("resize", () => {
    fitActiveWraps();
    if (queue[idx]) renderDrawCanvas(queue[idx].im);
  });

  function buildSvg(card, isBack) {
    const [w, h] = card.sz;
    let s = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`;
    for (const [x1, y1, x2, y2] of card.hb || []) {
      s += `<rect x="${x1}" y="${y1}" width="${Math.max(1, x2 - x1)}" height="${Math.max(1, y2 - y1)}" fill="#14181f" fill-opacity="1" stroke="#30363d" stroke-width="1" vector-effect="non-scaling-stroke" shape-rendering="crispEdges"/>`;
    }
    const boxes = card.boxes || [];
    const obbs = card.k === "p" ? card.obb : null;
    const t = card.tidx || 0;
    const hitPad = Math.max(6, Math.round(Math.min(w, h) * 0.012));
    const bleedX = card.k === "p" ? Math.max(3, Math.min(7, Math.round(w * 0.006))) : 2;
    const bleedY = card.k === "p" ? Math.max(1, Math.min(3, Math.round(h * 0.002))) : 1;
    const rightEdgeSnap = Math.max(24, Math.round(w * 0.03));

    function padBox(b) {
      const bw0 = b[2] - b[0];
      const bh0 = b[3] - b[1];
      // Only pad small margin/number boxes; keep large on-tissue boxes tight so they never cover anatomy
      const isSmallMarginBox = card.k === "p" && bw0 < 50 && bh0 < 42;
      const bxPad = isSmallMarginBox ? bleedX : 0;
      const byPad = isSmallMarginBox ? bleedY : 0;
      const x1 = Math.max(0, b[0] - bxPad);
      const y1 = Math.max(0, b[1] - byPad);
      let x2 = Math.min(w, b[2] + bxPad);
      if (isSmallMarginBox && b[0] > w * 0.72 && b[2] >= w - rightEdgeSnap) {
        x2 = w;
      }
      const y2 = Math.min(h, b[3] + byPad);
      return [x1, y1, Math.max(8, x2 - x1), Math.max(8, y2 - y1)];
    }

    function renderBoxRect(i, role) {
      const ob = obbs && obbs[i];
      if (ob) {
        const [cx, cy, rw, rh, deg] = ob;
        const rx = Math.min(8, Math.round(Math.min(rw, rh) * 0.22));
        const x = (-rw / 2).toFixed(1), y = (-rh / 2).toFixed(1);
        const tf = `translate(${cx} ${cy}) rotate(${deg})`;
        if (role === "reveal") {
          return `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="${rx}" ry="${rx}" transform="${tf}" fill="none" stroke="#2ea043" stroke-width="2.5" vector-effect="non-scaling-stroke" shape-rendering="geometricPrecision"/>`;
        }
        if (role === "target") {
          const fs = Math.max(11, Math.min(26, Math.floor(Math.min(rw, rh) * 0.65)));
          return `<g class="io-box-hit" data-box-idx="${i}">`
            + `<rect class="vis-box" x="${x}" y="${y}" width="${rw}" height="${rh}" rx="${rx}" ry="${rx}" transform="${tf}" fill="#d92638" fill-opacity="1" stroke="#ffffff" stroke-width="2" vector-effect="non-scaling-stroke" shape-rendering="geometricPrecision"/>`
            + `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="${rx}" ry="${rx}" transform="${tf}" fill="none" stroke="#111111" stroke-opacity="0.55" stroke-width="0.75" vector-effect="non-scaling-stroke" shape-rendering="geometricPrecision"/>`
            + `<text x="${cx}" y="${(cy + fs * 0.35).toFixed(1)}" text-anchor="middle" font-family="system-ui,-apple-system,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#ffffff" shape-rendering="geometricPrecision">?</text>`
            + `</g>`;
        }
        return `<g class="io-box-hit" data-box-idx="${i}">`
          + `<rect x="${(-rw / 2 - hitPad).toFixed(1)}" y="${(-rh / 2 - hitPad).toFixed(1)}" width="${(rw + hitPad * 2).toFixed(1)}" height="${(rh + hitPad * 2).toFixed(1)}" transform="${tf}" fill="transparent"/>`
          + `<rect class="vis-box" x="${x}" y="${y}" width="${rw}" height="${rh}" rx="${rx}" ry="${rx}" transform="${tf}" fill="#f5cc47" fill-opacity="1" stroke="#2b2100" stroke-width="1.5" vector-effect="non-scaling-stroke" shape-rendering="geometricPrecision"/>`
          + `</g>`;
      }

      const [bx, by, bw, bh] = padBox(boxes[i]);
      const isLabelRect = card.k === "p" && (bw >= 48 || bh >= 42);
      const rx = isLabelRect ? Math.min(6, Math.round(Math.min(bw, bh) * 0.2)) : 0;
      const rxAttr = rx > 0 ? ` rx="${rx}" ry="${rx}"` : "";
      const srAttr = rx > 0 ? `geometricPrecision` : `crispEdges`;

      if (role === "reveal") {
        return `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}"${rxAttr} fill="none" stroke="#2ea043" stroke-width="2.5" vector-effect="non-scaling-stroke" shape-rendering="${srAttr}"/>`;
      }
      if (role === "target") {
        const fs = Math.max(11, Math.min(28, Math.floor(Math.min(bw, bh) * 0.68)));
        return `<g class="io-box-hit" data-box-idx="${i}">`
          + `<rect class="vis-box" x="${bx}" y="${by}" width="${bw}" height="${bh}"${rxAttr} fill="#d92638" fill-opacity="1" stroke="#ffffff" stroke-width="2" vector-effect="non-scaling-stroke" shape-rendering="${srAttr}"/>`
          + `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}"${rxAttr} fill="none" stroke="#111111" stroke-opacity="0.55" stroke-width="0.75" vector-effect="non-scaling-stroke" shape-rendering="${srAttr}"/>`
          + `<text x="${(bx + bw / 2).toFixed(1)}" y="${(by + bh / 2 + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="system-ui,-apple-system,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#ffffff" shape-rendering="geometricPrecision">?</text>`
          + `</g>`;
      }
      return `<g class="io-box-hit" data-box-idx="${i}">`
        + `<rect x="${bx - hitPad}" y="${by - hitPad}" width="${bw + hitPad * 2}" height="${bh + hitPad * 2}" fill="transparent"/>`
        + `<rect class="vis-box" x="${bx}" y="${by}" width="${bw}" height="${bh}"${rxAttr} fill="#f5cc47" fill-opacity="1" stroke="#2b2100" stroke-width="1.5" vector-effect="non-scaling-stroke" shape-rendering="${srAttr}"/>`
        + `</g>`;
    }

    function renderPinOverlay(i, isActivePin) {
      const ob = obbs && obbs[i];
      const [bx, by, bw, bh] = padBox(boxes[i]);
      const cx = ob ? ob[0] : bx + bw / 2;
      const cy = ob ? ob[1] : by + bh / 2;
      const r = Math.max(10, Math.min(16, Math.round(Math.min(w, h) * 0.022)));
      const stroke = isActivePin ? "#2ea043" : "#58a6ff";
      const fill = isActivePin ? "#2ea043" : "#1f6feb";
      const frame = ob
        ? `<rect x="${(-ob[2] / 2).toFixed(1)}" y="${(-ob[3] / 2).toFixed(1)}" width="${ob[2]}" height="${ob[3]}" rx="7" ry="7" transform="translate(${ob[0]} ${ob[1]}) rotate(${ob[4]})" fill="${fill}" fill-opacity="${isActivePin ? "0.14" : "0.04"}" stroke="${stroke}" stroke-width="${isActivePin ? "2.5" : "1.2"}" stroke-dasharray="${isActivePin ? "none" : "4 3"}" vector-effect="non-scaling-stroke"/>`
        : `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="${fill}" fill-opacity="${isActivePin ? "0.14" : "0.04"}" stroke="${stroke}" stroke-width="${isActivePin ? "2.5" : "1.2"}" stroke-dasharray="${isActivePin ? "none" : "4 3"}" vector-effect="non-scaling-stroke"/>`;
      // Pin badge anchored slightly near top-left edge so underlying label remains readable
      const px = ob ? Math.max(r + 2, cx - ob[2] * 0.35) : Math.max(r + 2, bx);
      const py = ob ? Math.max(r + 2, cy - ob[3] * 0.35) : Math.max(r + 2, by);
      const fs = Math.round(r * 1.05);
      return `<g class="io-box-hit" data-box-idx="${i}">`
        + frame
        + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${fill}" fill-opacity="0.92" stroke="#ffffff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`
        + `<text x="${px.toFixed(1)}" y="${(py + fs * 0.35).toFixed(1)}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fs}" fill="#ffffff">${i + 1}</text>`
        + `</g>`;
    }

    function renderNeedlePin(i, isTarget) {
      const ob = obbs && obbs[i];
      const [bx, by, bw, bh] = padBox(boxes[i]);
      const cx = ob ? ob[0] : bx + bw / 2;
      const cy = ob ? ob[1] : by + bh / 2;
      const r = isTarget ? Math.max(12, Math.min(20, Math.round(Math.min(w, h) * 0.025))) : Math.max(7, Math.min(11, Math.round(Math.min(w, h) * 0.013)));
      const fill = isTarget ? "#d92638" : "#f5cc47";
      const fs = Math.round(r * 1.1);
      return `<g class="io-box-hit" data-box-idx="${i}">`
        + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${fill}" fill-opacity="0.95" stroke="#ffffff" stroke-width="${isTarget ? "2" : "1.2"}" vector-effect="non-scaling-stroke"/>`
        + (isTarget ? `<text x="${cx.toFixed(1)}" y="${(cy + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fs}" fill="#ffffff">?</text>` : "")
        + `</g>`;
    }

    if (spotGameActive && !examActive) {
      const doneSet = new Set(spotTargets.slice(0, spotIdx).map(x => x.tidx || 0));
      boxes.forEach((b, i) => {
        s += renderBoxRect(i, doneSet.has(i) ? "reveal" : "other");
      });
      return s + "</svg>";
    }

    if (prefs.exploreMode && !examActive) {
      boxes.forEach((b, i) => {
        if (i !== t) s += renderPinOverlay(i, false);
      });
      if (boxes[t]) s += renderPinOverlay(t, true);
      return s + "</svg>";
    }

    if (!isBack && prefs.needleMode && card.k === "p") {
      if (!prefs.hideOthers) {
        boxes.forEach((b, i) => { if (i !== t) s += renderNeedlePin(i, false); });
      }
      if (boxes[t]) s += renderNeedlePin(t, true);
      return s + "</svg>";
    }

    if (!isBack) {
      if (!prefs.hideOthers) {
        boxes.forEach((b, i) => {
          if (i !== t) s += renderBoxRect(i, "other");
        });
      }
      if (boxes[t]) s += renderBoxRect(t, "target");
    } else if (boxes[t]) {
      s += renderBoxRect(t, "reveal");
    }
    return s + "</svg>";
  }

  function handleBoxTap(boxIdx) {
    if (!queue.length) return;
    if (spotGameActive && !examActive) {
      handleSpotTap(boxIdx);
      return;
    }
    const curr = queue[idx];
    if (curr.k === "p" && boxIdx === (curr.tidx || 0)) {
      if (!revealed && !prefs.typingMode && !prefs.exploreMode) {
        checkAnswer(false);
      }
      return;
    }
    if (examActive) return;
    const siblings = CARDS_BY_IM.get(curr.im) || [];
    const target = siblings.find(c => (c.tidx || 0) === boxIdx);
    if (target) {
      jumpToCardObject(target);
    }
  }

  function jumpToCardObject(targetCard) {
    let qIdx = queue.findIndex(c => c.id === targetCard.id);
    if (qIdx >= 0) {
      idx = qIdx;
    } else {
      const insertAt = Math.min(queue.length, idx + 1);
      queue.splice(insertAt, 0, targetCard);
      idx = insertAt;
    }
    renderCard();
  }

  const mainZoom = createZoomController(ioStage, ioZoomCanvas, ioWrap, zoomLabel, handleBoxTap);
  const fsZoom = createZoomController(fsStage, fsZoomCanvas, fsWrap, fsZoomLabel, boxIdx => {
    handleBoxTap(boxIdx);
    if (isFullscreen && queue.length) {
      renderFullscreenContent(queue[idx]);
    }
  });

  $("zoomInBtn").onclick = () => mainZoom.zoomIn();
  $("zoomOutBtn").onclick = () => mainZoom.zoomOut();
  $("zoomResetBtn").onclick = () => mainZoom.reset(true);

  $("fsZoomInBtn").onclick = () => fsZoom.zoomIn();
  $("fsZoomOutBtn").onclick = () => fsZoom.zoomOut();
  $("fsZoomResetBtn").onclick = () => fsZoom.reset(true);

  function renderBoxPicker(card) {
    const progress = Mem.getProgress();
    const siblings = CARDS_BY_IM.get(card.im) || [];
    if (siblings.length <= 1) {
      boxPickerWrap.classList.add("hidden");
      return;
    }
    boxPickerWrap.classList.remove("hidden");
    boxPickerHint.textContent =
      card.k === "p"
        ? `Bu görselde ${siblings.length} etiket var (yazmak istediğin kutuyu seçebilirsin):`
        : `Bu not sayfasında ${siblings.length} madde var (madde seçebilirsin):`;

    boxChips.innerHTML = siblings
      .map((s, i) => {
        const isActive = s.id === card.id;
        const st = progress[s.id];
        const cls = isActive ? "active" : st === "ok" ? "ok" : st === "wrong" ? "wrong" : "";
        const starMark = (s.st || 0) >= 1 ? "★" : "";
        return `<button type="button" class="box-chip ${cls}" data-cid="${escHtml(s.id)}">${i + 1}${starMark}</button>`;
      })
      .join("");

    boxChips.querySelectorAll(".box-chip").forEach(btn => {
      btn.onclick = () => {
        const target = siblings.find(s => s.id === btn.dataset.cid);
        if (target && target.id !== card.id) {
          jumpToCardObject(target);
        }
      };
    });

    const activeChip = boxChips.querySelector(".box-chip.active");
    if (activeChip) {
      const targetLeft = activeChip.offsetLeft - boxChips.clientWidth / 2 + activeChip.offsetWidth / 2;
      boxChips.scrollLeft = Math.max(0, targetLeft);
    }
  }

  function preloadNeighbors() {
    if (queue.length <= 1) return;
    const nextC = queue[(idx + 1) % queue.length];
    const prevC = queue[(idx - 1 + queue.length) % queue.length];
    if (nextC) {
      const i1 = new Image();
      i1.src = "media/" + nextC.im;
    }
    if (prevC && prevC.im !== nextC.im) {
      const i2 = new Image();
      i2.src = "media/" + prevC.im;
    }
  }

  function updateRatingLabels(cardId) {
    const iv = Mem.previewIntervals(cardId);
    const map = { again: iv.again, hard: iv.hard, good: iv.good, easy: iv.easy };
    document.querySelectorAll(".rate-row button").forEach(btn => {
      const sub = btn.querySelector(".rate-sub");
      if (sub && map[btn.dataset.rate]) {
        sub.textContent = map[btn.dataset.rate];
      }
    });
  }

  // ---------- Dynamic Interactive Atlas, Drawing, Prefix Chips, Spot Game & Custom Pin UI ----------
  let toolsInited = false;
  let drawToolbar = null;
  let atlasInspectBox = null;
  let spotBanner = null;
  let customPinOverlay = null;
  let customPinModal = null;
  let pendingCustomBox = null;

  function loadDrawStore() {
    if (drawStrokesCache) return drawStrokesCache;
    try { drawStrokesCache = JSON.parse(localStorage.getItem(DRAW_STORE_KEY) || "{}"); } catch (e) { drawStrokesCache = {}; }
    return drawStrokesCache;
  }

  function saveDrawStore() {
    try { localStorage.setItem(DRAW_STORE_KEY, JSON.stringify(drawStrokesCache || {})); } catch (e) {}
  }

  function renderDrawCanvas(im) {
    if (!drawCanvas || !ioWrap) return;
    const w = Math.max(1, ioWrap.clientWidth || 300);
    const h = Math.max(1, ioWrap.clientHeight || 300);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    drawCanvas.width = Math.round(w * dpr);
    drawCanvas.height = Math.round(h * dpr);
    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const store = loadDrawStore();
    const strokes = im ? (store[im] || []) : [];
    for (const st of strokes) {
      if (!st.pts || st.pts.length < 2) continue;
      ctx.strokeStyle = st.col || "#ff4d4f";
      ctx.lineWidth = st.lw || 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0] * w, st.pts[0][1] * h);
      for (let i = 1; i < st.pts.length; i++) {
        ctx.lineTo(st.pts[i][0] * w, st.pts[i][1] * h);
      }
      ctx.stroke();
    }
  }

  function renderOtherAnglesHtml(card) {
    const others = findOtherAngles(card);
    if (!others.length) return "";
    const pills = others.map(o => {
      const m = getModality(o);
      const tag = m === "kadavra" ? "Kadavra" : m === "radyoloji" ? "MRI/CT" : m === "note" ? "Not" : "Şema";
      return `<button type="button" class="other-angle-btn" data-cid="${escHtml(o.id)}">`
        + `<img loading="lazy" src="media/${escHtml(o.im)}" alt="">`
        + `<span><strong>${tag}</strong> · S.${o.pg}</span>`
        + `</button>`;
    }).join("");
    return `<div class="other-angles-head">🖼️ Bu Yapının Diğer Görselleri (${others.length})</div><div class="other-angles-strip">${pills}</div>`;
  }

  function bindJumpChips(container) {
    if (!container) return;
    container.querySelectorAll("[data-cid]").forEach(btn => {
      btn.onclick = () => {
        const target = ALL_RAW.find(x => x.id === btn.dataset.cid);
        if (target) jumpToCardObject(target);
      };
    });
  }

  function ensureAtlasAndToolsUI() {
    if (toolsInited) return;
    toolsInited = true;

    // 1. Mobile Prefix Quick Chips inside #typeForm + Segmented 🧩 Blok Button + Menu Upgrades
    const segToggle = document.querySelector(".seg-toggle");
    if (segToggle && !$("blocksModeBtn")) {
      const bb = document.createElement("button");
      bb.type = "button";
      bb.id = "blocksModeBtn";
      bb.className = "seg-btn blocks";
      bb.textContent = "🧩 Blok";
      bb.title = "Mobilde kelime bloklarıyla Latince isim kur";
      segToggle.insertBefore(bb, exploreModeBtn || null);
      bb.onclick = () => {
        prefs.exploreMode = false;
        prefs.blocksMode = true;
        savePrefs();
        renderCard();
      };
    }

    const menuPop = $("menuPopover");
    if (menuPop && !$("menuTreeLink")) {
      const tl = document.createElement("a");
      tl.id = "menuTreeLink";
      tl.className = "menu-item";
      tl.href = "damar_agaci.html";
      tl.style.textDecoration = "none";
      tl.textContent = "🌿 Damar Ağacı (Dal Mantığı)";
      menuPop.insertBefore(tl, menuPop.firstChild);

      const nl = document.createElement("label");
      nl.className = "switch-lbl menu-switch";
      nl.innerHTML = `<input type="checkbox" id="needleModeChk"><span>📍 Kör İğne (Kutu Yerine Pin)</span>`;
      const autoRow = autoFocusChk ? autoFocusChk.closest("label") : null;
      menuPop.insertBefore(nl, autoRow ? autoRow.nextSibling : null);
      $("needleModeChk").onchange = e => {
        prefs.needleMode = e.target.checked;
        savePrefs();
        if (queue.length) {
          svgLayer.innerHTML = buildSvg(queue[idx], revealed);
          if (isFullscreen) fsSvgLayer.innerHTML = buildSvg(queue[idx], revealed);
        }
      };
    }

    if (typeForm && ansInput && !$("prefixBar")) {
      const pb = document.createElement("div");
      pb.id = "prefixBar";
      pb.className = "prefix-bar";
      const prefixes = ["a.", "v.", "n.", "m.", "r.", "lig.", "dextra", "sinistra"];
      pb.innerHTML = prefixes.map(p => `<button type="button" class="prefix-chip" data-pfx="${p}">${p}</button>`).join("");
      typeForm.insertBefore(pb, ansInput);
      pb.querySelectorAll(".prefix-chip").forEach(btn => {
        btn.addEventListener("pointerdown", e => e.preventDefault());
        btn.onclick = () => {
          const p = btn.dataset.pfx + " ";
          const cur = ansInput.value;
          const sep = cur && !cur.endsWith(" ") ? " " : "";
          ansInput.value = cur + sep + p;
          ansInput.focus();
        };
      });
    }

    // 1b. Mobile Word Blocks Container
    const ctrlPane0 = typeForm ? typeForm.parentNode : null;
    if (ctrlPane0 && !$("wordBlocksWrap")) {
      const wb = document.createElement("div");
      wb.id = "wordBlocksWrap";
      wb.className = "word-blocks-wrap hidden";
      wb.innerHTML = `
        <div class="wb-head">
          <span>🧩 Kelime Bloklarıyla Kur</span>
          <button type="button" class="sm" id="wbClearBtn">Temizle</button>
        </div>
        <div class="wb-selected" id="wbSelected"><span style="color:var(--muted); font-size:12px;">Aşağıdaki parçalara sırayla dokun...</span></div>
        <div class="wb-choices" id="wbChoices"></div>
        <div class="action-row" style="grid-template-columns:1fr auto;">
          <button type="button" class="primary" id="wbCheckBtn">Kontrol Et</button>
          <button type="button" id="wbRevealBtn">Göster</button>
        </div>
      `;
      ctrlPane0.insertBefore(wb, quickRevealWrap);
      $("wbCheckBtn").onclick = () => checkAnswer(false);
      $("wbRevealBtn").onclick = () => checkAnswer(true);
    }

    // 2. Atlas Inspect Pane inside .control-pane
    const ctrlPane = typeForm ? typeForm.parentNode : null;
    if (ctrlPane && !$("atlasInspectBox")) {
      atlasInspectBox = document.createElement("div");
      atlasInspectBox.id = "atlasInspectBox";
      atlasInspectBox.className = "atlas-inspect-box hidden";
      atlasInspectBox.innerHTML = `
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <span class="modality-badge" id="atlasModBadge"></span>
          <span class="star-badge hidden" id="atlasStarBadge"></span>
        </div>
        <div class="atlas-head-row">
          <div>
            <div class="latin-reveal" id="atlasLa"></div>
            <div class="notes-reveal" id="atlasNo" style="margin-top:2px;"></div>
          </div>
          <button type="button" class="speak-btn" id="atlasSpeakBtn" title="Latince Telaffuz Dinle">🔊 Dinle</button>
        </div>
        <div class="vchain-card hidden" id="atlasVascWrap"></div>
        <div class="clinical-box hidden" id="atlasLandmarkBox"></div>
        <div class="clinical-box hidden" id="atlasClinBox">
          <div class="clinical-box-head">🏥 Klinik &amp; Teorik Sınav Notu</div>
          <div id="atlasClinTxt"></div>
          <div class="related-terms-row" id="atlasRelRow"></div>
        </div>
        <div class="other-angles-wrap hidden" id="atlasAnglesWrap"></div>
        <div class="action-row" style="grid-template-columns:1fr 1fr;">
          <button type="button" class="primary" id="atlasQuizThisBtn">✏️ Bu Kartı Test Et</button>
          <button type="button" id="atlasSpotThisBtn">🎯 Görselde Bul</button>
        </div>
      `;
      ctrlPane.insertBefore(atlasInspectBox, typeForm);
      $("atlasSpeakBtn").onclick = () => { if (queue[idx]) speakLatin(queue[idx].la); };
      $("atlasQuizThisBtn").onclick = () => {
        prefs.exploreMode = false;
        prefs.blocksMode = false;
        prefs.typingMode = true;
        savePrefs();
        renderCard();
      };
      $("atlasSpotThisBtn").onclick = () => startSpotGame();
    }

    // 3. Extra Speak + Vascular Chain + Landmark + Related + Other Angles inside #resultBox
    if (latinOut && !$("speakRevealBtn")) {
      const sp = document.createElement("button");
      sp.id = "speakRevealBtn";
      sp.type = "button";
      sp.className = "speak-btn";
      sp.style.margin = "0 auto";
      sp.textContent = "🔊 Telaffuz Dinle";
      sp.onclick = () => { if (queue[idx]) speakLatin(queue[idx].la); };
      latinOut.parentNode.insertBefore(sp, notesOut);
    }
    if (resultBox && !$("resultVascWrap")) {
      const vw = document.createElement("div");
      vw.id = "resultVascWrap";
      vw.className = "vchain-card hidden";
      const rateRow0 = resultBox.querySelector(".rate-row");
      resultBox.insertBefore(vw, rateRow0);

      const lm = document.createElement("div");
      lm.id = "resultLandmarkWrap";
      lm.className = "clinical-box hidden";
      resultBox.insertBefore(lm, rateRow0);
    }
    const clinOut = $("clinicalOut");
    if (clinOut && !$("clinicalRelRow")) {
      const rel = document.createElement("div");
      rel.id = "clinicalRelRow";
      rel.className = "related-terms-row";
      clinOut.appendChild(rel);
    }
    if (resultBox && !$("resultAnglesWrap")) {
      const aw = document.createElement("div");
      aw.id = "resultAnglesWrap";
      aw.className = "other-angles-wrap hidden";
      const rateRow = resultBox.querySelector(".rate-row");
      resultBox.insertBefore(aw, rateRow);
    }

    // 4. Draw Toolbar right below zoom-bar-inline
    const zoomBar = document.querySelector(".zoom-bar-inline");
    if (zoomBar && !$("drawToolbar")) {
      drawToolbar = document.createElement("div");
      drawToolbar.id = "drawToolbar";
      drawToolbar.className = "draw-toolbar hidden";
      drawToolbar.innerHTML = `
        <div class="draw-colors">
          <span style="font-size:12px; color:var(--muted);">Kalem:</span>
          <button type="button" class="color-dot active" data-col="#ff4d4f" style="background:#ff4d4f;" aria-label="Kırmızı"></button>
          <button type="button" class="color-dot" data-col="#f5cc47" style="background:#f5cc47;" aria-label="Sarı"></button>
          <button type="button" class="color-dot" data-col="#58a6ff" style="background:#58a6ff;" aria-label="Mavi"></button>
          <button type="button" class="color-dot" data-col="#ffffff" style="background:#ffffff;" aria-label="Beyaz"></button>
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="sm" id="drawUndoBtn">↩ Geri</button>
          <button type="button" class="sm bad" id="drawClearBtn">🗑️ Sil</button>
          <button type="button" class="sm primary" id="drawDoneBtn">Bitti</button>
        </div>
      `;
      zoomBar.parentNode.insertBefore(drawToolbar, zoomBar.nextSibling);

      drawToolbar.querySelectorAll(".color-dot").forEach(dot => {
        dot.onclick = () => {
          drawColor = dot.dataset.col;
          drawToolbar.querySelectorAll(".color-dot").forEach(d => d.classList.remove("active"));
          dot.classList.add("active");
        };
      });
      $("drawUndoBtn").onclick = () => {
        const c = queue[idx];
        if (!c) return;
        const st = loadDrawStore();
        if (st[c.im] && st[c.im].length) {
          st[c.im].pop();
          saveDrawStore();
          renderDrawCanvas(c.im);
        }
      };
      $("drawClearBtn").onclick = () => {
        const c = queue[idx];
        if (!c) return;
        const st = loadDrawStore();
        delete st[c.im];
        saveDrawStore();
        renderDrawCanvas(c.im);
      };
      $("drawDoneBtn").onclick = () => toggleDrawMode(false);
    }

    // 5. Draw Canvas Pointer Event Handlers (iOS Safari Apple Pencil + Android S Pen + Touch)
    if (drawCanvas) {
      let activeStroke = null;
      const getNormPt = e => {
        const r = drawCanvas.getBoundingClientRect();
        return [
          Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
          Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)))
        ];
      };
      drawCanvas.addEventListener("pointerdown", e => {
        if (!drawMode || !queue[idx]) return;
        e.preventDefault();
        drawCanvas.setPointerCapture(e.pointerId);
        activeStroke = { col: drawColor, lw: 3, pts: [getNormPt(e)] };
        const st = loadDrawStore();
        const im = queue[idx].im;
        if (!st[im]) st[im] = [];
        st[im].push(activeStroke);
        renderDrawCanvas(im);
      });
      drawCanvas.addEventListener("pointermove", e => {
        if (!activeStroke || !queue[idx]) return;
        e.preventDefault();
        activeStroke.pts.push(getNormPt(e));
        renderDrawCanvas(queue[idx].im);
      });
      const endStroke = () => {
        if (!activeStroke) return;
        activeStroke = null;
        saveDrawStore();
      };
      drawCanvas.addEventListener("pointerup", endStroke);
      drawCanvas.addEventListener("pointercancel", endStroke);
    }

    // 6. Spot Game Banner above studyView
    if (studyView && !$("spotGameBanner")) {
      spotBanner = document.createElement("div");
      spotBanner.id = "spotGameBanner";
      spotBanner.className = "spot-banner hidden";
      spotBanner.innerHTML = `
        <div>
          <strong id="spotPromptTxt">🎯 Bul ve Dokun: ...</strong>
          <div id="spotFeedbackTxt" style="font-size:12px; color:var(--muted);"></div>
        </div>
        <button type="button" class="sm bad" id="spotStopBtn">Oyunu Kapat</button>
      `;
      studyView.parentNode.insertBefore(spotBanner, studyView);
      $("spotStopBtn").onclick = () => stopSpotGame(true);
    }

    // 7. Custom Pin Placement Modal
    if (!$("customPinModal")) {
      const m = document.createElement("div");
      m.innerHTML = `
        <div class="dialog-backdrop hidden" id="customPinModal" role="dialog" aria-modal="true">
          <div class="dialog-card">
            <h3>➕ Yeni Yapı Etiketi Ekle</h3>
            <input type="text" id="cpLaInput" placeholder="Latince yapı adı (ör. arteria radialis)...">
            <input type="text" id="cpNoInput" placeholder="Kısa Türkçe / not (isteğe bağlı)...">
            <div style="display:flex; gap:8px; justify-content:flex-end;">
              <button type="button" id="cpCancelBtn">Vazgeç</button>
              <button type="button" class="primary" id="cpSaveBtn">Kaydet</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(m);
      customPinModal = $("customPinModal");
      $("cpCancelBtn").onclick = () => customPinModal.classList.add("hidden");
      $("cpSaveBtn").onclick = () => {
        const la = $("cpLaInput").value.trim();
        if (!la || !pendingCustomBox || !queue[idx]) return;
        const c = queue[idx];
        const newCard = {
          id: "cust_" + Date.now(),
          im: c.im,
          sz: c.sz,
          hb: c.hb || [],
          boxes: [pendingCustomBox],
          tidx: 0,
          la,
          no: $("cpNoInput").value.trim(),
          k: c.k,
          sec: c.sec,
          pg: c.pg,
          ti: c.ti,
          sr: "Özel Etiket",
          custom: true
        };
        const saved = loadCustomPins();
        saved.push(newCard);
        try { localStorage.setItem(CUSTOM_PINS_KEY, JSON.stringify(saved)); } catch (e) {}
        ALL_RAW.push(newCard);
        indexCardInMaps(newCard);
        customPinModal.classList.add("hidden");
        pendingCustomBox = null;
        jumpToCardObject(newCard);
      };
    }
  }

  function toggleDrawMode(force) {
    ensureAtlasAndToolsUI();
    drawMode = typeof force === "boolean" ? force : !drawMode;
    if (drawCanvas) drawCanvas.classList.toggle("active", drawMode);
    if (drawToolbar) drawToolbar.classList.toggle("hidden", !drawMode);
    if (drawToggleBtn) drawToggleBtn.classList.toggle("pill-active", drawMode);
  }

  function renderVascularMiniWidget(targetEl, la) {
    if (!targetEl) return;
    const V = window.ANAT_VASCULAR;
    const tr = V ? V.traceToRoot(la) : null;
    if (!tr || tr.toRoot.length < 2) {
      targetEl.classList.add("hidden");
      targetEl.innerHTML = "";
      return;
    }
    const arrow = "➔";
    const sys = tr.node.sys;
    const lbl = sys === "arter"
      ? "🌿 Köken Zinciri (Aorta Ascendens'e)"
      : (sys === "ven" || sys === "portal")
        ? "🌿 Drenaj Zinciri (VCS / VCI)"
        : "🌿 Akış Zinciri";

    const nodesHtml = tr.toRoot.map((n, i) => {
      const key = V.normKey(n.label);
      const jumpCard = (CARDS_BY_LA.get(key) || [])[0];
      const isCur = n.id === tr.node.id;
      const cls = (n.sys === "ven" || n.sys === "portal" || n.id.startsWith("vena") || n.id === "atrium sinistrum")
        ? (n.sys === "portal" ? "portal" : "ven")
        : (n.sys === "airway" || n.sys === "biliary") ? "other" : "arter";
      const sep = i < tr.toRoot.length - 1 ? `<span class="vchain-arr">${arrow}</span>` : "";
      if (jumpCard && !isCur) {
        return `<button type="button" class="vchain-node ${cls}" data-cid="${escHtml(jumpCard.id)}" title="Bu damarın kartına geç"><span>${escHtml(n.label)}</span></button>${sep}`;
      }
      return `<span class="vchain-node ${cls} ${isCur ? "current" : ""}"><span>${escHtml(n.label)}</span></span>${sep}`;
    }).join("");

    const kidsHtml = tr.children.length
      ? `<div class="vchain-alt">Dalları: ${tr.children.slice(0, 6).map(ch => {
          const jc = (CARDS_BY_LA.get(V.normKey(ch.label)) || [])[0];
          return jc
            ? `<button type="button" class="vmini-chip" data-cid="${escHtml(jc.id)}">${escHtml(ch.label)}</button>`
            : `<span class="vmini-chip" style="opacity:0.7;">${escHtml(ch.label)}</span>`;
        }).join(" ")}</div>`
      : "";

    targetEl.innerHTML = `
      <div class="vchain-head">
        <strong>${lbl}</strong>
        <a class="sm back-link" href="damar_agaci.html?node=${encodeURIComponent(tr.node.id)}" style="min-height:24px; font-size:11px; padding:2px 8px;">Ağaçta Aç →</a>
      </div>
      <div class="vchain-strip">${nodesHtml}</div>
      ${kidsHtml}
    `;
    targetEl.classList.remove("hidden");
    bindJumpChips(targetEl);
  }

  function renderLandmarkWidget(targetEl, la) {
    if (!targetEl) return;
    const V = window.ANAT_VASCULAR;
    const lm = V ? V.findLandmark(la) : null;
    if (!lm) {
      targetEl.classList.add("hidden");
      targetEl.innerHTML = "";
      return;
    }
    targetEl.innerHTML = `<div class="clinical-box-head">📍 Geçit / Üçgen: ${escHtml(lm.title)}</div><div><strong>Sınırlar:</strong> ${escHtml(lm.borders)}<br><strong>İçerik:</strong> ${escHtml(lm.contents)}</div>`;
    targetEl.classList.remove("hidden");
  }

  function setupWordBlocksForCard(c) {
    const V = window.ANAT_VASCULAR;
    const selEl = $("wbSelected");
    const chEl = $("wbChoices");
    const clrBtn = $("wbClearBtn");
    if (!selEl || !chEl || !V || !c) return;

    const puzzle = V.buildWordBlocks(c.la, 3);
    const chosen = [];

    const syncBlocks = () => {
      ansInput.value = chosen.map(x => x.word).join(" ");
      if (!chosen.length) {
        selEl.innerHTML = `<span style="color:var(--muted); font-size:12px;">Aşağıdaki parçalara sırayla dokun...</span>`;
      } else {
        selEl.innerHTML = chosen.map((x, i) => `<button type="button" class="wb-tile picked" data-rm="${i}">${escHtml(x.word)}</button>`).join("");
        selEl.querySelectorAll("[data-rm]").forEach(b => {
          b.onclick = () => {
            chosen.splice(parseInt(b.dataset.rm, 10), 1);
            syncBlocks();
          };
        });
      }
      chEl.querySelectorAll("[data-ci]").forEach(b => {
        const ci = parseInt(b.dataset.ci, 10);
        b.disabled = chosen.some(x => x.ci === ci);
      });
    };

    chEl.innerHTML = puzzle.choices.map((item, i) =>
      `<button type="button" class="wb-tile" data-ci="${i}">${escHtml(item.word)}</button>`
    ).join("");
    chEl.querySelectorAll("[data-ci]").forEach(b => {
      b.onclick = () => {
        const ci = parseInt(b.dataset.ci, 10);
        if (chosen.some(x => x.ci === ci)) return;
        chosen.push({ ci, word: puzzle.choices[ci].word });
        syncBlocks();
      };
    });
    if (clrBtn) clrBtn.onclick = () => { chosen.length = 0; syncBlocks(); };
    syncBlocks();
  }

  function renderAtlasInspect(c) {
    ensureAtlasAndToolsUI();
    if (!atlasInspectBox || !c) return;
    const mod = getModality(c);
    $("atlasModBadge").textContent = modalityLabel(mod);
    const st = c.st || 0;
    const stEl = $("atlasStarBadge");
    if (st >= 1) {
      stEl.className = st >= 6 ? "star-badge super" : "star-badge";
      stEl.textContent = `★×${st}`;
    } else {
      stEl.className = "star-badge hidden";
    }
    $("atlasLa").textContent = c.la;
    $("atlasNo").textContent = c.no || "";

    renderVascularMiniWidget($("atlasVascWrap"), c.la);
    renderLandmarkWidget($("atlasLandmarkBox"), c.la);

    const clin = getClinicalNote(c.la);
    const clinBox = $("atlasClinBox");
    if (clin) {
      $("atlasClinTxt").textContent = clin;
      const rel = findRelatedTermsInNote(clin, c.la);
      const relRow = $("atlasRelRow");
      relRow.innerHTML = rel.length
        ? `<span style="font-size:11px; color:var(--muted);">İlişkili:</span>` +
          rel.map(r => `<button type="button" class="related-term-chip" data-cid="${escHtml(r.card.id)}">${escHtml(r.term)}</button>`).join("")
        : "";
      bindJumpChips(relRow);
      clinBox.classList.remove("hidden");
    } else {
      clinBox.classList.add("hidden");
    }

    const aw = $("atlasAnglesWrap");
    const ah = renderOtherAnglesHtml(c);
    if (ah) {
      aw.innerHTML = ah;
      aw.classList.remove("hidden");
      bindJumpChips(aw);
    } else {
      aw.classList.add("hidden");
      aw.innerHTML = "";
    }
    const sibs = CARDS_BY_IM.get(c.im) || [];
    $("atlasSpotThisBtn").classList.toggle("hidden", c.k !== "p" || sibs.length < 2);
  }

  function startSpotGame() {
    if (!queue.length || examActive) return;
    ensureAtlasAndToolsUI();
    const c = queue[idx];
    const sibs = (CARDS_BY_IM.get(c.im) || []).filter(x => x.k === "p");
    if (sibs.length < 2) {
      alert("Görselde Bul oyunu için görselde en az 2 işaretli yapı olmalıdır.");
      return;
    }
    spotTargets = sibs.slice();
    for (let i = spotTargets.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spotTargets[i], spotTargets[j]] = [spotTargets[j], spotTargets[i]];
    }
    spotTargets = spotTargets.slice(0, Math.min(8, spotTargets.length));
    spotIdx = 0;
    spotOk = 0;
    spotBad = 0;
    spotGameActive = true;
    prefs.exploreMode = false;
    toggleDrawMode(false);
    spotBanner.classList.remove("hidden");
    updateSpotBanner("Doğru kutuya dokunun!");
    svgLayer.innerHTML = buildSvg(c, false);
    syncWritingModeUI();
  }

  function updateSpotBanner(msg) {
    if (!spotBanner || !spotTargets[spotIdx]) return;
    $("spotPromptTxt").textContent = `🎯 Bul ve Dokun (${spotIdx + 1}/${spotTargets.length}): ${spotTargets[spotIdx].la}`;
    $("spotFeedbackTxt").textContent = `${msg} · Skor: ${spotOk} doğru, ${spotBad} hata`;
  }

  function handleSpotTap(boxIdx) {
    const expected = spotTargets[spotIdx];
    if (!expected) return;
    if ((expected.tidx || 0) === boxIdx) {
      spotOk++;
      spotIdx++;
      if (spotIdx >= spotTargets.length) {
        const finalOk = spotOk, finalTot = spotTargets.length, finalBad = spotBad;
        stopSpotGame(false);
        alert(`🎯 Tamamlandı! Skor: ${finalOk}/${finalTot} (${finalBad} yanlış dokunuş)`);
        return;
      }
      updateSpotBanner("✓ Doğru! Sıradaki yapı:");
      svgLayer.innerHTML = buildSvg(queue[idx], false);
    } else {
      spotBad++;
      const sibs = CARDS_BY_IM.get(queue[idx].im) || [];
      const tapped = sibs.find(x => (x.tidx || 0) === boxIdx);
      updateSpotBanner(`✗ Yanlış (${tapped ? tapped.la : "?"}) — tekrar deneyin`);
    }
  }

  function stopSpotGame(rerender = true) {
    spotGameActive = false;
    spotTargets = [];
    if (spotBanner) spotBanner.classList.add("hidden");
    if (rerender && queue.length) {
      svgLayer.innerHTML = buildSvg(queue[idx], revealed);
      syncWritingModeUI();
    }
  }

  function startCustomPinMode() {
    if (!queue.length || examActive) return;
    ensureAtlasAndToolsUI();
    if (customPinOverlay) customPinOverlay.remove();
    const c = queue[idx];
    const [w, h] = c.sz;
    customPinOverlay = document.createElement("div");
    customPinOverlay.className = "pin-place-overlay";
    const rectEl = document.createElement("div");
    rectEl.className = "pin-place-rect hidden";
    customPinOverlay.appendChild(rectEl);
    ioWrap.appendChild(customPinOverlay);

    let startPt = null;
    const toPct = e => {
      const r = customPinOverlay.getBoundingClientRect();
      return {
        px: Math.max(0, Math.min(r.width, e.clientX - r.left)),
        py: Math.max(0, Math.min(r.height, e.clientY - r.top)),
        rw: r.width,
        rh: r.height
      };
    };
    customPinOverlay.addEventListener("pointerdown", e => {
      e.preventDefault();
      customPinOverlay.setPointerCapture(e.pointerId);
      startPt = toPct(e);
      rectEl.classList.remove("hidden");
      rectEl.style.left = startPt.px + "px";
      rectEl.style.top = startPt.py + "px";
      rectEl.style.width = "16px";
      rectEl.style.height = "16px";
    });
    customPinOverlay.addEventListener("pointermove", e => {
      if (!startPt) return;
      const cur = toPct(e);
      rectEl.style.left = Math.min(startPt.px, cur.px) + "px";
      rectEl.style.top = Math.min(startPt.py, cur.py) + "px";
      rectEl.style.width = Math.max(14, Math.abs(cur.px - startPt.px)) + "px";
      rectEl.style.height = Math.max(14, Math.abs(cur.py - startPt.py)) + "px";
    });
    customPinOverlay.addEventListener("pointerup", e => {
      if (!startPt) return;
      const cur = toPct(e);
      const sx = w / Math.max(1, cur.rw);
      const sy = h / Math.max(1, cur.rh);
      let x1 = Math.round(Math.min(startPt.px, cur.px) * sx);
      let y1 = Math.round(Math.min(startPt.py, cur.py) * sy);
      let x2 = Math.round(Math.max(startPt.px, cur.px) * sx);
      let y2 = Math.round(Math.max(startPt.py, cur.py) * sy);
      if (x2 - x1 < 22) { x1 = Math.max(0, x1 - 14); x2 = Math.min(w, x1 + 28); }
      if (y2 - y1 < 22) { y1 = Math.max(0, y1 - 14); y2 = Math.min(h, y1 + 28); }
      pendingCustomBox = [x1, y1, x2, y2];
      customPinOverlay.remove();
      customPinOverlay = null;
      $("cpLaInput").value = "";
      $("cpNoInput").value = "";
      customPinModal.classList.remove("hidden");
      setTimeout(() => $("cpLaInput").focus(), 40);
    });
  }

  function renderCard() {
    ensureAtlasAndToolsUI();
    if (spotGameActive && (!queue[idx] || !spotTargets[0] || spotTargets[0].im !== queue[idx].im)) {
      stopSpotGame(false);
    }
    updateStats();
    revealed = false;
    hintLevel = 0;
    mainZoom.reset(false);

    resultBox.classList.add("hidden");
    hintBox.classList.add("hidden");
    hintBox.textContent = "";
    ansInput.value = "";

    if (!queue.length) {
      cardKindBadge.className = "kind-badge hidden";
      if (cardStarBadge) cardStarBadge.classList.add("hidden");
      if (cardSrsBadge) cardSrsBadge.classList.add("hidden");
      cardTitle.textContent = "Bu filtrede kart bulunamadı.";
      cardSrc.textContent = "";
      cardImg.removeAttribute("src");
      svgLayer.innerHTML = "";
      renderDrawCanvas(null);
      boxPickerWrap.classList.add("hidden");
      syncWritingModeUI();
      return;
    }

    const c = queue[idx];
    const mod = getModality(c);
    cardKindBadge.className = "kind-badge " + (c.k === "n" ? "note" : "atlas");
    cardKindBadge.textContent = mod === "note" ? "El Yazısı Not" : mod === "kadavra" ? "🔬 Kadavra" : mod === "radyoloji" ? "🩻 MRI/CT" : "📐 Şema/Atlas";

    if (cardStarBadge) {
      const st = c.st || 0;
      if (st >= 6) {
        cardStarBadge.className = "star-badge super";
        cardStarBadge.textContent = `★×${st} Süper Çok Çıkan!`;
      } else if (st >= 1) {
        cardStarBadge.className = "star-badge";
        cardStarBadge.textContent = `★×${st} Çok Çıkan Yapı`;
      } else {
        cardStarBadge.className = "star-badge hidden";
      }
    }

    if (cardSrsBadge) {
      const memInfo = Mem.describeCardMemory(c.id);
      if (memInfo) {
        cardSrsBadge.className = memInfo.due ? "srs-badge due" : "srs-badge";
        cardSrsBadge.textContent = memInfo.text;
      } else {
        cardSrsBadge.className = "srs-badge hidden";
      }
    }

    cardTitle.textContent = (prefs.exploreMode && !examActive) ? c.ti : getSectionTitle(c.sec);
    cardSrc.textContent = c.sr;

    svgLayer.classList.remove("peeking");
    fitActiveWraps();
    cardImg.src = "media/" + c.im;
    svgLayer.innerHTML = buildSvg(c, false);
    renderDrawCanvas(c.im);

    const peekBtn = $("peekBtn");
    const hideOthersBtn = $("hideOthersBtn");
    if (hideOthersBtn) hideOthersBtn.classList.toggle("pill-active", !!prefs.hideOthers);

      if (examActive) {
      boxPickerWrap.classList.add("hidden");
      hintBtn.classList.add("hidden");
      typeRevealBtn.classList.add("hidden");
      prevBtn.classList.add("hidden");
      if (peekBtn) peekBtn.classList.remove("hidden");
      if (drawToggleBtn) drawToggleBtn.classList.add("hidden");
      toggleDrawMode(false);
      if (prefs.blocksMode) setupWordBlocksForCard(c);
      const isActTyp = prefs.typingMode || prefs.blocksMode;
      nextBtn.textContent =
        idx + 1 >= queue.length
          ? (isActTyp ? "Boş Bırak & Sınavı Bitir →" : "Sınavı Bitir →")
          : (isActTyp ? "Boş Bırak & Geç →" : "Sonraki İstasyon →");
      startStationTimer();
    } else {
      hintBtn.classList.remove("hidden");
      typeRevealBtn.classList.remove("hidden");
      prevBtn.classList.remove("hidden");
      if (peekBtn) peekBtn.classList.remove("hidden");
      if (drawToggleBtn) drawToggleBtn.classList.remove("hidden");
      nextBtn.textContent = "Sonraki →";
      renderBoxPicker(c);
      if (prefs.exploreMode) renderAtlasInspect(c);
      if (prefs.blocksMode && !prefs.exploreMode) setupWordBlocksForCard(c);
    }
    syncWritingModeUI();
    preloadNeighbors();

    if (isFullscreen) {
      renderFullscreenContent(c);
    }

    if (prefs.typingMode && !prefs.blocksMode && !prefs.exploreMode && prefs.autoFocus && !isListMode && !isFullscreen) {
      setTimeout(() => ansInput.focus(), 30);
    }
  }

  function buildHintText(target, level) {
    return target
      .split(" ")
      .map(w => {
        const clean = w.replace(/[^a-zA-Z0-9]/g, "");
        if (clean.length <= level) return w;
        return w.slice(0, level) + "•".repeat(Math.max(1, w.length - level));
      })
      .join(" ");
  }

  function showHint() {
    if (!queue.length || revealed) return;
    hintLevel = Math.min(4, hintLevel + 1);
    const c = queue[idx];
    hintBox.textContent = "İpucu: " + buildHintText(c.la, hintLevel);
    hintBox.classList.remove("hidden");
  }

  function checkAnswer(forceShow = false, timedOut = false) {
    if (!queue.length || revealed) return;
    const c = queue[idx];
    const typed = ansInput.value;

    // In Zilli Sinav Mode: never reveal answers or score mid-exam! Record silently and move on.
    const activeTyp = (prefs.typingMode || prefs.blocksMode) && !prefs.exploreMode;
    if (examActive) {
      stopStationTimers();
      const elapsedSec = timedOut
        ? examDurationSec
        : Math.max(0.2, Math.min(examDurationSec, (Date.now() - examStartedAt) / 1000));
      const trimmed = typed.trim();
      const isOk = activeTyp && trimmed ? matchesLatin(trimmed, c.la) : false;
      const selfPending = !activeTyp;
      recordExamResult(c, isOk, !trimmed || timedOut, trimmed, elapsedSec, selfPending);
      nextCard(true);
      return;
    }

    revealed = true;
    stopStationTimers();

    typeForm.classList.add("hidden");
    quickRevealWrap.classList.add("hidden");
    const wbEl = $("wordBlocksWrap");
    if (wbEl) wbEl.classList.add("hidden");
    hintBox.classList.add("hidden");

    let recordedOk = null;
    if (!activeTyp || forceShow) {
      if (timedOut) {
        sessionBad++;
        Mem.recordCheck(c.id, false);
        recordedOk = false;
        statusBadge.innerHTML = `<span class="badge bad">🔔 Süre Doldu (${examDurationSec} sn)!</span>`;
        diffOut.innerHTML = escHtml(c.la);
        diffOut.classList.remove("hidden");
      } else if (activeTyp && forceShow) {
        sessionBad++;
        Mem.recordCheck(c.id, false);
        recordedOk = false;
        statusBadge.innerHTML = `<span class="badge bad">Cevap Gösterildi</span>`;
        diffOut.innerHTML = escHtml(c.la);
        diffOut.classList.remove("hidden");
      } else {
        statusBadge.innerHTML = `<span class="badge ok">Cevap</span>`;
        diffOut.classList.add("hidden");
      }
    } else {
      const isOk = matchesLatin(typed, c.la);
      recordedOk = isOk;
      if (isOk) {
        sessionOk++;
        Mem.recordCheck(c.id, true);
        statusBadge.innerHTML = timedOut
          ? `<span class="badge ok">🔔 Süre Doldu — Yazdığınız Doğru! ✓</span>`
          : `<span class="badge ok">✓ Doğru!</span>`;
      } else {
        sessionBad++;
        Mem.recordCheck(c.id, false);
        statusBadge.innerHTML = timedOut
          ? `<span class="badge bad">🔔 Süre Doldu (${examDurationSec} sn)!</span>`
          : `<span class="badge bad">✗ Yazım Farkı Var</span>`;
      }
      diffOut.innerHTML = charDiff(typed.trim(), c.la);
      diffOut.classList.remove("hidden");
    }

    // Reveal full title now that answer is shown (spoiler-free before reveal!)
    cardTitle.textContent = c.ti;

    updateStats();
    updateRatingLabels(c.id);
    svgLayer.classList.remove("peeking");
    svgLayer.innerHTML = buildSvg(c, true);
    if (!examActive) renderBoxPicker(c);
    latinOut.textContent = c.la;
    notesOut.textContent = c.no || "";
    renderVascularMiniWidget($("resultVascWrap"), c.la);
    renderLandmarkWidget($("resultLandmarkWrap"), c.la);
    const clinicalOut = $("clinicalOut");
    const clinicalText = $("clinicalText");
    if (clinicalOut && clinicalText) {
      const clin = getClinicalNote(c.la);
      if (clin) {
        clinicalText.textContent = clin;
        const relRow = $("clinicalRelRow");
        if (relRow) {
          const rel = findRelatedTermsInNote(clin, c.la);
          relRow.innerHTML = rel.length
            ? `<span style="font-size:11px; color:var(--muted);">İlişkili:</span>` +
              rel.map(r => `<button type="button" class="related-term-chip" data-cid="${escHtml(r.card.id)}">${escHtml(r.term)}</button>`).join("")
            : "";
          bindJumpChips(relRow);
        }
        clinicalOut.classList.remove("hidden");
      } else {
        clinicalText.textContent = "";
        clinicalOut.classList.add("hidden");
      }
    }
    const rawWrap = $("resultAnglesWrap");
    if (rawWrap) {
      const ah = renderOtherAnglesHtml(c);
      if (ah) {
        rawWrap.innerHTML = ah;
        rawWrap.classList.remove("hidden");
        bindJumpChips(rawWrap);
      } else {
        rawWrap.classList.add("hidden");
        rawWrap.innerHTML = "";
      }
    }
    resultBox.classList.remove("hidden");

    const rateRowEl = resultBox.querySelector(".rate-row");
    if (examActive) {
      if (recordedOk === null && !prefs.typingMode) {
        // In fast exam mode, let user self-grade Bildim / Bilemedim cleanly
        rateRowEl.classList.add("hidden");
        showExamSelfGrade(c, elapsedSec);
      } else {
        rateRowEl.classList.add("hidden");
        recordExamResult(c, !!recordedOk, timedOut, typed, elapsedSec);
      }
    } else {
      rateRowEl.classList.remove("hidden");
      hideExamSelfGrade();
    }

    if (isFullscreen) {
      renderFullscreenContent(c);
    }

    if (isTouchDevice && document.activeElement === ansInput) {
      ansInput.blur();
    }
  }

  function rateCard(rate) {
    if (!queue.length) return;
    const c = queue[idx];
    Mem.recordRating(c.id, rate);
    if (rate === "again") {
      const reinsertAt = Math.min(queue.length, idx + 4);
      queue.splice(reinsertAt, 0, c);
    }
    nextCard();
  }

  function nextCard(fromSubmit) {
    if (!queue.length) return;
    const explicitSubmit = fromSubmit === true;
    if (examActive) {
      stopStationTimers();
      const c = queue[idx];
      if (!explicitSubmit && !examResults.some(r => r.idx === idx)) {
        const elapsedSec = Math.max(0.2, Math.min(examDurationSec, (Date.now() - examStartedAt) / 1000));
        const trimmed = ansInput ? ansInput.value.trim() : "";
        const isActTyp = prefs.typingMode || prefs.blocksMode;
        const isOk = isActTyp && trimmed ? matchesLatin(trimmed, c.la) : false;
        recordExamResult(c, isOk, !trimmed, trimmed, elapsedSec, !isActTyp);
      }
      if (idx + 1 >= queue.length) {
        finishExam();
        return;
      }
      idx++;
      renderCard();
      return;
    }
    idx = (idx + 1) % queue.length;
    renderCard();
  }

  function prevCard() {
    if (!queue.length || examActive) return;
    idx = (idx - 1 + queue.length) % queue.length;
    renderCard();
  }

  function renderFullscreenContent(c) {
    if (!c) return;
    fsTitle.textContent = `${revealed && !examActive ? c.ti : getSectionTitle(c.sec)} · ${c.sr}`;
    fitImageWrap(fsStage, fsWrap, c, 0.8);
    fsImg.src = "media/" + c.im;
    fsSvgLayer.innerHTML = buildSvg(c, revealed && !examActive);
    fsRevealBtn.classList.toggle("hidden", revealed || examActive);
    if (revealed && !examActive) {
      fsAnswerBanner.textContent = c.la + (c.no ? ` (${c.no})` : "");
      fsAnswerBanner.classList.remove("hidden");
    } else {
      fsAnswerBanner.classList.add("hidden");
    }
  }

  function openFullscreen() {
    if (!queue.length) return;
    isFullscreen = true;
    fsZoom.reset(false);
    fsModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    renderFullscreenContent(queue[idx]);
  }

  function closeFullscreen() {
    isFullscreen = false;
    fsModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  $("expandBtn").onclick = openFullscreen;
  $("fsCloseBtn").onclick = closeFullscreen;
  fsRevealBtn.onclick = () => checkAnswer(true);

  function renderGallery() {
    const progress = Mem.getProgress();
    const q = norm(searchInput.value);
    const qWords = q ? q.split(" ").filter(Boolean) : [];
    const stF = statusFilter ? statusFilter.value : "all";
    let filtered = queue.filter(c => {
      if (stF === "ok" && progress[c.id] !== "ok") return false;
      if (stF === "wrong" && progress[c.id] !== "wrong") return false;
      if (stF === "new" && (progress[c.id] === "ok" || progress[c.id] === "wrong")) return false;
      if (stF === "star" && (c.st || 0) < 1) return false;
      if (!qWords.length) return true;
      const hay = `${norm(c.la)} ${norm(c.ti)} ${norm(c.sr)} ${norm(getClinicalNote(c.la))}`;
      return qWords.every(w => hay.includes(w));
    });

    if (q) {
      filtered = filtered.slice().sort((a, b) => {
        const laA = norm(a.la), laB = norm(b.la);
        const sA = laA === q ? 3 : laA.startsWith(q) ? 2 : laA.includes(q) ? 1 : 0;
        const sB = laB === q ? 3 : laB.startsWith(q) ? 2 : laB.includes(q) ? 1 : 0;
        return sB - sA;
      });
    }

    const visible = filtered.slice(0, listLimit);
    galleryGrid.innerHTML = visible
      .map(c => {
        const [w, hPx] = c.sz || [600, 600];
        const st = progress[c.id];
        const stHtml =
          st === "ok"
            ? `<span class="g-status ok">Öğrenildi</span>`
            : st === "wrong"
            ? `<span class="g-status wrong">Tekrar</span>`
            : "";
        const starHtml = (c.st || 0) >= 1 ? `<span class="star-badge ${(c.st || 0) >= 6 ? "super" : ""}">★×${c.st}</span>` : "";
        const clinHtml = getClinicalNote(c.la) ? `<span class="srs-badge">🏥 Klinik</span>` : "";
        const thumbSvg = q ? buildSvg(c, true) : "";
        return `
          <div class="g-item" data-id="${escHtml(c.id)}">
            <div class="g-thumb-stage">
              <div class="g-thumb-box">
                <img loading="lazy" width="${w}" height="${hPx}" src="media/${escHtml(c.im)}" alt="${escHtml(c.la)}">
                ${thumbSvg}
              </div>
            </div>
            <div style="display:flex; gap:4px; flex-wrap:wrap;">${stHtml}${starHtml}${clinHtml}</div>
            <div class="g-latin">${escHtml(c.la)}</div>
            <div class="g-sub">${escHtml(c.ti)} · ${escHtml(c.sr)}</div>
          </div>
        `;
      })
      .join("");

    loadMoreWrap.classList.toggle("hidden", filtered.length <= listLimit);
    if (loadMoreBtn) {
      loadMoreBtn.textContent = `Daha Fazla Göster (${visible.length} / ${filtered.length})`;
    }

    galleryGrid.querySelectorAll(".g-item").forEach(el => {
      el.onclick = () => {
        const cid = el.dataset.id;
        const found = queue.findIndex(x => x.id === cid);
        if (found >= 0) {
          idx = found;
          toggleMode();
          renderCard();
        }
      };
    });
  }

  function toggleMode() {
    isListMode = !isListMode;
    studyView.classList.toggle("hidden", isListMode);
    listView.classList.toggle("hidden", !isListMode);
    modeBtn.textContent = isListMode ? "Çalışma Modu" : "🔎 Ara / Liste";
    modeBtn.classList.toggle("pill-active", isListMode);
    if (isListMode) renderGallery();
  }

  if (counterBtn) {
    counterBtn.onclick = () => {
      if (!queue.length) return;
      jumpInput.max = String(queue.length);
      jumpInput.value = String(idx + 1);
      jumpDialog.classList.remove("hidden");
      setTimeout(() => jumpInput.focus(), 30);
    };
  }
  if (jumpCancelBtn) jumpCancelBtn.onclick = () => jumpDialog.classList.add("hidden");
  if (jumpGoBtn) {
    jumpGoBtn.onclick = () => {
      const n = parseInt(jumpInput.value, 10);
      if (!isNaN(n) && n >= 1 && n <= queue.length) {
        idx = n - 1;
        jumpDialog.classList.add("hidden");
        renderCard();
      }
    };
  }
  if (jumpDialog) {
    jumpDialog.addEventListener("click", e => {
      if (e.target === jumpDialog) jumpDialog.classList.add("hidden");
    });
  }

  writeModeBtn.onclick = () => {
    prefs.exploreMode = false;
    prefs.blocksMode = false;
    prefs.typingMode = true;
    savePrefs();
    renderCard();
  };
  fastModeBtn.onclick = () => {
    prefs.exploreMode = false;
    prefs.blocksMode = false;
    prefs.typingMode = false;
    savePrefs();
    renderCard();
  };
  if (exploreModeBtn) {
    exploreModeBtn.onclick = () => {
      if (examActive) return;
      prefs.exploreMode = true;
      prefs.blocksMode = false;
      prefs.typingMode = false;
      savePrefs();
      renderCard();
    };
  }
  if (drawToggleBtn) drawToggleBtn.onclick = () => toggleDrawMode();
  if (spotGameBtn) spotGameBtn.onclick = () => startSpotGame();
  if (addCustomPinBtn) addCustomPinBtn.onclick = () => startCustomPinMode();
  if (autoFocusChk) {
    autoFocusChk.onchange = () => {
      prefs.autoFocus = autoFocusChk.checked;
      savePrefs();
    };
  }

  if (syncBtn) syncBtn.onclick = () => Mem.openSyncModal();
  if (guideBtn) guideBtn.onclick = () => Mem.openGuideModal();

  // ---------- Sinav Hazirlama Motoru & Zilli Sinav (30s Bell Exam) ----------
  const EXAM_SYSTEMS = [
    {
      key: "dolasim",
      title: "Dolaşım Sistemi",
      slots: [
        { sec: "01_cor_et_pericardium", label: "Kalp & Perikard" },
        { sec: "02_arteriae_capitis_et_colli", label: "Baş & Boyun Arterleri" },
        { sec: "03_arteriae_thoracis_et_membri_superioris", label: "Toraks & Üst Ekst." },
        { sec: "05_vasa_pelvis", label: "Pelvis Damarları" },
        { sec: "06_vasa_membri_inferioris", label: "Alt Ekst. Damarları" },
        { sec: "07_venae_capitis_colli_et_thoracis", label: "Büyük Venler" },
        { sec: "09_mediastinum_et_paries_thoracis", label: "Mediastinum" }
      ]
    },
    {
      key: "sindirim",
      title: "Sindirim & Karın Bölgesi",
      slots: [
        { sec: "04_arteriae_abdominis_et_vena_portae", label: "Karın Arter & Portal" },
        { sec: "12_hepar", label: "Karaciğer (Hepar)" },
        { sec: "13_paries_abdominis", label: "Karın Ön Duvarı" }
      ]
    },
    {
      key: "solunum",
      title: "Solunum Sistemi",
      slots: [
        { sec: "08_cavitas_nasi_et_sinus_paranasales", label: "Burun & Sinüsler" },
        { sec: "10_larynx", label: "Larinks" },
        { sec: "11_trachea_et_pulmones", label: "Trakea & Akciğer" }
      ]
    }
  ];

  const EXAM_PRESETS = {
    karma_fakulte: {
      label: "Karma Fakülte Zilli (8 Dolaşım · 8 Sindirim/Karın · 4 Solunum [1 Larinks])",
      counts: {
        "01_cor_et_pericardium": 3,
        "02_arteriae_capitis_et_colli": 1,
        "03_arteriae_thoracis_et_membri_superioris": 2,
        "06_vasa_membri_inferioris": 1,
        "07_venae_capitis_colli_et_thoracis": 1,
        "04_arteriae_abdominis_et_vena_portae": 5,
        "12_hepar": 2,
        "13_paries_abdominis": 1,
        "08_cavitas_nasi_et_sinus_paranasales": 1,
        "10_larynx": 1,
        "11_trachea_et_pulmones": 2
      }
    },
    dolasim_kurul: {
      label: "Dolaşım Kurulu Pratiği (20 İstasyon)",
      counts: {
        "01_cor_et_pericardium": 6,
        "02_arteriae_capitis_et_colli": 3,
        "03_arteriae_thoracis_et_membri_superioris": 4,
        "05_vasa_pelvis": 2,
        "06_vasa_membri_inferioris": 2,
        "07_venae_capitis_colli_et_thoracis": 2,
        "09_mediastinum_et_paries_thoracis": 1
      }
    },
    solunum_kurul: {
      label: "Solunum Kurulu Pratiği (20 İstasyon)",
      counts: {
        "08_cavitas_nasi_et_sinus_paranasales": 6,
        "10_larynx": 7,
        "11_trachea_et_pulmones": 7
      }
    },
    karin_kurul: {
      label: "Sindirim, Karın & Pelvis Kurulu (20 İstasyon)",
      counts: {
        "04_arteriae_abdominis_et_vena_portae": 11,
        "12_hepar": 4,
        "13_paries_abdominis": 3,
        "05_vasa_pelvis": 2
      }
    }
  };

  function getCardSystemTitle(secSlug) {
    for (const sys of EXAM_SYSTEMS) {
      if (sys.slots.some(s => s.sec === secSlug)) return sys.title;
    }
    return "Diğer";
  }

  function getCardDifficulty(c) {
    const la = (c.la || "").toLowerCase();
    const words = la.split(/\s+/).filter(Boolean).length;
    const st = c.st || 0;
    const hardHints = /\b(rami|ramus|impressio|recessus|tuberculum|apertura|cellulae|valvula|sulcus|crista|spina|lamina|canalis|hiatus|fovea|hamulus|infundibulum|pars\s+\w+\s+\w+)\b/.test(la);
    if ((words <= 2 && !hardHints) || (st >= 4 && words <= 3)) return "kolay";
    if ((st === 0 && (words >= 4 || hardHints)) || words >= 5) return "zor";
    return "orta";
  }

  const STARRED_PLATES = new Set(
    ALL_RAW.filter(c => c.k === "p" && (c.st || 0) >= 1).map(c => c.im)
  );

  function scoreCandidate(c, pool, diff, progress, now) {
    const st = c.st || 0;
    const d = getCardDifficulty(c);
    let score = 0;

    if (pool === "cikmis") {
      score += st >= 2 ? 1200 : st >= 1 ? 900 : -600;
    } else if (pool === "cikabilecek") {
      if (st >= 1) score += 420 + Math.min(180, st * 25);
      if (progress[c.id] === "wrong") score += 260;
      if (Mem.isDue(c.id, now)) score += 180;
      if (STARRED_PLATES.has(c.im)) score += 110;
    } else {
      if (st >= 1) score += 90;
    }

    if (diff === "karma") {
      score += 180;
    } else if (d === diff) {
      score += 520;
    } else if (d === "orta" || (diff === "orta" && (d === "kolay" || d === "zor"))) {
      score += 170;
    }

    // Controlled tie-break jitter so repeated exams stay varied while respecting curriculum weight
    return score + Math.random() * 65;
  }

  function pickStationsFromPool(candidates, count, pool, diff, usedIds, usedIm, usedLa) {
    const progress = Mem.getProgress();
    const now = Date.now();
    const scored = candidates
      .filter(c => !usedIds.has(c.id))
      .map(c => ({ c, s: scoreCandidate(c, pool, diff, progress, now) }))
      .sort((a, b) => b.s - a.s);

    const chosen = [];
    // Pass 1: unique images AND unique Latin terms
    for (const item of scored) {
      if (chosen.length >= count) break;
      const keyLa = norm(item.c.la);
      if (usedIm.has(item.c.im) || usedLa.has(keyLa)) continue;
      chosen.push(item.c);
      usedIds.add(item.c.id);
      usedIm.add(item.c.im);
      usedLa.add(keyLa);
    }
    // Pass 2: allow shared image if distinct structure needed to fill count
    if (chosen.length < count) {
      for (const item of scored) {
        if (chosen.length >= count) break;
        if (usedIds.has(item.c.id)) continue;
        const keyLa = norm(item.c.la);
        if (usedLa.has(keyLa)) continue;
        chosen.push(item.c);
        usedIds.add(item.c.id);
        usedLa.add(keyLa);
      }
    }
    // Pass 3: fill any remainder strictly up to count
    if (chosen.length < count) {
      for (const item of scored) {
        if (chosen.length >= count) break;
        if (usedIds.has(item.c.id)) continue;
        chosen.push(item.c);
        usedIds.add(item.c.id);
      }
    }
    return chosen;
  }

  function buildExamQueue(presetKey, pool, diff, slotCounts, fallbackCount) {
    const usedIds = new Set();
    const usedIm = new Set();
    const usedLa = new Set();

    if (presetKey === "sayfa_mevcut") {
      applyFilter(false);
      const base = queue.slice();
      const target = fallbackCount > 0 ? Math.min(fallbackCount, base.length) : base.length;
      return pickStationsFromPool(base, target, pool, diff, usedIds, usedIm, usedLa);
    }

    const panelPool = ALL_RAW.filter(c => c.k === "p");
    const picked = [];
    for (const sys of EXAM_SYSTEMS) {
      const sysStations = [];
      for (const slot of sys.slots) {
        const cnt = slotCounts[slot.sec] || 0;
        if (cnt <= 0) continue;
        const secCands = panelPool.filter(c => c.sec === slot.sec);
        const sub = pickStationsFromPool(secCands, cnt, pool, diff, usedIds, usedIm, usedLa);
        sysStations.push(...sub);
      }
      // Shuffle lightly within the system so subtopics aren't strictly predictable in order
      for (let k = sysStations.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [sysStations[k], sysStations[j]] = [sysStations[j], sysStations[k]];
      }
      picked.push(...sysStations);
    }
    return picked;
  }

  let examHudEl = null;
  let examSetupModal = null;
  let examResultModal = null;
  let examSelfGradeRow = null;
  let examSlotCounts = Object.assign({}, EXAM_PRESETS.karma_fakulte.counts);
  let examKarneFilter = "all";

  function playBell() {
    if (!examSound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;

      // Single classic faculty desk/lab bell (brass partials + clean natural decay)
      const partials = [
        [987.77, 0.34, 1.45],
        [1975.5, 0.22, 1.15],
        [2793.8, 0.14, 0.75],
        [3729.3, 0.08, 0.45],
        [4698.6, 0.05, 0.25]
      ];
      for (const [freq, peak, dur] of partials) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      }
    } catch (e) {}
  }

  function ensureExamUI() {
    if (examHudEl) return;

    examHudEl = document.createElement("div");
    examHudEl.id = "examHud";
    examHudEl.className = "exam-hud hidden";
    examHudEl.innerHTML = `
      <div class="exam-hud-top">
        <div>
          <strong id="examStationLbl" style="font-size:15px;">🔔 İstasyon 1 / 20</strong>
          <div id="examLiveScore" style="font-size:12px; color:var(--muted);">Cevaplar sınav sonunda açıklanır</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="exam-timer" id="examTimerBadge">00:30</span>
          <button type="button" class="sm" id="examMuteBtn" aria-label="Zil Sesi">🔊</button>
          <button type="button" class="sm bad" id="examStopBtn">Sınavı Bitir</button>
        </div>
      </div>
      <div class="exam-bar-track"><div class="exam-bar-fill" id="examBarFill"></div></div>
    `;
    studyView.parentNode.insertBefore(examHudEl, studyView);

    examSelfGradeRow = document.createElement("div");
    examSelfGradeRow.id = "examSelfGradeRow";
    examSelfGradeRow.className = "nav-row hidden";

    const defaultPreset = CFG.sectionSlug ? "sayfa_mevcut" : "karma_fakulte";
    const modalsWrap = document.createElement("div");
    modalsWrap.innerHTML = `
      <div class="dialog-backdrop hidden" id="examSetupModal" role="dialog" aria-modal="true">
        <div class="info-dialog-card" style="max-width:560px;">
          <div class="info-dialog-head">
            <h3>🔔 Sınav Hazırlama Motoru (Zilli Pratik)</h3>
            <button type="button" class="sm" id="examSetupCloseBtn">Kapat ✕</button>
          </div>
          <div class="info-dialog-body">
            <p style="margin:0; color:var(--muted); font-size:12.5px;">
              Fakülte pratiği gibi: soru boyunca başlık, ipucu ve doğru/yanlış gizlidir. 00:00'da tek zil çalar, otomatik geçer; <strong>tüm sonuçlar en sonda karnede</strong> açılır.
            </p>

            <label class="exam-field">
              Müfredat / Sınav Paketi
              <select id="examPresetSel">
                <option value="karma_fakulte"${defaultPreset === "karma_fakulte" ? " selected" : ""}>Karma Fakülte (8 Dolaşım · 8 Sindirim/Karın · 4 Solunum [1 Larinks])</option>
                <option value="dolasim_kurul">Dolaşım Kurulu Pratiği (20 İstasyon)</option>
                <option value="solunum_kurul">Solunum Kurulu Pratiği (20 İstasyon)</option>
                <option value="karin_kurul">Sindirim, Karın &amp; Pelvis Kurulu (20 İstasyon)</option>
                <option value="sayfa_mevcut"${defaultPreset === "sayfa_mevcut" ? " selected" : ""}>Mevcut Sayfa / Filtre (Özel Liste)</option>
                <option value="ozel">⚙️ Özel Müfredat Dağılımı</option>
              </select>
            </label>

            <div class="exam-grid-2">
              <label class="exam-field">
                Soru Havuzu (Rastgele Değil, Ağırlıklı)
                <select id="examPoolSel">
                  <option value="cikmis">★ Çıkmış Sınav Yapıları (Yıldızlı)</option>
                  <option value="cikabilecek" selected>🎯 Çıkabilecekler (Yıldızlı + Adaylar)</option>
                  <option value="genel">📚 Geniş Müfredat Havuzu</option>
                </select>
              </label>
              <label class="exam-field">
                Zorluk Seviyesi
                <select id="examDiffSel">
                  <option value="kolay">🟢 Kolay (Ana Yapılar)</option>
                  <option value="orta" selected>🟡 Orta (Fakülte Standart)</option>
                  <option value="zor">🔴 Zor (Detay Dallar)</option>
                  <option value="karma">⚪ Karışık Zorluk</option>
                </select>
              </label>
            </div>

            <div class="exam-bp-box" id="examBlueprintBox">
              <div class="exam-bp-head">
                <span>Konu &amp; Alt Konu Soru Dağılımı</span>
                <span id="examTotalLbl" style="color:var(--green);">Toplam: 20 İstasyon</span>
              </div>
              <div id="examBlueprintBody"></div>
            </div>

            <div class="exam-grid-2">
              <label class="exam-field hidden" id="examCountWrap">
                Soru Sayısı
                <select id="examCountSel">
                  <option value="10">10 İstasyon</option>
                  <option value="20" selected>20 İstasyon</option>
                  <option value="30">30 İstasyon</option>
                  <option value="40">40 İstasyon</option>
                  <option value="0">Tümü</option>
                </select>
              </label>
              <label class="exam-field">
                İstasyon Süresi
                <select id="examSecSel">
                  <option value="20">20 saniye (Hızlı)</option>
                  <option value="30" selected>30 saniye (Standart Zilli)</option>
                  <option value="45">45 saniye</option>
                  <option value="60">60 saniye</option>
                </select>
              </label>
            </div>

            <label class="switch-lbl" style="font-size:13px;">
              <input type="checkbox" id="examSoundChk" checked>
              <span>🔔 Fakülte zil sesi açık (00:00'da tek zil)</span>
            </label>
            <label class="switch-lbl" style="font-size:13px;">
              <input type="checkbox" id="examAutoChk" checked>
              <span>⏭️ Süre dolunca otomatik sonraki istasyona geç</span>
            </label>
            <button type="button" class="primary" id="examStartBtn" style="min-height:48px;">🔔 Zilli Sınavı Başlat</button>
          </div>
        </div>
      </div>

      <div class="dialog-backdrop hidden" id="examResultModal" role="dialog" aria-modal="true">
        <div class="info-dialog-card">
          <div class="info-dialog-head">
            <h3>🔔 Zilli Sınav Sonuç Karnesi</h3>
            <button type="button" class="sm" id="examResCloseBtn">Kapat ✕</button>
          </div>
          <div class="info-dialog-body">
            <div id="examSummaryStats" style="font-size:16px; font-weight:700;"></div>
            <div id="examSummarySub" style="font-size:13px; color:var(--muted);"></div>
            <div class="exam-cat-strip" id="examCatStrip"></div>
            <div class="exam-karne-tabs">
              <button type="button" class="sm active" id="examTabAllBtn">Tüm İstasyonlar</button>
              <button type="button" class="sm" id="examTabMissBtn">Yanlış &amp; Boşlar</button>
            </div>
            <div class="exam-miss-list" id="examMissList"></div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:4px;">
              <button type="button" class="primary hidden" id="examReviewWrongBtn">Yanlışları Tekrar Çalış</button>
              <button type="button" id="examRestartBtn">Yeni Sınav Hazırla</button>
              <button type="button" id="examExitBtn">Normal Çalışmaya Dön</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalsWrap);

    examSetupModal = $("examSetupModal");
    examResultModal = $("examResultModal");

    const renderBlueprintUI = () => {
      const presetKey = $("examPresetSel").value;
      const isPageMode = presetKey === "sayfa_mevcut";
      $("examBlueprintBox").classList.toggle("hidden", isPageMode);
      $("examCountWrap").classList.toggle("hidden", !isPageMode);
      if (isPageMode) return;

      let totalAll = 0;
      const html = EXAM_SYSTEMS.map(sys => {
        const sysSum = sys.slots.reduce((a, sl) => a + (examSlotCounts[sl.sec] || 0), 0);
        totalAll += sysSum;
        const rows = sys.slots
          .map(sl => {
            const val = examSlotCounts[sl.sec] || 0;
            return `<div class="exam-slot-row">
              <span class="exam-slot-name" title="${escHtml(sl.label)}">${escHtml(sl.label)}</span>
              <span class="exam-stepper">
                <button type="button" data-sec="${sl.sec}" data-d="-1">−</button>
                <span>${val}</span>
                <button type="button" data-sec="${sl.sec}" data-d="1">+</button>
              </span>
            </div>`;
          })
          .join("");
        return `<div class="exam-sys-group">
          <div class="exam-sys-head"><span>${escHtml(sys.title)}</span><span>${sysSum} soru</span></div>
          <div class="exam-slot-grid">${rows}</div>
        </div>`;
      }).join("");

      $("examBlueprintBody").innerHTML = html;
      $("examTotalLbl").textContent = `Toplam: ${totalAll} İstasyon`;
      $("examTotalLbl").style.color = totalAll > 0 ? "var(--green)" : "var(--red)";

      $("examBlueprintBody").querySelectorAll(".exam-stepper button").forEach(btn => {
        btn.onclick = () => {
          const sec = btn.dataset.sec;
          const d = parseInt(btn.dataset.d, 10) || 0;
          const cur = examSlotCounts[sec] || 0;
          examSlotCounts[sec] = Math.max(0, Math.min(30, cur + d));
          $("examPresetSel").value = "ozel";
          renderBlueprintUI();
        };
      });
    };

    $("examPresetSel").onchange = () => {
      const key = $("examPresetSel").value;
      if (EXAM_PRESETS[key]) {
        examSlotCounts = Object.assign({}, EXAM_PRESETS[key].counts);
      }
      renderBlueprintUI();
    };
    renderBlueprintUI();

    $("examSetupCloseBtn").onclick = () => examSetupModal.classList.add("hidden");
    examSetupModal.addEventListener("click", e => { if (e.target === examSetupModal) examSetupModal.classList.add("hidden"); });

    $("examMuteBtn").onclick = () => {
      examSound = !examSound;
      $("examMuteBtn").textContent = examSound ? "🔊" : "🔇";
    };
    $("examStopBtn").onclick = () => finishExam();
    $("examStartBtn").onclick = startExam;

    $("examTabAllBtn").onclick = () => {
      examKarneFilter = "all";
      renderExamKarne();
    };
    $("examTabMissBtn").onclick = () => {
      examKarneFilter = "miss";
      renderExamKarne();
    };

    $("examResCloseBtn").onclick = () => {
      examResultModal.classList.add("hidden");
      exitExam();
    };
    $("examExitBtn").onclick = () => {
      examResultModal.classList.add("hidden");
      exitExam();
    };
    $("examRestartBtn").onclick = () => {
      examResultModal.classList.add("hidden");
      openExamSetup();
    };
    $("examReviewWrongBtn").onclick = () => {
      const missed = examResults.filter(r => !r.ok).map(r => r.card);
      examResultModal.classList.add("hidden");
      exitExam();
      if (missed.length) {
        queue = missed;
        idx = 0;
        renderCard();
      }
    };
  }

  function stopStationTimers() {
    if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
  }

  function updateExamHud() {
    if (!examHudEl) return;
    $("examStationLbl").textContent = `🔔 İstasyon ${idx + 1} / ${queue.length}`;
    $("examLiveScore").textContent = "Kopya yok · Tüm sonuçlar sınav sonunda açıklanır";
  }

  function startStationTimer() {
    stopStationTimers();
    updateExamHud();
    examStartedAt = Date.now();
    examDeadline = examStartedAt + examDurationSec * 1000;

    const badge = $("examTimerBadge");
    const bar = $("examBarFill");

    const tick = () => {
      if (!examActive || revealed) return;
      const remMs = Math.max(0, examDeadline - Date.now());
      const remSec = Math.ceil(remMs / 1000);
      const pct = Math.max(0, Math.min(100, (remMs / (examDurationSec * 1000)) * 100));

      badge.textContent = `00:${String(remSec).padStart(2, "0")}`;
      bar.style.width = `${pct.toFixed(1)}%`;

      badge.classList.remove("warn", "danger");
      if (remSec <= 5) {
        badge.classList.add("danger");
        bar.style.backgroundColor = "var(--red)";
      } else if (remSec <= 10) {
        badge.classList.add("warn");
        bar.style.backgroundColor = "var(--yellow)";
      } else {
        bar.style.backgroundColor = "var(--green)";
      }

      if (remMs <= 0) {
        stopStationTimers();
        playBell();
        const c = queue[idx];
        const typed = ansInput ? ansInput.value.trim() : "";
        const isActTyp = prefs.typingMode || prefs.blocksMode;
        const isOk = isActTyp && typed ? matchesLatin(typed, c.la) : false;
        recordExamResult(c, isOk, true, typed, examDurationSec, !isActTyp);
        if (examAutoNext) {
          nextCard(true);
        } else {
          $("examLiveScore").textContent = "🔔 Süre doldu! Sonraki İstasyona geçebilirsiniz.";
          if (ansInput) ansInput.disabled = true;
          if (checkBtn) checkBtn.disabled = true;
        }
      }
    };

    if (ansInput) ansInput.disabled = false;
    if (checkBtn) checkBtn.disabled = false;
    tick();
    examTimerId = setInterval(tick, 100);
  }

  function showExamSelfGrade() {}

  function hideExamSelfGrade() {
    if (ansInput) ansInput.disabled = false;
    if (checkBtn) checkBtn.disabled = false;
  }

  function recordExamResult(card, ok, timedOut, typed, elapsedSec, selfPending = false) {
    if (examResults.some(r => r.idx === idx)) return;
    examResults.push({
      idx,
      card,
      ok,
      selfPending,
      timedOut,
      typed,
      elapsedSec,
      sys: getCardSystemTitle(card.sec)
    });
  }

  function openExamSetup() {
    ensureExamUI();
    if (isListMode) toggleMode();
    examSetupModal.classList.remove("hidden");
  }

  function startExam() {
    ensureExamUI();
    const presetKey = $("examPresetSel").value;
    const pool = $("examPoolSel").value;
    const diff = $("examDiffSel").value;
    const fallbackCount = parseInt($("examCountSel").value, 10) || 0;
    examDurationSec = parseInt($("examSecSel").value, 10) || 30;
    examSound = $("examSoundChk").checked;
    examAutoNext = $("examAutoChk").checked;
    $("examMuteBtn").textContent = examSound ? "🔊" : "🔇";

    const built = buildExamQueue(presetKey, pool, diff, examSlotCounts, fallbackCount);
    if (!built.length) {
      alert("Seçilen kriterlere uygun istasyon bulunamadı. En az 1 soru seçiniz.");
      return;
    }

    queue = built;
    examTotal = built.length;
    prefs.exploreMode = false;
    stopSpotGame(false);
    examSetupModal.classList.add("hidden");
    examActive = true;
    examResults = [];
    examKarneFilter = "all";
    idx = 0;
    examHudEl.classList.remove("hidden");
    if (examBtn) examBtn.classList.add("pill-active");
    playBell();
    renderCard();
  }

  function renderExamKarne() {
    const answered = examResults.length;
    const pendingC = examResults.filter(r => r.selfPending).length;
    const okC = examResults.filter(r => r.ok && !r.selfPending).length;
    const pct = answered ? Math.round((okC * 100) / answered) : 0;
    const avgSec = answered
      ? (examResults.reduce((s, r) => s + r.elapsedSec, 0) / answered).toFixed(1)
      : "0.0";

    $("examSummaryStats").textContent = pendingC > 0
      ? `Tamamlanan: ${answered} İstasyon · İşaretlenen Doğru: ${okC}/${answered - pendingC} (${pendingC} öz-değerlendirme bekliyor)`
      : `Başarı: ${okC} / ${answered} (%${pct})`;
    $("examSummarySub").textContent = `İstasyon süresi: ${examDurationSec} sn · Ortalama süre: ${avgSec} sn/istasyon`;

    // System breakdown pills (Dolasim, Sindirim/Karin, Solunum)
    const sysMap = new Map();
    for (const r of examResults) {
      if (!sysMap.has(r.sys)) sysMap.set(r.sys, { tot: 0, ok: 0 });
      const st = sysMap.get(r.sys);
      st.tot++;
      if (r.ok) st.ok++;
    }
    $("examCatStrip").innerHTML = [...sysMap.entries()]
      .map(([name, st]) => `<span class="exam-cat-pill">${escHtml(name)}: ${st.ok}/${st.tot}</span>`)
      .join("");

    const missed = examResults.filter(r => !r.ok);
    $("examTabAllBtn").textContent = `Tüm İstasyonlar (${answered})`;
    $("examTabMissBtn").textContent = `Yanlış & Boşlar (${missed.length})`;
    $("examTabAllBtn").classList.toggle("active", examKarneFilter === "all");
    $("examTabMissBtn").classList.toggle("active", examKarneFilter === "miss");
    $("examReviewWrongBtn").classList.toggle("hidden", missed.length === 0);

    const rowsToShow = examKarneFilter === "miss" ? missed : examResults;
    const missList = $("examMissList");
    if (!rowsToShow.length) {
      missList.innerHTML = `<div style="color:var(--green); font-weight:700; padding:8px 0;">Tebrikler, yanlış veya boş istasyon yok!</div>`;
      return;
    }

    missList.innerHTML = rowsToShow
      .map((m, i) => {
        const stBadge = m.selfPending
          ? "⏳ Öz-kontrol bekliyor"
          : m.ok
            ? "✓ Doğru"
            : m.timedOut
              ? (m.typed ? `✗ Süre doldu ("${escHtml(m.typed)}")` : "⏱ Süre doldu / Boş")
              : (m.typed ? `✗ Yanlış ("${escHtml(m.typed)}")` : "✗ Boş");
        const clin = getClinicalNote(m.card.la);
        const cls = m.selfPending ? "" : m.ok ? "ok" : "bad";
        const selfBtns = m.selfPending || !prefs.typingMode
          ? `<div class="exam-self-mini">
               <button type="button" class="good ${m.ok && !m.selfPending ? "selected" : ""}" data-kidx="${m.idx}" data-ok="1">✓ Bildim</button>
               <button type="button" class="bad ${!m.ok && !m.selfPending ? "selected" : ""}" data-kidx="${m.idx}" data-ok="0">✗ Bilemedim</button>
             </div>`
          : "";
        return `<div class="exam-miss-item ${cls}">
          <img src="media/${escHtml(m.card.im)}" alt="">
          <div style="min-width:0; flex:1;">
            <div style="font-size:11px; color:var(--muted); margin-bottom:2px;">
              <strong>İstasyon ${m.idx + 1}</strong> · ${escHtml(m.sys)} · ${stBadge}
            </div>
            <div style="font-weight:700; color:var(--green); font-size:14px;">${escHtml(m.card.la)}</div>
            <div style="font-size:12px; color:var(--muted);">${escHtml(m.card.ti)}</div>
            ${clin ? `<div style="font-size:12px; color:var(--text); margin-top:4px; opacity:0.9;">🏥 ${escHtml(clin)}</div>` : ""}
            ${selfBtns}
          </div>
        </div>`;
      })
      .join("");

    missList.querySelectorAll(".exam-self-mini button").forEach(btn => {
      btn.onclick = () => {
        const kidx = parseInt(btn.dataset.kidx, 10);
        const isOk = btn.dataset.ok === "1";
        const r = examResults.find(x => x.idx === kidx);
        if (r) {
          r.ok = isOk;
          r.selfPending = false;
          Mem.recordCheck(r.card.id, isOk);
          updateStats();
          renderExamKarne();
        }
      };
    });
  }

  function finishExam(ringBell = false) {
    stopStationTimers();
    hideExamSelfGrade();
    examActive = false;
    if (ringBell) playBell();

    // Record SRS / progress only now at the end of the exam
    for (const r of examResults) {
      if (!r.selfPending) {
        if (r.ok) sessionOk++; else sessionBad++;
        Mem.recordCheck(r.card.id, r.ok);
      }
    }
    updateStats();
    renderExamKarne();
    examResultModal.classList.remove("hidden");
  }

  function exitExam() {
    stopStationTimers();
    hideExamSelfGrade();
    examActive = false;
    if (examHudEl) examHudEl.classList.add("hidden");
    if (examBtn) examBtn.classList.remove("pill-active");
    applyFilter(isShuffled);
  }

  if (examBtn) examBtn.onclick = openExamSetup;

  typeForm.onsubmit = e => {
    e.preventDefault();
    checkAnswer(false);
  };
  hintBtn.onclick = showHint;
  typeRevealBtn.onclick = () => checkAnswer(true);
  quickRevealBtn.onclick = () => checkAnswer(false);

  nextBtn.onclick = nextCard;
  prevBtn.onclick = prevCard;

  shuffleBtn.onclick = () => applyFilter(!isShuffled);
  typeFilter.onchange = () => applyFilter(isShuffled);
  if (secFilter) secFilter.onchange = () => applyFilter(isShuffled);
  modeBtn.onclick = toggleMode;
  searchInput.oninput = () => {
    listLimit = 80;
    renderGallery();
  };
  if (statusFilter) {
    statusFilter.onchange = () => {
      listLimit = 80;
      renderGallery();
    };
  }
  if (loadMoreBtn) {
    loadMoreBtn.onclick = () => {
      listLimit += 80;
      renderGallery();
    };
  }

  cardImg.decoding = "async";
  fsImg.decoding = "async";

  const menuBtn = $("menuBtn");
  const menuPopover = $("menuPopover");
  if (menuBtn && menuPopover) {
    menuBtn.onclick = e => {
      e.stopPropagation();
      menuPopover.classList.toggle("hidden");
    };
    document.addEventListener("click", e => {
      if (!menuPopover.classList.contains("hidden") && !menuPopover.contains(e.target) && e.target !== menuBtn) {
        menuPopover.classList.add("hidden");
      }
    });
    menuPopover.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => menuPopover.classList.add("hidden"));
    });
  }

  resetBtn.onclick = () => {
    if (confirm("Bu cihazdaki tüm öğrenme ve hafıza kartı ilerlemesi sıfırlansın mı?")) {
      sessionOk = 0;
      sessionBad = 0;
      Mem.clearAll();
      applyFilter(isShuffled);
    }
  };

  document.querySelectorAll(".rate-row button").forEach(b => {
    b.onclick = () => rateCard(b.dataset.rate);
  });

  document.addEventListener("keydown", e => {
    if (isListMode) return;
    if (!jumpDialog.classList.contains("hidden")) {
      if (e.key === "Escape") jumpDialog.classList.add("hidden");
      return;
    }
    if (isFullscreen && e.key === "Escape") {
      closeFullscreen();
      return;
    }
    if (e.key === "Enter") {
      if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
      if (revealed) {
        e.preventDefault();
        nextCard();
      } else if (!prefs.typingMode) {
        e.preventDefault();
        checkAnswer(false);
      }
    } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
      const map = { 1: "again", 2: "hard", 3: "good", 4: "easy" };
      rateCard(map[e.key]);
    } else if (e.key === "ArrowRight" && document.activeElement !== ansInput) {
      nextCard();
    } else if (e.key === "ArrowLeft" && document.activeElement !== ansInput) {
      prevCard();
    }
  });

  Mem.onChange(() => {
    updateStats();
    if (queue.length) renderBoxPicker(queue[idx]);
    if (isListMode) renderGallery();
  });

  const hideOthersBtn = $("hideOthersBtn");
  if (hideOthersBtn) {
    hideOthersBtn.classList.toggle("pill-active", !!prefs.hideOthers);
    hideOthersBtn.onclick = () => {
      prefs.hideOthers = !prefs.hideOthers;
      savePrefs();
      hideOthersBtn.classList.toggle("pill-active", prefs.hideOthers);
      if (queue.length) {
        svgLayer.innerHTML = buildSvg(queue[idx], revealed);
        if (isFullscreen) fsSvgLayer.innerHTML = buildSvg(queue[idx], revealed);
      }
    };
  }

  const peekBtn = $("peekBtn");
  if (peekBtn) {
    const startPeek = e => {
      if (revealed) return;
      e.preventDefault();
      svgLayer.classList.add("peeking");
      if (fsSvgLayer) fsSvgLayer.classList.add("peeking");
    };
    const endPeek = () => {
      svgLayer.classList.remove("peeking");
      if (fsSvgLayer) fsSvgLayer.classList.remove("peeking");
    };
    peekBtn.addEventListener("pointerdown", startPeek);
    peekBtn.addEventListener("pointerup", endPeek);
    peekBtn.addEventListener("pointercancel", endPeek);
    peekBtn.addEventListener("pointerleave", endPeek);
    window.addEventListener("blur", endPeek);
  }

  applyFilter(false, urlIm || null, urlCid || null);
  if (urlQuery && searchInput) {
    searchInput.value = urlQuery;
    if (!isListMode) toggleMode();
  } else if (urlList === "1" && !isListMode) {
    toggleMode();
  }
  if (params.get("exam") === "1") {
    openExamSetup();
  }
})();
