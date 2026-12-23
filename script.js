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

// Hero player: nine test videos, each with no / single-class / multi-class annotations
const heroGif = document.getElementById("hero-gif");
if (heroGif) {
  // frames at 10 fps, used to move on after each video has played twice
  const VIDEOS = [
    { frames: 68, alt: "a chocolate wrapper on soil beside grass" },
    { frames: 43, alt: "a plastic soft-drink bottle on dry ground" },
    { frames: 48, alt: "a crumpled wrapper on asphalt" },
    { frames: 46, alt: "a plastic packet and a small bottle among dry leaves" },
    { frames: 55, alt: "a crumpled wrapper in grass" },
    { frames: 63, alt: "a newspaper on a gravel path" },
    { frames: 50, alt: "a printed paper carton on leaf-strewn ground" },
    { frames: 44, alt: "a chips packet and a slipper among twigs" },
    { frames: 50, alt: "a plastic water bottle and a sachet on cracked concrete" },
  ];
  const MODES = {
    none: { alt: "", caption: "The test footage with no annotations." },
    single: { alt: ", with the detector's boxes", caption: "Boxes from the CLICK YOLO26s detector, shown at confidence 0.5 and above." },
    multi: { alt: ", with boxes labelled by material", caption: "Detector boxes with material classes from the dataset, assigned by hand." },
  };
  const modeButtons = document.querySelectorAll(".mode-btn");
  const count = document.getElementById("gif-count");
  const caption = document.getElementById("gif-caption");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 1; // start on video 2: about 6 MB, against 10 MB for video 1
  let mode = "single";
  let timer;

  const src = (m, i) => `media/${m}/${i + 1}.gif`;

  function show() {
    clearTimeout(timer);
    heroGif.src = src(mode, index);
    heroGif.alt = `Test video ${index + 1}: ${VIDEOS[index].alt}${MODES[mode].alt}`;
    count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(VIDEOS.length).padStart(2, "0")}`;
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

  heroGif.addEventListener("load", () => {
    // preload the next video so it is ready when the player moves on
    new Image().src = src(mode, (index + 1) % VIDEOS.length);
    if (!reduceMotion) {
      clearTimeout(timer);
      timer = setTimeout(() => go(1), VIDEOS[index].frames * 100 * 2);
    }
  });

  function go(step) {
    index = (index + step + VIDEOS.length) % VIDEOS.length;
    show();
  }

  document.getElementById("gif-prev").addEventListener("click", () => go(-1));
  document.getElementById("gif-next").addEventListener("click", () => go(1));
  modeButtons.forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; show(); }));
  show();
}
