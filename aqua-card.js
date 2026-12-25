/*  AquaControl card for Home Assistant  (Link-Idea)
 *  An animated aquarium that shows the live state of an AquaController:
 *  fish, plants, bubbles (air pump), filter flow, light and moonlight, heater glow, CO2, feeding,
 *  readings (pH, temperature, TDS, room) and buttons to switch every output.
 *
 *  Install: copy this file to /config/www/aqua-card.js, then
 *  Settings > Dashboards > ⋮ > Resources > Add:  /local/aqua-card.js  (JavaScript module)
 *  Card YAML:
 *    type: custom:aqua-card
 *    prefix: aquarium_aqua1        # entity IDs start with this (device "Aquarium aqua1")
 *    title: Living room tank        # optional
 */
const AQ_VERSION = "1.0.0";

// entity keys → [domain, object id after the prefix]
const AQ_ENT = {
  ph: ["sensor", "ph"], tds: ["sensor", "tds"], temp: ["sensor", "water_temperature"],
  roomT: ["sensor", "room_temperature"], roomH: ["sensor", "room_humidity"],
  lightLevel: ["sensor", "light_level"], alerts: ["sensor", "alerts"], alert: ["sensor", "alert"],
  remDue: ["sensor", "maintenance_due"], flow: ["sensor", "filter_flow"],
  light: ["switch", "light"], filter: ["switch", "filter"], heater: ["switch", "heater"],
  air: ["switch", "air_pump"], co2: ["switch", "co2"],
  vac: ["switch", "vacation_mode"], feedPause: ["switch", "feed_pause"],
  leak: ["binary_sensor", "leak"], feedNow: ["button", "feed_now"],
};
const AQ_BTNS = [
  ["light", "Light", "💡"], ["filter", "Filter", "🌀"], ["heater", "Heater", "🔥"],
  ["air", "Air", "🫧"], ["co2", "CO2", "🌿"],
];
const AQ_AR = {
  "Light": "الإضاءة", "Filter": "الفلتر", "Heater": "السخان", "Air": "الهواء", "CO2": "CO2", "Feed": "إطعام",
  "All good": "كل شيء جيد", "alerts": "تنبيهات", "Room": "الغرفة", "Water": "الماء",
  "Vacation mode": "وضع الإجازة", "LEAK! Pumps stopped": "تسريب! تم إيقاف المضخات", "Offline": "غير متصل",
  "Maintenance due": "صيانة مستحقة",
};

class AquaCard extends HTMLElement {
  static getStubConfig() { return { prefix: "aquarium_aqua1" }; }
  setConfig(c) {
    if (!c) throw new Error("Invalid configuration");
    this._c = Object.assign({ prefix: "aquarium_aqua1", title: "", temp_low: 24, temp_high: 28, ph_low: 6.5, ph_high: 7.8,
      tds_high: 400, fish: 4, language: "auto" }, c);
    if (this._root) this._build();
  }
  getCardSize() { return 7; }

  set hass(h) {
    this._h = h;
    if (!this._root) this._build();
    this._update();
  }

  _ar() {
    const l = this._c.language;
    if (l === "ar") return true;
    if (l === "en") return false;
    return ((this._h && (this._h.locale?.language || this._h.language)) || "").startsWith("ar");
  }
  _t(s) { return this._ar() ? (AQ_AR[s] || s) : s; }

  _id(k) {
    if (this._c.entities && this._c.entities[k]) return this._c.entities[k];
    const [d, o] = AQ_ENT[k];
    return `${d}.${this._c.prefix}_${o}`;
  }
  _s(k) { return this._h ? this._h.states[this._id(k)] : undefined; }
  _on(k) { const s = this._s(k); return !!s && s.state === "on"; }
  _num(k) { const s = this._s(k); const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; }

  _build() {
    if (!this._root) this._root = this.attachShadow({ mode: "open" });
    const fish = [];
    const colors = [["#ff8a3d", "#ffd166"], ["#4cc9f0", "#bde0fe"], ["#f15bb5", "#fee440"], ["#ffbe0b", "#fb5607"], ["#80ed99", "#57cc99"], ["#e5e5e5", "#ff595e"]];
    const n = Math.max(1, Math.min(6, this._c.fish | 0));
    for (let i = 0; i < n; i++) {
      const [body, fin] = colors[i % colors.length];
      const y = 70 + ((i * 37) % 85), dur = 13 + ((i * 7) % 9), delay = -(i * 3.3), s = 0.8 + ((i * 13) % 5) / 10;
      fish.push(`<g class="fish" style="--y:${y}px;--d:${dur}s;--dl:${delay}s;--s:${s}">
        <g class="bob" style="animation-delay:${delay / 2}s">
          <path d="M-14 0 C-8 -9 8 -9 14 0 C8 9 -8 9 -14 0Z" fill="${body}"/>
          <path class="tail" d="M-13 0 L-24 -8 L-21 0 L-24 8Z" fill="${fin}"/>
          <path d="M-2 -6 L4 -12 L6 -5Z" fill="${fin}" opacity=".9"/>
          <circle cx="8" cy="-2" r="2.2" fill="#fff"/><circle cx="8.6" cy="-2" r="1.1" fill="#1b1b1b"/>
        </g></g>`);
    }
    const plants = [[40, 60, "#2d6a4f"], [62, 42, "#40916c"], [300, 70, "#2d6a4f"], [322, 50, "#52b788"], [350, 38, "#40916c"], [180, 30, "#74c69d"]]
      .map(([x, h, c], i) => `<path class="plant" style="animation-delay:${-i * 0.7}s;transform-origin:${x}px 228px"
        d="M${x} 228 C${x - 10} ${228 - h * .4} ${x + 10} ${228 - h * .7} ${x} ${228 - h} C${x + 4} ${228 - h * .6} ${x + 14} ${228 - h * .3} ${x + 6} 228Z" fill="${c}"/>`).join("");
    const bubbles = Array.from({ length: 9 }, (_, i) =>
      `<circle class="bub" cx="${352 + (i % 3) * 4}" cy="222" r="${1.6 + (i % 3)}" style="animation-delay:${-i * 0.45}s"/>`).join("");
    const co2 = Array.from({ length: 6 }, (_, i) =>
      `<circle class="co2b" cx="${110 + (i % 2) * 3}" cy="200" r="1.1" style="animation-delay:${-i * 0.7}s"/>`).join("");
    const food = Array.from({ length: 10 }, (_, i) =>
      `<rect class="flake" x="${150 + i * 9}" y="40" width="3" height="2" rx="1" style="animation-delay:${(i % 5) * 0.25}s"/>`).join("");

    this._root.innerHTML = `
<style>
  :host { display:block; }
  ha-card, .card { overflow:hidden; border-radius:var(--ha-card-border-radius,16px); }
  .card { background:var(--ha-card-background,var(--card-background-color,#fff)); color:var(--primary-text-color,#222);
          box-shadow:var(--ha-card-box-shadow,none); border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--divider-color,#e0e0e0)); }
  .head { display:flex; align-items:center; gap:8px; padding:12px 14px 6px; }
  .title { font-size:16px; font-weight:600; flex:1; }
  .chip { font-size:12px; padding:3px 10px; border-radius:12px; background:rgba(46,160,67,.15); color:#2ea043; cursor:pointer; white-space:nowrap; }
  .chip.bad { background:rgba(229,72,77,.15); color:#e5484d; }
  .chip.warn { background:rgba(245,159,0,.18); color:#c77d00; }
  .tankwrap { position:relative; margin:0 12px; border-radius:14px; overflow:hidden; }
  svg.tank { display:block; width:100%; height:auto; }
  .leak .glass { animation:blink 1s steps(2) infinite; }
  @keyframes blink { 50% { stroke:#e5484d; stroke-width:6; } }
  .fish { transform-box:view-box; transform-origin:0 0; animation:swim var(--d) linear infinite; animation-delay:var(--dl); }
  @keyframes swim {
    0%   { transform:translate(-30px,var(--y)) scale(var(--s),var(--s)); }
    48%  { transform:translate(410px,calc(var(--y) + 10px)) scale(var(--s),var(--s)); }
    50%  { transform:translate(410px,calc(var(--y) + 10px)) scale(calc(var(--s) * -1),var(--s)); }
    98%  { transform:translate(-30px,var(--y)) scale(calc(var(--s) * -1),var(--s)); }
    100% { transform:translate(-30px,var(--y)) scale(var(--s),var(--s)); }
  }
  .bob { animation:bob 2.4s ease-in-out infinite; }
  @keyframes bob { 50% { transform:translateY(5px); } }
  .tail { transform-box:fill-box; transform-origin:100% 50%; animation:tail .5s ease-in-out infinite alternate; }
  @keyframes tail { to { transform:scaleY(.65); } }
  .feeding .fish { animation-duration:6s; }
  .plant { animation:sway 5s ease-in-out infinite alternate; }
  @keyframes sway { from { transform:rotate(-4deg); } to { transform:rotate(4deg); } }
  .bub, .co2b { fill:rgba(255,255,255,.75); opacity:0; }
  .air-on .bub { animation:rise 3.6s linear infinite; }
  .co2-on .co2b { fill:rgba(220,255,230,.9); animation:rise 5s linear infinite; }
  @keyframes rise { 0% { opacity:0; transform:translate(0,0); } 10% { opacity:.9; } 100% { opacity:0; transform:translate(6px,-185px); } }
  .surface { animation:wave 4s ease-in-out infinite alternate; }
  @keyframes wave { to { transform:translateX(-24px); } }
  .flow { opacity:0; }
  .filter-on .flow { opacity:.7; animation:flow 1.2s linear infinite; }
  @keyframes flow { to { stroke-dashoffset:-24; } }
  .heat { fill:#888; transition:fill .6s; }
  .heater-on .heat { fill:#ff7a1a; animation:glow 1.6s ease-in-out infinite alternate; }
  @keyframes glow { to { fill:#ffb35c; } }
  .halo { opacity:0; transition:opacity .6s; }
  .heater-on .halo { opacity:.35; }
  .lamp { transition:fill .8s; fill:#555; }
  .light-on .lamp { fill:#fff3b0; }
  .beam { opacity:0; transition:opacity 1s; }
  .light-on .beam { opacity:var(--beam,.35); animation:shimmer 6s ease-in-out infinite alternate; }
  @keyframes shimmer { to { transform:translateX(10px); } }
  .night { transition:opacity 1.2s; }
  .flake { fill:#d98b3a; opacity:0; }
  .feeding .flake { animation:fall 4s ease-in forwards; }
  @keyframes fall { 0% { opacity:1; transform:translateY(0); } 100% { opacity:0; transform:translate(4px,150px) rotate(90deg); } }
  .vals { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; padding:10px 12px 4px; }
  .val { border-radius:12px; padding:7px 4px; text-align:center; background:var(--secondary-background-color,#f3f3f3); cursor:pointer; }
  .val b { display:block; font-size:17px; }
  .val span { font-size:11px; opacity:.7; }
  .val.ok b { color:#2ea043; } .val.hi b { color:#e5484d; } .val.lo b { color:#3b82f6; }
  .btns { display:grid; grid-template-columns:repeat(6,1fr); gap:6px; padding:6px 12px 12px; }
  .btn { border:0; border-radius:14px; padding:8px 2px 6px; background:var(--secondary-background-color,#f1f1f1);
         color:var(--primary-text-color,#222); cursor:pointer; font:inherit; transition:transform .15s, background .3s; }
  .btn:active { transform:scale(.94); }
  .btn i { display:block; font-style:normal; font-size:20px; filter:grayscale(1); opacity:.6; transition:all .3s; }
  .btn small { font-size:11px; }
  .btn.on { background:rgba(var(--rgb-primary-color,3,169,244),.18); }
  .btn.on i { filter:none; opacity:1; }
  .btn.missing { display:none; }
  .foot { font-size:12px; padding:0 14px 12px; opacity:.85; }
  .foot.bad { color:#e5484d; opacity:1; font-weight:600; }
  @media (prefers-reduced-motion: reduce) { * { animation:none !important; } }
</style>
<div class="card">
  <div class="head"><div class="title" id="title"></div><div class="chip" id="chip"></div></div>
  <div class="tankwrap" id="wrap">
    <svg class="tank" viewBox="0 0 380 250" id="svg">
      <defs>
        <linearGradient id="aqw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fc3f7"/><stop offset="1" stop-color="#0b4f7a"/></linearGradient>
        <linearGradient id="aqb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c4" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></linearGradient>
        <radialGradient id="aqh"><stop offset="0" stop-color="#ff8c2a"/><stop offset="1" stop-color="#ff8c2a" stop-opacity="0"/></radialGradient>
        <clipPath id="aqc"><rect x="6" y="22" width="368" height="222" rx="10"/></clipPath>
      </defs>
      <rect x="0" y="0" width="380" height="14" rx="5" fill="#2b2b2b"/>
      <rect class="lamp" x="20" y="4" width="340" height="6" rx="3"/>
      <g clip-path="url(#aqc)">
        <rect x="0" y="22" width="380" height="230" fill="url(#aqw)"/>
        <path class="surface" d="M0 34 Q20 28 40 34 T80 34 T120 34 T160 34 T200 34 T240 34 T280 34 T320 34 T360 34 T400 34 T440 34 V22 H0Z" fill="#b3e5fc" opacity=".55"/>
        <g class="beam"><path d="M60 22 L110 22 L150 230 L60 230Z" fill="url(#aqb)"/><path d="M200 22 L240 22 L300 230 L210 230Z" fill="url(#aqb)"/></g>
        <ellipse class="halo" cx="22" cy="150" rx="40" ry="70" fill="url(#aqh)"/>
        <rect x="14" y="80" width="8" height="120" rx="4" fill="#ddd" opacity=".55"/>
        <rect class="heat" x="16" y="95" width="4" height="95" rx="2"/>
        <path class="flow" d="M372 60 C340 66 330 58 300 66 C280 72 268 64 248 70" stroke="#e1f5fe" stroke-width="3" fill="none" stroke-dasharray="8 4"/>
        <rect x="364" y="40" width="10" height="70" rx="4" fill="#37474f"/>
        ${plants}
        <g id="fishes">${fish.join("")}</g>
        ${food}
        <rect x="340" y="220" width="24" height="7" rx="3" fill="#455a64"/>${bubbles}
        <rect x="104" y="200" width="12" height="7" rx="3" fill="#2e7d32"/>${co2}
        <path d="M0 228 Q60 218 120 226 T240 224 T380 226 V250 H0Z" fill="#e9c46a"/>
        <circle cx="90" cy="236" r="6" fill="#adb5bd"/><circle cx="260" cy="238" r="8" fill="#ced4da"/><circle cx="276" cy="240" r="5" fill="#adb5bd"/>
        <rect class="night" id="night" x="0" y="0" width="380" height="250" fill="#06142b" opacity="0"/>
        <circle id="moon" cx="330" cy="50" r="10" fill="#cfe8ff" opacity="0"/>
      </g>
      <rect class="glass" x="6" y="22" width="368" height="222" rx="10" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
    </svg>
  </div>
  <div class="vals" id="vals"></div>
  <div class="btns" id="btns"></div>
  <div class="foot" id="foot"></div>
</div>`;
    const $ = (id) => this._root.getElementById(id);
    this._el = { title: $("title"), chip: $("chip"), svg: $("svg"), wrap: $("wrap"), vals: $("vals"), btns: $("btns"), foot: $("foot"), night: $("night"), moon: $("moon") };
    // buttons
    this._el.btns.innerHTML = AQ_BTNS.map(([k, n, ic]) => `<button class="btn" data-k="${k}"><i>${ic}</i><small data-n="${n}"></small></button>`).join("")
      + `<button class="btn" data-k="feedNow"><i style="filter:none;opacity:1">🐟</i><small data-n="Feed"></small></button>`;
    this._el.btns.querySelectorAll(".btn").forEach((b) => b.addEventListener("click", () => this._press(b.dataset.k)));
    this._el.chip.addEventListener("click", () => this._more("alert"));
  }

  _press(k) {
    if (!this._h) return;
    if (k === "feedNow") {
      this._h.callService("button", "press", { entity_id: this._id("feedNow") });
      this._el.svg.classList.remove("feeding"); void this._el.svg.getBoundingClientRect();
      this._el.svg.classList.add("feeding");
      clearTimeout(this._ft); this._ft = setTimeout(() => this._el.svg.classList.remove("feeding"), 6000);
      return;
    }
    this._h.callService("switch", "toggle", { entity_id: this._id(k) });
  }
  _more(k) {
    const e = new Event("hass-more-info", { bubbles: true, composed: true });
    e.detail = { entityId: this._id(k) };
    this.dispatchEvent(e);
  }

  _update() {
    if (!this._el || !this._h) return;
    const ar = this._ar();
    this._root.host.setAttribute("dir", ar ? "rtl" : "ltr");
    const svg = this._el.svg;
    const offline = ["unavailable", undefined].includes(this._s("ph")?.state) && ["unavailable", undefined].includes(this._s("alerts")?.state);
    this._el.title.textContent = this._c.title || (this._h.states[this._id("ph")]?.attributes?.friendly_name || "Aquarium").replace(/\s*pH$/i, "") || "Aquarium";
    for (const k of ["light", "filter", "heater", "air", "co2"]) svg.classList.toggle(k + "-on", this._on(k));
    const lvl = this._num("lightLevel");
    const lightOn = this._on("light") || (lvl !== null && lvl > 0);
    svg.classList.toggle("light-on", lightOn);
    svg.style.setProperty("--beam", lvl !== null ? (0.1 + lvl / 250).toFixed(2) : ".35");
    this._el.night.setAttribute("opacity", lightOn ? (lvl !== null ? (0.45 - lvl / 250).toFixed(2) : "0") : "0.55");
    this._el.moon.setAttribute("opacity", lightOn ? "0" : "0.8");
    const leak = this._on("leak");
    this._el.wrap.classList.toggle("leak", leak);

    // readings
    const t = this._num("temp"), ph = this._num("ph"), tds = this._num("tds"), rt = this._num("roomT");
    const c = this._c;
    const cls = (v, lo, hi) => (v === null ? "" : v < lo ? "lo" : v > hi ? "hi" : "ok");
    const cells = [];
    if (this._s("temp")) cells.push(["temp", t === null ? "–" : t.toFixed(1) + "°", this._t("Water"), cls(t, c.temp_low, c.temp_high)]);
    if (this._s("ph")) cells.push(["ph", ph === null ? "–" : ph.toFixed(2), "pH", cls(ph, c.ph_low, c.ph_high)]);
    if (this._s("tds")) cells.push(["tds", tds === null ? "–" : Math.round(tds), "TDS ppm", cls(tds, -1, c.tds_high)]);
    if (this._s("roomT")) cells.push(["roomT", rt === null ? "–" : rt.toFixed(1) + "°", this._t("Room"), ""]);
    this._el.vals.style.gridTemplateColumns = `repeat(${Math.max(1, cells.length)},1fr)`;
    this._el.vals.innerHTML = cells.map(([k, v, l, cl]) => `<div class="val ${cl}" data-k="${k}"><b>${v}</b><span>${l}</span></div>`).join("");
    this._el.vals.querySelectorAll(".val").forEach((d) => d.addEventListener("click", () => this._more(d.dataset.k)));

    // buttons
    this._el.btns.querySelectorAll(".btn").forEach((b) => {
      const k = b.dataset.k;
      b.classList.toggle("missing", !this._s(k));
      b.classList.toggle("on", this._on(k));
      const sm = b.querySelector("small");
      const fn = this._s(k)?.attributes?.friendly_name;
      sm.textContent = this._t(sm.dataset.n);
      b.title = fn || sm.textContent;
    });

    // status
    const n = this._num("alerts") || 0, due = this._num("remDue") || 0;
    const txt = this._s("alert")?.state;
    const chip = this._el.chip, foot = this._el.foot;
    chip.className = "chip";
    if (offline) { chip.classList.add("bad"); chip.textContent = this._t("Offline"); }
    else if (leak) { chip.classList.add("bad"); chip.textContent = "💦 " + this._t("LEAK! Pumps stopped"); }
    else if (n > 0) { chip.classList.add(n > due ? "bad" : "warn"); chip.textContent = `⚠ ${n} ${this._t("alerts")}`; }
    else chip.textContent = "✓ " + this._t("All good");
    const extra = [];
    if (this._on("vac")) extra.push("🏖 " + this._t("Vacation mode"));
    if (n > 0 && txt && txt !== "OK") extra.unshift(txt);
    foot.className = "foot" + (n > 0 || leak ? " bad" : "");
    foot.textContent = extra.join(" · ");
  }
}
customElements.define("aqua-card", AquaCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "aqua-card", name: "AquaControl aquarium", description: "Animated aquarium for the Link-Idea AquaController", preview: true });
console.info(`%c AQUA-CARD %c ${AQ_VERSION} `, "background:#0b4f7a;color:#fff;border-radius:3px 0 0 3px", "background:#4fc3f7;color:#000;border-radius:0 3px 3px 0");
