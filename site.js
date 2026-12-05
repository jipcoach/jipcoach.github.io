const form = document.getElementById('contactForm');
const status = document.getElementById('formStatus');
const lang = document.documentElement.lang === 'it' ? 'it' : 'en';
const say = {
  en: { preview: 'This is a preview, so nothing was sent.', sending: 'Sending your message', sent: "Message sent. I'll reply by email.", failed: "That didn't send. Check your connection and try again." },
  it: { preview: "Questa è un'anteprima, quindi non è stato inviato nulla.", sending: 'Invio in corso', sent: 'Messaggio inviato. Ti rispondo via email.', failed: "L'invio non è riuscito. Controlla la connessione e riprova." }
}[lang];
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (window.PREVIEW) { status.textContent = say.preview; return; }
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = say.sending;
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    form.reset();
    status.textContent = say.sent;
  } catch (err) {
    status.textContent = say.failed;
  }
  button.disabled = false;
});

// menu on phones and narrow windows
(function () {
  const header = document.querySelector('.nav'), toggle = header.querySelector('.menu-toggle');
  const set = (open) => { header.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
  header.classList.add('has-menu');
  toggle.addEventListener('click', () => set(!header.classList.contains('open')));
  header.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('open')) { set(false); toggle.focus(); }
  });
  header.addEventListener('focusout', (e) => { if (e.relatedTarget && !header.contains(e.relatedTarget)) set(false); });
  window.matchMedia('(min-width: 1041px)').addEventListener('change', () => set(false));
})();

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moving = !reduce && 'IntersectionObserver' in window;

  if (moving) {
    document.documentElement.classList.add('js');

    // headline: runs through once, in under five seconds, and stops
    const phrases = [...document.querySelectorAll('.turn>span')];
    let i = 0;
    const show = (n) => phrases.forEach((p, k) => { p.classList.toggle('on', k === n); p.classList.toggle('gone', k < n); });
    show(0);
    const timer = setInterval(() => { show(++i); if (i === phrases.length - 1) clearInterval(timer); }, 1500);

    const count = (el) => {
      const to = parseFloat(el.dataset.to), places = (el.dataset.to.split('.')[1] || '').length, start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1400);
        el.textContent = (to * (1 - Math.pow(1 - t, 3))).toLocaleString(lang, { minimumFractionDigits: places, maximumFractionDigits: places });
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver((list) => {
      list.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll('.count').forEach(count);
        seen.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.reveal, .media').forEach((el) => seen.observe(el));

    const orbit = document.getElementById('orbit');
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      orbit.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 16) + 'px');
      orbit.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 16) + 'px');
    });
  }

  // the thread that draws itself as you scroll
  const journey = document.getElementById('help'), svg = document.getElementById('thread'),
    line = document.getElementById('line'), ghost = document.getElementById('ghost'), tip = document.getElementById('tip');
  const chapters = [...journey.querySelectorAll('.chapter')];
  const people = [...document.querySelectorAll('.people-list li')];
  const progress = document.querySelector('.progress');
  let samples = [], total = 0, knotY = [], queued = false;

  function draw() {
    if (!journey.isConnected) return;
    const room = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (room > 0 ? window.scrollY / room : 0) + ')';
    people.forEach((li) => li.classList.toggle('lit', li.getBoundingClientRect().top < window.innerHeight * 0.72));
    if (!samples.length) return;
    const target = reduce ? Infinity : window.innerHeight * 0.68 - journey.getBoundingClientRect().top;
    let at = samples[0];
    for (const s of samples) { if (s.y <= target) at = s; else break; }
    line.style.strokeDashoffset = total - at.l;
    tip.setAttribute('cx', at.x); tip.setAttribute('cy', at.y);
    tip.style.display = (reduce || at.l === 0) ? 'none' : '';
    chapters.forEach((c, n) => c.classList.toggle('reached', target >= knotY[n] - 4));
  }

  function build() {
    if (!journey.isConnected) return;
    const box = journey.getBoundingClientRect(), w = box.width, h = box.height, small = window.innerWidth <= 760;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    const knots = chapters.map((c) => {
      const k = c.querySelector('.knot').getBoundingClientRect();
      return { x: k.left - box.left + k.width / 2, y: k.top - box.top + k.height / 2 };
    });
    knotY = knots.map((p) => p.y);
    const edge = small ? knots[0].x : w / 2;
    const pts = [{ x: edge, y: small ? 100 : 150 }, ...knots, { x: edge, y: h }];
    let d = 'M' + pts[0].x + ' ' + pts[0].y;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dy = b.y - a.y;
      const swing = (small ? 7 : Math.min(w * 0.16, 180)) * (i % 2 ? 1 : -1);
      d += ' C' + (a.x + swing) + ' ' + (a.y + dy * 0.4) + ' ' + (b.x + (small ? swing : -swing * 0.6)) + ' ' + (b.y - dy * 0.4) + ' ' + b.x + ' ' + b.y;
    }
    line.setAttribute('d', d); ghost.setAttribute('d', d);
    total = line.getTotalLength();
    samples = [];
    for (let s = 0; s <= 600; s++) {
      const l = total * s / 600, p = line.getPointAtLength(l);
      samples.push({ l, x: p.x, y: p.y });
    }
    line.style.strokeDasharray = total + ' ' + total;
    draw();
  }

  window.addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
  }, { passive: true });
  window.addEventListener('load', build);
  window.addEventListener('resize', build);
  if (window.ResizeObserver) new ResizeObserver(build).observe(journey);
  build();
})();
