// Cue Wrapped as a 1080×1920 image for an Instagram (or any) story. Instagram has no web API for posting stories,
// so the image goes through the system share sheet (Instagram → Story) where the browser can share files, and is
// downloaded otherwise. Drawn on a canvas: no extra dependency, and nothing leaves the device.

export type StoryData = {
  emoji: string;
  title: string;
  /** TMDB poster URLs of the favourites, best first: up to three. Any that can't be loaded are skipped. */
  posters: string[];
  numbers: [label: string, value: string][];
  shows: string[];
  genres: string[];
  director?: string;
};

const W = 1080;
const H = 1920;
// Instagram covers about the top and bottom 250px with its own UI: keep everything that matters between them.
const TOP = 250;
const INK = "#160a2e";
const DISPLAY = '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif';
const SANS = '"Inter Variable", system-ui, sans-serif';

/** Sets the largest font size from `size` down to `min` at which the text fits. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, min: number, weight = 700) {
  do ctx.font = `${weight} ${size}px ${DISPLAY}`;
  while (ctx.measureText(text).width > maxWidth && (size -= 4) >= min);
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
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
  const posters = (await Promise.all(d.posters.map(loadImage))).filter((p) => p !== null);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const left = 96;
  const right = W - left;
  const mid = W / 2;

  // The dark panel ends with its content, so a short list leaves no hole above the footer.
  const lists = 1306;
  const rowHeight = 50;
  const shows = d.shows.slice(0, 5);
  const genres = d.genres.slice(0, d.director ? 2 : 5);
  const foot = lists + rowHeight * Math.max(shows.length, d.director ? 5 : genres.length) + 96;

  // Wrapped's concentric shapes in full colour, twisting inwards: behind the posters, and along the bottom edge that
  // Instagram covers. The middle is solid, for the text.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const tones = ["#5b2be0", "#ff8f6b", "#c9a3ff", "#f2b84b", "#5b2be0", "#ff8ac2", "#f2b84b", "#5b2be0"];
  for (const { top, bottom, centre } of [{ top: 0, bottom: 890, centre: 570 }, { top: foot + 64, bottom: H, centre: H + 420 }]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, W, bottom - top);
    ctx.clip();
    ctx.fillStyle = tones[0]; // the corners the outermost shape doesn't reach
    ctx.fillRect(0, top, W, bottom - top);
    tones.forEach((tone, i) => {
      const s = 1700 - i * 175;
      ctx.save();
      ctx.translate(mid, centre);
      ctx.rotate(((12 + i * 11) * Math.PI) / 180);
      roundRect(ctx, -s / 2, -s / 2, s, s, s * 0.24);
      ctx.fillStyle = tone;
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.font = `600 32px ${SANS}`;
  ctx.letterSpacing = "5px";
  const badge = "MY CUE WRAPPED";
  const bw = ctx.measureText(badge).width + 64;
  roundRect(ctx, mid - bw / 2, TOP, bw, 68, 34);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(badge, mid + 2, TOP + 45);
  ctx.letterSpacing = "0px";

  // The favourite in front, the runners-up fanned out behind it. With no posters, the emoji takes the stage.
  const fan = [
    { x: 0, y: 0, w: 310, tilt: -3 },
    { x: -230, y: 26, w: 250, tilt: -14 },
    { x: 230, y: 26, w: 250, tilt: 12 },
  ];
  posters.map((p, i) => [p, fan[i]] as const).reverse().forEach(([p, f]) => {
    const h = f.w * 1.5;
    ctx.save();
    ctx.translate(mid + f.x, 598 + f.y);
    ctx.rotate((f.tilt * Math.PI) / 180);
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 20;
    roundRect(ctx, -f.w / 2, -h / 2, f.w, h, 28);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.clip();
    ctx.drawImage(p, -f.w / 2, -h / 2, f.w, h);
    ctx.restore();
  });
  if (!posters.length) {
    ctx.font = `360px ${SANS}`;
    ctx.fillText(d.emoji, mid, 720);
  }

  // Personality, on one line as wide as it goes.
  const title = posters.length ? `${d.emoji} ${d.title}` : d.title;
  ctx.letterSpacing = "-3px";
  fitFont(ctx, title, right - left, 128, 60);
  ctx.fillText(title, mid, 1040);
  ctx.letterSpacing = "0px";

  // Three numbers across.
  const third = (right - left) / 3;
  d.numbers.forEach(([label, value], i) => {
    const x = left + third * (i + 0.5);
    ctx.fillStyle = "#f2b84b";
    fitFont(ctx, value, third - 24, 84, 40);
    ctx.fillText(value, x, 1170);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `500 30px ${SANS}`;
    ctx.fillText(label, x, 1216);
  });

  // Two lists side by side: the shows, then the genres with the director under them.
  ctx.textAlign = "left";
  const column = (label: string, rows: string[], x: number, y: number, width: number, numbered = true) => {
    if (!rows.length) return;
    ctx.fillStyle = "#c9a3ff";
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText(label, x, y);
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 38px ${DISPLAY}`;
    rows.forEach((row, i) => ctx.fillText(ellipsize(ctx, numbered ? `${i + 1}  ${row}` : row, width), x, y + rowHeight * (i + 1)));
  };
  const col2 = 640;
  column("Top shows", shows, left, lists, col2 - left - 40);
  column("Top genres", genres, col2, lists, right - col2);
  if (d.director) column("Top director", [d.director], col2, lists + rowHeight * 4, right - col2, false);

  // Footer. With full lists it still ends inside the safe area.
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 56px ${DISPLAY}`;
  ctx.fillText("cue", left, foot);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `500 32px ${SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(location.host, right, foot);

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
