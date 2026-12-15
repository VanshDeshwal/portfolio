(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Theme toggle */
  const toggle = document.querySelector('.theme-toggle');
  const label = () => toggle.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  label();
  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vd-theme', root.dataset.theme);
    label();
  });

  /* Resume menu */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('resume-menu');
  const setMenu = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('a').focus({ preventScroll: true });
  };
  menuBtn.addEventListener('click', (e) => { e.stopPropagation(); setMenu(menu.hidden); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* Pause card animations while off screen */
  const stages = document.querySelectorAll('.grid .stage');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.target.classList.toggle('is-paused', !en.isIntersecting));
    }, { rootMargin: '80px 0px' });
    stages.forEach((s) => io.observe(s));
  }

  /* Research chart: "evaluated the usual way" stops at 0.39%, then "deployed honestly" grows to 6.70%. Loops while visible. */
  const chart = document.querySelector('[data-chart]');
  const rows = [...chart.querySelectorAll('.chart-row')];
  const vals = rows.map((r) => r.querySelector('.chart-val'));
  const note = chart.querySelector('.chart-note');
  const targets = vals.map((v) => parseFloat(v.dataset.to));
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
  const CYCLE = 9.2;

  const draw = (i, p) => {
    rows[i].style.setProperty('--p', p.toFixed(4));
    vals[i].textContent = (targets[i] * p).toFixed(2) + '%';
  };
  const still = () => { draw(0, 1); draw(1, 1); note.style.opacity = 1; chart.style.opacity = 1; };

  let start = 0, raf = 0;
  const frame = (now) => {
    const t = ((now - start) / 1000) % CYCLE;
    draw(0, ease((t - 0.5) / 0.8));
    draw(1, ease((t - 1.9) / 2.1));
    note.style.opacity = t > 4.0 && t < 8.6 ? 1 : 0;
    chart.style.opacity = t > 8.6 ? Math.max(0, 1 - (t - 8.6) / 0.45) : 1;
    raf = requestAnimationFrame(frame);
  };
  const play = () => { cancelAnimationFrame(raf); start = performance.now(); raf = requestAnimationFrame(frame); };
  const stop = () => cancelAnimationFrame(raf);

  if (reduce.matches || !('IntersectionObserver' in window)) {
    still();
  } else {
    draw(0, 0); draw(1, 0); note.style.opacity = 0;
    new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? play() : stop()));
    }, { threshold: 0.55 }).observe(chart);
  }
})();
