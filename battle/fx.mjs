// Efek animasi battle: satu kanvas 2D di atas layar battle, digambar hanya selama ada efek berjalan.
// Gerak kartu memakai Web Animations (transform dan opacity) supaya ringan di HP.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: (p) => 1 - (1 - p) ** 3,
  in: (p) => p * p * p,
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
};

// Warna efek per pelaku dan jenis
export const WARNA = {
  nino: ["#ff8a3d", "#ffd0a0"], kael: ["#a98bff", "#e2d6ff"], em: ["#45e0ff", "#ff4fd8"], manusia: ["#ffb35c", "#ff5c5c"],
  pulih: "#7dffa8", en: "#62d8ff", sadar: "#c9a6ff", emas: "#ffd76a", bahaya: "#ff4d6d", patch: "#5bffb0", perisai: "#7cc4ff",
};

export function createFx(root, speed = 1) {
  const cv = document.createElement("canvas");
  cv.className = "fx";
  root.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, root.clientWidth); H = Math.max(1, root.clientHeight);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(root);

  const parts = [], tweens = [];
  let raf = 0, last = 0;
  const T = (ms) => ms * speed;

  // titik bercahaya digambar sekali per warna lalu dipakai ulang (lebih murah dari shadowBlur)
  const sprites = new Map();
  function sprite(color) {
    let c = sprites.get(color);
    if (c) return c;
    c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, color); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    sprites.set(color, c);
    return c;
  }
  const glow = (x, y, r, color, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(sprite(color), x - r, y - r, r * 2, r * 2); };

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i], p = clamp((now - tw.t0) / tw.dur);
      if (now >= tw.t0) { ctx.save(); tw.draw(p, now); ctx.restore(); }
      if (p >= 1) { tweens.splice(i, 1); tw.done(); }
    }
    ctx.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.t += dt;
      if (q.t >= q.life) { parts.splice(i, 1); continue; }
      const k = q.t / q.life, fade = 1 - k * k;
      q.vx *= 1 - q.drag * dt; q.vy = q.vy * (1 - q.drag * dt) + q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === "streak") {
        ctx.globalAlpha = fade; ctx.strokeStyle = q.color; ctx.lineWidth = q.size * (1 - k * 0.6); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.045, q.y - q.vy * 0.045); ctx.stroke();
      } else if (q.kind === "pix") {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = fade; ctx.fillStyle = q.color; const s = q.size * (1 - k * 0.5);
        ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
        ctx.globalCompositeOperation = "lighter";
      } else if (q.kind === "txt") {
        ctx.globalAlpha = fade; ctx.fillStyle = q.color; ctx.font = `800 ${q.size}px Nunito, system-ui, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(q.txt, q.x, q.y);
      } else glow(q.x, q.y, q.size * (1 - k * 0.5), q.color, fade);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (parts.length || tweens.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  // ---------------------------------------------------------------- dasar
  const fx = {
    T,
    wait: (ms) => new Promise((r) => setTimeout(r, T(ms))),
    // posisi elemen relatif terhadap layar battle
    pos(el) {
      const r = el.getBoundingClientRect(), b = root.getBoundingClientRect();
      const x = r.left - b.left, y = r.top - b.top;
      return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
    },
    tween(dur, draw, delay = 0) {
      if (!speed) return Promise.resolve();
      return new Promise((done) => { tweens.push({ t0: performance.now() + T(delay), dur: T(dur), draw, done }); kick(); });
    },
    // gerak elemen lewat Web Animations, durasi ikut kecepatan battle
    anim(el, keyframes, dur, opt = {}) {
      if (!speed || !el?.animate) return Promise.resolve();
      return el.animate(keyframes, { duration: T(dur), easing: "cubic-bezier(.2,.8,.2,1)", ...opt }).finished.catch(() => {});
    },
    burst(x, y, o = {}) {
      if (!speed) return;
      const n = o.n ?? 14, colors = [].concat(o.color ?? "#fff");
      for (let i = 0; i < n; i++) {
        const a = (o.angle ?? 0) + (o.spread ?? TAU) * (Math.random() - 0.5), v = (o.speed ?? 220) * (0.35 + Math.random() * 0.65);
        parts.push({
          x: x + (Math.random() - 0.5) * (o.jitter ?? 0), y: y + (Math.random() - 0.5) * (o.jitterY ?? o.jitter ?? 0),
          vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 0, drag: o.drag ?? 3, t: 0,
          life: (o.life ?? 0.55) * speed * (0.6 + Math.random() * 0.4), size: (o.size ?? 3) * (0.6 + Math.random() * 0.6),
          color: colors[i % colors.length], kind: o.kind ?? "glow", txt: o.txt,
        });
      }
      kick();
    },
    flash(color, a = 0.5, dur = 260) {
      return fx.tween(dur, (p) => { ctx.globalAlpha = a * (1 - p) ** 2; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); });
    },
    shake(mag = 6, dur = 280) {
      const k = [];
      for (let i = 0; i <= 6; i++) { const f = 1 - i / 6; k.push({ transform: `translate(${(Math.random() - 0.5) * 2 * mag * f}px, ${(Math.random() - 0.5) * 2 * mag * f}px)` }); }
      k[6] = { transform: "translate(0,0)" };
      return fx.anim(root, k, dur, { easing: "linear" });
    },
    ring(x, y, o = {}) {
      const { r0 = 6, r1 = 60, color = "#fff", dur = 420, w = 4, delay = 0 } = o;
      return fx.tween(dur, (p) => {
        const e = ease.out(p);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - p) ** 1.5;
        ctx.strokeStyle = color; ctx.lineWidth = w * (1 - p * 0.7);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, lerp(r0, r1, e)), 0, TAU); ctx.stroke();
      }, delay);
    },

    // ---------------------------------------------------------------- serangan
    // tebasan bulan sabit, tebal di tengah dan runcing di ujung
    slash(x, y, o = {}) {
      const { r = 46, angle = -2.4, sweep = 2.3, color = "#fff", w = 12, dur = 260, delay = 0 } = o;
      return fx.tween(dur, (p) => {
        const head = angle + sweep * ease.out(clamp(p * 1.7)), tail = angle + sweep * ease.inOut(clamp((p - 0.2) / 0.8));
        if (head - tail < 0.02) return;
        ctx.globalCompositeOperation = "lighter";
        const shape = (th, col, al) => {
          ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
          const N = 18;
          for (let i = 0; i <= N; i++) { const u = i / N, a = lerp(tail, head, u); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
          for (let i = N; i >= 0; i--) { const u = i / N, a = lerp(tail, head, u), rr = r - th * Math.sin(Math.PI * u) ** 0.8; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
          ctx.closePath(); ctx.fill();
        };
        const fade = 1 - clamp((p - 0.55) / 0.45);
        shape(w, color, 0.85 * fade); shape(w * 0.38, "#ffffff", fade);
      }, delay);
    },
    // kilat zigzag dari a ke b, bentuknya diacak ulang tiap 45 ms
    bolt(a, b, o = {}) {
      const { color = "#45e0ff", dur = 300, w = 5, seg = 9, amp = 14, delay = 0 } = o;
      let pts = null, stamp = 0;
      const make = () => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        pts = [];
        for (let i = 0; i <= seg; i++) { const u = i / seg, j = i === 0 || i === seg ? 0 : (Math.random() - 0.5) * 2 * amp; pts.push([a.x + dx * u + nx * j, a.y + dy * u + ny * j]); }
      };
      return fx.tween(dur, (p, now) => {
        if (!pts || now - stamp > 45) { make(); stamp = now; }
        const grow = clamp(p / 0.35), fade = 1 - clamp((p - 0.5) / 0.5), last = Math.max(1, Math.round(seg * grow));
        ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; ctx.lineCap = "round";
        const line = (lw, col, al) => {
          ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
          for (let i = 0; i <= last; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        };
        line(w * 3, color, 0.25 * fade); line(w, color, 0.9 * fade); line(w * 0.35, "#fff", fade);
        if (grow < 1) glow(pts[last][0], pts[last][1], w * 3, color, 1);
      }, delay);
    },
    // sinar tebal (Lepas): melebar cepat lalu menipis
    beam(a, b, o = {}) {
      const { color = "#ff4fd8", dur = 420, w = 22, delay = 0 } = o;
      return fx.tween(dur, (p) => {
        const grow = ease.out(clamp(p / 0.2)), width = w * Math.sin(Math.PI * clamp(p)) ** 0.6;
        const x2 = lerp(a.x, b.x, grow), y2 = lerp(a.y, b.y, grow);
        ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
        const line = (lw, col, al) => { ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.5, lw); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x2, y2); ctx.stroke(); };
        line(width * 1.9, color, 0.25); line(width, color, 0.8); line(width * 0.4, "#fff", 1);
        glow(a.x, a.y, width * 1.6, color, 0.9); glow(x2, y2, width * 1.8, color, 0.9);
      }, delay);
    },
    // gelombang sinyal yang merambat dari a ke b lalu putus di tengah (Putus Sinyal)
    wave(a, b, o = {}) {
      const { color = "#ff8a3d", dur = 560, amp = 9, delay = 0 } = o;
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      return fx.tween(dur, (p, now) => {
        const head = ease.out(clamp(p / 0.55)), cut = clamp((p - 0.62) / 0.38), N = 46;
        ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
        const draw = (lw, col, al) => {
          ctx.globalAlpha = al * (1 - cut); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
          let pen = false;
          for (let i = 0; i <= N; i++) {
            const u = (i / N) * head;
            if (cut > 0 && Math.abs(u - 0.6) < cut * 0.35) { pen = false; continue; }   // celah putus melebar
            const env = Math.sin(Math.PI * u), off = Math.sin(u * 26 - now / 40) * amp * env * (1 + cut * 2);
            const x = a.x + dx * u + nx * off, y = a.y + dy * u + ny * off;
            if (pen) ctx.lineTo(x, y); else { ctx.moveTo(x, y); pen = true; }
          }
          ctx.stroke();
        };
        draw(7, color, 0.3); draw(3, color, 0.95); draw(1.2, "#fff", 1);
      }, delay);
    },
    // garis pindai turun di atas kartu, kisi tipis, dan siku pengunci
    scan(r, o = {}) {
      const { color = "#62d8ff", dur = 620 } = o;
      return fx.tween(dur, (p) => {
        const y = r.y + r.h * ease.inOut(clamp(p / 0.75)), fade = 1 - clamp((p - 0.75) / 0.25);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.16 * fade; ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
        for (let gx = r.x + 6; gx < r.x + r.w; gx += 9) { ctx.moveTo(gx, r.y); ctx.lineTo(gx, y); }
        for (let gy = r.y + 6; gy < y; gy += 9) { ctx.moveTo(r.x, gy); ctx.lineTo(r.x + r.w, gy); }
        ctx.stroke();
        const band = ctx.createLinearGradient(0, y - 18, 0, y + 2);
        band.addColorStop(0, "rgba(0,0,0,0)"); band.addColorStop(1, color);
        ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = band; ctx.fillRect(r.x - 4, y - 18, r.w + 8, 20);
        ctx.globalAlpha = fade; ctx.fillStyle = "#fff"; ctx.fillRect(r.x - 6, y - 1, r.w + 12, 2);
        const ins = 14 * (1 - ease.out(clamp(p / 0.4))), L = 12;   // siku mengunci ke sudut kartu
        ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.globalAlpha = fade;
        for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const cx = r.x + (sx ? r.w + ins : -ins), cy = r.y + (sy ? r.h + ins : -ins), hx = sx ? -L : L, hy = sy ? -L : L;
          ctx.beginPath(); ctx.moveTo(cx + hx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + hy); ctx.stroke();
        }
      });
    },
    // kisi heksagon menyapu kartu (perisai, Patch)
    hex(r, o = {}) {
      const { color = "#5bffb0", dur = 560, s = 9, delay = 0 } = o;
      const cells = [], dx = s * Math.sqrt(3), dy = s * 1.5;
      for (let row = 0, y = r.y; y < r.y + r.h + s; row++, y += dy)
        for (let x = r.x + (row % 2 ? dx / 2 : 0); x < r.x + r.w + s; x += dx) cells.push([x, y]);
      return fx.tween(dur, (p) => {
        const front = r.y - 10 + (r.h + 30) * ease.out(clamp(p / 0.6)), fade = 1 - clamp((p - 0.55) / 0.45);
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = color; ctx.lineWidth = 1.4;
        ctx.save(); ctx.beginPath(); ctx.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); ctx.clip();
        for (const [cx, cy] of cells) {
          const d = front - cy; if (d < 0) continue;
          ctx.globalAlpha = fade * (0.25 + 0.75 * Math.max(0, 1 - d / 26));
          ctx.beginPath();
          for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * TAU / 6; ctx.lineTo(cx + Math.cos(a) * s * 0.92, cy + Math.sin(a) * s * 0.92); }
          ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = fade; ctx.lineWidth = 2.5; ctx.strokeStyle = color;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12); else ctx.rect(r.x - 3, r.y - 3, r.w + 6, r.h + 6); ctx.stroke();
      }, delay);
    },
    // partikel tertarik ke satu titik (Mengisi, Tahan Diri)
    converge(x, y, o = {}) {
      const { n = 16, r = 70, color = "#fff", dur = 520, size = 5, delay = 0 } = o;
      const dots = Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU + Math.random() * 0.4, d: Math.random() * 0.35, rr: r * (0.7 + Math.random() * 0.5) }));
      return fx.tween(dur, (p) => {
        for (const q of dots) {
          const u = clamp((p - q.d) / (1 - q.d)); if (u <= 0) continue;
          const rad = q.rr * (1 - ease.in(u)), a = q.a + u * 1.2;
          glow(x + Math.cos(a) * rad, y + Math.sin(a) * rad, size * (0.6 + u), color, Math.sin(Math.PI * u));
        }
      }, delay);
    },
    // balok warna acak berkedip di atas area (Retas)
    glitch(r, o = {}) {
      const { dur = 420, delay = 0 } = o, cols = ["#45e0ff", "#ff4fd8", "#ffffff", "#ff4d6d"];
      return fx.tween(dur, () => {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 7; i++) {
          ctx.globalAlpha = 0.25 + Math.random() * 0.45; ctx.fillStyle = cols[i % 4];
          const h = 2 + Math.random() * 7, w = r.w * (0.2 + Math.random() * 0.8);
          ctx.fillRect(r.x + Math.random() * (r.w - w), r.y + Math.random() * r.h, w, h);
        }
      }, delay);
    },
    // lengkung suara memancar dari titik ke arah atas (Dengar)
    arcs(x, y, o = {}) {
      const { color = "#c9a6ff", dur = 700, n = 4, r = 140 } = o;
      return fx.tween(dur, (p) => {
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = color; ctx.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const u = clamp(p * 1.4 - i * 0.14); if (u <= 0 || u >= 1) continue;
          ctx.globalAlpha = Math.sin(Math.PI * u) * 0.9; ctx.lineWidth = 3 * (1 - u) + 1;
          ctx.beginPath(); ctx.arc(x, y, 12 + r * u, -Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7); ctx.stroke();
        }
      });
    },
    // rantai titik dari a ke b (Jangkar)
    tether(a, b, o = {}) {
      const { color = "#ffd76a", dur = 520 } = o;
      return fx.tween(dur, (p, now) => {
        const grow = ease.out(clamp(p / 0.45)), fade = 1 - clamp((p - 0.6) / 0.4), N = 14;
        for (let i = 0; i <= N; i++) {
          const u = i / N; if (u > grow) break;
          const sag = Math.sin(Math.PI * u) * 18 * (1 - grow * 0.7);
          const x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) + sag;
          glow(x, y, 5 + 2 * Math.sin(now / 60 + i), color, fade);
        }
      });
    },
    // garis kecepatan melintang (Salip)
    speedLines(o = {}) {
      const { color = "#ffd0a0", dur = 420, n = 14 } = o;
      const lines = Array.from({ length: n }, () => ({ y: Math.random() * H, l: 60 + Math.random() * 120, d: Math.random() * 0.4, w: 1 + Math.random() * 2.5 }));
      return fx.tween(dur, (p) => {
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = color; ctx.lineCap = "round";
        for (const q of lines) {
          const u = clamp((p - q.d) / 0.6); if (u <= 0 || u >= 1) continue;
          const x = lerp(-q.l, W + q.l, u);
          ctx.globalAlpha = 0.8 * Math.sin(Math.PI * u); ctx.lineWidth = q.w;
          ctx.beginPath(); ctx.moveTo(x - q.l, q.y); ctx.lineTo(x, q.y); ctx.stroke();
        }
      });
    },
    dispose() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); parts.length = 0; tweens.splice(0).forEach((t) => t.done()); cv.remove(); },
  };
  return fx;
}
