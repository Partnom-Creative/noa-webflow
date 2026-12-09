// Compare two dumps from style-dump.js. Returns the rows/properties that differ.
// Usage in the browser: styleDiff(JSON.parse(localStorage.a), JSON.parse(localStorage.b), ignore)
window.styleDiff = (a, b, ignore = {}) => {
  const out = { countA: a.n, countB: b.n, diffs: [] };
  const n = Math.max(a.rows.length, b.rows.length);
  for (let i = 0; i < n; i++) {
    const ra = a.rows[i], rb = b.rows[i];
    if (!ra || !rb) { out.diffs.push({ i, missing: !ra ? 'a' : 'b', t: (ra || rb).t }); continue; }
    for (const k of Object.keys(ra)) {
      if ((ignore[i] || []).includes(k) || (ignore['*'] || []).includes(k)) continue;
      if (ra[k] !== rb[k]) out.diffs.push({ i, t: ra.t, k, a: ra[k], b: rb[k] });
    }
  }
  return out;
};
