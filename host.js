// Finapp (versión web) · Todo se guarda en este móvil (IndexedDB) y funciona sin conexión.
// Este archivo hace lo que antes hacía Scriptable: guardar, importar de Money Lover, copias y restaurar.
var WEB_VERSION = "1.23.1";
// avisos seguros: solo si la app ya está cargada (en Safari, el id "toast" también es una variable)
function note(t, ms) { if (typeof window.toast === "function") window.toast(t, ms); }
var IDB = {
  db: null,
  open: function () { return new Promise(function (res, rej) { var r = indexedDB.open("finapp", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { IDB.db = r.result; res(); }; r.onerror = function () { rej(r.error); }; }); },
  get: function (k) { return new Promise(function (res, rej) { var q = IDB.db.transaction("kv").objectStore("kv").get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; }); },
  set: function (k, v) { return new Promise(function (res, rej) { var t = IDB.db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = function () { res(); }; t.onerror = t.onabort = function () { rej(t.error || new Error("No se pudo guardar")); }; }); },
  del: function (k) { return new Promise(function (res) { var t = IDB.db.transaction("kv", "readwrite"); t.objectStore("kv").delete(k); t.oncomplete = function () { res(); }; t.onerror = function () { res(); }; }); },
  keys: function () { return new Promise(function (res) { var q = IDB.db.transaction("kv").objectStore("kv").getAllKeys(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; }); }
};
var DB = null, chain = Promise.resolve();
var idCounter = 0;
function newId() { idCounter++; return "t" + Date.now().toString(36) + idCounter.toString(36); }
function nowStr() { return new Date().toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
function dayStr() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function hlog(m) { try { console.log("[Finapp] " + m); } catch (e) {} }

// Guardar: la base entera, y una copia del día dentro del móvil (se guardan 7) por si algo sale mal.
function persist() {
  DB.guardado = nowStr();
  var json = JSON.stringify(DB), day = dayStr();
  chain = chain.then(function () { return IDB.set("db", json); })
    .then(function () { return IDB.set("copia-" + day, json); })
    .then(function () { return IDB.keys(); })
    .then(function (ks) { var old = ks.filter(function (k) { return /^copia-\d{4}-\d{2}-\d{2}$/.test(k); }).sort().reverse().slice(7); return Promise.all(old.map(IDB.del)); });
  return chain.then(function () { return backupInfo([]); }, function (e) { hlog("error al guardar: " + e); return backupInfo(["Este móvil: " + (e && e.message || e)]); });
}
function backupInfo(errors) {
  return { when: DB.guardado || null, where: ["este móvil"], errors: errors || [], bookmark: true, n: DB.tx.length, lastBackup: DB.lastBackup || null };
}
function ack(seq, info) { if (seq != null && window.__ack) window.__ack({ seq: seq, info: info }); }

// --------- Copias fuera del móvil: compartir finanzas.json + Finanzas.csv (Archivos, iCloud, Drive…) ---------
function backupFiles() {
  var day = dayStr(), json = JSON.stringify(DB), csv = toCSV(DB.tx);
  return [new File([json], "finanzas-" + day + ".json", { type: "application/json" }), new File([csv], "Finanzas-" + day + ".csv", { type: "text/csv" })];
}
function doBackup(seq) {
  var files = backupFiles();
  var done = function () { DB.lastBackup = new Date().toISOString(); persist().then(function (i) { ack(seq, i); if (window.BK) { BK.lastBackup = DB.lastBackup; BK.when = DB.guardado; } note("Copia hecha ✓"); if (window.rerender) rerender(); }); };
  if (navigator.canShare && navigator.canShare({ files: files })) {
    navigator.share({ files: files, title: "Copia de Finapp" }).then(done, function (e) { if (e && e.name !== "AbortError") { hlog(e); downloadAll(files); done(); } });
  } else { downloadAll(files); done(); }
}
function downloadAll(files) {
  files.forEach(function (f, i) { setTimeout(function () { var a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }, i * 400); });
}

// --------- Leer archivos: CSV de Money Lover (UTF-16 o UTF-8) o una copia finanzas.json ---------
function pickFile(cb, accept) {
  var inp = document.createElement("input"); inp.type = "file"; inp.accept = accept || ".csv,.json,.txt,text/csv,application/json,text/plain";
  inp.style.display = "none"; document.body.appendChild(inp);
  inp.onchange = function () { var f = inp.files && inp.files[0]; inp.remove(); if (f) f.arrayBuffer().then(function (buf) { cb(f.name, new Uint8Array(buf)); }); };
  inp.click();
}
function decodeBytes(b) {
  if (b[0] === 0xFF && b[1] === 0xFE) return decodeUTF16LE(b, 2);
  if (b[0] === 0xFE && b[1] === 0xFF) return decodeUTF16BE(b, 2);
  return new TextDecoder("utf-8").decode(b);
}
function afterReload(o) { sessionStorage.setItem("finapp_after", JSON.stringify(o)); location.reload(); }
function handleFile(name, bytes) {
  var text = decodeBytes(bytes).replace(/^\uFEFF/, "");
  if (/^\s*\{/.test(text)) return restoreJSON(text);
  try { importCSV(text); } catch (e) { alert("No he podido importar «" + name + "»:\n" + (e && e.message || e)); }
}
function restoreJSON(text) {
  var c; try { c = JSON.parse(text); } catch (e) { alert("Ese archivo no es una copia válida de Finapp."); return; }
  if (!c || !Array.isArray(c.tx)) { alert("Ese archivo no es una copia válida de Finapp (no tiene movimientos)."); return; }
  if (DB.tx.length && !confirm("¿Sustituir los " + DB.tx.length + " movimientos de este móvil por los " + c.tx.length + " de la copia?\n\nLo actual se guarda aparte por si acaso.")) return;
  IDB.set("antes-de-restaurar", JSON.stringify(DB)).then(function () {
    DB = c; DB.version = DB.version || 3;
    return persist();
  }).then(function () { afterReload({ notice: "Copia restaurada: " + DB.tx.length + " movimientos" }); });
}
function importCSV(text) {
  var before = JSON.stringify(DB);
  var parsed = parseCSV(text);
  var rep = { when: nowStr(), n: 0, same: 0, added: [], linked: [], updated: [], modified: [], removed: [], kept: [], dups: [], recon: [] };
  var r = syncImport(DB.tx, parsed.rows, DB.settings && DB.settings.alias, newId);
  DB.tx = r.tx; rep.n = parsed.rows.length; rep.same = r.same;
  // tus reglas de "Ordenar categorías" también para lo nuevo que llega de Money Lover
  var rules = ((DB.settings && DB.settings.ui && DB.settings.ui.catRules) || []), fixes = (window.CAT_FIX || []).filter(function (f) { return f.t === "move" && rules.indexOf(f.id) >= 0; }), moved = 0;
  if (fixes.length) { var add = {}; r.added.forEach(function (id) { add[id] = 1; });
    DB.tx.forEach(function (t) { if (!add[t.id]) return; fixes.forEach(function (f) { if (t.c === f.from && new RegExp(f.re).test(normN(t.n))) { t.c = f.to; t.edited = true; moved++; } }); }); }
  rep.moved = moved;
  ["added", "linked", "updated", "modified", "removed", "kept", "dups"].forEach(function (k) { rep[k] = r[k]; });
  rep.recon = reconcile(DB.tx, parsed.rows, r.range, r.kept); rep.skipped = parsed.skipped || 0;
  DB.importado = rep.when;
  var cap = function (a) { return a.slice(0, 300); };
  DB.lastImport = Object.assign({}, rep, { added: cap(rep.added), linked: cap(rep.linked), updated: cap(rep.updated), modified: cap(rep.modified), removed: cap(rep.removed), kept: cap(rep.kept),
    counts: { added: rep.added.length, linked: rep.linked.length, updated: rep.updated.length, modified: rep.modified.length, removed: rep.removed.length, kept: rep.kept.length } });
  IDB.set("undo", before).then(persist).then(function () { afterReload({ showImport: true, canUndo: true }); });
}

// --------- Revisión con Claude: resumen (.md) + historial (Finanzas.csv) por el menú de compartir ---------
function doReview(m) {
  var files = [new File([m.text], m.name, { type: "text/markdown" }), new File([m.csv], "Finanzas.csv", { type: "text/csv" })];
  var ok = function () { if (window.onReviewSent) onReviewSent(m.ym, m.kind); };
  if (navigator.canShare && navigator.canShare({ files: files })) {
    navigator.share({ files: files, title: "Finapp · revisión " + m.kind }).then(ok, function (e) { if (e && e.name !== "AbortError") { downloadAll(files); ok(); } });
  } else { downloadAll(files); ok(); }
}
// --------- Contactos: selector nativo si existe (Android); en iPhone, un contacto compartido como .vcf ---------
function parseVCF(t) {
  t = t.replace(/\r?\n[ \t]/g, "");
  var out = [];
  t.split(/\r?\n/).forEach(function (l) {
    var m = l.match(/^FN(?:;[^:]*)?:(.*)$/i);
    if (m) { var n = m[1].replace(/\\,/g, ",").replace(/\\;/g, ";").trim(); if (n && out.indexOf(n) < 0) out.push(n); }
  });
  return out;
}
function pickContactsHost() {
  var cb = window.__contactsCb || function () {};
  if (navigator.contacts && navigator.contacts.select) {
    navigator.contacts.select(["name"], { multiple: true }).then(function (list) { cb(list.map(function (c) { return (c.name || [])[0]; }).filter(Boolean)); }).catch(function () {});
    return;
  }
  pickFile(function (name, bytes) {
    var names = parseVCF(decodeBytes(bytes));
    if (names.length > 15 && !confirm("El archivo tiene " + names.length + " contactos. ¿Añadirlos todos como personas?")) return;
    cb(names);
  }, ".vcf,text/vcard,text/x-vcard,text/directory");
}

// --------- Lo que pide la pantalla (antes lo atendía Scriptable) ---------
var HOST = {
  handle: function (m) {
    try {
      if (m.op === "ready") hlog("lista · " + m.n + " movimientos");
      else if (m.op === "error") hlog("ERROR " + m.msg);
      else if (m.op === "apply") {
        var idx = {}; DB.tx.forEach(function (r, i) { idx[r.id] = i; });
        (m.link || []).forEach(function (l) { var to = DB.tx[idx[l.to]], from = DB.tx[idx[l.from]]; if (to && from && from.ml) to.ml = from.ml; });
        var rm = new Set(m.remove || []);
        (m.upsert || []).forEach(function (r) {
          if (idx[r.id] != null) { var old = DB.tx[idx[r.id]]; if (!r.ml && old.ml) r.ml = old.ml; DB.tx[idx[r.id]] = r; }
          else { DB.tx.push(r); idx[r.id] = DB.tx.length - 1; }
        });
        if (rm.size) DB.tx = DB.tx.filter(function (r) { return !rm.has(r.id); });
        if (m.settings) DB.settings = m.settings;
        persist().then(function (info) { ack(m.seq, info); });
      }
      else if (m.op === "export") {
        if (navigator.share) navigator.share({ text: m.text }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(m.text).then(function () { note("Copiado ✓"); });
      }
      else if (m.op === "backup" || m.op === "cloudNow") doBackup(m.seq);
      else if (m.op === "import" || m.op === "restore") pickFile(handleFile);
      else if (m.op === "review") doReview(m);
      else if (m.op === "snapshot") IDB.set(m.name || "copia-manual", JSON.stringify(DB));
      else if (m.op === "contacts") pickContactsHost();
      else if (m.op === "undoImport") {
        IDB.get("undo").then(function (u) { if (!u) return; DB = JSON.parse(u); return IDB.del("undo").then(persist); })
          .then(function () { afterReload({ notice: "Importación deshecha: todo está como antes" }); });
      }
    } catch (e) { hlog("error en " + m.op + ": " + e); if (window.__fail) window.__fail(String(e && e.message || e), m.seq || null); }
  }
};
window.HOST = HOST;

// --------- Arranque ---------
function startApp() {
  var after = {}; try { after = JSON.parse(sessionStorage.getItem("finapp_after") || "{}"); } catch (e) {}
  sessionStorage.removeItem("finapp_after");
  if (!after.canUndo) IDB.del("undo");
  window.BOOT = { tx: DB.tx, settings: DB.settings, meta: { version: WEB_VERSION, importado: DB.importado, notice: after.notice || null, backup: backupInfo([]),
    lastImport: DB.lastImport || null, showImport: !!after.showImport, canUndo: !!after.canUndo } };
  var s = document.createElement("script"); s.src = "app.js?v=" + WEB_VERSION; document.body.appendChild(s);
}
function welcome() {
  var w = document.getElementById("welcome"); w.style.display = "flex";
  document.getElementById("wRestore").onclick = function () { pickFile(handleFile); };
  document.getElementById("wML").onclick = function () { pickFile(handleFile); };
  document.getElementById("wEmpty").onclick = function () { w.style.display = "none"; startApp(); };
}

// --------- Bloqueo con PIN y Face ID ---------
// El PIN (cifrado con SHA-256 y sal) y la llave de Face ID se guardan aparte ("lock"): no van en las copias.
// Es un bloqueo de pantalla: impide que alguien que coja el móvil vea tus cifras.
window.LOCK = null;
var FINLOCK = (function () {
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); }
  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function sha(pin, salt) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin)).then(b64); }
  var el = null, mode = null, buf = "", onOk = null, fails = 0, waitUntil = 0, hiddenAt = 0, busy = false, faceBusy = false;
  function ico(n) { return '<svg class="ico" viewBox="0 0 256 256"><use href="#i-' + n + '"/></svg>'; }
  function build() {
    if (el) return;
    el = document.createElement("div"); el.id = "lockv";
    el.innerHTML = '<div class="lk-top"><img src="logo-f.png" alt=""><div class="lk-t" id="lkT"></div><div class="lk-dots" id="lkD"><i></i><i></i><i></i><i></i></div><div class="lk-m" id="lkM"></div></div>' +
      '<div class="lk-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join("") +
      '<button class="lk-x" id="lkL"></button><button data-n="0">0</button><button class="lk-x" id="lkR">' + ico("backspace") + '</button></div>' +
      '<button class="lk-forgot" id="lkF">¿Olvidaste el PIN?</button>';
    document.body.appendChild(el);
    el.querySelectorAll("[data-n]").forEach(function (b) { b.addEventListener("click", function () { press(b.dataset.n); }); });
    el.querySelector("#lkR").addEventListener("click", function () { buf = buf.slice(0, -1); dots(); });
    el.querySelector("#lkL").addEventListener("click", function () { if (mode === "lock" || mode === "verify") { if (window.LOCK && window.LOCK.cred) face(); } else hide(); });
    // Face ID con un toque: basta con tocar cualquier parte de la pantalla de bloqueo (iOS no deja lanzarlo solo al abrir)
    el.addEventListener("click", function (e) { if (mode === "lock" && !faceBusy && window.LOCK && window.LOCK.cred && !e.target.closest(".lk-pad button,.lk-forgot")) face(); });
    el.querySelector("#lkF").addEventListener("click", function () {
      msg(window.LOCK && window.LOCK.cred ? "Entra con Face ID y cámbialo en Ajustes › Bloqueo." : "Sin Face ID no se puede recuperar: borra Finapp de la pantalla de inicio, vuelve a añadirla y usa «Traer mis datos» con tu última copia.");
    });
  }
  function msg(t, bad) { var m = el.querySelector("#lkM"); m.textContent = t || ""; m.className = "lk-m" + (bad ? " bad" : ""); }
  function dots() { el.querySelectorAll("#lkD i").forEach(function (d, i) { d.className = i < buf.length ? "on" : ""; }); }
  function open(m, title, cb) {
    build(); mode = m; buf = ""; onOk = cb; dots(); msg("");
    el.querySelector("#lkT").textContent = title;
    var L = el.querySelector("#lkL"), hasFace = (m === "lock" || m === "verify") && window.LOCK && window.LOCK.cred;
    L.innerHTML = hasFace ? ico("scan-smiley") + "<small>Face ID</small>" : (m === "lock" ? "" : "Cancelar");
    L.style.visibility = (hasFace || m !== "lock") ? "visible" : "hidden";
    if (m === "verify" && !hasFace) L.innerHTML = "Cancelar";
    el.querySelector("#lkF").style.display = m === "lock" ? "" : "none";
    if (hasFace && m === "lock") msg("");
    el.classList.remove("cover"); el.classList.add("on"); document.body.classList.add("locked");
    if (hasFace && m === "lock") setTimeout(face, 350);
  }
  function hide() { if (!el) return; el.classList.remove("on", "cover"); document.body.classList.remove("locked"); mode = null; buf = ""; }
  function done() { var cb = onOk; hide(); fails = 0; cb && cb(); }
  function press(n) {
    if (busy || buf.length >= 4) return;
    if (Date.now() < waitUntil) { msg("Espera " + Math.ceil((waitUntil - Date.now()) / 1000) + " s", true); return; }
    buf += n; dots(); if (buf.length < 4) return;
    var pin = buf;
    if (mode === "prompt") { setTimeout(function () { var cb = onOk; hide(); cb && cb(pin); }, 160); return; }
    busy = true;
    sha(pin, window.LOCK.salt).then(function (hh) {
      busy = false;
      if (hh === window.LOCK.hash) { setTimeout(done, 120); return; }
      fails++; buf = ""; el.querySelector("#lkD").classList.remove("shake"); void el.offsetWidth; el.querySelector("#lkD").classList.add("shake");
      setTimeout(dots, 250);
      if (fails >= 5) { waitUntil = Date.now() + 30000; fails = 0; msg("Demasiados intentos. Espera 30 s", true); } else msg("PIN incorrecto", true);
    });
  }
  // Face ID: si ya está en marcha (p. ej. el automático al abrir), un toque no lo lanza otra vez
  function face() {
    var L = window.LOCK; if (!L || !L.cred || !window.PublicKeyCredential || faceBusy) return;
    faceBusy = true;
    navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id: unb64(L.cred), transports: ["internal", "hybrid"] }], userVerification: "required", timeout: 60000 } })
      .then(function (c) { faceBusy = false; if (c && b64(c.rawId) === L.cred) done(); })
      .catch(function (e) { faceBusy = false; hlog("Face ID: " + (e && e.name)); if (mode === "lock") msg("Toca la pantalla para usar Face ID"); });
  }
  var api = {
    save: function (L, cb) { window.LOCK = L; (L ? IDB.set("lock", JSON.stringify(L)) : IDB.del("lock")).then(function () { cb && cb(); }); },
    setPin: function (pin, old, cb) { var salt = b64(rnd(16)); sha(pin, salt).then(function (hh) { var L = Object.assign({ after: 60 }, old || {}, { salt: salt, hash: hh }); api.save(L, cb); }); },
    prompt: function (title, cb) { open("prompt", title, cb); },
    verify: function (title, cb) { open("verify", title, cb); },
    lock: function () { if (window.LOCK) open("lock", "Introduce tu PIN", null); },
    faceCreate: function (cb) {
      if (!window.PublicKeyCredential) { cb(false, "Este navegador no permite Face ID"); return; }
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (ok) {
        if (!ok) { cb(false, "Face ID no está disponible en este iPhone"); return; }
        return navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: "Finapp" }, user: { id: rnd(16), name: "Finapp", displayName: "Finapp" },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" }, timeout: 60000, attestation: "none" } })
          .then(function (c) { var L = window.LOCK; L.cred = b64(c.rawId); api.save(L, function () { cb(true); }); });
      }).catch(function (e) { cb(false, e && e.name === "NotAllowedError" ? "Cancelado" : "No se pudo activar Face ID"); });
    }
  };
  // al salir de la app: se tapa enseguida (para que no se vean cifras en el selector de apps) y al volver se pide el PIN si ha pasado el tiempo elegido
  document.addEventListener("visibilitychange", function () {
    if (!window.LOCK) return;
    if (document.hidden) { if (mode) return; hiddenAt = Date.now(); build(); el.classList.add("cover"); document.body.classList.add("locked"); }
    else if (!mode) {
      if ((Date.now() - hiddenAt) / 1000 >= (window.LOCK.after || 0)) api.lock();
      else { el.classList.remove("cover"); document.body.classList.remove("locked"); }
    }
  });
  return api;
})();
window.FINLOCK = FINLOCK;
IDB.open().then(function () { return IDB.get("lock").then(function (l) { if (l) { try { window.LOCK = JSON.parse(l); FINLOCK.lock(); } catch (e) {} } }); }).then(function () { return IDB.get("db"); }).then(function (s) {
  DB = s ? JSON.parse(s) : { version: 3, tx: [], settings: null, importado: null };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(function (ok) { hlog("almacenamiento persistente: " + ok); });
  if (!DB.tx.length && !DB.settings) welcome(); else startApp();
}).catch(function (e) {
  document.body.insertAdjacentHTML("beforeend", '<div style="padding:30px;font:16px -apple-system,sans-serif;color:#fff">⚠️ No puedo abrir el almacenamiento del móvil: ' + e + '</div>');
});
// --------- Sin internet: el programa queda guardado en el móvil (service worker) ---------
window.OFFLINE_READY = false;
function checkOffline() {
  if (!("caches" in window)) return;
  caches.has("finapp-" + WEB_VERSION).then(function (ok) {
    var was = window.OFFLINE_READY; window.OFFLINE_READY = ok && !!navigator.serviceWorker.controller;
    if (window.OFFLINE_READY && !was) {
      // (sin aviso: el estado se ve en Ajustes › Instalación y modo avión)
      if (window.current === "set" && window.renderSet) renderSet();
    }
  });
}
if ("serviceWorker" in navigator) {
  var hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" }).then(function (reg) {
    if (navigator.onLine) reg.update().catch(function () {});
  }).catch(function (e) { hlog("sin modo sin conexión: " + e); });
  navigator.serviceWorker.ready.then(function () { checkOffline(); setTimeout(checkOffline, 3000); });
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    checkOffline();
    if (!hadController) return;                                   // primera instalación: no hace falta recargar
    if (document.querySelector("#sheet.on")) window.__pendingReload = true; else location.reload();   // versión nueva
  });
}
