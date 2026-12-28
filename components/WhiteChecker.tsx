"use client";

import { useRef, useState } from "react";
import { checkWhite, whiteGain, type Verdict, type WhiteCheckResult } from "@/lib/whiteCheck.mjs";

/**
 * "Is my dress too white?" photo check. The photo is drawn to a canvas in the visitor's own
 * browser and is never uploaded, stored or sent in an analytics event (Rule 76f). Clarity is
 * told to mask the whole area.
 */

const COPY: Record<Verdict, { title: string; text: string; tone: string }> = {
  white: {
    title: "Reads as white: choose something else",
    text: "Most of this spot is white, ivory or cream. In group photos it will look like a bridal color, so skip it unless the couple asked guests to wear white.",
    tone: "border-blush-600 bg-blush-50",
  },
  pale: {
    title: "Borderline: it can photograph as white",
    text: "There is color here, but it is pale, or it sits on a white background. Try the same spot in a photo taken with the flash on, and add a colored jacket or wrap if you keep it.",
    tone: "border-champagne-600 bg-cream-100",
  },
  color: {
    title: "Reads as a color, not white",
    text: "The color here is stronger than lamp light or shade usually gives white cloth. If the photo looks orange, green or purple, or you would call the dress cream, beige or champagne, use step 3 before you trust this. Then make sure it isn't the bridesmaids' color.",
    tone: "border-ink-800 bg-white",
  },
  unsure: {
    title: "Can't tell yet: the light may be hiding white",
    text: "White cloth in warm light or shade can look like a soft color in a photo. Use step 3: tap something truly white right beside the dress. If there is nothing white in the picture, hold a sheet of paper against the dress and take it again.",
    tone: "border-ink-400 bg-white",
  },
};

/** Shown instead of COPY.unsure once a white reference is set. */
const STILL_UNSURE = {
  title: "Still can't tell: treat beige, tan or champagne as off limits",
  text: "If you would call the dress beige, tan, champagne or cream, choose another one. If it is clearly deeper than pale pink, or a soft color such as sage, it is probably fine. To be sure, hold a sheet of paper against the dress in daylight, take the photo again and tap the paper.",
  tone: COPY.unsure.tone,
};

const MAX = 900;

function track(event: string, params: Record<string, string>) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.("event", event, params);
}

export default function WhiteChecker() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clean = useRef<ImageData | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"dress" | "white">("dress");
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [gain, setGain] = useState<number[] | null>(null);
  const [result, setResult] = useState<WhiteCheckResult | null>(null);

  async function load(file: File | undefined) {
    if (!file) return;
    setError("");
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = canvas.current!;
      const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = Math.round(img.naturalWidth * s);
      c.height = Math.round(img.naturalHeight * s);
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      // A transparent product cut-out must not be read as black.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      clean.current = ctx.getImageData(0, 0, c.width, c.height);
      setReady(true);
      setMode("dress");
      setSpot(null);
      setGain(null);
      setResult(null);
      track("tool_use", { tool: "white_check" });
    } catch {
      setError("This browser can't open that file. Try a JPG or PNG, or take a screenshot of the photo and use that.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** Pixels in a small square around the spot, thinned to at most ~900. */
  function sample(x: number, y: number, size: number): number[][] {
    const d = clean.current!;
    const r = Math.max(6, Math.round(Math.min(d.width, d.height) * size));
    const step = Math.max(1, Math.floor(r / 15));
    const out: number[][] = [];
    for (let j = Math.max(0, y - r); j < Math.min(d.height, y + r); j += step)
      for (let i = Math.max(0, x - r); i < Math.min(d.width, x + r); i += step) {
        const k = (j * d.width + i) * 4;
        out.push([d.data[k], d.data[k + 1], d.data[k + 2]]);
      }
    return out;
  }

  function mark(x: number, y: number, size: number) {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.putImageData(clean.current!, 0, 0);
    const r = Math.max(6, Math.round(Math.min(c.width, c.height) * size));
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1A1815";
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
  }

  function check(p: { x: number; y: number }, g: number[] | null) {
    const res = checkWhite(sample(p.x, p.y, 0.07), g);
    mark(p.x, p.y, 0.07);
    setSpot(p);
    setResult(res);
    track("tool_complete", { tool: "white_check", result: res.verdict });
  }

  function use(x: number, y: number) {
    if (!clean.current) return;
    setError("");
    if (mode === "dress") return check({ x, y }, gain);
    const px = sample(x, y, 0.02);
    const avg = [0, 1, 2].map((i) => px.reduce((t, p) => t + p[i], 0) / px.length);
    const g = whiteGain(avg);
    if (!g) return setError("That spot is too dark or too colorful to be white. Tap paper, a white wall, a plate or a white door.");
    setGain(g);
    setMode("dress");
    if (spot) check(spot, g);
  }

  function onKey(e: React.KeyboardEvent) {
    const c = canvas.current;
    const move: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!c || !ready || !(move[e.key] || e.key === "Enter")) return;
    e.preventDefault();
    const at = spot ?? { x: Math.round(c.width / 2), y: Math.round(c.height / 2) };
    const [dx, dy] = move[e.key] ?? [0, 0];
    const d = Math.round(Math.min(c.width, c.height) * 0.05);
    use(Math.min(c.width - 1, Math.max(0, at.x + dx * d)), Math.min(c.height - 1, Math.max(0, at.y + dy * d)));
  }

  const v = !result ? null : gain && result.verdict === "unsure" ? STILL_UNSURE : COPY[result.verdict];
  return (
    <div className="not-prose border border-ink-200 bg-white" data-clarity-mask="true">
      <div className="p-5 sm:p-7">
        <p className="eyebrow">Free photo check</p>
        <h2 className="display-serif text-xl sm:text-2xl text-ink-900 mt-1">Is this dress too white?</h2>
        <p className="mt-3 text-sm text-ink-700 leading-relaxed">
          <strong className="font-medium">1.</strong> Choose a photo of the dress.{" "}
          <strong className="font-medium">2.</strong> Tap the fabric. Your photo stays on your device: it is never uploaded.
        </p>
        <label className="mt-4 inline-flex cursor-pointer items-center bg-ink-900 px-5 py-3 text-sm text-ivory hover:bg-blush-600 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blush-600">
          {ready ? "Choose another photo" : "Choose a photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              void load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        <canvas
          ref={canvas}
          hidden={!ready}
          tabIndex={0}
          role="img"
          aria-label="Your photo. Tap the dress, or move the check square with the arrow keys."
          className="mt-5 block max-h-[70vh] max-w-full cursor-crosshair"
          onKeyDown={onKey}
          onClick={(e) => {
            const c = e.currentTarget;
            const r = c.getBoundingClientRect();
            use(Math.floor(((e.clientX - r.left) / r.width) * c.width), Math.floor(((e.clientY - r.top) / r.height) * c.height));
          }}
        />

        <div aria-live="polite">
          {error && <p className="mt-4 text-sm text-blush-700">{error}</p>}
          {ready && !result && !error && <p className="mt-4 text-sm text-ink-800">Now tap the main fabric of the dress.</p>}
          {v && result && (
            <div className={`mt-5 border-l-4 px-5 py-4 ${v.tone}`}>
              <p className="display-serif text-lg sm:text-xl text-ink-900">{v.title}</p>
              <p className="mt-2 text-sm text-ink-800 leading-relaxed">{v.text}</p>
              <p className="mt-3 text-xs text-ink-600">
                White or near-white in this spot: {Math.round(result.nearWhiteShare * 100)}%. Lightness {Math.round(result.L)} of 100
                {gain ? ", corrected with your white reference." : "."}
              </p>
            </div>
          )}
        </div>

        {result && (
          <p className="mt-4 text-sm text-ink-700">
            <strong className="font-medium">3.</strong> Yellow or dim light?{" "}
            <button
              type="button"
              aria-pressed={mode === "white"}
              onClick={() => setMode(mode === "white" ? "dress" : "white")}
              className="text-blush-700 underline underline-offset-2"
            >
              {mode === "white" ? "Tap something white right beside the dress now (cancel)" : "Tap something truly white to correct it"}
            </button>
          </p>
        )}
      </div>
      <p className="border-t border-ink-100 px-5 py-4 sm:px-7 text-xs text-ink-600 leading-relaxed">
        A color check, not a ruling: the couple&apos;s wishes come first, and lace or a bridal cut can read as a wedding dress in any pale shade.
      </p>
    </div>
  );
}
