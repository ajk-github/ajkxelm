(() => {
  // ---------- Envelope opening animation ----------
  // Keyframes were measured frame-by-frame from the reference recording.
  // Times are seconds from the moment the closed envelope appears.
  const hero = document.querySelector('.hero');
  const card = document.querySelector('.hero__card');
  const rear = document.querySelector('.env--rear');
  const front = document.querySelector('.env--front');
  const flap = document.querySelector('.env__flap');
  const liner = document.querySelector('.env__liner');
  const playBtn = document.querySelector('.hero__play');

  const T0 = 0.5; // recording time when the envelope appears
  // envelope top edge (px) — x is always centred, scale grows as it drops
  const ENV = [
    [0.50, 145], [0.83, 145], [0.90, 147], [1.00, 153.5], [1.10, 165], [1.20, 179],
    [1.30, 207], [1.40, 245], [1.50, 297], [1.60, 365], [1.70, 449], [1.80, 540],
    [1.90, 613], [2.00, 670], [2.10, 708], [2.20, 733], [2.30, 748], [2.40, 755], [3.00, 755],
  ];
  // flap angle in degrees (0 = closed, 180 = fully open)
  const FLAP = [
    [0.50, 0], [0.76, 0], [0.80, 20], [0.85, 68], [0.883, 90], [0.95, 104],
    [1.00, 112], [1.10, 140], [1.20, 165], [1.30, 180], [3.00, 180],
  ];
  // card: [time, centreX, centreY or null (= ride with envelope), rotation, scale]
  const CARD = [
    [0.50, 735, null, -90, 0.94], [1.20, 735, null, -90, 0.94],
    [1.45, 735, 469, -90, 0.96], [1.60, 735, 517, -90, 0.96],
    [1.75, 735, 568, -90, 0.99], [1.90, 735, 555, -90, 1.01],
    [2.00, 735, 512, -90, 1.04], [2.10, 740, 486, -62, 1.03],
    [2.20, 734, 438, -41, 1.03], [2.30, 734, 403, -24, 1.02],
    [2.40, 735, 384, -13, 1.02], [2.50, 735, 369, -6, 1.01],
    [2.60, 736, 361, -2, 1.01], [2.70, 735, 356.5, 0, 1],
  ];
  const END = 2.75;
  const envScale = top => 1 + 0.000269 * (top - 145);

  // Catmull-Rom interpolation through keyframes (smooth velocity, passes every point)
  function sample(keys, t, col = 1) {
    if (t <= keys[0][0]) return keys[0][col];
    const n = keys.length;
    if (t >= keys[n - 1][0]) return keys[n - 1][col];
    let i = 0;
    while (keys[i + 1][0] < t) i++;
    const k0 = keys[Math.max(i - 1, 0)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(i + 2, n - 1)];
    const u = (t - k1[0]) / (k2[0] - k1[0]);
    const p0 = k0[col], p1 = k1[col], p2 = k2[col], p3 = k3[col];
    // non-uniform spacing: scale tangents by segment length
    const m1 = (p2 - p0) / (k2[0] - k0[0] || 1) * (k2[0] - k1[0]);
    const m2 = (p3 - p1) / (k3[0] - k1[0] || 1) * (k2[0] - k1[0]);
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
  }

  function render(t) {
    const top = sample(ENV, t);
    const s = envScale(top);
    const left = 735 - 305 * s;
    const envT = `translate(${left}px, ${top}px) scale(${s})`;
    rear.style.transform = envT;
    front.style.transform = envT;

    const ang = sample(FLAP, t) * Math.PI / 180;
    const c = Math.cos(ang);
    flap.style.transform = `scaleY(${Math.max(c, 0)})`;
    flap.style.filter = `brightness(${1 - 0.1 * Math.sin(ang)})`;
    flap.style.visibility = c > 0 ? 'visible' : 'hidden';
    liner.style.transform = `scaleY(${Math.max(-c, 0)})`;

    // card: until 1.2s it sits inside the pocket and simply rides with the envelope
    let cy;
    if (t <= 1.2) cy = top + (8 + 215) * s;
    else {
      // blend from "riding" to the measured path so there is no jump at 1.2s
      cy = sample(CARD.map(k => [k[0], k[2] ?? (sample(ENV, k[0]) + 223 * envScale(sample(ENV, k[0])))]), t);
    }
    const cx = sample(CARD, t, 1), rot = sample(CARD, t, 3), sc = sample(CARD, t, 4);
    card.style.transform =
      `translate(${cx - 735}px, ${cy - 356.5}px) rotate(${rot}deg) scale(${sc})`;
    // the card is tucked behind the pocket front until it has cleared it
    card.style.zIndex = t < 2.03 ? 2 : 4;
  }

  let raf = 0;
  function play({ delay = 0 } = {}) {
    if (window.matchMedia('(max-width: 600px)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(raf);
    hero.classList.remove('is-finishing');
    hero.classList.add('is-animating');
    render(T0);
    const start = performance.now() + delay * 1000;
    const tick = now => {
      const t = T0 + Math.max(0, now - start) / 1000;
      render(Math.min(t, END));
      if (t < END) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    // fade in the resting background (parked envelope baked in) over the live one, then drop the live layers
    hero.classList.add('is-finishing');
    setTimeout(() => {
      card.style.transform = '';
      card.style.zIndex = '';
      hero.classList.remove('is-animating', 'is-finishing');
    }, 350);
  }

  playBtn.addEventListener('click', () => play({ delay: 0.15 }));

  const canAnimate = () =>
    !window.matchMedia('(max-width: 600px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ?t=1.6 freezes the animation at that moment (used to compare against the recording)
  const frozen = parseFloat(new URLSearchParams(location.search).get('t'));
  if (!Number.isNaN(frozen)) {
    hero.classList.add('is-animating');
    render(Math.min(Math.max(frozen, T0), END));
  } else if (canAnimate()) {
    // show the sealed envelope straight away, then open it once everything has loaded
    hero.classList.add('is-animating');
    render(T0);
    const begin = () => play({ delay: 0.6 });
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin);
  }

  // RSVP modal.
  const modal = document.getElementById('rsvp-modal');
  const form = document.getElementById('rsvp-form');
  const thanks = modal.querySelector('.rsvp-thanks');
  const status = document.getElementById('rsvp-status');
  const guests = modal.querySelector('.guests-field');
  let lastTrigger = null;

  function open(attending, trigger) {
    lastTrigger = trigger;
    form.attending.value = attending;
    status.textContent = attending === 'yes' ? 'Joyfully accepts' : 'Regretfully declines';
    guests.hidden = attending !== 'yes';
    form.hidden = false;
    thanks.hidden = true;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    form.name.focus();
  }
  function close() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll('[data-rsvp]').forEach(btn =>
    btn.addEventListener('click', () => open(btn.dataset.rsvp, btn)));
  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    // TODO: send `data` to a backend (Formspree, Google Sheets, your own API...).
    // Until then, responses are only kept in this browser.
    try {
      const all = JSON.parse(localStorage.getItem('rsvps') || '[]');
      all.push({ ...data, at: new Date().toISOString() });
      localStorage.setItem('rsvps', JSON.stringify(all));
    } catch (_) {}
    document.querySelectorAll('[data-rsvp]').forEach(b =>
      b.classList.toggle('is-selected', b.dataset.rsvp === data.attending));
    document.getElementById('rsvp-thanks-msg').textContent = data.attending === 'yes'
      ? `We can't wait to celebrate with you, ${data.name}!`
      : `We'll miss you, ${data.name}. Thank you for letting us know.`;
    form.hidden = true;
    thanks.hidden = false;
  });
})();
