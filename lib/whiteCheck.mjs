/**
 * "Is my dress too white?" color check. Pure functions, shared by the page (in the browser)
 * and scripts/test-white-check.mjs (in prebuild), so what is tested is what visitors use.
 *
 * Input is a list of sRGB pixels [r, g, b] (0-255) from the spot the visitor tapped, plus an
 * optional pixel average of something truly white in the same photo, which removes the color
 * cast and dimness of the room. Colors are compared in CIELAB (D65): L is lightness 0-100, C is
 * how colorful it is. The cut-offs below are this site's own, set on the labelled photos in
 * scripts/white-check-samples.json; they are not an industry standard.
 *
 * Errors must fall on the careful side: a white or beige dress must never come back as "a color",
 * with or without a white reference.
 */

/** @typedef {"white" | "pale" | "color" | "unsure"} Verdict */
/** @typedef {{ verdict: Verdict, nearWhiteShare: number, L: number, C: number }} WhiteCheckResult */

/** @param {number} v */
const toLinear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
/** @param {number} t */
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** @param {number[]} a */
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

/**
 * @param {number[]} rgb
 * @param {number[]} [gain] per-channel multiplier in linear light
 * @returns {[number, number, number]} L, a, b
 */
export function toLab(rgb, gain = [1, 1, 1]) {
  const [r, g, b] = rgb.map((v, i) => Math.min(1, toLinear(v) * gain[i]));
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/**
 * Turns a tapped "this is white" spot into a correction, or null when the spot cannot be white
 * (too dark or too colorful), so a wrong tap is refused instead of bending the result.
 * @param {number[]} rgb
 * @returns {number[] | null}
 */
export function whiteGain(rgb) {
  const [L, a, b] = toLab(rgb);
  if (L < 45 || Math.hypot(a, b) > 25) return null;
  return rgb.map((v) => 0.9 / toLinear(v));
}

/**
 * @param {number[][]} pixels
 * @param {number[] | null} [gain] from whiteGain()
 * @returns {WhiteCheckResult}
 */
export function checkWhite(pixels, gain = null) {
  const labs = pixels.map((p) => toLab(p, gain ?? undefined));
  const near = labs.filter(([L, a, b]) => {
    const C = Math.hypot(a, b);
    return (L >= 80 && C <= 12) || (L >= 84 && C <= 20 && b > 0);
  }).length;
  const share = near / Math.max(1, labs.length);
  const L = median(labs.map((l) => l[0]));
  const a = median(labs.map((l) => l[1]));
  const b = median(labs.map((l) => l[2]));
  const C = Math.hypot(a, b);

  /** @type {Verdict} */
  let verdict = "color";
  if (share >= 0.5 || (L >= 78 && C <= 16 && b >= 4)) verdict = "white";
  else if (share >= 0.25 || (L >= 80 && C <= 36) || (L >= 70 && b >= 12 && a < 6 && C <= 28)) verdict = "pale";
  // Corrected beige and champagne: warm, soft and barely red (dusty rose is redder, a 16 and up).
  else if (gain && L >= 60 && b >= 10 && a <= 12 && C <= 28) verdict = "pale";
  // Lamps, street light and open shade tint white cloth: up to about 20 of color strength in any
  // direction (23 when light), up to 28 on the yellow-orange side. Without a white reference those pixels are
  // ambiguous, so ask for one instead of calling a possibly white dress a color.
  else if (!gain && L >= 25 && (C <= 20 || (L >= 65 && C <= 23) || (a >= 0 && b > 0 && C <= 28))) verdict = "unsure";
  // Tan, beige and dim champagne: warm, not red, up to 35. A guest must not be told these are safe.
  else if (!gain && L >= 10 && a >= -2 && a <= 18 && b >= 10 && b >= a && C <= 35) verdict = "unsure";
  // A reference in brighter or whiter light than the dress leaves a white dress looking dim or pink,
  // with the same numbers as a real soft pink. Nothing in the picture separates them, so say so.
  else if (gain && ((L >= 40 && a >= 0 && b > 0 && C <= 36) || (L >= 50 && C <= 22))) verdict = "unsure";
  return { verdict, nearWhiteShare: share, L, C };
}
