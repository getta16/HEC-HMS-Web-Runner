// GIS helpers for HEC-HMS basin maps (browser and Node, no libraries):
// - readSqlite(bytes): read-only SQLite 3 reader (tables, rows; overflow pages supported)
// - readBasinGeometry(bytes): the OGR/SpatiaLite layers HMS writes to <basin>.sqlite
//   (subbasin, reach, junction, … with WKB or SpatiaLite geometry) → features
// - projection(wkt): inverse map projection (Transverse Mercator/UTM, Lambert conformal conic,
//   Albers equal area, geographic) from the basin's "Coordinate System" WKT → lon/lat
(function (root) {
  'use strict';

  // ---------- SQLite ----------
  function readSqlite(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (String.fromCharCode(...b.slice(0, 15)) !== 'SQLite format 3') throw new Error('not an SQLite file');
    let pageSize = dv.getUint16(16); if (pageSize === 1) pageSize = 65536;
    const reserved = b[20], usable = pageSize - reserved, enc = dv.getUint32(56);
    const dec = new TextDecoder(enc === 2 ? 'utf-16le' : enc === 3 ? 'utf-16be' : 'utf-8');
    const pageAt = (n) => (n - 1) * pageSize;
    const varint = (p) => {
      let v = 0;
      for (let i = 0; i < 8; i++) { const c = b[p + i]; v = v * 128 + (c & 0x7f); if (!(c & 0x80)) return [v, i + 1]; }
      return [v * 256 + b[p + 8], 9];
    };
    // payload of a table-leaf cell, following overflow pages
    const payload = (p, len) => {
      const X = usable - 35, M = Math.floor((usable - 12) * 32 / 255) - 23;
      let local = len <= X ? len : M + (len - M) % (usable - 4);
      if (local > X) local = M;
      if (local >= len) return b.subarray(p, p + len);
      const out = new Uint8Array(len);
      out.set(b.subarray(p, p + local));
      let ov = dv.getUint32(p + local), off = local;
      while (ov && off < len) { const q = pageAt(ov), n = Math.min(usable - 4, len - off); out.set(b.subarray(q + 4, q + 4 + n), off); off += n; ov = dv.getUint32(q); }
      return out;
    };
    const record = (pl) => {
      const [hl] = varint2(pl, 0), types = [];
      let p = varint2(pl, 0)[1];
      while (p < hl) { const [t, n] = varint2(pl, p); types.push(t); p += n; }
      const vals = [], pd = new DataView(pl.buffer, pl.byteOffset, pl.byteLength);
      p = hl;
      for (const t of types) {
        if (t === 0) vals.push(null);
        else if (t >= 1 && t <= 6) { const n = [0, 1, 2, 3, 4, 6, 8][t]; let v = 0; const neg = pl[p] & 0x80; for (let i = 0; i < n; i++) v = v * 256 + pl[p + i]; if (neg) v -= 2 ** (8 * n); vals.push(v); p += n; }
        else if (t === 7) { vals.push(pd.getFloat64(p)); p += 8; }
        else if (t === 8) vals.push(0);
        else if (t === 9) vals.push(1);
        else if (t >= 12 && t % 2 === 0) { const n = (t - 12) / 2; vals.push(pl.slice(p, p + n)); p += n; }
        else if (t >= 13) { const n = (t - 13) / 2; vals.push(dec.decode(pl.subarray(p, p + n))); p += n; }
      }
      return vals;
    };
    function varint2(a, p) { let v = 0; for (let i = 0; i < 8; i++) { const c = a[p + i]; v = v * 128 + (c & 0x7f); if (!(c & 0x80)) return [v, i + 1]; } return [v * 256 + a[p + 8], 9]; }
    // walk a table b-tree → rows [rowid, values]
    const walk = (root, rows) => {
      const base = pageAt(root), h = root === 1 ? base + 100 : base, type = b[h];
      const n = dv.getUint16(h + 3), cells = h + (type === 5 || type === 2 ? 12 : 8);
      if (type === 5) { // interior table
        for (let i = 0; i < n; i++) walk(dv.getUint32(base + dv.getUint16(cells + 2 * i)), rows);
        walk(dv.getUint32(h + 8), rows);
      } else if (type === 13) { // leaf table
        for (let i = 0; i < n; i++) {
          let p = base + dv.getUint16(cells + 2 * i);
          const [len, a] = varint(p); p += a;
          const [rowid, c] = varint(p); p += c;
          rows.push([rowid, record(payload(p, len))]);
        }
      }
      return rows;
    };
    const schema = walk(1, []).map(([, v]) => ({ type: v[0], name: v[1], table: v[2], root: v[3], sql: v[4] }));
    const tables = {};
    for (const s of schema) {
      if (s.type !== 'table' || !s.root) continue;
      const m = /\(([\s\S]*)\)/.exec(s.sql || '');
      const cols = m ? splitCols(m[1]).map(c => c.trim().split(/\s+/)[0].replace(/^["'`\[]|["'`\]]$/g, '')).filter(c => !/^(primary|unique|constraint|foreign|check)$/i.test(c)) : [];
      const pk = m ? splitCols(m[1]).findIndex(c => /integer\s+primary\s+key/i.test(c)) : -1;
      tables[s.name] = { cols, rows: () => walk(s.root, []).map(([id, v]) => { const o = {}; cols.forEach((c, i) => { o[c] = i === pk && v[i] == null ? id : v[i]; }); return o; }) };
    }
    return { tables };
  }
  function splitCols(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur); return out; }

  // ---------- geometry (WKB / SpatiaLite blob) → [[x, y] …] rings/lines ----------
  function readGeom(blob) {
    if (!blob || !blob.length) return null;
    const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
    let p = 0;
    if (blob[0] === 0x00 && blob[blob.length - 1] === 0xFE) { // SpatiaLite: header, then WKB-like body without byte-order bytes inside
      const le = blob[1] === 1;
      const body = (type) => {
        const t = type % 1000, dims = type > 3000 ? 4 : type > 1000 ? 3 : 2, pt = () => { const x = dv.getFloat64(p, le), y = dv.getFloat64(p + 8, le); p += 8 * dims; return [x, y]; };
        const pts = () => { const n = dv.getUint32(p, le); p += 4; const a = []; for (let i = 0; i < n; i++) a.push(pt()); return a; };
        if (t === 1) return { type: 'Point', coords: pt() };
        if (t === 2) return { type: 'LineString', coords: pts() };
        if (t === 3) { const n = dv.getUint32(p, le); p += 4; const r = []; for (let i = 0; i < n; i++) r.push(pts()); return { type: 'Polygon', coords: r }; }
        if (t >= 4 && t <= 7) { const n = dv.getUint32(p, le); p += 4; const parts = []; for (let i = 0; i < n; i++) { p += 1; const st = dv.getUint32(p, le); p += 4; parts.push(body(st)); } return { type: 'Multi', parts }; }
        return null;
      };
      const type = dv.getUint32(39, le); p = 43;
      return flat(body(type));
    }
    if (blob[0] === 0x47 && blob[1] === 0x50) { // GeoPackage header
      const flags = blob[3], env = [0, 32, 48, 48, 64][(flags >> 1) & 7] || 0;
      p = 8 + env;
    }
    const wkb = () => {
      const le = blob[p] === 1; p += 1;
      let type = dv.getUint32(p, le); p += 4;
      let dims = 2;
      if (type & 0x80000000) dims++; if (type & 0x40000000) dims++; if (type & 0x20000000) p += 4; type &= 0x0fffffff;
      if (type > 3000) { dims = 4; type -= 3000; } else if (type > 2000) { dims = 3; type -= 2000; } else if (type > 1000) { dims = 3; type -= 1000; }
      const pt = () => { const x = dv.getFloat64(p, le), y = dv.getFloat64(p + 8, le); p += 8 * dims; return [x, y]; };
      const pts = () => { const n = dv.getUint32(p, le); p += 4; const a = []; for (let i = 0; i < n; i++) a.push(pt()); return a; };
      if (type === 1) return { type: 'Point', coords: pt() };
      if (type === 2) return { type: 'LineString', coords: pts() };
      if (type === 3) { const n = dv.getUint32(p, le); p += 4; const r = []; for (let i = 0; i < n; i++) r.push(pts()); return { type: 'Polygon', coords: r }; }
      if (type >= 4 && type <= 7) { const n = dv.getUint32(p, le); p += 4; const parts = []; for (let i = 0; i < n; i++) parts.push(wkb()); return { type: 'Multi', parts }; }
      return null;
    };
    return flat(wkb());
  }
  // → { points: [[x,y]], lines: [[[x,y]…]], polygons: [[ring…]] }
  function flat(g, out = { points: [], lines: [], polygons: [] }) {
    if (!g) return out;
    if (g.type === 'Point') out.points.push(g.coords);
    else if (g.type === 'LineString') out.lines.push(g.coords);
    else if (g.type === 'Polygon') out.polygons.push(g.coords);
    else if (g.type === 'Multi') for (const q of g.parts) flat(q, out);
    return out;
  }

  // HMS basin sqlite → { layer: [{ name, geom }] } for the element layers it holds
  const LAYERS = ['subbasin', 'reach', 'junction', 'sink', 'source', 'reservoir', 'diversion', 'outlet', 'subbasin2d', 'reach2d', 'reservoir2d', 'flowpath', 'longestflowpath', 'centroid', 'stream', 'streams', 'catchment', 'catchments'];
  function readBasinGeometry(bytes) {
    const db = readSqlite(bytes), out = {};
    for (const [name, t] of Object.entries(db.tables)) {
      const gcol = t.cols.find(c => /^geom(etry)?$/i.test(c)), ncol = t.cols.find(c => /^name$/i.test(c));
      if (!gcol || !LAYERS.includes(name.toLowerCase())) continue;
      out[name.toLowerCase()] = t.rows().map(r => ({ name: ncol ? r[ncol] : null, geom: r[gcol] instanceof Uint8Array ? readGeom(r[gcol]) : null })).filter(f => f.geom);
    }
    return out;
  }

  // ---------- projections ----------
  // WKT → { inverse(x, y) → [lon, lat] } or null when the system is not supported
  function parseWkt(wkt) {
    const P = (k) => { const m = new RegExp('PARAMETER\\["' + k + '",\\s*([-\\d.eE+]+)\\]', 'i').exec(wkt); return m ? +m[1] : NaN; };
    const sph = /SPHEROID\["[^"]*",\s*([\d.]+),\s*([\d.]+)/i.exec(wkt);
    const proj = (/PROJECTION\["([^"]+)"/i.exec(wkt) || [])[1] || '';
    // linear unit of the projected system: the last UNIT[...] after PROJECTION
    const tail = wkt.slice(wkt.search(/PROJECTION\[/i) + 1), units = [...tail.matchAll(/UNIT\["[^"]*",\s*([\d.eE+-]+)/gi)];
    return { proj, a: sph ? +sph[1] : 6378137, rf: sph ? +sph[2] : 298.257223563, unit: units.length ? +units[units.length - 1][1] : 1, P, geographic: /^\s*GEOGCS/i.test(wkt) };
  }
  function projection(wkt) {
    if (!wkt) return null;
    const w = parseWkt(wkt), d2r = Math.PI / 180, r2d = 180 / Math.PI;
    if (w.geographic) return { name: 'Geographic', inverse: (x, y) => [x, y], forward: (lon, lat) => [lon, lat] };
    const a = w.a, f = w.rf ? 1 / w.rf : 0, e2 = 2 * f - f * f, e = Math.sqrt(e2), U = w.unit;
    const fe = (isNaN(w.P('false_easting')) ? 0 : w.P('false_easting')) * U, fn = (isNaN(w.P('false_northing')) ? 0 : w.P('false_northing')) * U;
    const lat0 = (w.P('latitude_of_origin') || w.P('latitude_of_center') || 0) * d2r;
    const lon0 = (isNaN(w.P('central_meridian')) ? (w.P('longitude_of_center') || 0) : w.P('central_meridian')) * d2r;
    if (/transverse_mercator/i.test(w.proj)) {
      const k0 = isNaN(w.P('scale_factor')) ? 1 : w.P('scale_factor'), ep2 = e2 / (1 - e2);
      const M = (phi) => a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * phi - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi) + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi) - (35 * e2 ** 3 / 3072) * Math.sin(6 * phi));
      const M0 = M(lat0);
      return {
        name: 'Transverse Mercator',
        inverse: (X, Y) => {
          const x = X * U - fe, y = Y * U - fn, Mv = M0 + y / k0, mu = Mv / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
          const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
          const C1 = ep2 * Math.cos(p1) ** 2, T1 = Math.tan(p1) ** 2, N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(p1) ** 2, 1.5), D = x / (N1 * k0);
          const lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
          const lon = lon0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
          return [lon * r2d, lat * r2d];
        },
      };
    }
    const tsfn = (phi) => Math.tan(Math.PI / 4 - phi / 2) / Math.pow((1 - e * Math.sin(phi)) / (1 + e * Math.sin(phi)), e / 2);
    const msfn = (phi) => Math.cos(phi) / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
    const phiFromT = (t) => { let phi = Math.PI / 2 - 2 * Math.atan(t); for (let i = 0; i < 15; i++) phi = Math.PI / 2 - 2 * Math.atan(t * Math.pow((1 - e * Math.sin(phi)) / (1 + e * Math.sin(phi)), e / 2)); return phi; };
    if (/lambert_conformal_conic/i.test(w.proj)) {
      const p1 = (isNaN(w.P('standard_parallel_1')) ? lat0 * r2d : w.P('standard_parallel_1')) * d2r, p2 = (isNaN(w.P('standard_parallel_2')) ? p1 * r2d : w.P('standard_parallel_2')) * d2r;
      const m1 = msfn(p1), m2 = msfn(p2), t1 = tsfn(p1), t2 = tsfn(p2), t0 = tsfn(lat0);
      const n = Math.abs(p1 - p2) > 1e-10 ? (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2)) : Math.sin(p1);
      const F = m1 / (n * Math.pow(t1, n)), k0 = isNaN(w.P('scale_factor')) ? 1 : w.P('scale_factor'), r0 = a * F * k0 * Math.pow(t0, n);
      return { name: 'Lambert Conformal Conic', inverse: (X, Y) => {
        const x = X * U - fe, y = r0 - (Y * U - fn), r = Math.sign(n) * Math.hypot(x, y), th = Math.atan2(Math.sign(n) * x, Math.sign(n) * y);
        const t = Math.pow(r / (a * F * k0), 1 / n);
        return [(th / n + lon0) * r2d, phiFromT(t) * r2d];
      } };
    }
    if (/albers/i.test(w.proj)) {
      const p1 = w.P('standard_parallel_1') * d2r, p2 = w.P('standard_parallel_2') * d2r;
      const qf = (phi) => { const s = Math.sin(phi); return (1 - e2) * (s / (1 - e2 * s * s) - 1 / (2 * e) * Math.log((1 - e * s) / (1 + e * s))); };
      const m1 = msfn(p1), m2 = msfn(p2), q1 = qf(p1), q2 = qf(p2), q0 = qf(lat0);
      const n = Math.abs(p1 - p2) > 1e-10 ? (m1 * m1 - m2 * m2) / (q2 - q1) : Math.sin(p1), C = m1 * m1 + n * q1, r0 = a * Math.sqrt(C - n * q0) / n;
      return { name: 'Albers', inverse: (X, Y) => {
        const x = X * U - fe, y = r0 - (Y * U - fn), r = Math.hypot(x, y), th = Math.atan2(x, y), q = (C - (r * n / a) ** 2) / n;
        let phi = Math.asin(q / 2);
        for (let i = 0; i < 15; i++) { const s = Math.sin(phi), c = Math.cos(phi); phi += (1 - e2 * s * s) ** 2 / (2 * c) * (q / (1 - e2) - s / (1 - e2 * s * s) + 1 / (2 * e) * Math.log((1 - e * s) / (1 + e * s))); }
        return [(lon0 + th / n) * r2d, phi * r2d];
      } };
    }
    return null;
  }

  const api = { readSqlite, readGeom, readBasinGeometry, projection };
  if (typeof module !== 'undefined') module.exports = api; else root.HmsGis = api;
})(this);
