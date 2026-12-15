(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const easeInOut = (x) => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, p) => a + (b - a) * p;

  /* Theme toggle */
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    const label = () => toggle.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    label();
    toggle.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('vd-theme', root.dataset.theme);
      label();
    });
  }

  /* Resume menu */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('resume-menu');
  if (menuBtn && menu) {
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) menu.querySelector('a').focus({ preventScroll: true });
    };
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); setMenu(menu.hidden); });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  }

  /* CSS animations pause while off screen */
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.target.classList.toggle('is-paused', !en.isIntersecting));
    }, { rootMargin: '80px 0px' });
    document.querySelectorAll('.stage, .hero-visual').forEach((s) => io.observe(s));
  }

  /* Scripted scenes: each has tick(seconds) and still(); they run only while visible. */
  const run = (el, scene, threshold = 0.25) => {
    if (reduce || !hasIO) { scene.still(); return; }
    scene.tick(0);
    let raf = 0, start = 0;
    const frame = (now) => { scene.tick((now - start) / 1000); raf = requestAnimationFrame(frame); };
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        cancelAnimationFrame(raf);
        if (en.isIntersecting) { start = performance.now(); raf = requestAnimationFrame(frame); }
      });
    }, { threshold }).observe(el);
  };

  /* Research chart: "evaluated the usual way" stops at 0.39%, then "deployed honestly" grows to 6.70%. */
  document.querySelectorAll('[data-chart]').forEach((chart) => {
    const rows = [...chart.querySelectorAll('.chart-row')];
    const vals = rows.map((r) => r.querySelector('.chart-val'));
    const note = chart.querySelector('.chart-note');
    const targets = vals.map((v) => parseFloat(v.dataset.to));
    const CYCLE = 9.2;
    const draw = (i, p) => {
      rows[i].style.setProperty('--p', p.toFixed(4));
      vals[i].textContent = (targets[i] * p).toFixed(2) + '%';
    };
    run(chart, {
      still() { draw(0, 1); draw(1, 1); note.style.opacity = 1; chart.style.opacity = 1; },
      tick(s) {
        const t = s % CYCLE;
        draw(0, easeOut((t - 0.5) / 0.8));
        draw(1, easeOut((t - 1.9) / 2.1));
        note.style.opacity = t > 4.0 && t < 8.6 ? 1 : 0;
        chart.style.opacity = t > 8.6 ? Math.max(0, 1 - (t - 8.6) / 0.45) : 1;
      },
    }, 0.55);
  });

  /* Credit risk: a card slides in, a light scans it, the needle settles on P1..P4.
     Each applicant lands on a different level. */
  document.querySelectorAll('[data-scene="risk"]').forEach((svg) => {
    const card = svg.querySelector('.r-card');
    const beam = svg.querySelector('.r-beam');
    const needle = svg.querySelector('.r-needle');
    const segs = [...svg.querySelectorAll('.r-seg')];
    const pill = svg.querySelector('.r-pill');
    const pillText = pill.querySelector('text');
    const colors = ['#1f9d6b', '#8db63c', '#e9a13b', '#e0533d'];
    const order = [1, 3, 0, 2];
    const angle = (lvl) => -67.5 + 45 * lvl;
    const CYCLE = 6.8;
    const set = (cardX, cardO, beamX, deg, lvl, on, pillS) => {
      card.setAttribute('transform', `translate(${cardX.toFixed(2)} 0)`);
      card.style.opacity = cardO.toFixed(3);
      beam.setAttribute('x', beamX.toFixed(2));
      needle.setAttribute('transform', `rotate(${deg.toFixed(2)})`);
      segs.forEach((s, i) => s.classList.toggle('is-on', on && i === lvl));
      pillText.textContent = 'P' + (lvl + 1);
      pill.style.setProperty('--pc', colors[lvl]);
      pill.style.opacity = pillS > 0.01 ? 1 : 0;
      pill.style.transform = `scale(${Math.max(pillS, 0.001).toFixed(3)})`;
    };
    run(svg, {
      still() { set(0, 1, -40, angle(1), 1, true, 1); },
      tick(s) {
        const n = Math.floor(s / CYCLE), t = s % CYCLE;
        const lvl = order[n % order.length];
        const inP = easeOut(t / 0.5), outP = easeInOut((t - 5.9) / 0.6);
        const leaving = t >= 5.9;
        const cardX = leaving ? lerp(0, 18, outP) : lerp(-24, 0, inP);
        const cardO = leaving ? 1 - outP : inP;
        const beamX = lerp(-20, 126, easeInOut((t - 0.7) / 1.1));
        const deg = leaving ? lerp(angle(lvl), -90, outP) : lerp(-90, angle(lvl), easeBack((t - 1.7) / 1.0));
        const on = t > 2.5 && t < 6.1;
        const pillS = leaving ? 1 - outP : t > 2.5 ? easeBack((t - 2.5) / 0.35) : 0;
        set(cardX, cardO, beamX, deg, lvl, on, pillS);
      },
    });
  });

  /* ML Playground: the ghost holds the end of the line and moves it step by step (big steps first,
     like gradient descent) until it fits; the error lines shrink; then it cheers. */
  document.querySelectorAll('[data-scene="fit"]').forEach((svg) => {
    const NS = 'http://www.w3.org/2000/svg';
    const pts = [[40, 102], [58, 84], [74, 88], [92, 70], [108, 74], [126, 60], [144, 63], [162, 47], [182, 45]];
    const X0 = 26, X1 = 198;
    // The least-squares line is where the ghost ends up.
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
    const m = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    const goal = [my + m * (X0 - mx), my + m * (X1 - mx)];
    const from = [70, 100];
    const ptsG = svg.querySelector('.f-pts'), resG = svg.querySelector('.f-res');
    const res = pts.map(([x, y]) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 3.4); ptsG.appendChild(c);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', y); resG.appendChild(l);
      return l;
    });
    const line = svg.querySelector('.f-line');
    const ghost = svg.querySelector('.f-ghost');
    const STEPS = 7, STEP = 0.5, T0 = 0.7, CYCLE = 7.6;
    const DONE = T0 + STEPS * STEP;
    const draw = (w, hop, happy, fade, bob) => {
      const yL = lerp(goal[0], from[0], w), yR = lerp(goal[1], from[1], w);
      line.setAttribute('y1', yL.toFixed(2)); line.setAttribute('y2', yR.toFixed(2));
      res.forEach((l, i) => l.setAttribute('y2', (yL + (yR - yL) * (pts[i][0] - X0) / (X1 - X0)).toFixed(2)));
      ghost.setAttribute('transform', `translate(214 ${(yR - 2 - hop + bob).toFixed(2)})`);
      svg.classList.toggle('is-happy', happy);
      svg.style.opacity = fade.toFixed(3);
    };
    run(svg, {
      still() { draw(0, 0, true, 1, 0); },
      tick(s) {
        const t = s % CYCLE;
        // Each step removes half of the remaining error, so the moves shrink as it converges.
        let w = 1;
        if (t > T0) {
          const u = (t - T0) / STEP, k = Math.floor(u);
          w = k >= STEPS ? 0 : lerp(Math.pow(0.5, k), k + 1 >= STEPS ? 0 : Math.pow(0.5, k + 1), easeInOut((u - k) / 0.55));
        }
        const ht = t - DONE - 0.1;
        const hop = ht > 0 && ht < 0.9 ? Math.abs(Math.sin((ht / 0.45) * Math.PI)) * 6 : 0;
        const happy = t > DONE && t < CYCLE - 0.3;
        const fade = t < 0.35 ? t / 0.35 : t > CYCLE - 0.45 ? Math.max(0, (CYCLE - t) / 0.45) : 1;
        draw(w, hop, happy, fade, happy ? 0 : Math.sin(s * 2.4) * 1.2);
      },
    });
  });
})();
