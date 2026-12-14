const CONCEPTS: [string, string, string][] = [
  ["#17141a", "#2c2630", "Concept 01"],
  ["#5a0b16", "#7d1626", "Concept 02"],
  ["#d9cdb8", "#b8a98f", "Concept 03"],
  ["#2b2d33", "#43464e", "Concept 04"],
  ["#1d2b22", "#304a3a", "Concept 05"],
  ["#3a2230", "#573248", "Concept 06"],
];

function isTouchLayout() {
  return window.matchMedia("(max-width: 700px)").matches;
}

function faceIndex(
  buttons: HTMLElement[],
  hangers: SVGElement[],
  index: number,
) {
  buttons.forEach((btn, i) => {
    const active = i === index;
    btn.classList.toggle("is-face", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    const d = i - index;
    let ang = active ? 0 : d < 0 ? -38 : 38;
    if (!active && Math.abs(d) === 1) ang += d < 0 ? -8 : 8;
    const z = active ? 120 : 0;
    btn.style.transform = `rotateY(${ang}deg) translateZ(${z}px)`;
  });
  hangers.forEach((hanger, i) => {
    if (buttons[i]?.classList.contains("is-face")) {
      hanger.style.transform = "";
    }
  });
}

export function initGarmentRail() {
  const rail = document.querySelector<HTMLElement>("[data-garment-rail]");
  if (!rail) return;

  const buttons = [...rail.querySelectorAll<HTMLElement>("[data-garment-item]")];
  const hangers = buttons.map((btn) => btn.querySelector<SVGElement>("[data-garment-hanger]")).filter(Boolean) as SVGElement[];
  if (!buttons.length) return;

  let current = 0;
  let cycleTimer = 0;
  let swayRaf = 0;
  let hoverLock = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const layoutRail = () => {
    if (isTouchLayout()) {
      rail.classList.add("pp-rail--touch");
      buttons.forEach((btn) => {
        btn.style.left = "";
      });
      return;
    }
    rail.classList.remove("pp-rail--touch");
    const width = rail.parentElement?.clientWidth ?? rail.clientWidth;
    const spacing = Math.min(250, (width - 60) / CONCEPTS.length);
    buttons.forEach((btn, i) => {
      btn.style.left = `${30 + i * spacing}px`;
    });
  };

  const startCycle = () => {
    clearInterval(cycleTimer);
    if (reduced || hoverLock || isTouchLayout()) return;
    cycleTimer = window.setInterval(() => {
      current = (current + 1) % buttons.length;
      faceIndex(buttons, hangers, current);
    }, 1700);
  };

  const select = (index: number, fromUser: boolean) => {
    current = index;
    faceIndex(buttons, hangers, current);
    if (fromUser) {
      hoverLock = true;
      clearInterval(cycleTimer);
    }
  };

  buttons.forEach((btn, i) => {
    btn.addEventListener("mouseenter", () => select(i, true));
    btn.addEventListener("focus", () => select(i, true));
    btn.addEventListener("mouseleave", () => {
      hoverLock = false;
      startCycle();
    });
    btn.addEventListener("blur", () => {
      if (!rail.contains(document.activeElement)) {
        hoverLock = false;
        startCycle();
      }
    });
    btn.addEventListener("click", () => select(i, true));
  });

  rail.addEventListener("mouseleave", () => {
    hoverLock = false;
    startCycle();
  });

  const sway = (t0: number) => {
    const t = (performance.now() - t0) / 1000;
    buttons.forEach((btn, i) => {
      if (btn.classList.contains("is-face")) return;
      const hanger = hangers[i];
      if (!hanger) return;
      const angle = reduced ? 0 : Math.sin(t * 1.6 + i) * 3;
      hanger.style.transform = `rotate(${angle}deg)`;
    });
    swayRaf = requestAnimationFrame(() => sway(t0));
  };

  const boot = () => {
    layoutRail();
    faceIndex(buttons, hangers, current);
    startCycle();
    cancelAnimationFrame(swayRaf);
    if (!reduced && !isTouchLayout()) sway(performance.now());
  };

  boot();
  window.addEventListener("resize", () => {
    layoutRail();
    faceIndex(buttons, hangers, current);
    startCycle();
  });

  return () => {
    clearInterval(cycleTimer);
    cancelAnimationFrame(swayRaf);
  };
}