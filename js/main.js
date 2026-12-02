/* Marwa Abdulrahman portfolio: interactions, no libraries needed. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON_UP = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16 V4 M4.5 9.5 L10 4 L15.5 9.5"/></svg>';

  /* ---------- Current year in the footer ---------- */
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Reading progress bar and back-to-top button ---------- */
  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);
  const bar = progress.firstChild;

  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'totop';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = ICON_UP;
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  document.body.appendChild(toTop);

  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const k = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    bar.style.transform = `scaleX(${k})`;
    toTop.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.9);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Copy buttons (email, phone) ---------- */
  $$('[data-copy]').forEach(btn => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Copied';
      } catch (err) {
        const target = btn.previousElementSibling;
        if (target) {
          const range = document.createRange();
          range.selectNodeContents(target);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
        btn.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => { btn.textContent = label; }, 1800);
    });
  });

  /* ---------- Career scale: the needle sweeps from 2021 to today ---------- */
  const scale = $('.scale');
  if (scale) {
    const d = new Date();
    const now = d.getFullYear() + (d.getMonth() + (d.getDate() - 1) / 31) / 12;
    const start = Number(scale.dataset.start);
    const end = Math.max(Number(scale.dataset.end), Math.floor(now) + 1);
    const span = end - start;
    const pos = y => (y - start) / span;
    scale.style.setProperty('--yrs', span);

    const axis = $('.saxis__track', scale);
    let ticks = '';
    for (let m = 0; m <= span * 12; m++) {
      const y = start + m / 12;
      const left = (pos(y) * 100).toFixed(3);
      const cls = m % 12 === 0 ? 'tick tick--y' : m % 3 === 0 ? 'tick tick--q' : 'tick';
      ticks += `<i class="${cls}" style="left:${left}%"></i>`;
      if (m % 12 === 0 && y < end) ticks += `<span class="yr" style="left:${left}%">${y}</span>`;
    }
    axis.innerHTML = ticks;

    const bars = $$('.bar', scale).map(el => ({
      el,
      s: Number(el.dataset.s),
      e: el.dataset.e === 'now' ? now : Number(el.dataset.e)
    }));
    const draw = t => {
      scale.style.setProperty('--p', pos(t));
      bars.forEach(b => {
        const visible = Math.max(0, Math.min(t, b.e) - b.s);
        b.el.style.left = `${pos(b.s) * 100}%`;
        b.el.style.width = `${(visible / span) * 100}%`;
      });
    };
    if (reduceMotion) {
      draw(now);
    } else {
      const duration = 1700;
      const ease = x => 1 - Math.pow(1 - x, 3);
      let t0 = null;
      const step = ts => {
        if (t0 === null) t0 = ts;
        const k = Math.min(1, (ts - t0) / duration);
        draw(start + (now - start) * ease(k));
        if (k < 1) requestAnimationFrame(step);
      };
      draw(start);
      requestAnimationFrame(step);
    }
  }

  /* ---------- "At a glance" numbers count up when they appear ---------- */
  const counters = $$('[data-count]');
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        const t0 = performance.now();
        const tick = now => {
          const k = Math.min(1, (now - t0) / 900);
          el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tick);
        };
        el.textContent = '0';
        requestAnimationFrame(tick);
        countObserver.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(el => countObserver.observe(el));
  }

  /* ---------- Highlight the current section in a navigation bar ---------- */
  const spy = (links, rootMargin) => {
    if (!links.length || !('IntersectionObserver' in window)) return;
    const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const spyObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(a => a.removeAttribute('aria-current'));
        const link = byId.get(entry.target.id);
        if (link) {
          link.setAttribute('aria-current', 'true');
          const bar = link.parentElement;
          if (bar.scrollWidth > bar.clientWidth) {
            bar.scrollTo({ left: link.offsetLeft - 24, behavior: reduceMotion ? 'auto' : 'smooth' });
          }
        }
      });
    }, { rootMargin });
    byId.forEach((a, id) => {
      const section = document.getElementById(id);
      if (section) spyObserver.observe(section);
    });
  };
  spy($$('.nav a[href^="#"]'), '-40% 0px -55% 0px');
  spy($$('.subnav a[href^="#"]'), '-30% 0px -65% 0px');

  /* ---------- Projects: category filter + live search ---------- */
  const grid = $('.pgrid');
  if (grid) {
    const cards = $$('.pcard', grid);
    const input = $('#psearch');
    const clearBtn = $('.psearch .clear');
    const count = $('.pcount');
    const empty = $('.pempty');
    const filters = $('.filters');
    let category = 'all';

    const apply = () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(c => {
        const inCat = category === 'all' || c.dataset.cat === category;
        const inText = !q || c.dataset.tech.includes(`|${q}|`) || c.dataset.search.includes(q);
        c.hidden = !(inCat && inText);
        if (!c.hidden) shown++;
      });
      grid.classList.toggle('is-filtered', category !== 'all' || q !== '');
      clearBtn.hidden = q === '';
      empty.hidden = shown !== 0;
      const what = q ? ` matching “${input.value.trim()}”` : '';
      count.textContent = shown === cards.length && !q
        ? `Showing all ${cards.length} projects`
        : `Showing ${shown} of ${cards.length} projects${what}`;
    };

    filters.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      category = btn.dataset.filter;
      $$('button', filters).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      apply();
    });
    input.addEventListener('input', apply);
    const reset = () => {
      input.value = '';
      category = 'all';
      $$('button', filters).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
      apply();
      input.focus();
    };
    clearBtn.addEventListener('click', reset);
    $('[data-clear]', empty).addEventListener('click', reset);

    /* Skills that are used in projects jump to those projects */
    $$('.chip-link').forEach(chip => {
      chip.addEventListener('click', () => {
        input.value = chip.dataset.q;
        category = 'all';
        $$('button', filters).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
        apply();
        document.getElementById('projects').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
    apply();
  }

  /* ---------- Screenshots and covers: try .jpg, .png, .webp, .jpeg ---------- */
  const exts = ['jpg', 'png', 'webp', 'jpeg'];
  $$('img[data-shot]').forEach(img => {
    const box = img.closest('[data-shotbox]');
    let i = 0;
    const tryNext = () => {
      if (i < exts.length) img.src = `${img.dataset.shot}.${exts[i++]}`;
      else box.classList.add('is-empty');
    };
    img.addEventListener('load', () => {
      box.classList.add('is-loaded');
      const btn = img.closest('button');
      if (btn) btn.disabled = false;
      if (img.naturalHeight / img.naturalWidth > 1.6) img.dataset.tall = '1';
      const note = $('.shots-note');
      if (note) note.hidden = true;
    });
    img.addEventListener('error', tryNext);
    tryNext();
  });

  /* ---------- Lightbox: buttons, arrow keys and swipe ---------- */
  const lb = $('#lightbox');
  if (lb) {
    const shots = $$('.shot');
    const lbImg = $('.lb__img', lb);
    let list = [];
    let idx = 0;
    const show = i => {
      idx = (i + list.length) % list.length;
      const fig = list[idx];
      const img = $('img', fig);
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbImg.classList.toggle('tall', img.dataset.tall === '1');
      $('.lb__cap', lb).textContent = $('figcaption', fig).textContent;
      $('.lb__count', lb).textContent = `${idx + 1} of ${list.length}`;
      const many = list.length > 1;
      $('.lb__prev', lb).hidden = !many;
      $('.lb__next', lb).hidden = !many;
      [idx - 1, idx + 1].forEach(j => {               // preload neighbours
        const n = list[(j + list.length) % list.length];
        if (n) { const pre = new Image(); pre.src = $('img', n).src; }
      });
    };
    shots.forEach(fig => {
      $('.shot__open', fig).addEventListener('click', () => {
        list = shots.filter(s => s.classList.contains('is-loaded'));
        const i = list.indexOf(fig);
        if (i < 0) return;
        show(i);
        lb.showModal();
      });
    });
    $('.lb__prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lb__next', lb).addEventListener('click', () => show(idx + 1));
    $('.lb__close', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    let x0 = null;
    const stage = $('.lb__stage', lb);
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50 && list.length > 1) show(dx < 0 ? idx + 1 : idx - 1);
    });
  }

  /* ---------- Contact form: writes the email for the visitor ---------- */
  const form = $('.cform');
  if (form) {
    const err = $('.err', form);
    const status = $('.cform__status', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const field = n => form.querySelector(`[name="${n}"]`).value.trim();
      const name = field('name');
      const email = field('email');
      const message = field('message');
      const problems = [];
      if (!name) problems.push('your name');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('a valid email address');
      if (message.length < 5) problems.push('a message');
      if (problems.length) {
        err.textContent = `Please add ${problems.join(', ')}.`;
        err.hidden = false;
        status.textContent = '';
        return;
      }
      err.hidden = true;
      const subject = encodeURIComponent(`Message from ${name} via your portfolio`);
      const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
      window.location.href = `mailto:${form.dataset.to}?subject=${subject}&body=${body}`;
      status.textContent = `Your email app should open with this message ready to send. If it doesn't, write to ${form.dataset.to}.`;
    });
  }

  /* ---------- Gentle reveal for content below the first screen ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const targets = $$('.job, .pcard, .skills > div, .edu li, .duo > div, .spec__row, .shot, .pnav a, .role, .flow li, .glance li');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;  // already on screen: leave it
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }
}
