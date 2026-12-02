// Cue Wrapped as a 1080×1920 image for an Instagram (or any) story. Instagram has no web API for posting stories,
// so the image goes through the system share sheet (Instagram → Story) where the browser can share files, and is
// downloaded otherwise. Drawn on a canvas: no extra dependency, and nothing leaves the device.

export type StoryData = {
  emoji: string;
  title: string;
  line: string;
  tiles: (readonly [label: string, value: string])[];
  genres: string[];
  /** TMDB poster URL of the most binged show; skipped if it can't be loaded. */
  poster?: string;
};

const W = 1080;
const H = 1920;
// Instagram covers about the top and bottom 250px with its own UI: keep everything that matters between them.
const TOP = 250;
const BOTTOM = H - 250;
const DISPLAY = '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif';
const SANS = '"Inter Variable", system-ui, sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // without CORS the image is skipped rather than tainting the canvas
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderStory(d: StoryData): Promise<Blob> {
  await Promise.all([document.fonts.load(`700 120px ${DISPLAY}`), document.fonts.load(`500 40px ${SANS}`)]).catch(() => {});
  const poster = d.poster ? await loadImage(d.poster) : null;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // The summary slide's background: violet light from the top left, amber from the bottom, on deep purple.
  ctx.fillStyle = "#120d24";
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, color] of [
    [200, 180, 1200, "rgba(109, 61, 245, 0.95)"],
    [900, 1900, 1100, "rgba(242, 184, 75, 0.85)"],
  ] as const) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(18, 13, 36, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  const left = 96;
  const width = W - left * 2;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `600 34px ${SANS}`;
  ctx.letterSpacing = "6px";
  ctx.fillText("MY CUE WRAPPED", left, TOP + 40);
  ctx.letterSpacing = "0px";

  // Emoji, with the most binged poster tilted beside it when there is one.
  let y = TOP + 200;
  ctx.font = `130px ${SANS}`;
  ctx.fillText(d.emoji, left - 6, y);
  if (poster) {
    const pw = 230;
    const ph = pw * 1.5;
    ctx.save();
    ctx.translate(W - left - pw / 2, TOP + 80 + ph / 2);
    ctx.rotate((6 * Math.PI) / 180);
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 20;
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 24);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.clip();
    ctx.drawImage(poster, -pw / 2, -ph / 2, pw, ph);
    ctx.restore();
  }

  // Personality title, as large as fits on at most three lines.
  y += 40;
  let size = 140;
  let lines: string[];
  do {
    ctx.font = `700 ${size}px ${DISPLAY}`;
    lines = wrap(ctx, d.title, poster ? width - 40 : width);
    size -= 10;
  } while (lines.length > 3 && size > 70);
  ctx.fillStyle = "#ffffff";
  ctx.letterSpacing = "-4px";
  for (const l of lines) {
    y += size + 10;
    ctx.fillText(l, left, y);
  }
  ctx.letterSpacing = "0px";

  y += 40;
  ctx.font = `500 44px ${SANS}`;
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (const l of wrap(ctx, d.line, width)) {
    y += 60;
    ctx.fillText(l, left, y);
  }

  // 2×2 stat tiles on dark glass, so the white numbers stay readable over the amber light.
  y += 70;
  const gap = 24;
  const tw = (width - gap) / 2;
  const th = 172;
  d.tiles.slice(0, 4).forEach(([label, value], i) => {
    const x = left + (i % 2) * (tw + gap);
    const ty = y + Math.floor(i / 2) * (th + gap);
    roundRect(ctx, x, ty, tw, th, 36);
    ctx.fillStyle = "rgba(10, 8, 20, 0.55)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 214, 130, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `600 28px ${SANS}`;
    ctx.letterSpacing = "3px";
    ctx.fillText(label.toUpperCase(), x + 36, ty + 60);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#ffffff";
    let vs = 76;
    do {
      ctx.font = `700 ${vs}px ${DISPLAY}`;
      vs -= 4;
    } while (ctx.measureText(value).width > tw - 72 && vs > 36);
    ctx.fillText(value, x + 36, ty + 138);
  });
  y += th * 2 + gap;

  // The top genre is already a tile: list the runners-up.
  if (d.genres.length > 1) {
    y += 80;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `600 30px ${SANS}`;
    ctx.letterSpacing = "4px";
    ctx.fillText("ALSO INTO", left, y);
    ctx.letterSpacing = "0px";
    y += 64;
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 52px ${DISPLAY}`;
    ctx.fillText(d.genres.slice(1, 3).join("  ·  "), left, y, width);
  }

  // Footer: inside the safe area, and never on top of the content above it.
  const foot = Math.min(H - 60, Math.max(BOTTOM - 20, y + 130));
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 64px ${DISPLAY}`;
  ctx.fillText("cue", left, foot);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `500 32px ${SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(location.host, W - left, foot - 10);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No image"))), "image/png"));
}

/** Opens the share sheet with the image (pick Instagram → Story), or downloads it where files can't be shared. */
export async function shareStory(blob: Blob): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], "cue-wrapped.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "My Cue Wrapped" });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled";
      // Some browsers refuse at share time even after canShare: fall back to a download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: "cue-wrapped.png" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}
