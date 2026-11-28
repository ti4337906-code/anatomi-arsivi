(function () {
  "use strict";

  const STORE_KEY = "anat_io_progress_v1";
  const SRS_KEY = "anat_io_srs_v1";
  const DAY_MS = 86400000;
  const MIN_MS = 60000;
  const EPOCH_BASE = Date.UTC(2026, 0, 1);

  const CARDS = window.ANATOMI_CARDS || [];
  const ID_TO_IDX = new Map();
  CARDS.forEach((c, i) => ID_TO_IDX.set(c.id, i));

  let progress = {};
  let srs = {};
  const listeners = new Set();

  function loadAll() {
    try { progress = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch (e) { progress = {}; }
    try { srs = JSON.parse(localStorage.getItem(SRS_KEY) || "{}"); } catch (e) { srs = {}; }
  }
  loadAll();

  function saveAll() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) {}
    try { localStorage.setItem(SRS_KEY, JSON.stringify(srs)); } catch (e) {}
    listeners.forEach(fn => { try { fn(); } catch (e) {} });
  }

  function nextSrsState(prev, rate, nowMs) {
    const cur = prev || { r: 0, i: 0, e: 2.5, d: nowMs, l: 0 };
    let r = cur.r || 0;
    let i = cur.i || 0;
    let e = cur.e || 2.5;
    let l = cur.l || 0;
    let d = nowMs;

    if (rate === "again") {
      r = 0;
      i = 0;
      l += 1;
      e = Math.max(1.3, e - 0.2);
      d = nowMs + 10 * MIN_MS;
    } else if (rate === "hard") {
      e = Math.max(1.3, e - 0.15);
      if (r === 0) {
        i = 0.5; // 12 hours
      } else {
        i = Math.max(1, Math.round(i * 1.2));
      }
      r += 1;
      d = nowMs + i * DAY_MS;
    } else if (rate === "good") {
      if (r === 0) i = 1;
      else if (r === 1) i = 4;
      else i = Math.max(2, Math.round(i * e));
      r += 1;
      d = nowMs + i * DAY_MS;
    } else if (rate === "easy") {
      e = Math.min(3.2, e + 0.15);
      if (r === 0) i = 3;
      else if (r === 1) i = 7;
      else i = Math.max(4, Math.round(i * e * 1.3));
      r += 1;
      d = nowMs + i * DAY_MS;
    }

    return {
      r,
      i: Number(i.toFixed(2)),
      e: Number(e.toFixed(2)),
      d: Math.round(d),
      l
    };
  }

  function formatInterval(days, isAgain) {
    if (isAgain || days <= 0) return "10 dk";
    if (days < 1) return `${Math.max(1, Math.round(days * 24))} saat`;
    if (days < 14) return `${Math.round(days)} gün`;
    if (days < 60) return `${Math.round(days / 7)} hafta`;
    return `${Math.round(days / 30)} ay`;
  }

  function previewIntervals(cardId) {
    const now = Date.now();
    const cur = srs[cardId];
    return {
      again: formatInterval(0, true),
      hard: formatInterval(nextSrsState(cur, "hard", now).i, false),
      good: formatInterval(nextSrsState(cur, "good", now).i, false),
      easy: formatInterval(nextSrsState(cur, "easy", now).i, false)
    };
  }

  function recordCheck(cardId, isOk) {
    const now = Date.now();
    progress[cardId] = isOk ? "ok" : "wrong";
    if (!isOk) {
      srs[cardId] = nextSrsState(srs[cardId], "again", now);
    } else if (!srs[cardId]) {
      srs[cardId] = nextSrsState(null, "good", now);
    }
    saveAll();
  }

  function recordRating(cardId, rate) {
    const now = Date.now();
    progress[cardId] = rate === "again" ? "wrong" : "ok";
    srs[cardId] = nextSrsState(srs[cardId], rate, now);
    saveAll();
  }

  function isDue(cardId, nowMs = Date.now()) {
    const rec = srs[cardId];
    if (rec) return rec.d <= nowMs;
    return progress[cardId] === "wrong";
  }

  function describeCardMemory(cardId) {
    const rec = srs[cardId];
    const st = progress[cardId];
    if (!rec && !st) return null;
    const now = Date.now();
    if (isDue(cardId, now)) {
      return { text: "Tekrar Zamanı Geldi", due: true };
    }
    if (rec && rec.d > now) {
      const diffDays = (rec.d - now) / DAY_MS;
      return {
        text: `Hafıza: ${formatInterval(diffDays, false)} sonra (${rec.r} tekrar)`,
        due: false
      };
    }
    return { text: st === "ok" ? "Öğrenildi" : "Tekrar", due: st === "wrong" };
  }

  function clearAll() {
    progress = {};
    srs = {};
    saveAll();
  }

  // ---------- Serverless Compression & Base64url Sync ----------
  function bytesToB64Url(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64UrlToBytes(str) {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function deflateRaw(bytes) {
    const cs = new CompressionStream("deflate-raw");
    const w = cs.writable.getWriter();
    w.write(bytes);
    w.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(buf);
  }

  async function inflateRaw(bytes) {
    const ds = new DecompressionStream("deflate-raw");
    const w = ds.writable.getWriter();
    w.write(bytes);
    w.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  }

  function buildCompactPayload() {
    const entries = [];
    const seen = new Set([...Object.keys(progress), ...Object.keys(srs)]);
    for (const id of seen) {
      const idx = ID_TO_IDX.get(id);
      if (idx === undefined) continue;
      const st = progress[id] === "ok" ? 1 : progress[id] === "wrong" ? 2 : 0;
      const rec = srs[id];
      if (!st && !rec) continue;
      if (rec) {
        const dueHr = Math.round((rec.d - EPOCH_BASE) / 3600000);
        entries.push([idx, st, rec.r, Math.round(rec.i * 10), Math.round(rec.e * 100), dueHr, rec.l || 0]);
      } else {
        entries.push([idx, st]);
      }
    }
    return { v: 1, e: entries };
  }

  function parseCompactPayload(obj) {
    if (!obj || obj.v !== 1 || !Array.isArray(obj.e)) {
      throw new Error("Geçersiz senkron verisi");
    }
    const impProg = {};
    const impSrs = {};
    for (const row of obj.e) {
      const card = CARDS[row[0]];
      if (!card) continue;
      const id = card.id;
      if (row[1] === 1) impProg[id] = "ok";
      else if (row[1] === 2) impProg[id] = "wrong";
      if (row.length >= 6) {
        impSrs[id] = {
          r: row[2] || 0,
          i: (row[3] || 0) / 10,
          e: (row[4] || 250) / 100,
          d: EPOCH_BASE + (row[5] || 0) * 3600000,
          l: row[6] || 0
        };
      }
    }
    return { impProg, impSrs, count: obj.e.length };
  }

  async function encodeSyncToken() {
    const jsonStr = JSON.stringify(buildCompactPayload());
    const rawBytes = new TextEncoder().encode(jsonStr);
    if (typeof CompressionStream !== "undefined") {
      try {
        const zipped = await deflateRaw(rawBytes);
        return "z:" + bytesToB64Url(zipped);
      } catch (e) {}
    }
    return "r:" + bytesToB64Url(rawBytes);
  }

  async function decodeSyncToken(token) {
    if (!token) throw new Error("Boş senkron kodu");
    let rawBytes;
    if (token.startsWith("z:")) {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("Tarayıcınız sıkıştırılmış link çözümlemeyi desteklemiyor; JSON yedek kullanın.");
      }
      rawBytes = await inflateRaw(b64UrlToBytes(token.slice(2)));
    } else if (token.startsWith("r:")) {
      rawBytes = b64UrlToBytes(token.slice(2));
    } else {
      throw new Error("Tanınmayan link biçimi");
    }
    const obj = JSON.parse(new TextDecoder().decode(rawBytes));
    return parseCompactPayload(obj);
  }

  function applyImportedState(parsed, mode) {
    if (mode === "overwrite") {
      progress = parsed.impProg;
      srs = parsed.impSrs;
    } else {
      // Merge: keep whichever record has more reps / more recent status
      for (const [id, st] of Object.entries(parsed.impProg)) {
        if (!progress[id] || st === "ok") {
          progress[id] = st;
        }
      }
      for (const [id, rec] of Object.entries(parsed.impSrs)) {
        const cur = srs[id];
        if (!cur || rec.r > cur.r || (rec.r === cur.r && rec.d > cur.d)) {
          srs[id] = rec;
        }
      }
    }
    saveAll();
  }

  // ---------- Shared Modals (Guide + Serverless Memory Sync) ----------
  let modalsReady = false;
  function ensureModals() {
    if (modalsReady) return;
    modalsReady = true;

    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="dialog-backdrop hidden" id="guideModal" role="dialog" aria-modal="true">
        <div class="info-dialog-card">
          <div class="info-dialog-head">
            <h3>Kullanım Rehberi — Anatomi Image Occlusion</h3>
            <button type="button" class="sm" id="guideCloseBtn">Kapat ✕</button>
          </div>
          <div class="info-dialog-body">
            <div class="guide-sec">
              <h4>1. Görseller ve Saf El Yazısı Notlar Ayrıdır</h4>
              <p>Ana bölümlere veya <strong>Tüm Görselleri Çalış</strong> butonuna bastığınızda saf sadece el yazısı olan sayfalar otomatik olarak es geçilir. El yazısı not sayfalarını çalışmak istediğinizde ana sayfadaki mor renkli <strong>El Yazısı Notlar</strong> bölümünden bölüm veya tek sayfa seçebilirsiniz.</p>
            </div>
            <div class="guide-sec">
              <h4>2. ★ En Önemliler / Çok Çıkan Yapılar</h4>
              <p>El yazısı notlarda birden fazla yıldız (<code>***</code>, kırmızı yıldızlar) veya <code>sorulur</code> ile işaretlenmiş yüksek öneme sahip yapılar <strong>★ Çok Çıkan</strong> rozetiyle işaretlenmiştir. Filtreden <strong>★ En Önemliler</strong> veya <strong>★ Süper Çok Çıkanlar</strong> seçerek doğrudan sınavda sık sorulan yapılara odaklanabilirsiniz.</p>
            </div>
            <div class="guide-sec">
              <h4>3. İstediğiniz Zaman Yazarak / Yazmasız Geçişi &amp; Kutu Seçimi</h4>
              <p>Üstteki <strong>Yazarak / Yazmasız</strong> anahtarıyla istediğiniz an geçiş yapabilirsiniz. Yazmasız modda mobilde klavye açılmaz; tek dokunuşla cevabı görüp puanlarsınız. Görsel üzerindeki herhangi bir <strong>sarı kutuya</strong> veya alttaki <strong>numara şeridine</strong> dokunarak o anda yazmak/çalışmak istediğiniz yapıyı doğrudan seçebilirsiniz.</p>
            </div>
            <div class="guide-sec">
              <h4>4. Telefon &amp; Tablet Yakınlaştırma (Zoom)</h4>
              <p>Küçük numaraları rahat görmek için görsele çift dokunabilir, iki parmakla kıstırarak yakınlaştırabilir veya <strong>⛶</strong> butonuna basıp tam ekran inceleyebilirsiniz.</p>
            </div>
            <div class="guide-sec">
              <h4>5. Sunucusuz Hafıza Kart Destek Sistemi (SM-2) &amp; Sync Linki</h4>
              <p>Bu site tamamen statiktir (GitHub Pages üzerinde hiçbir sunucu çalıştırmaz). Verdiğiniz <strong>Tekrar / Zor / İyi / Kolay</strong> puanlarına göre SM-2 algoritması her kartın bir sonraki tekrar zamanını (10 dk, 1 gün, 4 gün, 1 hafta...) cihazınızda hesaplar. <strong>Hafıza &amp; Link Senkronu</strong> butonundan kendi ilerlemenizi sıkıştırılmış bir bağlantıya dönüştürebilir, bu linki telefon/iPad/tabletinizde açarak sunucusuz şekilde cihazlar arasında ilerleme taşıyabilirsiniz.</p>
            </div>
            <div class="guide-sec">
              <h4>6. 🔔 Zilli Sınav Hazırlama Motoru (30 sn) &amp; Kopyasız Mod</h4>
              <p><strong>🔔 Zilli Sınav</strong> bölümünden <em>Kolay / Orta / Zor</em> seviye, <em>Çıkmış Sınav Yapıları</em> veya <em>Çıkabilecekler</em> havuzu ve müfredat dağılımını (ör. 8 Dolaşım · 8 Karın/Sindirim · 4 Solunum [1 Larinks]) seçebilirsiniz. Sınav boyunca başlık, ipucu ve anlık puan gizli tutulur; her 30 saniyede tek fakülte zili çalar ve otomatik sonraki istasyona geçilir. Tüm doğrular, yanlışlar ve klinik notlar <strong>sınav sonunda karnede</strong> açıklanır.</p>
            </div>
            <div class="guide-sec">
              <h4>7. 🧭 Etkileşimli Atlas, Çizim Kalemi, Telaffuz &amp; Çevrimdışı PWA</h4>
              <p>Üstten <strong>🧭 Atlas</strong> moduna geçince görseller pinlerle etkileşimli atlasa dönüşür; bir pin seçip <strong>🔊 Dinle</strong> ile Latince telaffuzu duyabilir, aynı yapının <strong>Kadavra ↔ Şema ↔ MRI</strong> açılarına atlayabilir, <strong>✏️ Çiz</strong> ile kalem notu ekleyebilir, <strong>🎯 Görselde Bul</strong> ile pin bulma oyunu oynayabilir ve <strong>⚙️ → Sync</strong> içinden tüm görselleri çevrimdışı önbelleğe indirebilirsiniz.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-backdrop hidden" id="syncModal" role="dialog" aria-modal="true">
        <div class="info-dialog-card">
          <div class="info-dialog-head">
            <h3>Hafıza Kart Destek Sistemi &amp; Sync Linki</h3>
            <button type="button" class="sm" id="syncCloseBtn">Kapat ✕</button>
          </div>
          <div class="info-dialog-body">
            <div id="syncStatsText" style="font-size:13px; color:var(--muted);"></div>
            <div class="guide-sec">
              <h4>Sunucusuz Paylaşılabilir İlerleme Linki</h4>
              <p style="margin-bottom:8px;">Tüm hafıza kartı aralıklarınız ve doğru/yanlış kayıtlarınız URL'nin içine sıkıştırılır. Oluşan linki diğer cihazınızda (Android, iPhone, iPad) açtığınızda ilerlemeniz yüklenir.</p>
              <div class="sync-btn-row" style="margin-bottom:8px;">
                <button type="button" class="primary sm" id="genSyncLinkBtn">Senkron Linki Hazırla</button>
                <button type="button" class="sm" id="copySyncLinkBtn" disabled>Linki Kopyala</button>
                <button type="button" class="sm hidden" id="shareSyncLinkBtn">Paylaş</button>
              </div>
              <textarea id="syncUrlOut" class="sync-url-box" readonly placeholder="Henüz link oluşturulmadı..."></textarea>
              <div id="syncGenStatus" style="font-size:12px; color:var(--green); margin-top:4px;"></div>
            </div>

            <div class="guide-sec">
              <h4>JSON Yedek İndir / Yükle (Alternatif)</h4>
              <div class="sync-btn-row">
                <button type="button" class="sm" id="exportJsonBtn">JSON Yedek İndir</button>
                <button type="button" class="sm" id="importJsonBtn">JSON Yedekten Yükle</button>
                <input type="file" id="importJsonFile" accept=".json,application/json" class="hidden">
              </div>
            </div>

            <div class="guide-sec">
              <h4>📱 Çevrimdışı Kadavra Salonu Modu (PWA)</h4>
              <p style="margin-bottom:8px;">Tüm görselleri (~28 MB) cihaz önbelleğine indirerek internetsiz ortamlarda da anında açabilirsiniz.</p>
              <div class="sync-btn-row">
                <button type="button" class="sm primary" id="offlineCacheBtn">Tüm Görselleri Çevrimdışı İndir</button>
              </div>
              <div id="offlineCacheStatus" style="font-size:12px; color:var(--green); margin-top:6px;"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-backdrop hidden" id="importHashDialog" role="dialog" aria-modal="true">
        <div class="dialog-card">
          <h3>Hafıza &amp; İlerleme Linki Algılandı</h3>
          <p id="importHashInfo" style="margin:0; font-size:13px; color:var(--muted);"></p>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button type="button" class="primary" id="importMergeBtn">Mevcut İlerlemeyle Birleştir (Önerilen)</button>
            <button type="button" class="warn" id="importOverwriteBtn">Mevcut İlerlemenin Üzerine Yaz</button>
            <button type="button" id="importCancelBtn">İptal</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const guideModal = document.getElementById("guideModal");
    const syncModal = document.getElementById("syncModal");
    document.getElementById("guideCloseBtn").onclick = () => guideModal.classList.add("hidden");
    document.getElementById("syncCloseBtn").onclick = () => syncModal.classList.add("hidden");
    guideModal.addEventListener("click", e => { if (e.target === guideModal) guideModal.classList.add("hidden"); });
    syncModal.addEventListener("click", e => { if (e.target === syncModal) syncModal.classList.add("hidden"); });

    const syncUrlOut = document.getElementById("syncUrlOut");
    const copyBtn = document.getElementById("copySyncLinkBtn");
    const shareBtn = document.getElementById("shareSyncLinkBtn");
    const statusEl = document.getElementById("syncGenStatus");

    if (navigator.share) shareBtn.classList.remove("hidden");

    document.getElementById("genSyncLinkBtn").onclick = async () => {
      try {
        const token = await encodeSyncToken();
        const baseUrl = window.location.href.split("#")[0].split("?")[0];
        const fullUrl = `${baseUrl}#sync=${token}`;
        syncUrlOut.value = fullUrl;
        copyBtn.disabled = false;
        statusEl.textContent = `Link hazır (${fullUrl.length} karakter).`;
      } catch (err) {
        statusEl.textContent = "Link oluşturulamadı: " + err.message;
      }
    };

    copyBtn.onclick = async () => {
      if (!syncUrlOut.value) return;
      try {
        await navigator.clipboard.writeText(syncUrlOut.value);
        statusEl.textContent = "Link panoya kopyalandı!";
      } catch (e) {
        syncUrlOut.select();
        document.execCommand("copy");
        statusEl.textContent = "Link seçildi/kopyalandı.";
      }
    };

    shareBtn.onclick = async () => {
      if (!syncUrlOut.value || !navigator.share) return;
      try {
        await navigator.share({ title: "Anatomi İlerleme Linki", url: syncUrlOut.value });
      } catch (e) {}
    };

    document.getElementById("exportJsonBtn").onclick = () => {
      const data = JSON.stringify({ progress, srs, exportedAt: new Date().toISOString() }, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "anatomi_hafiza_yedek.json";
      a.click();
    };

    const fileInp = document.getElementById("importJsonFile");
    document.getElementById("importJsonBtn").onclick = () => fileInp.click();
    fileInp.onchange = () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          applyImportedState({
            impProg: parsed.progress || {},
            impSrs: parsed.srs || {},
            count: Object.keys(parsed.progress || {}).length
          }, "merge");
          statusEl.textContent = "JSON yedeği başarıyla birleştirildi!";
          refreshSyncStats();
        } catch (err) {
          alert("Geçersiz JSON yedeği.");
        }
      };
      reader.readAsText(f);
    };

    const offBtn = document.getElementById("offlineCacheBtn");
    const offStatus = document.getElementById("offlineCacheStatus");
    if (offBtn && offStatus) {
      offBtn.onclick = async () => {
        if (!("caches" in window)) {
          offStatus.textContent = "Tarayıcı çevrimdışı önbelleği desteklemiyor (veya file:// ile açıldı).";
          return;
        }
        const uniqueMedia = Array.from(new Set(CARDS.map(c => "media/" + c.im)));
        offBtn.disabled = true;
        offStatus.textContent = `İndiriliyor: 0 / ${uniqueMedia.length}...`;
        try {
          const cache = await caches.open("anatomi-atlas-v3");
          let done = 0;
          const batch = 12;
          for (let i = 0; i < uniqueMedia.length; i += batch) {
            const slice = uniqueMedia.slice(i, i + batch);
            await Promise.all(
              slice.map(async u => {
                try {
                  const hit = await cache.match(u);
                  if (!hit) {
                    const r = await fetch(u);
                    if (r && r.ok) await cache.put(u, r);
                  }
                } catch (e) {}
                done++;
              })
            );
            offStatus.textContent = `Önbelleğe alınıyor: ${done} / ${uniqueMedia.length} görsel...`;
          }
          offStatus.textContent = `✓ Tamamlandı! ${uniqueMedia.length} görsel internetsiz kullanım için hazır.`;
        } catch (err) {
          offStatus.textContent = "Hata: " + err.message;
        } finally {
          offBtn.disabled = false;
        }
      };
    }
  }

  function refreshSyncStats() {
    const el = document.getElementById("syncStatsText");
    if (!el) return;
    const now = Date.now();
    const studied = new Set([...Object.keys(progress), ...Object.keys(srs)]).size;
    const okCount = CARDS.filter(c => progress[c.id] === "ok").length;
    const dueCount = CARDS.filter(c => isDue(c.id, now)).length;
    el.innerHTML = `Çalışılan: <strong>${studied}</strong> · Öğrenilen: <strong>${okCount}/${CARDS.length}</strong> · Tekrar Vadesi Gelen: <strong style="color:#f4d35e;">${dueCount}</strong>`;
  }

  function openGuideModal() {
    ensureModals();
    document.getElementById("guideModal").classList.remove("hidden");
  }

  function openSyncModal() {
    ensureModals();
    refreshSyncStats();
    document.getElementById("syncModal").classList.remove("hidden");
  }

  async function checkIncomingSyncHash() {
    const h = window.location.hash || "";
    if (!h.startsWith("#sync=")) return;
    const token = h.slice(6);
    ensureModals();
    try {
      const parsed = await decodeSyncToken(token);
      const dlg = document.getElementById("importHashDialog");
      document.getElementById("importHashInfo").textContent =
        `Bu bağlantıda ${parsed.count} karta ait hafıza ve ilerleme kaydı bulunuyor. Nasıl aktarmak istersiniz?`;
      dlg.classList.remove("hidden");

      const finish = () => {
        dlg.classList.add("hidden");
        try {
          history.replaceState(null, "", window.location.href.split("#")[0]);
        } catch (e) {
          window.location.hash = "";
        }
      };

      document.getElementById("importMergeBtn").onclick = () => {
        applyImportedState(parsed, "merge");
        finish();
      };
      document.getElementById("importOverwriteBtn").onclick = () => {
        applyImportedState(parsed, "overwrite");
        finish();
      };
      document.getElementById("importCancelBtn").onclick = finish;
    } catch (err) {
      alert("Senkron linki çözümlenemedi: " + err.message);
    }
  }

  // Run hash check after DOM ready & register PWA Service Worker cleanly
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkIncomingSyncHash);
  } else {
    checkIncomingSyncHash();
  }

  if ("serviceWorker" in navigator && window.location && window.location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  window.AnatMemory = {
    getProgress: () => progress,
    getSrs: () => srs,
    recordCheck,
    recordRating,
    previewIntervals,
    isDue,
    describeCardMemory,
    clearAll,
    openGuideModal,
    openSyncModal,
    encodeSyncToken,
    decodeSyncToken,
    onChange: fn => listeners.add(fn)
  };
})();
