// Layar battle di DOM, di atas dunia 3D. Logika aturan seluruhnya di engine.mjs.
import { DATA } from "./data.mjs";
import { createFx, WARNA } from "./fx.mjs";
import { createBattle, startRound, beginTurn, act, ulangi, overflowChance, salip, bisaSalip, balapan, batasBalapan, dengar, allowed, alive, party, enemies, byId, tingkat } from "./engine.mjs";

const CSS = `
#bt { position: absolute; inset: 0; z-index: 5; color: #f2f2ff; display: flex; flex-direction: column; gap: 0.5em; padding: 0.7em 0.7em 0.9em; box-sizing: border-box;
      background: radial-gradient(ellipse at 50% 30%, rgba(40,30,80,0.82), rgba(8,8,20,0.94)); user-select: none; -webkit-user-select: none; touch-action: manipulation; }
#bt * { box-sizing: border-box; }
#bt .queue { display: flex; gap: 0.3em; justify-content: center; flex-wrap: wrap; font-size: 0.7em; min-height: 1.7em; }
#bt .chip { padding: 0.15em 0.6em; border-radius: 99px; background: rgba(255,255,255,0.1); }
#bt .chip.p { background: rgba(110,170,255,0.25); } #bt .chip.m { background: rgba(255,90,140,0.22); }
#bt .chip.now { outline: 2px solid #ffd76a; }
#bt .foes { flex: 1; display: flex; gap: 0.6em; justify-content: center; align-items: center; }
#bt .card { position: relative; border-radius: 0.8em; padding: 0.5em; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.14); transition: transform 0.15s; }
#bt .foe { width: 46%; max-width: 9em; text-align: center; }
#bt .card.pick { border-color: #ffd76a; box-shadow: 0 0 0.8em rgba(255,215,106,0.6); cursor: pointer; animation: btPulse 0.9s infinite; }
#bt .card.down { opacity: 0.3; }
#bt .blob { height: 4.6em; margin: 0 auto 0.3em; width: 4.6em; border-radius: 50%; position: relative;
            background: radial-gradient(circle at 40% 35%, #fff 0 6%, #7af 14%, #536 55%, transparent 70%); filter: drop-shadow(0 0 0.6em #8cf); animation: btGlitch 1.2s steps(6) infinite; }
#bt .blob::before, #bt .blob::after { content: ""; position: absolute; inset: 0; border-radius: 50%; mix-blend-mode: screen; }
#bt .blob::before { background: radial-gradient(circle, rgba(255,0,170,0.7), transparent 60%); transform: translateX(-6%); }
#bt .blob::after { background: radial-gradient(circle, rgba(0,255,230,0.6), transparent 60%); transform: translateX(6%); }
#bt .blob.boss { width: 6.4em; height: 6.4em; }
#bt .nm { font-weight: 800; font-size: 0.78em; }
#bt .bar { height: 0.45em; border-radius: 99px; background: rgba(0,0,0,0.45); overflow: hidden; margin-top: 0.25em; }
#bt .bar i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #5be37d, #b9f56a); transition: width 0.3s; }
#bt .bar.k i { background: linear-gradient(90deg, #8a7bff, #c5a8ff); }
#bt .bar.e i { background: linear-gradient(90deg, #40c4ff, #8ae7ff); }
#bt .sm { font-size: 0.66em; opacity: 0.85; }
#bt .pips { letter-spacing: 0.1em; color: #ff8fb0; font-size: 0.75em; }
#bt .intent { font-size: 0.68em; margin-top: 0.2em; min-height: 1.3em; color: #ffe08a; }
#bt .intent.dist { color: #c7a8ff; filter: blur(0.4px); letter-spacing: 0.08em; }
#bt .pop { position: absolute; left: 50%; top: 20%; transform: translateX(-50%); font-weight: 800; font-size: 1.3em; color: #fff; text-shadow: 0 0.1em 0.3em #000;
           animation: btPop 0.9s forwards; pointer-events: none; }
#bt .pop.heal { color: #8ff5a8; }
#bt .pop.crit { font-size: 1.75em; color: #ffe27a; text-shadow: 0 0 0.4em rgba(255,170,40,0.9), 0 0.1em 0.3em #000; }
#bt .pop.en { color: #8ae7ff; font-size: 0.85em; } #bt .pop.sadar { color: #d7c2ff; font-size: 0.85em; }
#bt .pop.info { color: #9fe8ff; font-size: 0.85em; letter-spacing: 0.04em; } #bt .pop.bahaya { color: #ff7d98; font-size: 0.9em; letter-spacing: 0.06em; }
#bt .pop.emas { color: #ffd76a; font-size: 1em; }
#bt canvas.fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
#bt .blob.gone { visibility: hidden; }
#bt .card[data-stack="2"] { box-shadow: 0 0 0.7em #45e0ff, inset 0 0 0.5em rgba(69,224,255,0.35); }
#bt .card[data-stack="3"] { box-shadow: 0 0 1em #ffd76a, inset 0 0 0.7em rgba(255,215,106,0.4); }
#bt .card[data-stack="4"] { box-shadow: 0 0 1.3em #ff4d6d, inset 0 0 0.9em rgba(255,77,109,0.45); animation: btBuzz 0.12s steps(2) infinite; }
#bt .cutin { position: absolute; left: -10%; right: -10%; top: 36%; z-index: 3; pointer-events: none; }
#bt .cutin .band { display: flex; align-items: baseline; justify-content: center; gap: 0.6em; padding: 0.45em 1em;
  background: linear-gradient(90deg, transparent, var(--c1) 18%, var(--c1) 82%, transparent); box-shadow: 0 0 1.4em var(--c1);
  border-top: 2px solid var(--c2); border-bottom: 2px solid var(--c2); }
#bt .cutin .who { font-size: 0.75em; font-weight: 800; color: rgba(20,14,34,0.75); letter-spacing: 0.08em; text-transform: uppercase; }
#bt .cutin .sk { font-size: 1.45em; font-weight: 800; color: #fff; letter-spacing: 0.04em; text-shadow: 0 0.08em 0.25em rgba(0,0,0,0.45); }
#bt.glitching { animation: btScreenGlitch 0.4s steps(5); }
#bt .intent.reveal { animation: btReveal 0.5s steps(6); }
@keyframes btBuzz { 50% { transform: translate(0.06em, -0.04em); } }
@keyframes btScreenGlitch { 20% { filter: hue-rotate(70deg) saturate(1.6); transform: translateX(-0.25em); } 40% { transform: translateX(0.3em) skewX(-2deg); }
  60% { filter: hue-rotate(-50deg) contrast(1.4); transform: translateX(-0.15em); } 80% { transform: translateX(0.1em); } }
@keyframes btReveal { 0% { opacity: 0; letter-spacing: 0.5em; filter: blur(2px); } 100% { opacity: 1; } }
#bt .msg { min-height: 2.6em; text-align: center; font-size: 0.8em; line-height: 1.3; padding: 0 0.4em; }
#bt .party { display: flex; gap: 0.5em; }
#bt .pc { flex: 1; }
#bt .pc.now { border-color: #ffd76a; background: rgba(255,215,106,0.12); }
#bt .pc .row { display: flex; justify-content: space-between; align-items: baseline; }
#bt .lvl { font-size: 0.62em; padding: 0.05em 0.5em; border-radius: 99px; background: rgba(255,255,255,0.12); }
#bt .lvl.goyah { background: #8a5a20; } #bt .lvl.kritis { background: #9a2a3a; } #bt .lvl.diambil { background: #4a1060; }
#bt .cmds { display: grid; grid-template-columns: 1fr 1fr; gap: 0.45em; min-height: 8.6em; align-content: end; position: relative; }
#bt button { font: inherit; font-weight: 800; color: #1d1830; border: 0; border-radius: 0.7em; padding: 0.7em 0.4em; background: linear-gradient(#fff3c9, #f2c95a);
             box-shadow: 0 0.2em 0 #a5781e; touch-action: manipulation; }
#bt button:active { transform: translateY(0.15em); box-shadow: none; }
#bt button:disabled { opacity: 0.35; }
#bt button.alt { background: linear-gradient(#e2e6ff, #a9b2e8); box-shadow: 0 0.2em 0 #5a6198; }
#bt button.wide { grid-column: 1 / -1; }
#bt button .c { font-size: 0.72em; opacity: 0.75; margin-left: 0.3em; }
#bt .dengar { position: absolute; right: 0.7em; top: 2.6em; font-size: 0.72em; padding: 0.5em 0.8em; background: linear-gradient(#e7dcff, #a891f0); box-shadow: 0 0.2em 0 #5b47a6; }
#bt .depth { grid-column: 1 / -1; text-align: center; }
#bt .depth b { font-size: 1.9em; display: block; line-height: 1.1; }
#bt .hack { grid-column: 1 / -1; text-align: center; font-size: 0.72em; color: #ff8fb0; font-weight: 800; }
#bt .timer { grid-column: 1 / -1; height: 0.35em; border-radius: 99px; background: rgba(255,255,255,0.15); overflow: hidden; }
#bt .timer i { display: block; height: 100%; background: #ff5c8a; }
#bt .cmds.hacked { filter: hue-rotate(-30deg) saturate(1.4); }
#bt .big { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.8em; background: rgba(6,6,16,0.75); z-index: 2; }
#bt .big h2 { margin: 0; font-size: 1.8em; }
#bt .naik { color: #ffd76a; font-weight: 800; }
#bt .race { position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1em; background: rgba(6,6,16,0.86); }
#bt .race h3 { margin: 0; font-size: 1.3em; }
#bt .lamps { display: flex; gap: 0.6em; padding: 0.6em 0.9em; border-radius: 0.9em; background: #15151f; border: 2px solid #333; }
#bt .lamp { width: 2.4em; height: 2.4em; border-radius: 50%; background: #2a2a33; }
#bt .lamp.on { background: #ff3b4e; box-shadow: 0 0 1em #ff3b4e; }
#bt .lamp.go { background: #3dff7a; box-shadow: 0 0 1.2em #3dff7a; }
#bt .race button { width: 9em; height: 9em; border-radius: 50%; font-size: 1.2em; }
#bt .race .res { min-height: 1.4em; font-weight: 800; }
#bt .flash { position: absolute; left: 0; right: 0; top: 42%; text-align: center; font-size: 1.6em; font-weight: 800; color: #ff5c8a; text-shadow: 0 0 0.5em #f06; animation: btPop 0.9s forwards; pointer-events: none; z-index: 3; }
@keyframes btPulse { 50% { transform: scale(1.04); } }
@keyframes btPop { 0% { opacity: 0; transform: translate(-50%, 0.4em); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -1.6em); } }
#bt .flash { animation-name: btFlash; } @keyframes btFlash { 0% { opacity: 0; transform: scale(0.8); } 20% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; } }
@keyframes btGlitch { 0%,100% { transform: translate(0,0); } 20% { transform: translate(-3%,1%) skewX(4deg); } 40% { transform: translate(2%,-1%); } 60% { transform: translate(-1%,0) skewX(-6deg); } 80% { transform: translate(3%,2%); } }
`;

const ACT = { serang: "Serang", mengisi: "Mengisi", lepas: "Lepas", retas: "Retas" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const fmt = (x) => String(x).replace(".", ",");

// opts: { bab, musuh, party, items, speed, hasil(s) -> teks tambahan di layar akhir }. Hasil Promise: "menang" | "kalah" | "mundur".
export function openBattle(host, opts) {
  if (!document.getElementById("btCss")) { const st = el("style"); st.id = "btCss"; st.textContent = CSS; document.head.appendChild(st); }
  const speed = opts.speed ?? 1;
  const root = el("div"); root.id = "bt";
  const qEl = el("div", "queue"), foesEl = el("div", "foes"), msgEl = el("div", "msg"), partyEl = el("div", "party"), cmdEl = el("div", "cmds");
  const dengarBtn = el("button", "dengar", "Dengar");
  root.append(qEl, foesEl, msgEl, partyEl, cmdEl, dengarBtn);
  host.appendChild(root);
  const fx = createFx(root, speed);

  let s, cards = {}, logI = 0, current = null, picking = null;
  const pause = (ms) => wait(ms * speed);

  function build() {
    s = createBattle({ bab: opts.bab, musuh: opts.musuh, party: opts.party, items: opts.items });
    foesEl.innerHTML = ""; partyEl.innerHTML = ""; cards = {}; logI = 0;
    for (const f of s.fighters) {
      const c = el("div", "card " + (f.side === "musuh" ? "foe" : "pc"));
      c.dataset.id = f.id;
      if (f.side === "musuh") c.innerHTML = `<div class="blob${f.bos ? " boss" : ""}"></div><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div><div class="intent"></div>`;
      else c.innerHTML = `<div class="row"><span class="nm"></span><span class="sm hp"></span></div><div class="bar"><i></i></div>
        <div class="row" style="margin-top:0.3em"><span class="sm">EN <b class="en"></b></span>${f.key === "kael" ? '<span class="lvl"></span>' : ""}</div>
        ${f.key === "kael" ? '<div class="bar k"><i></i></div>' : '<div class="bar e"><i></i></div>'}`;
      c.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (picking && c.classList.contains("pick")) { const p = picking; picking = null; p(f.id); } });
      (f.side === "musuh" ? foesEl : partyEl).appendChild(c);
      cards[f.id] = c;
    }
  }

  function refresh() {
    for (const f of s.fighters) {
      const c = cards[f.id];
      c.querySelector(".nm").textContent = f.nama;
      c.querySelector(".bar i").style.width = (100 * f.hp / f.maxHp) + "%";
      c.classList.toggle("down", !alive(f));
      if (f.side === "musuh") {
        c.querySelector(".pips").textContent = "●".repeat(f.depth) + "○".repeat(4 - f.depth);
        const it = c.querySelector(".intent"), seen = s.dengar?.find((d) => d.id === f.id);
        it.className = "intent" + (seen?.distorsi ? " dist" : "");
        it.textContent = !alive(f) ? (f.bebas ? "Dibebaskan" : "") : seen ? `${ACT[seen.act]}${seen.target ? " > " + byId(s, seen.target).nama : ""}` : "?";
      } else {
        c.querySelector(".hp").textContent = `${f.hp}/${f.maxHp}`;
        c.querySelector(".en").textContent = f.en;
        c.classList.toggle("now", current === f);
        if (f.key === "kael") {
          const t = tingkat(f.kesadaran), lv = c.querySelector(".lvl");
          lv.className = "lvl " + t; lv.textContent = `${{ stabil: "Stabil", goyah: "Goyah", kritis: "Kritis", diambil: "Diambil alih" }[t]} ${f.kesadaran}`;
          c.querySelector(".bar.k i").style.width = f.kesadaran + "%";
        } else c.querySelector(".bar.e i").style.width = (10 * f.en) + "%";
      }
    }
    qEl.innerHTML = "";
    const order = [current?.id, ...s.queue].filter(Boolean);
    order.forEach((id, i) => { const f = byId(s, id); if (f && alive(f)) qEl.appendChild(el("span", `chip ${f.side === "party" ? "p" : "m"}${i === 0 && current ? " now" : ""}`, f.nama)); });
    const k = byId(s, "kael");
    dengarBtn.disabled = !!s.dengar || !alive(k) || tingkat(k.kesadaran) === "diambil" || !!s.over;
  }

  function flushLog() {
    const lines = s.log.slice(logI); logI = s.log.length;
    if (lines.length) msgEl.textContent = lines.join(" | ");
  }

  // ================================================================ animasi
  // Aksi dijalankan di mesin lebih dulu, lalu kejadian di s.fx diputar sebagai animasi.
  // Bar HP diperbarui saat serangan mengenai, bukan sebelumnya.
  const doAct = (f, action) => play(() => act(s, f, action));
  async function play(fn) {
    const before = new Map(s.fighters.map((x) => [x.id, { hp: x.hp, en: x.en, kes: x.kesadaran }]));
    const out = fn();
    const evs = s.fx.splice(0), dmg = {}, first = evs.find((e) => e.k === "aksi");
    cmdEl.innerHTML = "";
    if (first) msgEl.textContent = namaAksi(first);   // hasil angka baru tampil setelah animasi
    for (const e of evs) if (e.k === "kena") dmg[e.t] = (dmg[e.t] || 0) + e.dmg;
    const groups = [];   // tiap aksi membawa kejadian sesudahnya (kena, retas, bebas, overflow)
    for (const e of evs) {
      if (e.k === "aksi" || !groups.length) groups.push({ ev: e.k === "aksi" ? e : null, rest: [] });
      if (e.k !== "aksi") groups.at(-1).rest.push(e);
    }
    for (const g of groups) await aksiFx(g.ev, g.rest);
    for (const x of s.fighters) {   // pulih, EN, dan kesadaran yang berubah tampil sebagai angka kecil
      const b = before.get(x.id), heal = x.hp - b.hp + (dmg[x.id] || 0);
      if (heal > 0) pop(x.id, "+" + heal, "heal");
      if (x.en > b.en) pop(x.id, `EN +${x.en - b.en}`, "en", 1);
      if (x.kesadaran != null && x.kesadaran !== b.kes) pop(x.id, `Sadar ${x.kesadaran > b.kes ? "+" : ""}${x.kesadaran - b.kes}`, "sadar", 2);
    }
    for (const c of Object.values(cards)) delete c.dataset.stack;
    flushLog(); refresh();
    return out;
  }
  function namaAksi(e) {
    const f = byId(s, e.a);
    const j = { serang: "Serang", mengisi: "Mengisi", lepas: "Lepas", retas: "Retas", bertahan: "Bertahan", mundur: "Mundur" }[e.jenis]
      ?? DATA.skill[e.jenis]?.nama ?? (e.jenis === "barang" ? DATA.item[e.item].nama : null);
    return e.jenis === "diambil" ? "Kael dikuasai entitas!" : `${f.nama}: ${j}`;
  }

  const blobOf = (id) => cards[id].querySelector(".blob");
  const bodyOf = (id) => byId(s, id).side === "musuh" ? blobOf(id) : cards[id];   // bagian yang bergerak
  const at = (id) => { const r = fx.pos(bodyOf(id)); return { x: r.cx, y: r.cy, r }; };
  const warnaOf = (f) => (f.side === "party" ? WARNA[f.key] : WARNA[f.tipe] || WARNA.em);
  function pop(id, text, cls = "", row = 0) {
    const p = el("div", "pop " + cls, text);
    if (row) p.style.top = 20 + row * 24 + "%";
    cards[id].appendChild(p); setTimeout(() => p.remove(), 900);
  }
  function bigText(text, color) {
    const f = el("div", "flash", text);
    if (color) { f.style.color = color; f.style.textShadow = `0 0 0.5em ${color}`; }
    root.appendChild(f); setTimeout(() => f.remove(), 900);
  }
  // potongan nama skill melintang layar
  function cutIn(f, nama) {
    const [c1, c2] = WARNA[f.key];
    const b = el("div", "cutin", `<div class="band"><span class="who">${f.nama}</span><span class="sk">${nama}</span></div>`);
    b.style.setProperty("--c1", c1); b.style.setProperty("--c2", c2);
    root.appendChild(b);
    fx.anim(b, [
      { opacity: 0, transform: "translateX(-55%) skewY(-5deg)" },
      { opacity: 1, transform: "translateX(0) skewY(-5deg)", offset: 0.2 },
      { opacity: 1, transform: "translateX(3%) skewY(-5deg)", offset: 0.75 },
      { opacity: 0, transform: "translateX(60%) skewY(-5deg)" },
    ], 760, { easing: "ease-out" }).then(() => b.remove());
    return fx.wait(300);
  }
  // maju ke arah sasaran lalu kembali; hasil Promise selesai saat kontak
  function lunge(elm, to, k = 0.35, dur = 480, max = 90) {
    const me = fx.pos(elm); let dx = (to.x - me.cx) * k, dy = (to.y - me.cy) * k;
    const m = Math.hypot(dx, dy); if (m > max) { dx *= max / m; dy *= max / m; }
    fx.anim(elm, [
      { transform: "translate(0,0) scale(1)" },
      { transform: `translate(${-dx * 0.2}px,${-dy * 0.2}px) scale(0.95)`, offset: 0.3 },
      { transform: `translate(${dx}px,${dy}px) scale(1.08)`, offset: 0.5 },
      { transform: "translate(0,0) scale(1)" },
    ], dur, { easing: "ease-in-out" });
    return fx.wait(dur * 0.5);
  }
  function struck(t, big) {
    if (t.side === "musuh") fx.anim(blobOf(t.id), [
      { transform: "scale(1)", filter: "drop-shadow(0 0 0.6em #8cf) brightness(1)" },
      { transform: `scale(${big ? 1.3 : 1.18},${big ? 0.72 : 0.84})`, filter: "drop-shadow(0 0 0.9em #fff) brightness(2.6)", offset: 0.2 },
      { transform: "scale(0.92,1.08) translateX(4%)", offset: 0.55 },
      { transform: "scale(1)", filter: "drop-shadow(0 0 0.6em #8cf) brightness(1)" },
    ], big ? 460 : 360);
    else fx.anim(cards[t.id], [
      { transform: "translateX(0)", boxShadow: "inset 0 0 0 999px rgba(255,60,90,0)" },
      { transform: "translateX(-0.35em)", boxShadow: "inset 0 0 0 999px rgba(255,60,90,0.35)", offset: 0.2 },
      { transform: "translateX(0.3em)", offset: 0.45 }, { transform: "translateX(-0.15em)", offset: 0.7 },
      { transform: "translateX(0)", boxShadow: "inset 0 0 0 999px rgba(255,60,90,0)" },
    ], 340);
  }
  // satu serangan mengenai: percikan, angka, bar HP turun, dan akibatnya (Sela, tumbang)
  async function kena(e) {
    const a = byId(s, e.a), t = byId(s, e.t), c = at(e.t), big = e.depth >= 3 || e.sela;
    const col = a.side === "party" ? warnaOf(a) : ["#ff4d6d", "#ffb35c"];
    fx.burst(c.x, c.y, { n: big ? 26 : 16, color: [...col, "#fff"], kind: "streak", speed: big ? 440 : 300, size: 2.6, life: 0.4 });
    fx.burst(c.x, c.y, { n: 5, color: col[0], size: big ? 20 : 13, speed: 50, life: 0.3 });
    fx.ring(c.x, c.y, { r1: big ? 74 : 46, color: col[0], dur: 340, w: big ? 5 : 3 });
    if (t.side === "musuh") fx.burst(c.x, c.y, { n: big ? 16 : 9, kind: "pix", color: ["#45e0ff", "#ff4fd8", "#ffffff"], speed: 170, size: 5, g: 260, life: 0.65, jitter: c.r.w * 0.4 });
    if (big) { fx.shake(e.depth >= 4 ? 9 : 6); fx.flash("#ffffff", 0.16, 180); }
    struck(t, big);
    pop(t.id, "-" + e.dmg, big ? "crit" : "");
    refresh();
    if (e.sela) {
      bigText("SELA!", "#ffd76a");
      const pp = fx.pos(cards[t.id].querySelector(".pips"));
      fx.burst(pp.cx, pp.cy, { n: 18, kind: "pix", color: ["#ffd76a", "#ff8fb0"], speed: 200, size: 4, g: 300, life: 0.7, jitter: pp.w * 0.6 });
    }
    if (e.ko) await tumbang(t);
  }
  async function tumbang(t) {
    if (t.side === "musuh") {
      const b = blobOf(t.id), r = fx.pos(b);
      fx.burst(r.cx, r.cy, { n: 34, kind: "pix", color: ["#45e0ff", "#ff4fd8", "#ffffff", "#8a7bff"], speed: 120, size: 6, g: -120, drag: 2, life: 1.1, jitter: r.w * 0.8 });
      fx.ring(r.cx, r.cy, { r1: 90, color: "#ff4fd8", dur: 520, w: 3 });
      await fx.anim(b, [
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(1.25,0.6)", opacity: 1, offset: 0.3 },
        { transform: "scale(0.2,2.2)", opacity: 0.6, offset: 0.6 },
        { transform: "scale(1.6,0.04)", opacity: 0 },
      ], 420, { easing: "steps(7)" });
      b.classList.add("gone");
    } else {
      bigText(`${t.nama} pingsan`, "#ff7d98");
      await fx.anim(cards[t.id], [{ filter: "grayscale(0) brightness(1)" }, { filter: "grayscale(1) brightness(1.8)", offset: 0.2 }, { filter: "grayscale(1) brightness(0.7)" }], 500);
    }
  }
  async function overflowFx(f, e) {
    const r = fx.pos(cards[f.id]);
    bigText("OVERFLOW!");
    fx.flash("#ff2d55", 0.3, 320); fx.shake(8, 320);
    fx.burst(r.cx, r.cy, { n: 26, kind: "pix", color: ["#ff4d6d", "#ffd76a", "#ffffff"], speed: 320, size: 6, g: 420, life: 0.8, jitter: r.w * 0.5 });
    fx.glitch(r, { dur: 380 });
    struck(f, true);
    if (e.hang) { await fx.wait(260); pop(f.id, "HANG", "bahaya", 1); }
    await fx.wait(420);
  }
  async function bebasFx(t) {
    const b = blobOf(t.id), r = fx.pos(b);
    bigText("Dibebaskan", "#ffd76a");
    fx.ring(r.cx, r.cy, { r1: 110, color: "#ffd76a", dur: 700, w: 4 });
    fx.burst(r.cx, r.cy, { n: 30, color: ["#ffd76a", "#fff3c9"], size: 6, speed: 90, g: -160, drag: 1.5, life: 1.2, jitter: r.w });
    await fx.anim(b, [{ filter: "brightness(1) sepia(0)", opacity: 1 }, { filter: "brightness(2.5) sepia(1)", opacity: 1, offset: 0.4 }, { filter: "brightness(3) sepia(1)", opacity: 0 }], 700);
    b.classList.add("gone");
  }
  async function retasFx(t) {
    const r = fx.pos(cards[t.id]);
    fx.glitch(r, { dur: 520 });
    root.classList.remove("glitching"); void root.offsetWidth; root.classList.add("glitching");
    setTimeout(() => root.classList.remove("glitching"), 420);
    pop(t.id, "DIRETAS", "bahaya", 1);
    await fx.wait(380);
  }

  async function aksiFx(ev, rest) {
    const done = new Set(), hits = rest.filter((e) => e.k === "kena");
    const kenaSemua = async () => { for (const e of hits) { done.add(e); await kena(e); } };
    const f = ev && byId(s, ev.a);
    if (f) {
      const big = f.bos ? 1.35 : 1, [c1, c2] = warnaOf(f), me = at(f.id), tg = ev.t ? at(ev.t) : null;
      const of = rest.find((e) => e.k === "overflow");
      switch (ev.jenis) {
        case "serang":
          if (f.side === "musuh") {
            await lunge(blobOf(f.id), tg, 0.3, 460, 70);
            if (f.tipe === "manusia") { fx.slash(tg.x, tg.y, { r: 40, color: c1, w: 12, angle: -2.6 }); await fx.wait(90); }
            else await fx.bolt(me, tg, { color: c1, w: 4 * big, amp: 16, dur: 220 });
            await kenaSemua(); await fx.wait(260);
            break;
          }
          await lunge(cards[f.id], tg);
          if (of) { done.add(of); await overflowFx(f, of); break; }
          if (f.key === "kael") {   // Kael memukul: gelombang kejut berlapis
            for (let i = 0; i < ev.depth; i++) fx.ring(tg.x, tg.y, { r0: 4, r1: 40 + 14 * i, color: i % 2 ? c2 : c1, dur: 360, w: 6 - i, delay: i * 70 });
            fx.burst(tg.x, tg.y, { n: 10, kind: "streak", color: [c1, c2], speed: 260, size: 3, life: 0.35 });
          } else for (let i = 0; i < ev.depth; i++)   // Nino menebas, satu sabetan per kedalaman Stack
            fx.slash(tg.x + (i - 1) * 6, tg.y + (i % 2 ? 6 : -4), { r: 38 + 5 * ev.depth, angle: -2.5 + i * 1.6, sweep: i % 2 ? -2.2 : 2.3, color: i < 2 ? c1 : "#ffd76a", w: 10 + 2 * ev.depth, delay: i * 75 });
          await fx.wait(90);
          await kenaSemua(); await fx.wait(220 + 60 * ev.depth);
          break;
        case "mengisi": {
          const b = blobOf(f.id);
          fx.converge(me.x, me.y, { n: 14, r: 70 * big, color: "#45e0ff", dur: 560 });
          fx.converge(me.x, me.y, { n: 10, r: 55 * big, color: "#ff4fd8", dur: 560, delay: 80 });
          fx.ring(me.x, me.y, { r0: 70 * big, r1: 6, color: "#ff4fd8", dur: 560, w: 2 });
          fx.anim(b, [{ transform: "scale(1)" }, { transform: `scale(${1 + 0.06 * ev.depth})`, offset: 0.8 }, { transform: "scale(1)" }], 620);
          await fx.wait(520);
          pop(f.id, `Stack ${ev.depth}`, "info");
          await fx.wait(220);
          break;
        }
        case "lepas": {
          const b = blobOf(f.id);
          fx.converge(me.x, me.y, { n: 18, r: 80 * big, color: "#ff4fd8", dur: 360, size: 6 });
          await fx.anim(b, [{ transform: "scale(1)" }, { transform: "scale(0.78,1.25)", filter: "brightness(2.2)" }], 340, { easing: "ease-in" });
          fx.anim(b, [{ transform: "scale(1.35,0.75)" }, { transform: "scale(1)" }], 300);
          fx.beam(me, tg, { color: "#ff4fd8", w: 18 + 4 * ev.depth * big, dur: 460 });
          fx.flash("#ff4fd8", 0.22, 300); fx.shake(9 * big, 360);
          await fx.wait(120); await kenaSemua(); await fx.wait(380);
          break;
        }
        case "retas":
          fx.anim(blobOf(f.id), [{ filter: "hue-rotate(0)" }, { filter: "hue-rotate(160deg) brightness(1.8)" }, { filter: "hue-rotate(0)" }], 360, { easing: "steps(4)" });
          await fx.bolt(me, tg, { color: "#ff4fd8", w: 2.5, amp: 7, seg: 12, dur: 240 });
          fx.glitch(fx.pos(cards[ev.t]), { dur: 260 });
          await kenaSemua(); await fx.wait(160);
          break;
        case "diambil":   // Kael dikuasai entitas menyerang sekutu
          fx.glitch(fx.pos(cards[f.id]), { dur: 420 });
          fx.anim(cards[f.id], [{ filter: "hue-rotate(0)" }, { filter: "hue-rotate(200deg) saturate(2)" }, { filter: "hue-rotate(0)" }], 500, { easing: "steps(5)" });
          await fx.wait(200);
          await fx.bolt(me, tg, { color: "#8a2be2", w: 4, amp: 12, dur: 240 });
          await kenaSemua(); await fx.wait(260);
          break;
        case "pindai":
          await cutIn(f, "Pindai");
          await fx.scan(tg.r, { color: "#62d8ff", dur: 640 });
          pop(ev.t, `DEF -${DATA.skill.pindai.defTurun}`, "info");
          await fx.wait(200);
          break;
        case "putus_sinyal":
          await cutIn(f, "Putus Sinyal");
          if (of) { done.add(of); await overflowFx(f, of); break; }
          fx.anim(cards[f.id], [{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], 420);
          fx.wave({ x: me.x, y: me.r.y }, tg, { color: c1, dur: 600, amp: 10 });
          await fx.wait(370);
          fx.burst(tg.x, tg.y, { n: 22, kind: "pix", color: [c1, "#45e0ff", "#ffffff"], speed: 260, size: 5, g: 200, life: 0.7, jitter: 30 });
          await kenaSemua(); await fx.wait(300);
          break;
        case "patch": {
          await cutIn(f, "Patch");
          for (const p of party(s)) {
            if (!alive(p)) continue;
            const r = fx.pos(cards[p.id]);
            fx.hex(r, { color: WARNA.patch, dur: 620 });
            for (const ch of ["0", "1", "{", "}"]) fx.burst(r.cx, r.y + r.h, { n: 3, kind: "txt", txt: ch, color: WARNA.patch, size: 12, speed: 40, g: -170, drag: 1, life: 0.9, jitter: r.w * 0.8 });
          }
          await fx.wait(640);
          break;
        }
        case "jangkar":
          await cutIn(f, "Jangkar");
          if (of) { done.add(of); await overflowFx(f, of); break; }
          if (ev.t !== f.id) await fx.tether({ x: me.x, y: me.r.y }, { x: tg.x, y: tg.r.y + tg.r.h }, { color: WARNA.emas, dur: 480 });
          fx.ring(tg.x, tg.y, { r1: 70, color: WARNA.pulih, dur: 520, w: 4 });
          fx.burst(tg.x, tg.y, { n: 10, kind: "txt", txt: "+", color: WARNA.pulih, size: 16, speed: 50, g: -200, drag: 1, life: 0.9, jitter: tg.r.w * 0.7 });
          fx.burst(tg.x, tg.y, { n: 14, color: WARNA.pulih, size: 5, speed: 60, g: -150, life: 0.8, jitter: tg.r.w * 0.8 });
          await fx.wait(420);
          break;
        case "tahan_diri":
          await cutIn(f, "Tahan Diri");
          fx.converge(me.x, me.y, { n: 20, r: 90, color: WARNA.sadar, dur: 620, size: 6 });
          fx.anim(cards[f.id], [{ transform: "scale(1)" }, { transform: "scale(0.96)", offset: 0.6 }, { transform: "scale(1.03)", offset: 0.85 }, { transform: "scale(1)" }], 700);
          await fx.wait(560);
          fx.ring(me.x, me.y, { r1: 90, color: WARNA.sadar, dur: 460, w: 4 });
          await fx.wait(220);
          break;
        case "bertahan":
          fx.hex(me.r, { color: WARNA.perisai, dur: 560 });
          await fx.anim(cards[f.id], [{ transform: "scale(1)" }, { transform: "scale(0.95)", offset: 0.4 }, { transform: "scale(1)" }], 460);
          break;
        case "barang": {
          const it = DATA.item[ev.item], col = it.hp ? WARNA.pulih : it.en ? WARNA.en : WARNA.sadar;
          if (ev.t !== f.id) await fx.tether({ x: me.x, y: me.r.y }, { x: tg.x, y: tg.r.y }, { color: col, dur: 360 });
          fx.converge(tg.x, tg.y, { n: 10, r: 50, color: col, dur: 360 });
          await fx.wait(300);
          fx.ring(tg.x, tg.y, { r1: 60, color: col, dur: 460, w: 3 });
          fx.burst(tg.x, tg.y, { n: 16, color: col, size: 5, speed: 70, g: -160, life: 0.8, jitter: tg.r.w * 0.8 });
          await fx.wait(300);
          break;
        }
        case "mundur":
          if (ev.ok) {
            fx.speedLines({ color: "#cfd6ff", dur: 500 });
            await Promise.all(party(s).map((p) => fx.anim(cards[p.id], [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(3em)", opacity: 0 }], 460, { easing: "ease-in", fill: "forwards" })));
          } else { pop(f.id, "Gagal", "bahaya"); fx.anim(cards[f.id], [{ transform: "translateY(0)" }, { transform: "translateY(0.6em)" }, { transform: "translateY(0)" }], 360); await fx.wait(380); }
          break;
      }
    }
    for (const e of rest) {   // sisa kejadian yang belum dianimasikan
      if (done.has(e)) continue;
      if (e.k === "kena") await kena(e);
      else if (e.k === "overflow") await overflowFx(byId(s, e.a), e);
      else if (e.k === "bebas") await bebasFx(byId(s, e.t));
      else if (e.k === "retas") await retasFx(byId(s, e.t));
    }
  }

  // Balapan: tiga lampu merah, jeda acak 1 sampai 2,5 detik, lalu hijau. Tap sebelum hijau kalah, telat juga kalah.
  function adu(judul) {
    const batas = opts.batasBalapan ?? batasBalapan(s);
    const box = el("div", "race", `<h3>${judul}</h3><div class="lamps"><div class="lamp"></div><div class="lamp"></div><div class="lamp"></div></div><div class="res">Tap saat lampu hijau</div>`);
    const btn = el("button", "", "GAS!"), lamps = [...box.querySelectorAll(".lamp")], res = box.querySelector(".res");
    cmdEl.innerHTML = ""; box.appendChild(btn); root.appendChild(box);
    return new Promise((done) => {
      let hijau = 0, selesai = false; const timers = [];
      const end = (menang, teks) => {
        if (selesai) return; selesai = true; timers.forEach(clearTimeout);
        res.textContent = teks; btn.disabled = true;
        setTimeout(() => { box.remove(); done(menang); }, 800 * speed);
      };
      lamps.forEach((l, i) => timers.push(setTimeout(() => l.classList.add("on"), 500 * (i + 1))));
      timers.push(setTimeout(() => {
        lamps.forEach((l) => { l.classList.remove("on"); l.classList.add("go"); });
        hijau = performance.now();
        timers.push(setTimeout(() => end(false, "Telat!"), batas));
      }, 1500 + 1000 + Math.random() * 1500));
      btn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (!hijau) return end(false, "Start terlalu cepat!");
        const ms = Math.round(performance.now() - hijau);
        end(ms <= batas, ms <= batas ? `Menang! ${ms} ms` : "Telat!");
      });
    });
  }

  function pick(filter) {
    for (const f of s.fighters) cards[f.id].classList.toggle("pick", filter(f));
    return new Promise((res) => { picking = (id) => { for (const c of Object.values(cards)) c.classList.remove("pick"); res(id); }; });
  }
  const clearPick = () => { picking = null; for (const c of Object.values(cards)) c.classList.remove("pick"); };

  function buttons(list, hacked) {
    cmdEl.innerHTML = ""; cmdEl.classList.toggle("hacked", !!hacked);
    return new Promise((res) => {
      for (const b of list) {
        if (b.html) { cmdEl.appendChild(el("div", b.cls, b.html)); continue; }
        const btn = el("button", b.cls || "", b.label + (b.cost != null ? `<span class="c">${b.cost}</span>` : ""));
        btn.disabled = !!b.disabled; btn.dataset.v = b.v;
        btn.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (!btn.disabled) res(b.v); });
        cmdEl.appendChild(btn);
      }
    });
  }

  // Stack: Ulangi naik satu kedalaman dengan undian Overflow, Selesai melepas aksi
  async function stackPhase(f) {
    let depth = 1;
    for (;;) {
      const next = depth + 1, chance = overflowChance(s, next, f);
      const v = await buttons([
        { html: `<span class="sm">Kedalaman</span><b>${depth} | x${fmt(DATA.stack.mult[depth - 1])}</b>`, cls: "depth" },
        { label: depth < 4 ? `Ulangi` : "Maksimum", cost: depth < 4 ? `${Math.round(chance * 100)}%` : null, v: "u", disabled: depth >= 4, cls: "alt" },
        { label: "Selesai", v: "s" },
      ]);
      if (v === "s") return { depth, overflow: false };
      const r = ulangi(s, depth, f);
      if (!r.ok) return { depth: r.depth, overflow: true };
      depth = r.depth;
      // Stack naik: kartu makin bercahaya, cincin energi sesuai kedalaman
      const c = cards[f.id], p = fx.pos(c), col = ["#ffffff", "#45e0ff", "#ffd76a", "#ff4d6d"][depth - 1];
      c.dataset.stack = depth;
      fx.ring(p.cx, p.cy, { r0: p.w * 0.6, r1: 8, color: col, dur: 320, w: 3 });
      fx.burst(p.cx, p.cy, { n: 8 + depth * 3, color: col, size: 4, speed: 120, life: 0.4, jitter: p.w * 0.6, jitterY: p.h * 0.6 });
    }
  }

  async function playerTurn(f, glitch, serbu) {
    if (serbu) {   // bos Serbu ke slot Nino: Balapan dulu, kalah berarti giliran ini batal
      const menang = await adu("Serbu! Balapan");
      if (!(await play(() => balapan(s, menang)))) return;
    }
    const ok = allowed(s, f), foes = (x) => x.side === "musuh" && alive(x), allies = (x) => x.side === "party" && alive(x);
    const bos = enemies(s).some((e) => e.bos);
    let timer = null, timedOut = false;
    const stopTimer = () => { if (timer) { clearInterval(timer.id); timer = null; } };
    if (glitch) {
      const t0 = performance.now();
      timer = { id: setInterval(() => {
        const left = 1 - (performance.now() - t0) / 6000, bar = cmdEl.querySelector(".timer i");
        if (bar) bar.style.width = Math.max(0, left * 100) + "%";
        if (left <= 0) { stopTimer(); timedOut = true; clearPick(); cmdEl.dispatchEvent(new Event("timeout")); }
      }, 50) };
    }
    const timeoutP = new Promise((res) => cmdEl.addEventListener("timeout", () => res("timeout"), { once: true }));
    const race = (p) => Promise.race([p, timeoutP]);

    for (;;) {
      let main = [
        { label: "Serang", v: "serang", disabled: !ok.includes("serang") },
        { label: "Skill", v: "skill", disabled: !ok.includes("skill") && !ok.some((x) => x.startsWith("skill:")) },
        { label: "Barang", v: "barang", disabled: !ok.includes("barang") || !Object.values(s.items).some((n) => n > 0) },
        { label: "Bertahan", v: "bertahan" },
        bos && f.key === "nino"
          ? { label: "Salip", cost: `EN ${DATA.balapan.salipEn}`, v: "salip", disabled: !bisaSalip(s), cls: "wide alt" }
          : { label: "Mundur", v: "mundur", disabled: bos || !ok.includes("mundur"), cls: "wide alt" },
      ];
      if (glitch === "tukar") {   // dua tombol bertukar posisi, label tetap benar
        const a = Math.floor(s.rng() * 4); let b = Math.floor(s.rng() * 3); if (b >= a) b++;
        [main[a], main[b]] = [main[b], main[a]];
      }
      const head = glitch ? [{ html: "LAYAR DIRETAS | Tukar", cls: "hack" }, { html: "<i></i>", cls: "timer" }] : [];
      const v = await race(buttons([...head, ...main], glitch));
      if (v === "timeout") return doAct(f, { cmd: "bertahan" });
      if (v === "bertahan" || v === "mundur") { stopTimer(); return doAct(f, { cmd: v }); }
      if (v === "salip") {   // tidak memakai giliran: menang berarti aksi bos batal dan Nino tetap memilih perintah
        stopTimer(); salip(s); flushLog(); refresh();
        fx.speedLines({ color: WARNA.nino[1] });
        await lunge(cards[f.id], { x: root.clientWidth, y: fx.pos(cards[f.id]).cy }, 0.25, 420, 60);
        const menang = await adu("Salip! Balapan");
        if (!(await play(() => balapan(s, menang)))) return;
        glitch = null;
        continue;
      }
      if (v === "serang") {
        msgEl.textContent = "Pilih musuh";
        const back = buttons([{ label: "Kembali", v: "back", cls: "wide alt" }]);
        const t = await race(Promise.race([pick(foes), back]));
        clearPick();
        if (t === "timeout") return doAct(f, { cmd: "bertahan" });
        if (t === "back") continue;
        stopTimer();
        const st = await stackPhase(f);
        return doAct(f, { cmd: "serang", target: t, ...st });
      }
      if (v === "skill") {
        const list = DATA.karakter[f.key].skills.map((id) => {
          const sk = DATA.skill[id];
          return { label: sk.nama, cost: `EN ${sk.en}`, v: id, disabled: f.en < sk.en || (!ok.includes("skill") && !ok.includes("skill:" + id)) };
        });
        const id = await race(buttons([...list, { label: "Kembali", v: "back", cls: "wide alt" }]));
        if (id === "timeout") return doAct(f, { cmd: "bertahan" });
        if (id === "back") continue;
        const sk = DATA.skill[id];
        let target = null;
        if (sk.target === "musuh" || sk.target === "sekutu") {
          msgEl.textContent = sk.target === "musuh" ? "Pilih musuh" : "Pilih sekutu";
          const back = buttons([{ label: "Kembali", v: "back", cls: "wide alt" }]);
          target = await race(Promise.race([pick(sk.target === "musuh" ? foes : allies), back]));
          clearPick();
          if (target === "timeout") return doAct(f, { cmd: "bertahan" });
          if (target === "back") continue;
        }
        stopTimer();
        const st = sk.stack ? await stackPhase(f) : {};
        return doAct(f, { cmd: "skill", skill: id, target, ...st });
      }
      if (v === "barang") {
        const list = Object.entries(DATA.item).filter(([id]) => s.items[id] > 0)
          .map(([id, it]) => ({ label: it.nama, cost: `x${s.items[id]}`, v: id }));
        const id = await race(buttons([...list, { label: "Kembali", v: "back", cls: "wide alt" }]));
        if (id === "timeout") return doAct(f, { cmd: "bertahan" });
        if (id === "back") continue;
        let target = DATA.item[id].target === "kael" ? "kael" : null;
        if (!target) {
          msgEl.textContent = "Pilih sekutu";
          const back = buttons([{ label: "Kembali", v: "back", cls: "wide alt" }]);
          target = await race(Promise.race([pick(allies), back]));
          clearPick();
          if (target === "timeout") return doAct(f, { cmd: "bertahan" });
          if (target === "back") continue;
        }
        stopTimer();
        return doAct(f, { cmd: "barang", item: id, target });
      }
    }
  }

  dengarBtn.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    if (dengarBtn.disabled) return;
    if (dengar(s)) {
      flushLog(); msgEl.textContent = "Kael mendengar bisikan..."; refresh();
      const k = fx.pos(cards.kael);
      fx.arcs(k.cx, k.y, { color: WARNA.sadar, r: k.y * 0.8 });
      for (const c of foesEl.querySelectorAll(".intent")) { c.classList.remove("reveal"); void c.offsetWidth; c.classList.add("reveal"); }
    }
  });

  // musuh muncul dengan efek glitch, kartu party naik dari bawah
  async function masuk() {
    for (const e of enemies(s)) {
      const b = blobOf(e.id);
      fx.anim(b, [
        { transform: "scale(0.1,2.6)", opacity: 0 }, { transform: "scale(1.5,0.3)", opacity: 1, offset: 0.35 },
        { transform: "scale(0.85,1.2)", offset: 0.65 }, { transform: "scale(1)", opacity: 1 },
      ], 620, { easing: "steps(8)" });
      fx.glitch(fx.pos(b), { dur: 520 });
    }
    party(s).forEach((p, i) => fx.anim(cards[p.id], [{ transform: "translateY(2.5em)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], 460, { delay: 150 + i * 90, fill: "backwards" }));
    await pause(900);
  }

  async function loop() {
    build(); refresh();
    msgEl.textContent = enemies(s).map((e) => e.nama).join(" dan ") + " muncul!";
    await masuk();
    while (!s.over) {
      startRound(s); current = null; refresh();
      let t;
      while (!s.over && (t = beginTurn(s))) {
        current = t.actor; flushLog(); refresh();
        if (t.auto) { cmdEl.innerHTML = ""; await pause(300); await doAct(t.actor, null); await pause(250); }
        else await playerTurn(t.actor, t.glitch, t.balapan);
        if (!s.over) await pause(250);
      }
      flushLog();
    }
    current = null; refresh(); cmdEl.innerHTML = "";
    if (s.over === "menang") {
      const w = root.clientWidth, h = root.clientHeight;
      fx.burst(w / 2, h * 0.4, { n: 40, color: ["#ffd76a", "#fff3c9", "#7dffa8"], size: 6, speed: 360, g: 240, drag: 1.5, life: 1.3 });
      fx.ring(w / 2, h * 0.4, { r1: w * 0.6, color: "#ffd76a", dur: 700, w: 4 });
    } else if (s.over === "kalah") fx.flash("#400010", 0.6, 700);
    await pause(500);
    const big = el("div", "big");
    if (s.over === "menang") {
      const xp = enemies(s).reduce((a, e) => a + e.xp, 0);
      big.innerHTML = `<h2>Menang!</h2><div>XP +${xp}</div>`;
    } else big.innerHTML = s.over === "kalah" ? `<h2>Kalah...</h2><div class="sm">Nino dan Kael pingsan</div>` : `<h2>Kabur</h2>`;
    for (const line of opts.hasil?.(s) || []) big.appendChild(el("div", "naik", line));   // misalnya naik level
    root.appendChild(big);
    const choices = s.over === "kalah" ? [["Coba lagi", "retry"], ["Kembali", "back"]] : [["Lanjut", "back"]];
    const v = await new Promise((res) => choices.forEach(([label, v]) => {
      const b = el("button", v === "back" && choices.length > 1 ? "alt" : "", label); b.style.minWidth = "9em"; b.dataset.v = v;
      b.addEventListener("pointerdown", (e) => { e.stopPropagation(); res(v); }); big.appendChild(b);
    }));
    big.remove();
    if (v === "retry") return loop();
    fx.dispose(); root.remove();
    return s.over;
  }
  const result = loop();
  result.state = () => s;
  return result;
}
