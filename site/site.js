// The movement of the page. Without this file everything is there: the years move by hand, and all is in its place.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // On a small screen the menu leaves while you read down and comes back when you scroll up or reach it with the keyboard.
  const bar = document.querySelector('.bar-top');
  const small = matchMedia('(max-width: 900px)');
  let last = scrollY;
  addEventListener('scroll', () => {
    const now = Math.max(0, scrollY);
    if (Math.abs(now - last) < 8) return;
    bar.classList.toggle('away', small.matches && now > last && now > 120 && !bar.contains(document.activeElement));
    last = now;
  }, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('away'));

  // Messages that arrive and the light in the window wait until they are seen.
  if ('IntersectionObserver' in window && !calm.matches) {
    const watch = new IntersectionObserver((seen) => seen.forEach((one) => {
      if (!one.isIntersecting) return;
      one.target.classList.remove('wait');
      watch.unobserve(one.target);
    }), { threshold: 0.3 });
    document.querySelectorAll('.said, .pair, .night').forEach((part) => {
      if (part.getBoundingClientRect().top < innerHeight * 0.7) return; // already on the screen
      part.classList.add('wait');
      watch.observe(part);
    });
  }

  // After a question is chosen, its answer is brought into view if it stands below the edge of the screen.
  const ask = document.querySelector('.ask fieldset');
  if (ask) ask.addEventListener('change', () => {
    const from = small.matches ? ask.querySelector('.questions') : ask; // on a phone the questions stand under the heading
    const by = Math.min(ask.getBoundingClientRect().bottom + 16 - innerHeight, from.getBoundingClientRect().top - (small.matches ? 12 : bar.offsetHeight + 12));
    if (by > 0) scrollBy({ top: by, behavior: calm.matches ? 'auto' : 'smooth' });
  });

  // The years: choose one and the view travels to it, longer for a long way. A swipe moves it by hand.
  const road = document.querySelector('.road');
  if (!road) return;
  const years = [...road.children];
  const links = [...document.querySelectorAll('.rule a')];
  const mark = document.querySelector('.rule i');
  const [back, on] = document.querySelectorAll('.step');
  const gull = document.querySelector('.gull');
  let places = []; // where the row can stand: { at: how far it is moved, year: which year that is }
  let now = -1;
  let here = 0; // the place that is nearest to the middle now
  let wanted = -1; // the place that was chosen last: at the ends of the row two years can stand in the same spot
  let trip = 0; // the running journey, if there is one

  function measure() {
    // style.css says what can stand in the middle: a year, or on a phone each half of the two wide ones
    const end = road.scrollWidth - road.clientWidth;
    const left = road.getBoundingClientRect().left - road.scrollLeft;
    places = [...road.querySelectorAll('.road > li, .view, .trip, .stop')].filter((part) => getComputedStyle(part).scrollSnapAlign.includes('center')).map((part) => {
      const box = part.getBoundingClientRect();
      return { at: Math.max(0, Math.min(end, box.left - left + (box.width - road.clientWidth) / 2)), year: years.indexOf(part.closest('.road > li')) };
    });
  }
  const placeOf = (year) => places.findIndex((place) => place.year === year);
  function show() {
    const x = road.scrollLeft;
    const wide = road.clientWidth;
    const next = places.findIndex((place, n) => n > 0 && x <= place.at + 1); // the row is between the places next - 1 and next
    const [a, b] = next < 0 ? [places[places.length - 1], places[places.length - 1]] : [places[next - 1], places[next]];
    const part = b.at > a.at ? Math.max(0, Math.min(1, (x - a.at) / (b.at - a.at))) : 0;
    const chosen = !trip && places[wanted] && Math.abs(places[wanted].at - x) < 2 ? places[wanted] : null;
    const at = chosen ? chosen.year : a.year + (b.year - a.year) * part;
    here = places.indexOf(chosen || (part < 0.5 ? a : b));
    years.forEach((year, i) => {
      const from = year.offsetLeft - x - wide / 2; // the middle of the screen, from this year's left edge
      const away = Math.max(from, -from - year.offsetWidth, 0) / wide;
      // On a phone the words fade as their year leaves. On a computer a neighbor's words step back when the window's edge would cut them.
      if (small.matches) year.lastElementChild.style.opacity = Math.max(0, 1 - away * 3).toFixed(2);
      else year.querySelectorAll('.told, .trip').forEach((words) => {
        const left = year.offsetLeft + words.offsetLeft - x;
        words.style.opacity = i === Math.round(at) || (left >= 0 && left + words.offsetWidth <= wide) ? '' : 0;
      });
      year.classList.toggle('seen', away < 0.1);
      if (gull && !calm.matches && year.contains(gull)) gull.style.transform = `translate(${Math.max(-60, Math.min(60, (from + year.offsetWidth / 2) / wide * 90)).toFixed(1)}%, ${(Math.abs(from + year.offsetWidth / 2) / wide * -30).toFixed(1)}%)`;
    });
    mark.style.transform = `translateX(${at * 100}%)`;
    const year = places[here].year;
    back.disabled = here === 0;
    on.disabled = here === places.length - 1;
    if (year === now) return;
    now = year;
    years.forEach((one, i) => one.classList.toggle('now', i === year));
    links.forEach((link, i) => (i === year ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
  }
  function stop() {
    cancelAnimationFrame(trip);
    trip = 0;
    road.style.scrollSnapType = road.style.overflowX = '';
  }
  function go(place) {
    stop();
    wanted = Math.max(0, Math.min(places.length - 1, place));
    const to = places[wanted].at;
    const from = road.scrollLeft;
    const far = Math.abs(to - from) / road.clientWidth * (small.matches ? 1 : 2.5);
    if (calm.matches || far < 0.02) { road.scrollLeft = to; show(); return; }
    const time = 520 + 150 * far; // the next year takes about 0.7 s, the whole life about 1.4 s
    const start = performance.now();
    road.style.scrollSnapType = 'none';
    const move = (t) => {
      const part = Math.min(1, Math.max(0, (t - start) / time));
      road.scrollLeft = from + (to - from) * (part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2);
      if (part < 1) trip = requestAnimationFrame(move); else { stop(); show(); }
    };
    trip = requestAnimationFrame(move);
  }

  road.addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
  // One swipe is one step, even a slow one across the two wide years, where the browser would slide back.
  let touch = null;
  road.addEventListener('touchstart', (event) => {
    stop();
    touch = event.touches.length === 1 ? { place: here, from: road.scrollLeft } : null;
  }, { passive: true });
  road.addEventListener('touchend', () => {
    if (!touch) return;
    const by = road.scrollLeft - touch.from;
    const to = touch.place + Math.sign(by);
    touch = null;
    if (Math.abs(by) < 40 || calm.matches || !places[to]) return;
    go(to);
    if (trip) road.style.overflowX = 'hidden'; // stops the browser's own slide
  }, { passive: true });
  road.addEventListener('wheel', stop, { passive: true });
  road.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(here + (event.key === 'ArrowRight' ? 1 : -1));
  });
  links.forEach((link, i) => link.addEventListener('click', (event) => { event.preventDefault(); go(placeOf(i)); }));
  years.forEach((year, i) => year.querySelector('.view').addEventListener('click', () => { if (i !== now) go(placeOf(i)); }));
  back.hidden = on.hidden = false;
  back.addEventListener('click', () => go(here - 1));
  on.addEventListener('click', () => go(here + 1));
  // A phone's browser also says "resize" each time its own bar comes or goes: the row is as it was then, and stays where it is.
  let size = '';
  const sized = () => `${road.clientWidth} ${road.scrollWidth}`;
  const fit = () => {
    if (sized() === size) return;
    const [year, place, count] = [now, here, places.length];
    stop();
    measure();
    size = sized();
    road.scrollLeft = places[places.length === count ? place : placeOf(year)].at;
    show();
  };
  addEventListener('resize', fit);
  measure();
  size = sized();
  road.scrollLeft = places[placeOf(2)].at; // it opens on 2021, with Lisbon beside it and years on both sides
  show();
  // The row changes without a "resize" too: when the letters come, and when the page gets its scroll bar.
  if (document.fonts) document.fonts.ready.then(fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(road);
})();
