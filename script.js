/* =========================================================
   Новогодний курс — три экрана
   Морозная сцена, карточки-пожелания, прогресс, финал
   ========================================================= */

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rand = (min, max) => min + Math.random() * (max - min);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const deck = $("#deck");
  const slides = $$(".slide", deck);
  const state = {
    current: 0,
    opened: new Set(),
  };

  const TOTAL = 6;

  /* =========================================================
     НАВИГАЦИЯ
     ========================================================= */

  function showSlide(index) {
    if (index < 0 || index >= slides.length) return;
    state.current = index;

    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      if (active) {
        slide.removeAttribute("inert");
      } else {
        slide.setAttribute("inert", "");
      }
    });

    if (window.matchMedia("(max-width: 1024px)").matches) {
      window.scrollTo(0, 0);
    }

    if (index === 2) {
      requestAnimationFrame(() => {
        resizeConfetti();
        launchConfetti();
      });
    }

    // фокус на новый экран — для клавиатуры и скринридеров
    window.setTimeout(() => {
      if (index === 1) $("#course-heading")?.focus({ preventScroll: true });
      if (index === 2) $("#final-heading")?.focus({ preventScroll: true });
      if (index === 0) $("#start")?.focus({ preventScroll: true });
    }, 450);
  }

  $("#start")?.addEventListener("click", () => showSlide(1));
  $("#back-home")?.addEventListener("click", () => showSlide(0));
  $("#to-modules")?.addEventListener("click", () => {
    resetCourse();
    showSlide(1);
  });

  $("#restart")?.addEventListener("click", () => {
    resetCourse();
    showSlide(0);
  });

  /* =========================================================
     СНЕГ
     ========================================================= */

  const snowSystems = [];

  function fitCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));

    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    return { ctx, w: rect.width, h: rect.height };
  }

  function initSnow(canvas, mode) {
    if (!canvas) return null;
    const system = {
      canvas,
      mode,
      ctx: null,
      w: 0,
      h: 0,
      flakes: [],
    };

    const fit = fitCanvas(canvas);
    system.ctx = fit.ctx;
    system.w = fit.w;
    system.h = fit.h;

    const count = Math.round(Math.min(170, Math.max(60, (system.w / 1600) * 140)));
    for (let i = 0; i < count; i += 1) {
      const depth = Math.random();
      system.flakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + depth * 2.7,
        vy: 9 + depth * 30,
        vx: -4 + Math.random() * 8,
        amp: 6 + depth * 24,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.7,
        alpha: 0.2 + depth * 0.52,
      });
    }

    snowSystems.push(system);
    return system;
  }

  function drawSnow(system, dt, time) {
    const { ctx, w, h, flakes, mode } = system;
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < flakes.length; i += 1) {
      const f = flakes[i];

      f.y += (f.vy * dt) / h;
      f.x += (f.vx * dt) / w;

      if (f.y > 1.03) {
        f.y = -0.03;
        f.x = Math.random();
      }
      if (f.x > 1.02) f.x = -0.02;
      if (f.x < -0.02) f.x = 1.02;

      const drift = Math.sin(time * f.speed + f.phase) * f.amp;
      const x = f.x * w + drift;
      const y = f.y * h;

      const onFrost = mode === "frost" || (mode === "left" && x < w * 0.56);

      ctx.beginPath();
      ctx.fillStyle = onFrost
        ? `rgba(118, 152, 194, ${f.alpha * 0.32})`
        : `rgba(170, 200, 235, ${f.alpha * 0.2})`;
      ctx.arc(x, y, f.r * 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.arc(x, y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* =========================================================
     БОКЕ И МЕРЦАНИЕ
     ========================================================= */

  function buildBokeh(layer, opts) {
    if (!layer) return;
    const { count = 24, warmChance = 0.4, spread = [5, 96] } = opts || {};
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("i");
      const size = 0.4 + Math.random() * 1.9;

      if (Math.random() < warmChance) dot.classList.add("warm");

      dot.style.left = `${rand(spread[0], spread[1]).toFixed(2)}%`;
      dot.style.top = `${rand(3, 94).toFixed(2)}%`;
      dot.style.setProperty("--s", size.toFixed(2));
      dot.style.setProperty("--o", (0.1 + Math.random() * 0.34).toFixed(2));
      dot.style.setProperty("--d", `${(12 + Math.random() * 16).toFixed(1)}s`);
      dot.style.setProperty("--delay", `${(-Math.random() * 26).toFixed(1)}s`);
      dot.style.setProperty("--dx", `${(Math.random() * 26 - 12).toFixed(0)}`);
      dot.style.setProperty("--dy", `${(-10 - Math.random() * 24).toFixed(0)}`);
      frag.appendChild(dot);
    }

    layer.appendChild(frag);
  }

  function buildTwinkle(layer, opts) {
    if (!layer) return;
    const { count = 30, zones = [], warmChance = 0.5 } = opts || {};
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("i");
      const zone = zones[Math.floor(Math.random() * zones.length)] || { x: [10, 95], y: [5, 80] };
      const size = i % 8 === 0 ? 0.3 + Math.random() * 0.12 : 0.1 + Math.random() * 0.16;

      if (Math.random() < warmChance) dot.classList.add("warm");

      dot.style.left = `${rand(zone.x[0], zone.x[1]).toFixed(2)}%`;
      dot.style.top = `${rand(zone.y[0], zone.y[1]).toFixed(2)}%`;
      dot.style.setProperty("--s", size.toFixed(2));
      dot.style.setProperty("--t", `${(3.2 + Math.random() * 4.4).toFixed(1)}s`);
      dot.style.setProperty("--delay", `${(Math.random() * 9).toFixed(1)}s`);
      frag.appendChild(dot);
    }

    layer.appendChild(frag);
  }

  /* =========================================================
     КОНФЕТТИ НА ФИНАЛЕ
     ========================================================= */

  const confetti = {
    canvas: $("#confetti"),
    ctx: null,
    w: 0,
    h: 0,
    parts: [],
  };

  function resizeConfetti() {
    if (!confetti.canvas) return;
    const fit = fitCanvas(confetti.canvas);
    confetti.ctx = fit.ctx;
    confetti.w = fit.w;
    confetti.h = fit.h;
  }

  function launchConfetti() {
    if (!confetti.canvas || reduceMotion.matches) return;
    resizeConfetti();

    const colors = ["#F5C93D", "#FFFFFF", "#DCE9F8", "#D94A3D", "#E0A81E"];
    const { w, h } = confetti;

    confetti.parts = [];
    for (let i = 0; i < 150; i += 1) {
      confetti.parts.push({
        x: w * rand(0.08, 0.92),
        y: h * rand(0.04, 0.28),
        vx: rand(-150, 150),
        vy: rand(-260, -60),
        g: rand(180, 300),
        rot: rand(0, Math.PI * 2),
        vr: rand(-6, 6),
        size: rand(4, 9),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() < 0.35 ? "star" : "rect",
        life: rand(2.2, 4),
        age: 0,
      });
    }
  }

  function drawConfetti(dt) {
    if (!confetti.ctx) return;
    const { ctx, w, h, parts } = confetti;
    ctx.clearRect(0, 0, w, h);
    if (!parts.length) return;

    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const p = parts[i];
      p.age += dt;
      if (p.age > p.life) {
        parts.splice(i, 1);
        continue;
      }

      p.vy += p.g * dt;
      p.vx *= 0.992;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      const alpha = Math.min(1, (p.life - p.age) / 0.6);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.shape === "star") {
        ctx.beginPath();
        for (let s = 0; s < 5; s += 1) {
          const a = (Math.PI * 2 * s) / 5 - Math.PI / 2;
          const r = p.size * 0.55;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      }
      ctx.restore();
    }
  }

  /* =========================================================
     КАРТОЧКИ
     ========================================================= */

  const cards = $$(".card", $("#cards"));
  const progressCount = $("#progress-count");
  const progressFill = $("#progress-fill");
  const progressTrack = $("#progress-track");
  const progressStars = $$(".progress__star", $("#progress-stars"));
  const finish = $("#finish");
  const finishBtn = $("#finish-btn");

  const heartMarkup = 'Спасибо <span aria-hidden="true">❤</span>';
  const checkMarkup = 'Спасибо <span aria-hidden="true">✓</span>';

  cards.forEach((card) => {
    const index = Number(card.dataset.index);
    const front = $(".card__face--front", card);
    const back = $(".card__face--back", card);
    const thanks = $(".card__thanks", card);
    const title = $(".card__title", card)?.textContent?.trim() || "Пожелание";
    const num = card.querySelector(".card__num")?.textContent?.trim() || "";

    function applyState(open) {
      card.classList.toggle("is-open", open);
      card.setAttribute("aria-expanded", String(open));
      front.setAttribute("aria-hidden", String(open));
      back.setAttribute("aria-hidden", String(!open));
      thanks.tabIndex = open ? 0 : -1;
      card.setAttribute(
        "aria-label",
        `${num}. ${title}. ${open ? "Пожелание открыто. Нажмите, чтобы закрыть." : "Открыть пожелание."}`
      );
    }

    function openCard() {
      if (card.classList.contains("is-open")) return;
      applyState(true);
      if (!state.opened.has(index)) {
        state.opened.add(index);
        updateProgress();
        burstHearts(card, 6, true);
      }
    }

    function closeCard() {
      applyState(false);
      if (card.contains(document.activeElement)) card.focus({ preventScroll: true });
    }

    card.addEventListener("click", (event) => {
      if (event.target.closest(".card__thanks")) return;
      if (card.classList.contains("is-open")) closeCard();
      else openCard();
    });

    card.addEventListener("keydown", (event) => {
      if (event.target !== card) return;
      if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        if (card.classList.contains("is-open")) closeCard();
        else openCard();
      }
    });

    thanks.addEventListener("click", (event) => {
      event.stopPropagation();
      if (card.classList.contains("is-thanked")) return;
      card.classList.add("is-thanked");
      thanks.classList.add("is-thanked");
      thanks.innerHTML = checkMarkup;
      burstHearts(card, 9, false);
    });

    applyState(false);
  });

  function updateProgress() {
    const count = state.opened.size;
    const pct = Math.round((count / TOTAL) * 100);

    progressFill.style.width = `${pct}%`;
    progressCount.textContent = `${count} из ${TOTAL} модулей`;
    progressTrack.setAttribute("aria-valuenow", String(count));

    progressStars.forEach((star, i) => star.classList.toggle("is-lit", state.opened.has(i)));

    if (count === TOTAL) {
      finish.classList.add("is-shown");
    } else {
      finish.classList.remove("is-shown");
    }
  }

  function resetCourse() {
    state.opened.clear();

    cards.forEach((card) => {
      card.classList.remove("is-open", "is-thanked", "is-done");
      card.setAttribute("aria-expanded", "false");
      const front = $(".card__face--front", card);
      const back = $(".card__face--back", card);
      const thanks = $(".card__thanks", card);
      front.setAttribute("aria-hidden", "false");
      back.setAttribute("aria-hidden", "true");
      thanks.tabIndex = -1;
      thanks.classList.remove("is-thanked");
      thanks.innerHTML = heartMarkup;
      const title = $(".card__title", card)?.textContent?.trim() || "Пожелание";
      const num = card.querySelector(".card__num")?.textContent?.trim() || "";
      card.setAttribute("aria-label", `${num}. ${title}. Открыть пожелание.`);
    });

    updateProgress();
    confetti.parts = [];
    if (confetti.ctx) confetti.ctx.clearRect(0, 0, confetti.w, confetti.h);
  }

  finishBtn?.addEventListener("click", () => {
    if (state.opened.size === TOTAL) showSlide(2);
  });

  /* =========================================================
     ВЗРЫВ СЕРДЕЧЕК НА КАРТОЧКЕ
     ========================================================= */

  function burstHearts(card, count, big) {
    if (reduceMotion.matches) return;
    const layer = document.createElement("span");
    layer.className = "card__hearts";
    card.appendChild(layer);

    for (let i = 0; i < count; i += 1) {
      const heart = document.createElement("span");
      heart.className = "card__heart";
      heart.textContent = i % 3 === 0 ? "✦" : "❤";
      heart.style.setProperty("--hx", `${rand(-40, 40)}px`);
      heart.style.setProperty("--hy", `${rand(-80, -40)}px`);
      heart.style.setProperty("--hr", `${rand(-25, 25)}deg`);
      heart.style.setProperty("--hd", `${rand(0, 0.14)}s`);
      heart.style.setProperty("--hs", `${(big ? 1 : 0.8) * rand(0.7, 1.2)}`);
      layer.appendChild(heart);
    }

    window.setTimeout(() => layer.remove(), 1300);
  }

  /* =========================================================
     ПАРАЛЛАКС
     ========================================================= */

  function attachParallax(slide, target, amountX, amountY) {
    if (!slide || !target) return;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    let active = false;

    function step() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      target.style.transform = `translate3d(${(-cx * amountX).toFixed(2)}px, ${(-cy * amountY).toFixed(2)}px, 0)`;
      raf = 0;
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        raf = requestAnimationFrame(step);
      }
    }

    slide.addEventListener("pointermove", (event) => {
      if (reduceMotion.matches) return;
      const rect = slide.getBoundingClientRect();
      tx = (event.clientX - rect.left) / rect.width - 0.5;
      ty = (event.clientY - rect.top) / rect.height - 0.5;
      if (!raf) raf = requestAnimationFrame(step);
    });

    slide.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(step);
    });
  }

  /* =========================================================
     ЗАПУСК
     ========================================================= */

  const snow1 = initSnow($("#snow-1"), "left");
  const snow2 = initSnow($("#snow-2"), "frost");
  const snow3 = initSnow($("#snow-3"), "frost");

  buildBokeh($("#bokeh-1"), { count: 30, warmChance: 0.5, spread: [5, 96] });
  buildBokeh($("#bokeh-2"), { count: 26, warmChance: 0.45, spread: [4, 97] });
  buildBokeh($("#bokeh-3"), { count: 22, warmChance: 0.5, spread: [4, 97] });

  buildTwinkle($("#twinkle-1"), {
    count: 36,
    warmChance: 0.5,
    zones: [
      { x: [10, 40], y: [16, 66] },
      { x: [50, 96], y: [4, 32] },
      { x: [60, 78], y: [36, 76] },
    ],
  });

  buildTwinkle($("#twinkle-2"), {
    count: 30,
    warmChance: 0.45,
    zones: [
      { x: [3, 34], y: [4, 30] },
      { x: [36, 96], y: [2, 12] },
      { x: [62, 99], y: [10, 94] },
    ],
  });

  buildTwinkle($("#twinkle-3"), {
    count: 26,
    warmChance: 0.5,
    zones: [
      { x: [4, 96], y: [3, 18] },
      { x: [2, 30], y: [20, 92] },
      { x: [70, 98], y: [20, 92] },
    ],
  });

  attachParallax($("#screen-1"), $("#hero-art"), 9, 7);
  attachParallax($("#screen-2"), $(".course-bg", $("#screen-2")), 7, 6);
  attachParallax($("#screen-3"), $(".final-bg", $("#screen-3")), 7, 6);

  resizeConfetti();

  let lastTime = performance.now();
  let running = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const time = now / 1000;

    const activeSnow = [snow1, snow2, snow3][state.current];
    if (activeSnow) drawSnow(activeSnow, dt, time);
    if (state.current === 2) drawConfetti(dt);

    if (running) requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();

    if (reduceMotion.matches) {
      const active = [snow1, snow2, snow3][state.current];
      if (active) drawSnow(active, 0, 0);
    } else {
      requestAnimationFrame(frame);
    }
  }

  function stop() {
    running = false;
  }

  function resizeAll() {
    snowSystems.forEach((system) => {
      const fit = fitCanvas(system.canvas);
      system.ctx = fit.ctx;
      system.w = fit.w;
      system.h = fit.h;
      if (system.w && system.flakes.length) {
        // пересчитываем относительные координаты — они уже в долях, ок
      }
    });
    resizeConfetti();
    start();
  }

  window.addEventListener("resize", () => {
    window.clearTimeout(window.__resizeTimer);
    window.__resizeTimer = window.setTimeout(resizeAll, 140);
  });

  reduceMotion.addEventListener?.("change", () => {
    stop();
    start();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  /* стартовый прогресс */
  updateProgress();
  start();
})();
