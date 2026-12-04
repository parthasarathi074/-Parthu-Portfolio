const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const rootStyle = document.documentElement.style;
const cardFrame = document.querySelector(".polaroid-frame");
const cardArea = document.querySelector(".center-card");
const marquee = document.querySelector(".marquee-strip");
const marqueeToggle = document.querySelector(".marquee-toggle");

marqueeToggle.hidden = false;
marquee.classList.add("marquee-active");
marqueeToggle.addEventListener("click", () => {
  const paused = marquee.classList.toggle("marquee-paused");
  marqueeToggle.textContent = paused ? "Play ticker" : "Pause ticker";
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        if (!motionPreference.matches) entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.1, rootMargin: "0px 0px -32px 0px" });
  document.querySelectorAll(".reveal").forEach((card) => observer.observe(card));
}

const motion = {
  scrollY: { value: 0, target: 0, damping: 10, epsilon: 0.01 },
  progress: { value: 0, target: 0, damping: 10, epsilon: 0.0001 },
  tiltX: { value: 0, target: 0, damping: 14, epsilon: 0.01 },
  tiltY: { value: 0, target: 0, damping: 14, epsilon: 0.01 },
};

let frame = null;
let lastTimestamp = null;

function applyMotion() {
  rootStyle.setProperty("--scroll-y", motion.scrollY.value.toFixed(2) + "px");
  rootStyle.setProperty("--scroll-progress", motion.progress.value.toFixed(4));
  cardFrame.style.setProperty("--tilt-x", motion.tiltX.value.toFixed(2) + "deg");
  cardFrame.style.setProperty("--tilt-y", motion.tiltY.value.toFixed(2) + "deg");
}

function animate(timestamp) {
  const elapsed = lastTimestamp === null ? 0 : Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;
  let moving = false;

  for (const axis of Object.values(motion)) {
    const distance = axis.target - axis.value;
    if (Math.abs(distance) <= axis.epsilon) {
      axis.value = axis.target;
    } else {
      axis.value += distance * (1 - Math.exp(-axis.damping * elapsed));
      moving = true;
    }
  }

  applyMotion();
  frame = moving ? requestAnimationFrame(animate) : null;
  if (!moving) lastTimestamp = null;
}

function requestTick() {
  if (!motionPreference.matches && frame === null) frame = requestAnimationFrame(animate);
}

function readScroll() {
  const scrollHeight = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
  motion.scrollY.target = Math.min(Math.max(window.scrollY, 0), scrollHeight);
  motion.progress.target = scrollHeight ? motion.scrollY.target / scrollHeight : 0;
  requestTick();
}

function resetTilt() {
  motion.tiltX.target = 0;
  motion.tiltY.target = 0;
  requestTick();
}

window.addEventListener("scroll", readScroll, { passive: true });
window.addEventListener("resize", readScroll, { passive: true });
cardArea.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || motionPreference.matches) return;

  const bounds = cardArea.getBoundingClientRect();
  const clampTilt = (offset) => Math.max(-7, Math.min(7, offset * 14));
  motion.tiltX.target = clampTilt(0.5 - (event.clientY - bounds.top) / bounds.height);
  motion.tiltY.target = clampTilt((event.clientX - bounds.left) / bounds.width - 0.5);
  requestTick();
});
cardArea.addEventListener("pointerleave", resetTilt);
motionPreference.addEventListener("change", () => {
  if (motionPreference.matches && frame !== null) {
    cancelAnimationFrame(frame);
    frame = null;
    lastTimestamp = null;
  }
  resetTilt();
  readScroll();
});
readScroll();

const posterCards = document.querySelectorAll(".poster-card");
const maxCardTilt = 5.5;

function resetPosterCard(card) {
  for (const property of ["--mx", "--my", "--card-tilt-x", "--card-tilt-y"]) {
    card.style.removeProperty(property);
  }
}

posterCards.forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || motionPreference.matches) return;

    const bounds = card.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));

    card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    card.style.setProperty("--card-tilt-x", ((0.5 - y) * 2 * maxCardTilt).toFixed(2) + "deg");
    card.style.setProperty("--card-tilt-y", ((x - 0.5) * 2 * maxCardTilt).toFixed(2) + "deg");
  });

  card.addEventListener("pointerleave", () => resetPosterCard(card));
  card.addEventListener("pointercancel", () => resetPosterCard(card));
});

motionPreference.addEventListener("change", () => {
  if (motionPreference.matches) posterCards.forEach(resetPosterCard);
});
