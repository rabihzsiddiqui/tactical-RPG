/* a line drawn through a few set moments, for moves that are posed by hand.
   keys are [time, value] in order of time. It runs smoothly through all of
   them and never past one: it only turns round where a key says so, so a foot
   that is put down on the floor stays on it. going: how fast it changes already as it begins */
export function track(keys, going = 0) {
  const n = keys.length, T = keys.map((k) => k[0]), Y = keys.map((k) => k[1]);
  const slope = (i) => (Y[i + 1] - Y[i]) / (T[i + 1] - T[i]);
  const M = Y.map((_, i) => {
    if (i === 0 || i === n - 1) return i ? 0 : going;
    const a = slope(i - 1), b = slope(i), g = T[i] - T[i - 1], h = T[i + 1] - T[i];
    return a * b <= 0 ? 0 : 3 * (g + h) / ((2 * h + g) / a + (h + 2 * g) / b);
  });
  return (t) => {
    if (t <= T[0]) return Y[0];
    if (t >= T[n - 1]) return Y[n - 1];
    let i = 0;
    while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], k = (t - T[i]) / h, k2 = k * k, k3 = k2 * k;
    return Y[i] * (2 * k3 - 3 * k2 + 1) + M[i] * h * (k3 - 2 * k2 + k) + Y[i + 1] * (3 * k2 - 2 * k3) + M[i + 1] * h * (k3 - k2);
  };
}

/* the same for a whole pose at a time. The values are lists or sets of
   numbers, however deep, all of one shape */
export function tracks(keys) {
  const [[, first]] = keys;
  if (typeof first === "number") return track(keys);
  const parts = Object.keys(first).map((k) => [k, tracks(keys.map(([t, pose]) => [t, pose[k]]))]);
  return (t) => { const pose = Array.isArray(first) ? [] : {}; for (const [k, at] of parts) pose[k] = at(t); return pose; };
}
