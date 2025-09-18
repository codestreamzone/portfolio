// Integration Portfolio - client-only, file:// safe, no modules
(function () {
  'use strict';

  // ===== Utilities =====
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    }
  };

  const showToast = (msg) => {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showToast._id);
    showToast._id = setTimeout(() => { t.hidden = true; }, 2200);
  };

  // ===== State =====
  const KEYS = { nav: 'ip.nav' };
  const state = { navOpen: storage.get(KEYS.nav, false) === true };

  function toggleNav(force) {
    state.navOpen = typeof force === 'boolean' ? force : !state.navOpen;
    storage.set(KEYS.nav, state.navOpen);
    const nav = $('#siteNav');
    const btn = $('#navToggle');
    if (nav && btn) {
      nav.classList.toggle('open', state.navOpen);
      btn.setAttribute('aria-expanded', String(state.navOpen));
    }
  }

  // ===== Nav & section highlighting =====
  function setupSectionObserver() {
    const links = $$('#siteNav a');
    const map = new Map(links.map(a => [a.getAttribute('href'), a]));
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = '#' + e.target.id;
          links.forEach(a => a.removeAttribute('aria-current'));
          const active = map.get(id);
          if (active) active.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-50% 0px -40% 0px', threshold: 0 });
    ['skills','mulesoft','salesforce','projects','playbooks','certs','timeline','contact'].forEach(id => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  }

  // ===== Contact form =====
  function sanitize(str) { return String(str).replace(/[\u0000-\u001F\u007F]/g, '').trim(); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }
  function validPhone(s) { const d = String(s || '').replace(/[^0-9]/g, ''); return (d.length >= 7 && d.length <= 15); }

  function validate(form) {
    const name = sanitize(form.name.value);
    const email = sanitize(form.email.value);
    const reason = sanitize((form.reason && form.reason.value) || '');
    const message = sanitize(form.message.value);
    const mobileEl = form.querySelector('#mobile');
    const mobile = sanitize(mobileEl ? mobileEl.value : '');

    let ok = true;
    const setErr = (id, msg) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (msg) { el.textContent = msg; el.hidden = false; ok = false; }
      else { el.hidden = true; el.textContent = ''; }
    };

    setErr('err-name', name.length >= 2 ? '' : 'Please enter your name (min 2 characters).');
    setErr('err-email', validEmail(email) ? '' : 'Please enter a valid email.');
    const validReason = Boolean(reason);
    if (document.getElementById('err-reason')) setErr('err-reason', validReason ? '' : 'Please select a reason.');
    setErr('err-message', message.length >= 10 ? '' : 'Message should be at least 10 characters.');
    if (document.getElementById('err-mobile')) setErr('err-mobile', validPhone(mobile) ? '' : 'Please enter a valid mobile number.');

    return ok && validReason ? { name, email, reason, message, mobile, ts: Date.now() } : null;
  }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = validate(form);
      if (!data) return;
      const to = 'bhallsania@gmail.com';
      const subject = encodeURIComponent('Contact: ' + data.reason + ' - ' + data.name);
      const mobileLine = data.mobile ? '\nMobile: ' + data.mobile : '';
      const body = encodeURIComponent('Name: ' + data.name + '\nEmail: ' + data.email + mobileLine + '\nReason: ' + data.reason + '\n\n' + data.message);
      const mailto = `mailto:${to}?subject=${subject}&body=${body}`;
      try { window.location.href = mailto; } catch {}
      form.reset();
      showToast('Your email is sent successfully. I will revert soon.');
    });

    form.addEventListener('reset', () => {
      ['err-name','err-email','err-reason','err-message','err-mobile'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.hidden = true; el.textContent = ''; }
      });
    });

    // Inline validation on blur/change
    const onBlurValidate = (el, fn, errId) => {
      if (!el) return;
      el.addEventListener('blur', () => {
        const v = sanitize(el.value);
        const ok = fn(v);
        const err = document.getElementById(errId);
        if (err) { err.textContent = ok ? '' : (errId==='err-name' ? 'Please enter your name (min 2 characters).' : errId==='err-email' ? 'Please enter a valid email.' : errId==='err-mobile' ? 'Please enter a valid mobile number.' : errId==='err-message' ? 'Message should be at least 10 characters.' : ''); err.hidden = ok; }
      });
    };
    onBlurValidate(form.name, v => v.length >= 2, 'err-name');
    onBlurValidate(form.email, validEmail, 'err-email');
    onBlurValidate(form.querySelector('#mobile'), validPhone, 'err-mobile');
    onBlurValidate(form.message, v => v.length >= 10, 'err-message');
    const rsn = form.reason; if (rsn) rsn.addEventListener('change', () => {
      const err = document.getElementById('err-reason');
      if (err) { err.hidden = Boolean(rsn.value); err.textContent = err.hidden ? '' : 'Please select a reason.'; }
    });
  }

  // ===== Actions =====
  function initActions() {
    const burger = $('#navToggle');
    if (burger) burger.addEventListener('click', () => toggleNav());

    // Close nav when clicking a link (mobile)
    $$('#siteNav a').forEach(a => a.addEventListener('click', () => toggleNav(false)));

    // Smooth scroll
    $$('#siteNav a').forEach(a => a.addEventListener('click', (ev) => {
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        ev.preventDefault();
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }));
  }

  // Section pointer glow (projects, playbooks, contact)
  function setupGlowFor(id) {
    const sec = document.getElementById(id);
    if (!sec) return;
    sec.classList.add('glow-zone');
    const onMove = (e) => {
      const r = sec.getBoundingClientRect();
      sec.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      sec.style.setProperty('--my', (e.clientY - r.top) + 'px');
    };
    sec.addEventListener('pointermove', onMove);
    sec.addEventListener('pointerleave', () => {
      sec.style.removeProperty('--mx');
      sec.style.removeProperty('--my');
    });
  }
  function setupSectionsGlow() { ['projects','playbooks','contact'].forEach(setupGlowFor); }

  // ===== Init =====
  function initYear() { const y = new Date().getFullYear(); const el = $('#year'); if (el) el.textContent = y; }

  function init() {
    toggleNav(state.navOpen);
    setupSectionObserver();
    initContactForm();
    initActions();
    setupSectionsGlow();
    initYear();
  }

  window.addEventListener('DOMContentLoaded', init);
})();

// hover highlight removed
