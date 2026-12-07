/* Botkraft – gemeinsame Seiten-Logik */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Einblenden beim Laden
  requestAnimationFrame(() => document.body.classList.add('ready'));
  window.addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); document.body.classList.add('ready'); });

  // Header beim Scrollen
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 20);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile-Menue
  const burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('.mobile-menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  // Dropdown per Klick (Touch / Tastatur)
  document.querySelectorAll('.nav .dd > button').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const dd = btn.parentElement;
      const open = dd.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', () => document.querySelectorAll('.nav .dd.open').forEach(d => d.classList.remove('open')));

  // Weiche Seitenuebergaenge
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || reduce) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    let url; try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = url.href; }, 220);
  });

  // Reveal + Zahlen + Zeitleiste
  const countUp = el => {
    const target = parseFloat(el.dataset.count); const suffix = el.dataset.suffix || ''; const prefix = el.dataset.prefix || '';
    if (reduce) { el.textContent = prefix + target + suffix; return; }
    const start = performance.now(); const dur = 1400;
    const tick = now => {
      const p = Math.min(1, (now - start) / dur); const v = target * (1 - Math.pow(1 - p, 3));
      el.textContent = prefix + (Number.isInteger(target) ? Math.round(v) : v.toFixed(1)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.dataset.count) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' }) : null;
  document.querySelectorAll('.reveal, [data-count], .t-step').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  // Lichtschein auf Karten
  document.querySelectorAll('.card').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`); card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Live-Chat-Schleifen (Startseite, Branchen)
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  document.querySelectorAll('[data-chatloop]').forEach(screen => {
    const body = screen.querySelector('.s-body');
    let script = [];
    try { script = JSON.parse(screen.querySelector('script[type="application/json"]').textContent); } catch (err) { return; }
    let running = false;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const add = (cls, html) => { const d = document.createElement('div'); d.className = 'm ' + cls; d.innerHTML = html; body.appendChild(d); while (body.children.length > 7) body.removeChild(body.firstChild); return d; };
    const play = async () => {
      if (running) return; running = true;
      while (true) {
        body.innerHTML = '';
        for (const step of script) {
          if (step.u) { await sleep(700); add('user', esc(step.u)); }
          if (step.b) {
            await sleep(500);
            const t = add('bot typing', '<i></i><i></i><i></i>');
            await sleep(reduce ? 200 : 1100);
            t.className = 'm bot' + (step.card ? ' card' : ''); t.innerHTML = '';
            const words = step.b.split(' ');
            for (let i = 0; i < words.length; i++) { t.innerHTML = esc(words.slice(0, i + 1).join(' ')); if (!reduce) await sleep(55); }
          }
          await sleep(900);
        }
        await sleep(3500);
      }
    };
    const vis = 'IntersectionObserver' in window ? new IntersectionObserver(en => { if (en[0].isIntersecting) { play(); vis.disconnect(); } }) : null;
    vis ? vis.observe(screen) : play();
  });

  // Rechner (Preise)
  const calc = document.querySelector('[data-calc]');
  if (calc) {
    const q = id => calc.querySelector(id);
    const update = () => {
      const req = +q('#c-req').value, rate = +q('#c-rate').value, val = +q('#c-val').value;
      q('#c-req-v').textContent = req; q('#c-rate-v').textContent = rate + ' %'; q('#c-val-v').textContent = val + ' €';
      const customers = Math.round(req * rate / 100);
      q('#c-out').textContent = (customers * val).toLocaleString('de-DE') + ' €';
      q('#c-cust').textContent = customers;
    };
    calc.querySelectorAll('input').forEach(i => i.addEventListener('input', update)); update();
  }

  // Kontaktformular (Formspree)
  document.querySelectorAll('form[data-formspree]').forEach(form => form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]'); const st = form.querySelector('.form-status');
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Wird gesendet …'; st.className = 'form-status';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset(); st.textContent = 'Danke! Deine Nachricht ist angekommen. Wir melden uns innerhalb eines Werktags.'; st.className = 'form-status ok';
    } catch (err) {
      st.textContent = 'Das hat leider nicht geklappt. Schreib uns gern direkt per WhatsApp: +49 176 70726250'; st.className = 'form-status err';
    } finally { btn.disabled = false; btn.textContent = label; }
  }));

  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
