// Extra Excel-compatible functions for HyperFormula (GPL-3.0 edition).
import { HyperFormula, FunctionPlugin, FunctionArgumentType as T, ArraySize, SimpleRangeValue, CellError, ErrorType, EmptyValue } from 'hyperformula';

const err = (t = ErrorType.VALUE) => new CellError(t);
const flat = (v) => (v instanceof SimpleRangeValue ? v.data.flat() : [v]);
const nums = (v) => flat(v).filter((x) => typeof x === 'number');
const rows2d = (v) => (v instanceof SimpleRangeValue ? v.data : [[v]]);
const isEmpty = (x) => x === EmptyValue || x === null || x === undefined || x === '';
const lit = (a) => { if (!a) return undefined; if (a.type === 'NUMBER') return a.value; if (a.type === 'MINUS_UNARY_OP' && a.value?.type === 'NUMBER') return -a.value.value; if (a.type === 'EMPTY') return undefined; return NaN; };
const out = (arr) => (arr.length && arr[0].length ? SimpleRangeValue.onlyValues(arr) : err(ErrorType.NA));

function criteria(c) {
  if (typeof c === 'number' || typeof c === 'boolean') return (x) => x === c;
  const m = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(String(c)); const op = m[1] || '=', rhs = m[2];
  const n = rhs !== '' && !isNaN(+rhs) ? +rhs : null;
  if (n !== null) return (x) => { if (typeof x !== 'number') return op === '<>'; return { '=': x === n, '<>': x !== n, '<': x < n, '>': x > n, '<=': x <= n, '>=': x >= n }[op]; };
  const re = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~\*/g, '\u0001').replace(/~\?/g, '\u0002').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\u0001/g, '\\*').replace(/\u0002/g, '\\?') + '$', 'i');
  if (op === '=') return (x) => (rhs === '' ? isEmpty(x) : re.test(String(isEmpty(x) ? '' : x)));
  if (op === '<>') return (x) => (rhs === '' ? !isEmpty(x) : !re.test(String(isEmpty(x) ? '' : x)));
  return (x) => typeof x === 'string' && ({ '<': x < rhs, '>': x > rhs, '<=': x <= rhs, '>=': x >= rhs }[op]);
}
function linreg(ys, xs) {
  const n = Math.min(ys.length, xs.length); if (n < 2) return null;
  const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n, my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  if (!sxx) return null; const b = sxy / sxx; return { a: my - b * mx, b };
}
const pairs = (y, x) => { const Y = flat(y), X = flat(x); const ys = [], xs = []; for (let i = 0; i < Math.min(Y.length, X.length); i++) if (typeof Y[i] === 'number' && typeof X[i] === 'number') { ys.push(Y[i]); xs.push(X[i]); } return [ys, xs]; };
const UNITS = { // factor to base unit per group
  len: { m: 1, km: 1000, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, Nmi: 1852 },
  mass: { g: 1, kg: 1000, mg: 0.001, lbm: 453.59237, ozm: 28.349523125, ton: 907184.74, stone: 6350.29318 },
  time: { sec: 1, s: 1, mn: 60, min: 60, hr: 3600, day: 86400, d: 86400, wk: 604800, yr: 31557600 },
  vol: { l: 1, L: 1, ml: 0.001, mL: 0.001, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, tbs: 0.01478676478, tsp: 0.00492892159, m3: 1000 },
  area: { m2: 1, km2: 1e6, ha: 1e4, ft2: 0.09290304, in2: 0.00064516, mi2: 2589988.110336, acre: 4046.8564224, yd2: 0.83612736 },
  speed: { 'm/s': 1, 'm/h': 1 / 3600, mph: 0.44704, kn: 0.514444444, 'km/h': 1 / 3.6 },
  energy: { J: 1, kJ: 1000, cal: 4.1868, kcal: 4186.8, Wh: 3600, kWh: 3.6e6, BTU: 1055.05585262 },
  info: { bit: 1, byte: 8, kbyte: 8192, Mbyte: 8388608, Gbyte: 8589934592 },
};
function convert(v, from, to) {
  const temps = { C: 1, cel: 1, F: 1, fah: 1, K: 1, kel: 1 };
  if (temps[from] && temps[to]) { const toC = { C: (x) => x, cel: (x) => x, F: (x) => (x - 32) * 5 / 9, fah: (x) => (x - 32) * 5 / 9, K: (x) => x - 273.15, kel: (x) => x - 273.15 }[from](v); return { C: toC, cel: toC, F: toC * 9 / 5 + 32, fah: toC * 9 / 5 + 32, K: toC + 273.15, kel: toC + 273.15 }[to]; }
  for (const g of Object.values(UNITS)) if (g[from] != null && g[to] != null) return (v * g[from]) / g[to];
  return err(ErrorType.NA);
}
function rank(n, ref, order, avg) {
  const arr = nums(ref); if (!arr.includes(n)) return err(ErrorType.NA);
  const better = arr.filter((x) => (order ? x < n : x > n)).length; const same = arr.filter((x) => x === n).length;
  return avg ? better + (same + 1) / 2 : better + 1;
}
const fmtNum = (n, dec, commas) => { const f = Math.pow(10, dec); const r = Math.round(n * f) / f; return r.toLocaleString('en-US', { minimumFractionDigits: Math.max(0, dec), maximumFractionDigits: Math.max(0, dec), useGrouping: commas }); };
function takeDrop(data, r, c, drop) {
  let d = data;
  const sl = (len, k) => (k === undefined ? [0, len] : drop ? (k >= 0 ? [k, len] : [0, len + k]) : k >= 0 ? [0, k] : [len + k, len]);
  if (r !== undefined) { const [a, b] = sl(d.length, r); d = d.slice(Math.max(0, a), Math.max(0, b)); }
  if (c !== undefined) { const [a, b] = sl(d[0]?.length || 0, c); d = d.map((row) => row.slice(Math.max(0, a), Math.max(0, b))); }
  return d;
}

class RRRPlugin extends FunctionPlugin {
  size(ast, state, i = 0) { return this.arraySizeForAst(ast.args[i], state); }
  // ---------- text
  concat(ast, state) { return this.runFunction(ast.args, state, this.metadata('CONCAT'), (...a) => a.map((v) => flat(v).map((x) => (isEmpty(x) ? '' : typeof x === 'boolean' ? (x ? 'TRUE' : 'FALSE') : String(x))).join('')).join('')); }
  textbefore(ast, state) { return this.runFunction(ast.args, state, this.metadata('TEXTBEFORE'), (t, d, n, mm) => { const s = mm ? t.toLowerCase() : t, dd = mm ? d.toLowerCase() : d; let idx = -1; if (n > 0) { let p = -1; for (let i = 0; i < n; i++) { p = s.indexOf(dd, p + 1); if (p < 0) return err(ErrorType.NA); } idx = p; } else { let p = s.length; for (let i = 0; i < -n; i++) { p = s.lastIndexOf(dd, p - 1); if (p < 0) return err(ErrorType.NA); } idx = p; } return t.slice(0, idx); }); }
  textafter(ast, state) { return this.runFunction(ast.args, state, this.metadata('TEXTAFTER'), (t, d, n, mm) => { const s = mm ? t.toLowerCase() : t, dd = mm ? d.toLowerCase() : d; let p; if (n > 0) { p = -1; for (let i = 0; i < n; i++) { p = s.indexOf(dd, p + 1); if (p < 0) return err(ErrorType.NA); } } else { p = s.length; for (let i = 0; i < -n; i++) { p = s.lastIndexOf(dd, p - 1); if (p < 0) return err(ErrorType.NA); } } return t.slice(p + d.length); }); }
  dollar(ast, state) { return this.runFunction(ast.args, state, this.metadata('DOLLAR'), (n, d) => (n < 0 ? '-$' : '$') + fmtNum(Math.abs(n), d, true)); }
  fixed(ast, state) { return this.runFunction(ast.args, state, this.metadata('FIXED'), (n, d, nc) => fmtNum(n, d, !nc)); }
  numbervalue(ast, state) { return this.runFunction(ast.args, state, this.metadata('NUMBERVALUE'), (t, ds, gs) => { let s = String(t).replace(/\s/g, '').split(gs).join(''); if (ds !== '.') s = s.split(ds).join('.'); const pct = (s.match(/%/g) || []).length; s = s.replace(/%/g, ''); const v = +s; return isNaN(v) || s === '' ? err() : v / Math.pow(100, pct); }); }
  encodeurl(ast, state) { return this.runFunction(ast.args, state, this.metadata('ENCODEURL'), (t) => encodeURIComponent(t)); }
  // ---------- lookup / info
  xmatch(ast, state) {
    return this.runFunction(ast.args, state, this.metadata('XMATCH'), (v, range, mode, search) => {
      const arr = flat(range); const idx = [...arr.keys()]; if (search < 0) idx.reverse();
      if (mode === 2 && typeof v === 'string') { const f = criteria('=' + v); for (const i of idx) if (f(arr[i])) return i + 1; return err(ErrorType.NA); }
      for (const i of idx) if (arr[i] === v || (typeof v === 'string' && typeof arr[i] === 'string' && arr[i].toLowerCase() === v.toLowerCase())) return i + 1;
      if (mode === -1 || mode === 1) { let best = -1; for (const i of idx) { const x = arr[i]; if (typeof x !== typeof v) continue; if (mode === -1 ? x < v && (best < 0 || x > arr[best]) : x > v && (best < 0 || x < arr[best])) best = i; } if (best >= 0) return best + 1; }
      return err(ErrorType.NA);
    });
  }
  lookup(ast, state) { return this.runFunction(ast.args, state, this.metadata('LOOKUP'), (v, look, res) => { const L = flat(look), R = res === undefined ? L : flat(res); let best = -1; for (let i = 0; i < L.length; i++) { if (typeof L[i] === typeof v && L[i] <= v) best = i; } return best < 0 ? err(ErrorType.NA) : R[best] ?? err(ErrorType.NA); }); }
  type(ast, state) { return this.runFunction(ast.args, state, this.metadata('TYPE'), (v) => (v instanceof SimpleRangeValue ? 64 : typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : typeof v === 'boolean' ? 4 : isEmpty(v) ? 1 : 16)); }
  // ---------- statistics
  averageifs(ast, state) {
    return this.runFunction(ast.args, state, this.metadata('AVERAGEIFS'), (avg, ...cr) => {
      const A = flat(avg); const tests = []; for (let i = 0; i < cr.length; i += 2) tests.push([flat(cr[i]), criteria(cr[i + 1])]);
      let s = 0, n = 0; A.forEach((x, i) => { if (typeof x === 'number' && tests.every(([R, f]) => f(R[i]))) { s += x; n++; } });
      return n ? s / n : err(ErrorType.DIV_BY_ZERO);
    });
  }
  mode(ast, state) { return this.runFunction(ast.args, state, this.metadata('MODE'), (...a) => { const c = new Map(); a.flatMap(nums).forEach((x) => c.set(x, (c.get(x) || 0) + 1)); let best, bc = 1; c.forEach((v, k) => { if (v > bc) { bc = v; best = k; } }); return best === undefined ? err(ErrorType.NA) : best; }); }
  rank(ast, state) { return this.runFunction(ast.args, state, this.metadata('RANK'), (n, ref, o) => rank(n, ref, o, false)); }
  rankavg(ast, state) { return this.runFunction(ast.args, state, this.metadata('RANK.AVG'), (n, ref, o) => rank(n, ref, o, true)); }
  percentrank(ast, state) { return this.runFunction(ast.args, state, this.metadata('PERCENTRANK'), (ref, x, sig) => { const a = nums(ref).sort((p, q) => p - q); const n = a.length; if (!n || x < a[0] || x > a[n - 1]) return err(ErrorType.NA); let i = a.findIndex((v) => v >= x); let r; if (a[i] === x) r = a.indexOf(x) / (n - 1 || 1); else { const lo = a[i - 1], hi = a[i]; r = (i - 1 + (x - lo) / (hi - lo)) / (n - 1); } const f = Math.pow(10, sig); return Math.floor(r * f) / f; }); }
  trimmean(ast, state) { return this.runFunction(ast.args, state, this.metadata('TRIMMEAN'), (ref, p) => { const a = nums(ref).sort((x, y) => x - y); if (p < 0 || p >= 1) return err(ErrorType.NUM); const k = Math.floor((a.length * p) / 2); const b = a.slice(k, a.length - k); return b.reduce((s, x) => s + x, 0) / b.length; }); }
  kurt(ast, state) { return this.runFunction(ast.args, state, this.metadata('KURT'), (...a) => { const x = a.flatMap(nums); const n = x.length; if (n < 4) return err(ErrorType.DIV_BY_ZERO); const m = x.reduce((s, v) => s + v, 0) / n; const sd = Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)); const s4 = x.reduce((s, v) => s + ((v - m) / sd) ** 4, 0); return (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3)) * s4 - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3)); }); }
  forecast(ast, state) { return this.runFunction(ast.args, state, this.metadata('FORECAST'), (x, y, xs) => { const r = linreg(...pairs(y, xs)); return r ? r.a + r.b * x : err(ErrorType.DIV_BY_ZERO); }); }
  intercept(ast, state) { return this.runFunction(ast.args, state, this.metadata('INTERCEPT'), (y, xs) => { const r = linreg(...pairs(y, xs)); return r ? r.a : err(ErrorType.DIV_BY_ZERO); }); }
  permut(ast, state) { return this.runFunction(ast.args, state, this.metadata('PERMUT'), (n, k) => { n = Math.trunc(n); k = Math.trunc(k); if (n < 0 || k < 0 || k > n) return err(ErrorType.NUM); let r = 1; for (let i = n - k + 1; i <= n; i++) r *= i; return r; }); }
  permutationa(ast, state) { return this.runFunction(ast.args, state, this.metadata('PERMUTATIONA'), (n, k) => Math.pow(Math.trunc(n), Math.trunc(k))); }
  convert(ast, state) { return this.runFunction(ast.args, state, this.metadata('CONVERT'), (v, f, t) => convert(v, f, t)); }
  // ---------- arrays
  tocol(ast, state) { return this.runFunction(ast.args, state, this.metadata('TOCOL'), (r, ign, byCol) => { const d = rows2d(r); const v = byCol ? d[0].flatMap((_, c) => d.map((row) => row[c])) : d.flat(); return out(v.map((x) => [x])); }); }
  tocolSize(ast, state) { const s = this.size(ast, state); return new ArraySize(1, s.width * s.height); }
  torow(ast, state) { return this.runFunction(ast.args, state, this.metadata('TOROW'), (r, ign, byCol) => { const d = rows2d(r); const v = byCol ? d[0].flatMap((_, c) => d.map((row) => row[c])) : d.flat(); return out([v]); }); }
  torowSize(ast, state) { const s = this.size(ast, state); return new ArraySize(s.width * s.height, 1); }
  choosecols(ast, state) { return this.runFunction(ast.args, state, this.metadata('CHOOSECOLS'), (r, ...ix) => { const d = rows2d(r); const w = d[0].length; const cols = ix.map((i) => (i < 0 ? w + i : i - 1)); if (cols.some((c) => c < 0 || c >= w)) return err(); return out(d.map((row) => cols.map((c) => row[c]))); }); }
  choosecolsSize(ast, state) { return new ArraySize(ast.args.length - 1, this.size(ast, state).height); }
  chooserows(ast, state) { return this.runFunction(ast.args, state, this.metadata('CHOOSEROWS'), (r, ...ix) => { const d = rows2d(r); const h = d.length; const rs = ix.map((i) => (i < 0 ? h + i : i - 1)); if (rs.some((x) => x < 0 || x >= h)) return err(); return out(rs.map((x) => d[x].slice())); }); }
  chooserowsSize(ast, state) { return new ArraySize(this.size(ast, state).width, ast.args.length - 1); }
  take(ast, state) { return this.runFunction(ast.args, state, this.metadata('TAKE'), (r, a, b) => out(takeDrop(rows2d(r), a, b, false))); }
  drop(ast, state) { return this.runFunction(ast.args, state, this.metadata('DROP'), (r, a, b) => out(takeDrop(rows2d(r), a, b, true))); }
  takeSize(ast, state) { return this.tdSize(ast, state, false); }
  dropSize(ast, state) { return this.tdSize(ast, state, true); }
  tdSize(ast, state, drop) { const s = this.size(ast, state); const r = lit(ast.args[1]), c = lit(ast.args[2]); if (Number.isNaN(r) || Number.isNaN(c)) return ArraySize.error(); const f = (len, k) => (k === undefined ? len : drop ? Math.max(0, len - Math.abs(k)) : Math.min(len, Math.abs(k))); const w = f(s.width, c), h = f(s.height, r); return w && h ? new ArraySize(w, h) : ArraySize.error(); }
  wraprows(ast, state) { return this.runFunction(ast.args, state, this.metadata('WRAPROWS'), (r, n, pad) => { const v = flat(r); n = Math.trunc(n); const res = []; for (let i = 0; i < v.length; i += n) { const row = v.slice(i, i + n); while (row.length < n) row.push(pad ?? err(ErrorType.NA)); res.push(row); } return out(res); }); }
  wraprowsSize(ast, state) { const s = this.size(ast, state); const n = lit(ast.args[1]); if (!(n >= 1)) return ArraySize.error(); return new ArraySize(n, Math.ceil((s.width * s.height) / n)); }
  wrapcols(ast, state) { return this.runFunction(ast.args, state, this.metadata('WRAPCOLS'), (r, n, pad) => { const v = flat(r); n = Math.trunc(n); const cols = []; for (let i = 0; i < v.length; i += n) { const c = v.slice(i, i + n); while (c.length < n) c.push(pad ?? err(ErrorType.NA)); cols.push(c); } return out(Array.from({ length: n }, (_, i) => cols.map((c) => c[i]))); }); }
  wrapcolsSize(ast, state) { const s = this.size(ast, state); const n = lit(ast.args[1]); if (!(n >= 1)) return ArraySize.error(); return new ArraySize(Math.ceil((s.width * s.height) / n), n); }
  sortby(ast, state) { return this.runFunction(ast.args, state, this.metadata('SORTBY'), (r, by, ord) => { const d = rows2d(r); const k = flat(by); const o = ord === -1 ? -1 : 1; const idx = d.map((_, i) => i); idx.sort((a, b) => { const x = k[a], y = k[b]; if (isEmpty(x)) return 1; if (isEmpty(y)) return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * o; }); return out(idx.map((i) => d[i].slice())); }); }
  sortbySize(ast, state) { const s = this.size(ast, state); return new ArraySize(s.width, s.height); }
  randarray(ast, state) { return this.runFunction(ast.args, state, this.metadata('RANDARRAY'), (r, c, mn, mx, int) => { const res = []; for (let i = 0; i < r; i++) { const row = []; for (let j = 0; j < c; j++) { const v = mn + Math.random() * (mx - mn); row.push(int ? Math.floor(mn + Math.random() * (mx - mn + 1)) : v); } res.push(row); } return out(res); }); }
  randarraySize(ast) { const r = ast.args.length ? lit(ast.args[0]) ?? 1 : 1, c = ast.args.length > 1 ? lit(ast.args[1]) ?? 1 : 1; return r >= 1 && c >= 1 && r * c < 1e5 ? new ArraySize(c, r) : ArraySize.error(); }
  expand(ast, state) { return this.runFunction(ast.args, state, this.metadata('EXPAND'), (r, nr, nc, pad) => { const d = rows2d(r); nr = nr ?? d.length; nc = nc ?? d[0].length; return out(Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (d[i] && j < d[i].length ? d[i][j] : pad ?? err(ErrorType.NA))))); }); }
  expandSize(ast, state) { const s = this.size(ast, state); const r = lit(ast.args[1]), c = lit(ast.args[2]); if (Number.isNaN(r) || Number.isNaN(c)) return ArraySize.error(); return new ArraySize(c ?? s.width, r ?? s.height); }
  frequency(ast, state) { return this.runFunction(ast.args, state, this.metadata('FREQUENCY'), (data, bins) => { const b = nums(bins).sort((x, y) => x - y); const res = new Array(b.length + 1).fill(0); nums(data).forEach((x) => { let i = b.findIndex((v) => x <= v); if (i < 0) i = b.length; res[i]++; }); return out(res.map((x) => [x])); }); }
  frequencySize(ast, state) { const s = this.size(ast, state, 1); return new ArraySize(1, s.width * s.height + 1); }
  trend(ast, state) { return this.runFunction(ast.args, state, this.metadata('TREND'), (y, xs, nx) => { const r = linreg(...pairs(y, xs ?? y)); if (!r) return err(ErrorType.DIV_BY_ZERO); const d = rows2d(nx ?? xs); return out(d.map((row) => row.map((x) => (typeof x === 'number' ? r.a + r.b * x : err())))); }); }
  trendSize(ast, state) { const s = this.size(ast, state, ast.args.length >= 3 ? 2 : 1); return new ArraySize(s.width, s.height); }
  growth(ast, state) { return this.runFunction(ast.args, state, this.metadata('GROWTH'), (y, xs, nx) => { const [ys, xv] = pairs(y, xs); const r = linreg(ys.map(Math.log), xv); if (!r) return err(ErrorType.DIV_BY_ZERO); const d = rows2d(nx ?? xs); return out(d.map((row) => row.map((x) => (typeof x === 'number' ? Math.exp(r.a + r.b * x) : err())))); }); }
  growthSize(ast, state) { return this.trendSize(ast, state); }
}
const R = { argumentType: T.RANGE }, A = { argumentType: T.ANY }, N = { argumentType: T.NUMBER }, S = { argumentType: T.STRING };
const opt = (t, d) => ({ ...t, defaultValue: d }), optU = (t) => ({ ...t, optionalArg: true });
RRRPlugin.implementedFunctions = {
  CONCAT: { method: 'concat', parameters: [A], repeatLastArgs: 1, expandRanges: false },
  TEXTBEFORE: { method: 'textbefore', parameters: [S, S, opt(N, 1), opt({ argumentType: T.BOOLEAN }, false)] },
  TEXTAFTER: { method: 'textafter', parameters: [S, S, opt(N, 1), opt({ argumentType: T.BOOLEAN }, false)] },
  DOLLAR: { method: 'dollar', parameters: [N, opt(N, 2)] },
  FIXED: { method: 'fixed', parameters: [N, opt(N, 2), opt({ argumentType: T.BOOLEAN }, false)] },
  NUMBERVALUE: { method: 'numbervalue', parameters: [S, opt(S, '.'), opt(S, ',')] },
  ENCODEURL: { method: 'encodeurl', parameters: [S] },
  XMATCH: { method: 'xmatch', parameters: [{ argumentType: T.NOERROR }, R, opt(N, 0), opt(N, 1)] },
  LOOKUP: { method: 'lookup', parameters: [{ argumentType: T.NOERROR }, R, optU(R)] },
  TYPE: { method: 'type', parameters: [A] },
  AVERAGEIFS: { method: 'averageifs', parameters: [R, R, { argumentType: T.NOERROR }], repeatLastArgs: 2 },
  MODE: { method: 'mode', parameters: [A], repeatLastArgs: 1 },
  'MODE.SNGL': { method: 'mode', parameters: [A], repeatLastArgs: 1 },
  RANK: { method: 'rank', parameters: [N, R, opt(N, 0)] },
  'RANK.EQ': { method: 'rank', parameters: [N, R, opt(N, 0)] },
  'RANK.AVG': { method: 'rankavg', parameters: [N, R, opt(N, 0)] },
  PERCENTRANK: { method: 'percentrank', parameters: [R, N, opt(N, 3)] },
  'PERCENTRANK.INC': { method: 'percentrank', parameters: [R, N, opt(N, 3)] },
  TRIMMEAN: { method: 'trimmean', parameters: [R, N] },
  KURT: { method: 'kurt', parameters: [A], repeatLastArgs: 1 },
  FORECAST: { method: 'forecast', parameters: [N, R, R] },
  'FORECAST.LINEAR': { method: 'forecast', parameters: [N, R, R] },
  INTERCEPT: { method: 'intercept', parameters: [R, R] },
  PERMUT: { method: 'permut', parameters: [N, N] },
  PERMUTATIONA: { method: 'permutationa', parameters: [N, N] },
  CONVERT: { method: 'convert', parameters: [N, S, S] },
  TOCOL: { method: 'tocol', sizeOfResultArrayMethod: 'tocolSize', parameters: [R, opt(N, 0), opt({ argumentType: T.BOOLEAN }, false)] },
  TOROW: { method: 'torow', sizeOfResultArrayMethod: 'torowSize', parameters: [R, opt(N, 0), opt({ argumentType: T.BOOLEAN }, false)] },
  CHOOSECOLS: { method: 'choosecols', sizeOfResultArrayMethod: 'choosecolsSize', parameters: [R, N], repeatLastArgs: 1 },
  CHOOSEROWS: { method: 'chooserows', sizeOfResultArrayMethod: 'chooserowsSize', parameters: [R, N], repeatLastArgs: 1 },
  TAKE: { method: 'take', sizeOfResultArrayMethod: 'takeSize', parameters: [R, optU(N), optU(N)] },
  DROP: { method: 'drop', sizeOfResultArrayMethod: 'dropSize', parameters: [R, optU(N), optU(N)] },
  WRAPROWS: { method: 'wraprows', sizeOfResultArrayMethod: 'wraprowsSize', parameters: [R, N, optU(A)] },
  WRAPCOLS: { method: 'wrapcols', sizeOfResultArrayMethod: 'wrapcolsSize', parameters: [R, N, optU(A)] },
  SORTBY: { method: 'sortby', sizeOfResultArrayMethod: 'sortbySize', parameters: [R, R, opt(N, 1)] },
  RANDARRAY: { method: 'randarray', sizeOfResultArrayMethod: 'randarraySize', isVolatile: true, parameters: [opt(N, 1), opt(N, 1), opt(N, 0), opt(N, 1), opt({ argumentType: T.BOOLEAN }, false)] },
  EXPAND: { method: 'expand', sizeOfResultArrayMethod: 'expandSize', parameters: [R, optU(N), optU(N), optU(A)] },
  FREQUENCY: { method: 'frequency', sizeOfResultArrayMethod: 'frequencySize', parameters: [R, R] },
  TREND: { method: 'trend', sizeOfResultArrayMethod: 'trendSize', parameters: [R, optU(R), optU(R)] },
  GROWTH: { method: 'growth', sizeOfResultArrayMethod: 'growthSize', parameters: [R, optU(R), optU(R)] },
};
let registered = false;
export function registerRRRFunctions() {
  if (registered) return; registered = true;
  const tr = {}; for (const k of Object.keys(RRRPlugin.implementedFunctions)) tr[k] = k;
  HyperFormula.registerFunctionPlugin(RRRPlugin, { enGB: tr, enUS: tr });
}
export const CUSTOM_FUNCTIONS = Object.keys(RRRPlugin.implementedFunctions);
