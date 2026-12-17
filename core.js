// Finapp · núcleo compartido con la versión de Scriptable
"use strict";
// ---------- 1. Leer el archivo (UTF-16 de Money Lover o UTF-8) ----------
function decodeUTF16LE(bytes, start) {
  const out = []; let chunk = [];
  for (let i = start; i + 1 < bytes.length; i += 2) {
    chunk.push(bytes[i] | (bytes[i + 1] << 8));
    if (chunk.length === 8192) { out.push(String.fromCharCode.apply(null, chunk)); chunk = []; }
  }
  if (chunk.length) out.push(String.fromCharCode.apply(null, chunk));
  return out.join("");
}
function decodeUTF16BE(bytes, start) {
  const sw = [];
  for (let i = start; i + 1 < bytes.length; i += 2) sw.push(bytes[i + 1], bytes[i]);
  return decodeUTF16LE(sw, 0);
}

// ---------- 2. Interpretar el CSV de Money Lover ----------
function splitLine(line, sep) {
  if (line.indexOf('"') < 0) return line.split(sep);
  const out = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur); return out;
}
function parseAmount(s) {
  s = String(s || "").trim().replace(/\s|€/g, "");
  if (s.indexOf(",") >= 0 && s.indexOf(".") >= 0) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.indexOf(",") >= 0) s = s.replace(",", ".");
  const v = parseFloat(s); return isNaN(v) ? 0 : v;
}
function parseDate(s) {
  const m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : null;
}
// Tipo de cada movimiento de Money Lover (reglas de la auditoría de 2026)
function classify(r) {
  const n = (r.n || "").toLowerCase(), c = r.c, w = (r.w || "").toLowerCase();
  if (/saldo inicial|ajustar saldo/.test(n)) return "ajuste";
  if (w.indexOf("indexa") >= 0) return "interna";
  if (c === "Transferencia saliente" && /revolut|openbank/.test(n)) return "interna";
  if (c === "Transferencia entrante" && (/openbank|cuenta revolut/.test(n) || n === "ingreso mensual")) return "interna";
  if (c === "Negocios" && /inversi[oó]n mensual/.test(n)) return "interna";
  if ((c === "Inversión" || c === "Negocios") && /indexa|ahorro mensual/.test(n)) return r.a < 0 ? "inversion" : "ingreso";
  return r.a < 0 ? "gasto" : "ingreso";
}
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, "");
  const lines = text.split(/\r\n|\n|\r/).filter(l => l.trim().length);
  if (!lines.length) throw new Error("El archivo está vacío.");
  const head = lines[0];
  const sep = head.indexOf("\t") >= 0 ? "\t" : (head.split(";").length > head.split(",").length ? ";" : ",");
  const h = splitLine(head, sep).map(x => x.trim().toLowerCase());
  const col = name => h.findIndex(x => x === name || x.startsWith(name));
  const iF = col("fecha"), iC = col("categor"), iA = col("cantidad"), iN = col("nota"), iW = col("cuenta");
  if (iF < 0 || iA < 0) throw new Error("No encuentro las columnas Fecha y Cantidad. ¿Es una exportación de Money Lover?");
  if (col("origen") >= 0) throw new Error("Este archivo es la copia de la propia app (Finanzas.csv), no una exportación de Money Lover.");
  const rows = []; let skipped = 0;
  for (let k = 1; k < lines.length; k++) {
    const p = splitLine(lines[k], sep);
    const f = parseDate(p[iF]);
    if (!f) { skipped++; continue; }
    const r = { f: f, c: (p[iC] || "Sin categoría").trim(), a: Math.round(parseAmount(p[iA]) * 100) / 100,
                n: (p[iN] || "").replace(/\uFFFC/g, "").trim(), w: (p[iW] || "Sin cuenta").trim() };
    r.t = classify(r);
    rows.push(r);
  }
  return { rows: rows, skipped: skipped };
}

// ---------- 3. Sincronizar con Money Lover sin perder lo editado aquí ----------
function resolveAlias(alias, c) { let k = 0; while (alias && alias[c] && k < 20) { c = alias[c]; k++; } return c; }
function fingerprint(o) { return o.w + "|" + o.f + "|" + Number(o.a).toFixed(2) + "|" + o.c + "|" + o.n; }
// Orden: 1) idéntico a lo ya importado · 2) cambiado en Money Lover (mismo día e importe) · 3) apuntado también en la app
// (misma cuenta e importe, ±3 días) · 4) lo que ajustaste aquí y también allí · 5) cambiado en ML (otros criterios) · 6) nuevo.
// Solo se da por borrado en Money Lover lo que cae dentro de las fechas del archivo (si exportas un mes, lo demás no se toca).
function syncImport(tx, incoming, alias, newId) {
  const W = new Set(incoming.map(r => r.w)), range = {};
  incoming.forEach(r => { const g = range[r.w] = range[r.w] || { from: r.f, to: r.f }; if (r.f < g.from) g.from = r.f; if (r.f > g.to) g.to = r.f; });
  const inRange = (w, f) => !!range[w] && f >= range[w].from && f <= range[w].to;
  const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
  const eq = (x, y) => Math.abs(x - y) < 0.005;
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const pool = {};
  tx.forEach(r => { if (r.ml && W.has(r.ml.w)) { const k = fingerprint(r.ml); (pool[k] = pool[k] || []).push(r); } });
  const matched = new Set(), rest = [];
  let same = 0;
  incoming.forEach(inc => {
    const o = { f: inc.f, a: inc.a, c: inc.c, w: inc.w, n: inc.n }, l = pool[fingerprint(o)];
    if (l && l.length) { matched.add(l.shift().id); same++; } else rest.push({ o: o, t: inc.t, c: resolveAlias(alias, inc.c) });
  });
  const orphans = tx.filter(r => r.src === "ml" && r.ml && W.has(r.ml.w) && !matched.has(r.id));   // su original ya no está tal cual en ML
  const appOnly = tx.filter(r => !r.ml && r.src !== "ml" && W.has(r.w));                           // apuntados solo en la app
  const best = (list, score) => { let b = null, bs = 0; list.forEach(r => { if (matched.has(r.id)) return; const s = score(r); if (s > bs) { bs = s; b = r; } }); return b; };
  const res = { linked: [], updated: [], modified: [], added: [] };
  const mlChange = (r, x) => {                                  // Money Lover cambió este movimiento: se actualiza aquí sin perder id ni personas
    const before = { f: r.f, a: r.a, c: r.c, n: r.n, w: r.w };
    if (!r.edited) { r.f = x.o.f; r.a = x.o.a; r.c = x.c; r.n = x.o.n; r.w = x.o.w; r.t = x.t; }
    r.ml = x.o; matched.add(r.id); res.modified.push({ id: r.id, before: before, keptMine: !!r.edited });
  };
  const passes = [
    x => { const r = best(orphans, r => r.ml.w === x.o.w && r.ml.f === x.o.f && eq(r.ml.a, x.o.a) ? 1 : 0); if (r) { mlChange(r, x); return true; } },
    x => { const r = best(appOnly, r => r.w === x.o.w && eq(r.a, x.o.a) && days(r.f, x.o.f) <= 3 ? 10 - 2 * days(r.f, x.o.f) + (r.c === x.c ? 3 : 0) + (norm(r.n) === norm(x.o.n) ? 2 : 0) : 0);
           if (r) { r.ml = x.o; matched.add(r.id); res.linked.push(r.id); return true; } },
    x => { const r = best(orphans, r => r.edited && r.w === x.o.w && eq(r.a, x.o.a) && r.f === x.o.f ? 1 : 0);
           if (r) { r.ml = x.o; if (r.c === x.c && r.n === x.o.n && !(r.p && r.p.length)) delete r.edited; matched.add(r.id); res.updated.push(r.id); return true; } },
    x => { const r = best(orphans, r => { const m = r.ml; if (m.w !== x.o.w) return 0; const cn = aliasEq(m.c, x.c) && norm(m.n) === norm(x.o.n);
             return m.f === x.o.f && cn ? 3 : eq(m.a, x.o.a) && cn && days(m.f, x.o.f) <= 7 ? 2 : 0; }); if (r) { mlChange(r, x); return true; } },
  ];
  function aliasEq(c1, c2) { return resolveAlias(alias, c1) === c2; }
  const out = tx.slice();
  // cada pase recorre todo lo pendiente antes del siguiente, para que lo más seguro gane
  let pending = rest;
  passes.forEach(fn => { pending = pending.filter(x => !fn(x)); });
  pending.forEach(x => { const r = { id: newId(), f: x.o.f, a: x.o.a, c: x.c, w: x.o.w, n: x.o.n, p: [], t: x.t, src: "ml", ml: x.o }; out.push(r); matched.add(r.id); res.added.push(r.id); });
  const removed = [], kept = [];
  const final = out.filter(r => {
    if (r.src === "ml" && r.ml && W.has(r.ml.w) && !matched.has(r.id) && inRange(r.ml.w, r.ml.f)) {
      if (r.edited || (r.p && r.p.length)) { kept.push(r.id); return true; }
      removed.push({ f: r.f, a: r.a, c: r.c, n: r.n, w: r.w }); return false;
    }
    return true;
  });
  // posibles duplicados: algo apuntado solo en la app muy parecido a un movimiento de ML (importe o fecha algo distintos).
  // Se vuelve a proponer en cada importación hasta que lo unas o digas que son distintos.
  const mlRows = {}; final.forEach(r => { if (r.src === "ml" && r.ml && !r.edited && inRange(r.w, r.f)) (mlRows[r.w] = mlRows[r.w] || []).push(r); });
  const used = new Set(), dups = [];
  appOnly.filter(r => !matched.has(r.id)).forEach(a => {
    let b = null, bs = 0;
    (mlRows[a.w] || []).forEach(m => {
      if (used.has(m.id) || (a.a < 0) !== (m.a < 0)) return;
      const d = days(a.f, m.f); if (d > 10) return;
      const rel = Math.abs(a.a - m.a) / Math.max(Math.abs(m.a), 1);
      const sameCat = a.c === m.c, w0 = norm(a.n).split(" ")[0], sameNote = !!w0 && w0.length > 2 && norm(m.n).split(" ").indexOf(w0) >= 0;
      let s = 0;
      if (eq(a.a, m.a)) s = 6 - d / 2;                                           // mismo importe, fecha algo distinta
      else if (d <= 4 && rel <= 0.25 && (sameCat || sameNote)) s = 4 - d / 2 - rel * 4;   // importe parecido: tiene que parecerse en algo más
      if (s > 0 && sameCat) s += 2;
      if (s > 0 && sameNote) s += 1;
      if (s > bs) { bs = s; b = m; }
    });
    if (b) { used.add(b.id); dups.push({ app: a.id, ml: b.id }); }
  });
  return { tx: final, same: same, added: res.added, linked: res.linked, updated: res.updated, modified: res.modified, removed: removed, kept: kept, dups: dups, range: range };
}

// Cuadre por cuenta dentro de las fechas del archivo: saldo según Money Lover vs saldo en la app, y de dónde sale la diferencia.
function reconcile(tx, incoming, range, keptIds) {
  const kept = new Set(keptIds || []);
  return Object.keys(range).sort().map(w => {
    const g = range[w], inR = f => f >= g.from && f <= g.to;
    let ml = 0, app = 0, onlyApp = 0, adj = 0, keptSum = 0; const onlyIds = [], adjIds = [];
    incoming.forEach(r => { if (r.w === w) ml += r.a; });
    tx.forEach(r => {
      const here = r.w === w && inR(r.f);
      if (here) app += r.a;
      if (!r.ml) { if (here) { onlyApp += r.a; onlyIds.push(r.id); } return; }
      if (kept.has(r.id)) { if (here) keptSum += r.a; return; }
      const mlHere = r.ml.w === w && inR(r.ml.f);
      const d = (here ? r.a : 0) - (mlHere ? r.ml.a : 0);
      if (Math.abs(d) >= 0.005) { adj += d; adjIds.push(r.id); }
    });
    const r2 = v => Math.round(v * 100) / 100;
    return { w: w, from: g.from, to: g.to, ml: r2(ml), app: r2(app), onlyApp: r2(onlyApp), onlyIds: onlyIds, adj: r2(adj), adjIds: adjIds, kept: r2(keptSum), rest: r2(app - ml - onlyApp - adj - keptSum) };
  });
}

// ---------- 4. Migración desde las versiones 0.1 y 0.2 ----------
function migrateV2(oldDb, oldApp, newId) {
  const settings = (oldApp && oldApp.settings) || null;
  const alias = settings && settings.alias || {};
  const tx = (oldDb && oldDb.rows || []).map(r => ({ id: newId(), f: r.f, a: r.a, c: resolveAlias(alias, r.c), w: r.w, n: r.n, p: [], t: r.t,
                                                     src: "ml", ml: { f: r.f, a: r.a, c: r.c, w: r.w, n: r.n } }));
  (oldApp && oldApp.manual || []).forEach(m => { const x = Object.assign({}, m); x.p = x.p || []; delete x.c0; tx.push(x); });
  return { version: 3, tx: tx, settings: settings, importado: oldDb && oldDb.importado || null };
}

// ---------- 5. El documento: CSV con el formato de Money Lover + columnas propias ----------
function toCSV(tx) {
  const rows = tx.slice().sort((x, y) => x.f < y.f ? 1 : x.f > y.f ? -1 : 0);
  const clean = s => String(s == null ? "" : s).replace(/[\t\r\n]+/g, " ");
  const L = ["Id\tFecha\tCategoria\tCantidad\tMoneda\tNota\tCuenta\tPersonas\tTipo\tOrigen"];
  rows.forEach((r, i) => {
    const d = r.f.split("-");
    L.push([i + 1, d[2] + "/" + d[1] + "/" + d[0], clean(r.c), Number(r.a).toFixed(2), "EUR", clean(r.n), clean(r.w),
            clean((r.p || []).join(", ")), r.t, r.src + (r.edited ? "-editado" : "")].join("\t"));
  });
  return "\uFEFF" + L.join("\r\n");
}

