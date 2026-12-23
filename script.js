// Header background on scroll
const header = document.getElementById("site-header");
const scrolledClasses = ["border-b", "border-forest/10", "bg-canvas/95", "shadow-sm", "backdrop-blur"];

function onScroll() {
  const scrolled = window.scrollY > 24;
  scrolledClasses.forEach((c) => header.classList.toggle(c, scrolled));
  header.classList.toggle("bg-transparent", !scrolled);
}
onScroll();
window.addEventListener("scroll", onScroll);

// Mobile menu
const menuButton = document.getElementById("menu-button");
const mobileMenu = document.getElementById("mobile-menu");
const iconMenu = document.getElementById("icon-menu");
const iconClose = document.getElementById("icon-close");

function setMenu(open) {
  mobileMenu.classList.toggle("hidden", !open);
  iconMenu.classList.toggle("hidden", open);
  iconClose.classList.toggle("hidden", !open);
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuButton.setAttribute("aria-expanded", String(open));
}

menuButton.addEventListener("click", () => setMenu(mobileMenu.classList.contains("hidden")));
mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

// Copy the BibTeX citation
const copyButton = document.getElementById("copy-citation");
if (copyButton) {
  const copyLabel = copyButton.querySelector("span");
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("citation").textContent);
      copyLabel.textContent = "Copied";
    } catch {
      copyLabel.textContent = "Copy failed";
    }
    setTimeout(() => { copyLabel.textContent = "Copy BibTeX"; }, 2000);
  });
}

// Hero player: each test video is a JPEG sprite sheet (media/N.jpg, all frames in a grid) drawn
// frame by frame on a canvas, with the predicted boxes for that same frame drawn on top as SVG.
// Footage and boxes come from one frame counter, so they cannot drift apart, and it works the
// same on GitHub Pages and when index.html is opened straight from disk.
// The annotation buttons only change the overlay; the footage never reloads.
const player = document.getElementById("hero-player");
if (player && window.CLICK_BOXES) {
  const VIDEOS = [
    "a chocolate wrapper on soil beside grass",
    "a plastic soft-drink bottle on dry ground",
    "a crumpled wrapper on asphalt",
    "a plastic packet and a small bottle among dry leaves",
    "a crumpled wrapper in grass",
    "a newspaper on a gravel path",
    "a printed paper carton on leaf-strewn ground",
    "a chips packet and a slipper among twigs",
    "a plastic water bottle and a sachet on cracked concrete",
  ];
  const MODES = {
    none: { alt: "", caption: "The test footage with no annotations." },
    single: { alt: ", with the detector's boxes", caption: "Boxes from the CLICK YOLO26s detector, shown at confidence 0.5 and above." },
    multi: { alt: ", with boxes labelled by material", caption: "Detector boxes with material classes from the dataset, assigned by hand." },
  };
  // [box and tag colour, tag text colour], from the site palette
  const LIME = "#c8f467", FOREST = "#163d2e";
  const CLASS_STYLE = {
    "Plastic Packet": ["#f15a36", "#ffffff"],
    "Plastic Bottle": ["#7bc8e6", FOREST],
    "Paper Pack": [LIME, FOREST],
    "Crumbled Paper": ["#b69ce8", FOREST],
    "Slippers": ["#f4f1e8", FOREST],
  };
  const boxes = window.CLICK_BOXES; // media/boxes.js: videos[video][frame] = [[x1, y1, x2, y2, conf, class], ...]
  const { frameWidth: FW, frameHeight: FH, columns: COLS } = boxes.sheet;
  const FRAME_MS = 1000 / boxes.fps;
  const PLAYS = 2; // move on after each video has played twice

  document.getElementById("hero-gif").hidden = true; // still photo for visitors without scripts
  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas.getContext("2d");
  const svg = document.getElementById("hero-boxes");
  const shade = document.getElementById("hero-shade");
  const pill = document.getElementById("hero-objects");
  const modeButtons = document.querySelectorAll(".mode-btn");
  const count = document.getElementById("gif-count");
  const caption = document.getElementById("gif-caption");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let index = 1; // start on video 2: smaller than video 1, so the page loads faster
  let mode = "single";
  let sheet = null; // the loaded sprite sheet of the current video
  let start = 0; // when the current video started playing
  let shown = -1; // frame currently on screen
  let width = 0, height = 0;
  const sheets = new Map(); // video index -> Image, the current one and the preloaded next one

  const frameCount = () => boxes.videos[index].length;

  function sheetFor(i) {
    if (!sheets.has(i)) {
      const im = new Image();
      im.decoding = "async";
      im.src = `media/${i + 1}.jpg`;
      sheets.set(i, im);
    }
    return sheets.get(i);
  }

  function drawFrame(f) {
    ctx.drawImage(sheet, (f % COLS) * FW, Math.floor(f / COLS) * FH, FW, FH, 0, 0, FW, FH);
    drawOverlay(f);
  }

  function escape(s) {
    return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  }

  function drawOverlay(f) {
    const all = boxes ? boxes.videos[index][f] || [] : [];
    const list =
      mode === "single" ? all.map((b) => [b, `TRASH · ${b[4].toFixed(2)}`, LIME, FOREST])
      : mode === "multi" ? all.filter((b) => b[5]).map((b) => [b, b[5], ...CLASS_STYLE[b[5]]])
      : [];
    let out = "";
    for (const [b, label, bg, fg] of list) {
      const x = Math.round(b[0] * width), y = Math.round(b[1] * height);
      const w = Math.round((b[2] - b[0]) * width), h = Math.round((b[3] - b[1]) * height);
      const tw = Math.round(label.length * 6.2 + 12), th = 16; // Space Mono: 0.62 em per character at 10 px
      const tx = Math.min(Math.max(x, 0), width - tw);
      const ty = y - th - 2 >= 0 ? y - th - 2 : y + 2;
      out += `<rect x="${x + 1}" y="${y + 1}" width="${Math.max(w - 2, 0)}" height="${Math.max(h - 2, 0)}" fill="none" stroke="${bg}" stroke-width="2"/>`
        + `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="${bg}"/>`
        + `<text x="${tx + 6}" y="${ty + th / 2}" dominant-baseline="central" fill="${fg}" font-family="'Space Mono', monospace" font-weight="700" font-size="10">${escape(label)}</text>`;
    }
    svg.innerHTML = out;
    const on = mode !== "none";
    shade.style.opacity = on ? "1" : "0";
    pill.hidden = !on;
    pill.textContent = `${list.length} object${list.length === 1 ? "" : "s"}`;
    shown = f;
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (!sheet) return;
    if (!start) start = now;
    const n = frameCount();
    const elapsed = now - start;
    if (!reduceMotion && elapsed >= n * FRAME_MS * PLAYS) return go(1);
    const f = Math.floor(elapsed / FRAME_MS) % n;
    if (f !== shown) drawFrame(f);
  }

  function setModeUi() {
    player.setAttribute("aria-label", `Test video ${index + 1}: ${VIDEOS[index]}${MODES[mode].alt}`);
    caption.textContent = MODES[mode].caption;
    modeButtons.forEach((b) => {
      const on = b.dataset.mode === mode;
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("bg-forest", on);
      b.classList.toggle("text-white", on);
      b.classList.toggle("text-forest", !on);
      b.classList.toggle("hover:bg-forest/5", !on);
    });
  }

  function load() {
    const my = index;
    sheet = null;
    start = 0;
    shown = -1;
    count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(VIDEOS.length).padStart(2, "0")}`;
    setModeUi();
    // keep only the current and next sheets in memory
    for (const k of [...sheets.keys()]) if (k !== index && k !== (index + 1) % VIDEOS.length) sheets.delete(k);
    const im = sheetFor(index);
    const ready = () => {
      if (my !== index) return;
      sheet = im;
      drawFrame(0);
      sheetFor((index + 1) % VIDEOS.length); // preload the next video
    };
    if (im.complete && im.naturalWidth) ready();
    else im.addEventListener("load", ready, { once: true });
  }

  function go(step) {
    index = (index + step + VIDEOS.length) % VIDEOS.length;
    load();
  }

  new ResizeObserver(() => {
    width = player.clientWidth;
    height = player.clientHeight;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    if (shown >= 0) drawOverlay(shown);
  }).observe(player);

  document.getElementById("gif-prev").addEventListener("click", () => go(-1));
  document.getElementById("gif-next").addEventListener("click", () => go(1));
  modeButtons.forEach((b) => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    setModeUi();
    if (shown >= 0) drawOverlay(shown);
  }));

  load();
  requestAnimationFrame(tick);
}
