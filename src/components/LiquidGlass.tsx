import { useEffect, useRef } from "react";

/*
 * Liquid glass for buttons over the show page artwork. A page can't read its own HTML as pixels, but it can read
 * the artwork image, so this draws that image (dimmed as the wide header dims it, on every screen) bent through a
 * rounded glass lip. The image must be an <img data-glass-scene crossOrigin="anonymous"> in the same
 * <section>. Without WebGL2 or the image, nothing is drawn and the button's frosted class shows instead.
 */

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform vec4 u_btn;   // viewport x, y of the button; its layout width, height (CSS px)
uniform float u_scale; // displayed / layout size, for the press transform
uniform vec4 u_img;   // viewport rect of the artwork <img>
uniform vec2 u_nat;   // the image's natural size
uniform float u_posY; // object-position y: 0 top, 0.5 centre
uniform float u_dpr;
uniform vec4 u_tint;  // the button's own background colour
uniform vec2 u_ptr;   // pointer, button px
uniform float u_hover;
out vec4 o;
const vec3 BG = vec3(12., 12., 16.) / 255.;

float sdPill(vec2 p) {
  vec2 h = u_btn.zw * .5;
  float r = min(h.x, h.y);
  vec2 q = abs(p - h) - h + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

// The page behind the glass at a viewport point: the artwork as object-fit: cover, under the page's own gradients.
vec3 scene(vec2 q) {
  vec2 rel = q - u_img.xy;
  float s = max(u_img.z / u_nat.x, u_img.w / u_nat.y);
  vec2 d = u_nat * s;
  vec2 off = vec2((u_img.z - d.x) * .5, (u_img.w - d.y) * u_posY);
  vec3 c = texture(u_tex, clamp((rel - off) / d, 0., 1.)).rgb;
  float y = rel.y / u_img.w;
  // The wide header's look on every screen: image at 45% over the page, then bg-gradient-to-t from-bg via-bg/80
  // to-bg/30. Phones show their artwork undimmed, but the glass stays the same dark glass as on desktop.
  c = mix(BG, c, .45);
  float a = y < .5 ? mix(.3, .8, y / .5) : mix(.8, 1., (y - .5) / .5);
  return mix(c, BG, clamp(a, 0., 1.));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_btn.w * u_dpr - gl_FragCoord.y) / u_dpr;
  float d = sdPill(p);
  float cov = clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.);
  if (cov <= 0.) { o = vec4(0.); return; }

  vec2 e = vec2(.5, 0.);
  vec2 g = normalize(vec2(sdPill(p + e.xy) - sdPill(p - e.xy), sdPill(p + e.yx) - sdPill(p - e.yx)) + 1e-6);
  // Curvature only in the shoulder, so the face stays flat and the artwork readable through it.
  float t = clamp(-d / min(u_btn.w * .5, 14.), 0., 1.);
  vec2 dp = p - u_ptr;
  float bump = u_hover * exp(-dot(dp, dp) / 900.); // hover swells the glass under the pointer
  vec3 n = normalize(vec3(g * pow(1. - t, 2.) * 2.2 + dp / 30. * bump * .35, 1.));

  vec3 ray = refract(vec3(0., 0., -1.), n, 1. / 1.46);
  vec2 offsetPx = (4. + 8. * bump) * ray.xy / max(-ray.z, .15);
  vec2 world = u_btn.xy + p * u_scale;
  vec3 col = mix(scene(world + offsetPx), u_tint.rgb, u_tint.a);

  // Reflection: the surroundings farther out along the rim normal, blended in (not added, which rings bright on bare artwork).
  float fres = pow(max(1. - n.z, 0.), 1.2) * (.5 + .3 * bump);
  col = mix(col, scene(world + g * (18. + 12. * bump)), min(fres, .35));
  // Lit lip, brightest along the top edge, in the button's own hue.
  vec3 rim = mix(vec3(1.), u_tint.rgb * 3., .45);
  float lip = smoothstep(1.6, 0., -d) * (.22 + .4 * max(-g.y, 0.));
  col = mix(col, rim, lip);
  o = vec4(min(col, 1.) * cov, cov);
}`;

// Any CSS colour (rgb(), oklab(), color-mix()) to 0–1 sRGB + alpha, via a 1×1 canvas. Cached: hover flips between two.
const colors = new Map<string, number[]>();
let probe: CanvasRenderingContext2D | null = null;
function rgba(css: string) {
  let c = colors.get(css);
  if (!c) {
    probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!probe) return [0, 0, 0, 0];
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    c = [r / 255, g / 255, b / 255, a / 255];
    colors.set(css, c);
  }
  return c;
}

function program(gl: WebGL2RenderingContext) {
  const p = gl.createProgram();
  if (!p) return null; // context lost
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
  console.warn("LiquidGlass shader failed:", gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)));
  return null;
}

/** Put inside a `relative isolate` button that has a frosted-* class; it draws under the label. */
export function LiquidGlass() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    // A lost context hands back null objects; any failure here must leave the button working, never take the page down.
    let prog: WebGLProgram | null = null;
    try {
      prog = gl && !gl.isContextLost() ? program(gl) : null;
    } catch (e) {
      console.warn("LiquidGlass unavailable:", e);
    }
    if (!gl || !prog) return; // the frosted fallback stays
    gl.useProgram(prog);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let img: HTMLImageElement | undefined;
    let hover = 0;
    let target = 0;
    let ptr = [0, 0];
    let last = "";
    let visible = false;
    let raf = 0;

    const off = () => {
      delete host.dataset.liquid;
      img = undefined;
      last = "";
      gl.clear(gl.COLOR_BUFFER_BIT);
    };

    // Draws on demand: one frame per kick, and more only while something is still moving or loading.
    const kick = () => {
      raf ||= requestAnimationFrame(frame);
    };

    const frame = () => {
      raf = 0;
      if (!visible) return;
      // Phones and wide screens show different <img>s; use whichever is displayed.
      const scenes = [...(host.closest("section")?.querySelectorAll<HTMLImageElement>("img[data-glass-scene]") ?? [])];
      const scene = scenes.find((i) => i.offsetParent && i.complete && i.naturalWidth);
      if (!scene) {
        if (scenes.some((i) => !i.complete)) kick(); // still loading: look again next frame
        return off();
      }
      if (scene !== img) {
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
          gl.generateMipmap(gl.TEXTURE_2D);
        } catch {
          return off(); // no CORS on the image: it can't be read
        }
        img = scene;
        last = "";
      }
      hover = still.matches ? target : hover + (target - hover) * 0.2;
      const b = host.getBoundingClientRect();
      const r = img.getBoundingClientRect();
      const w = host.offsetWidth;
      const h = host.offsetHeight;
      if (Math.abs(target - hover) > 0.001 || b.width !== w) kick(); // hover easing, or the press scale in progress
      const tint = rgba(getComputedStyle(host).backgroundColor);
      const key = [b.x, b.y, b.width, r.x, r.y, r.width, r.height, w, h, tint, hover.toFixed(3), ptr].join();
      if (key === last) return; // nothing moved: keep the last frame
      last = key;

      const dpr = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(u("u_btn"), b.x, b.y, w, h);
      gl.uniform1f(u("u_scale"), b.width / w);
      gl.uniform4f(u("u_img"), r.x, r.y, r.width, r.height);
      gl.uniform2f(u("u_nat"), img.naturalWidth, img.naturalHeight);
      gl.uniform1f(u("u_posY"), getComputedStyle(img).objectPosition.endsWith(" 0%") ? 0 : 0.5);
      gl.uniform1f(u("u_dpr"), dpr);
      gl.uniform4fv(u("u_tint"), tint);
      gl.uniform2f(u("u_ptr"), ptr[0], ptr[1]);
      gl.uniform1f(u("u_hover"), hover);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      host.dataset.liquid = ""; // drops the frosted blur, which the glass now replaces
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // a tap shouldn't leave the glass swollen
      const b = host.getBoundingClientRect();
      ptr = [((e.clientX - b.x) * host.offsetWidth) / b.width, ((e.clientY - b.y) * host.offsetHeight) / b.height];
      target = 1;
      kick();
    };
    const onLeave = () => {
      target = 0;
      kick();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    const ro = new ResizeObserver(kick);
    // Capture, so inner scrollers count too.
    const listen = [
      [host, "pointermove", onMove],
      [host, "pointerleave", onLeave],
      [host, "pointerdown", kick],
      [host, "pointerup", kick],
      [window, "scroll", kick, { passive: true, capture: true }],
      [window, "resize", kick],
    ] as const;
    for (const [el, type, fn, opts] of listen) el.addEventListener(type, fn as EventListener, opts);
    io.observe(host);
    ro.observe(host);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      for (const [el, type, fn, opts] of listen) el.removeEventListener(type, fn as EventListener, opts);
      delete host.dataset.liquid;
      gl.deleteTexture(tex); // ~5 MB of artwork per button, otherwise kept until garbage collection
      gl.deleteProgram(prog);
      // No loseContext(): React remounts in dev on the same canvas, which would then only ever get a dead context.
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full rounded-[inherit]" />;
}
