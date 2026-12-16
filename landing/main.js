// Floe landing page: header state, mobile menu, role preselection, sign-up form, scroll reveal.
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header border once the page scrolls.
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 4); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu sheet.
  var menuButton = document.querySelector('.menu-button');
  var sheet = document.getElementById('menu-sheet');
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    sheet.hidden = !open;
  }
  menuButton.addEventListener('click', function () { setMenu(sheet.hidden); });
  sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuButton.focus(); }
  });

  // Sign-up form: role toggle.
  var form = document.getElementById('join-form');
  var roleInput = form.querySelector('input[name="role"]');
  var roleRadios = form.querySelectorAll('input[name="role_choice"]');
  var groups = form.querySelectorAll('.role-fields');

  function setRole(role) {
    roleInput.value = role;
    roleRadios.forEach(function (r) { r.checked = r.value === role; });
    groups.forEach(function (g) {
      var on = g.getAttribute('data-for') === role;
      g.hidden = !on;
      g.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = !on; });
    });
  }
  roleRadios.forEach(function (r) { r.addEventListener('change', function () { setRole(r.value); }); });

  // "#join-patient" / "#join-physio": preselect the role and scroll to the form.
  function roleFromHash(hash) {
    if (hash === '#join-patient') return 'patient';
    if (hash === '#join-physio') return 'physio';
    return null;
  }
  function goToJoin(role, push) {
    setRole(role);
    var target = document.getElementById('join');
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (push) history.pushState(null, '', '#join-' + role);
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var hash = link.getAttribute('href');
    var role = roleFromHash(hash);
    if (role) { e.preventDefault(); goToJoin(role, true); return; }
    if (hash.length > 1 && !reduceMotion) {
      var el = document.querySelector(hash);
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.pushState(null, '', hash); }
    }
  });
  window.addEventListener('hashchange', function () {
    var role = roleFromHash(location.hash);
    if (role) goToJoin(role, false);
  });
  var initialRole = roleFromHash(location.hash);
  if (initialRole) setRole(initialRole);

  // Sign-up form: validation and submit.
  var errorBox = form.querySelector('.form-error');
  var success = document.getElementById('join-success');
  var endpoint = form.getAttribute('data-endpoint');

  function showError(msg, field) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    if (field) field.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;
    var fields = form.querySelectorAll('input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)');
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (!f.checkValidity()) {
        var label = form.querySelector('label[for="' + f.id + '"]');
        var name = label ? label.textContent.replace('(optional)', '').trim() : 'This field';
        showError(f.type === 'email' && f.value ? 'Please check your email address.' : name + ' is needed to sign up.', f);
        return;
      }
    }

    var button = form.querySelector('button[type="submit"]');
    var data = new FormData(form);
    data.delete('role_choice');

    function done(demo) {
      form.hidden = true;
      success.hidden = false;
      success.querySelector('.success__demo').hidden = !demo;
      success.focus();
      requestAnimationFrame(function () { success.classList.add('is-on'); });
      if (window.va) window.va('event', { name: 'pilot_signup', data: { role: roleInput.value } });
    }

    if (!endpoint) { done(true); return; }

    button.disabled = true;
    button.textContent = 'Sending…';
    fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) { if (!res.ok) throw new Error(res.status); done(false); })
      .catch(function () {
        button.disabled = false;
        button.textContent = 'Hear about the pilot';
        showError('That did not go through. Please try again in a moment.');
      });
  });

  // Count clicks on outbound actions we care about (survey, prototype).
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-track], a[href^="https://athlethera"]');
    if (a && window.va) window.va('event', { name: a.getAttribute('data-track') || 'prototype_click' });
  });

  // ---------- Motion ----------
  // Index children so CSS can stagger them.
  document.querySelectorAll('.colony__seals img, .log__floe i').forEach(function (el) {
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--i', i);
  });
  // Siblings that reveal together come in one after the other.
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  reveals.forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms');
  });

  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (reduceMotion) { el.textContent = target; return; }
    var t0 = null, dur = 1100;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  var watched = document.querySelectorAll('.reveal, .colony, .lock, .handoff, .msg, [data-count]');
  function show(el) {
    el.classList.add('is-in');
    if (el.hasAttribute('data-count')) countUp(el);
  }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    watched.forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    watched.forEach(function (el) { io.observe(el); });
  }

  // Header scroll progress.
  var bar = document.querySelector('.scroll-progress');
  function onProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
  }
  window.addEventListener('scroll', onProgress, { passive: true });
  onProgress();

  // How it works: the seal hops from floe to floe as you scroll through the section.
  var path = document.querySelector('.path');
  var pathSeal = document.querySelector('.path__seal');
  var discs = document.querySelectorAll('.floe-disc');
  var wide = window.matchMedia('(min-width: 1024px)');
  function placeSeal() {
    if (!wide.matches || !pathSeal) return;
    var box = path.getBoundingClientRect();
    var centers = Array.prototype.map.call(discs, function (d) {
      var r = d.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top };
    });
    // Progress 0 → 1 while the path crosses the middle of the screen.
    var p = reduceMotion ? 1 : (window.innerHeight * 0.75 - box.top) / (box.height + window.innerHeight * 0.2);
    p = Math.max(0, Math.min(1, p));
    var seg = p * (centers.length - 1);
    var k = Math.min(Math.floor(seg), centers.length - 2);
    var f = seg - k;
    var a = centers[k], b = centers[k + 1];
    var x = a.x + (b.x - a.x) * f - pathSeal.offsetWidth / 2;
    var y = a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * 60 - pathSeal.offsetHeight + 34;
    pathSeal.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(placeSeal); }, { passive: true });
  window.addEventListener('resize', placeSeal);
  window.addEventListener('load', placeSeal);
  placeSeal();

  // Hero phone: the routine plays itself, then starts again.
  var rows = document.querySelectorAll('.mock-row');
  var fill = document.querySelector('.mock-progress span');
  var count = document.querySelector('.mock-count');
  var chip = document.querySelector('.streak-chip');
  var num = document.querySelector('.streak-num');
  var start = document.querySelector('.mock-start');
  function setDone(n) {
    rows.forEach(function (r, i) { r.classList.toggle('is-done', i < n); });
    fill.style.width = (n / rows.length * 100) + '%';
    count.textContent = n + ' of ' + rows.length + ' done';
  }
  if (reduceMotion) {
    setDone(rows.length); num.textContent = '12';
  } else {
    var timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      setDone(0); num.textContent = '11'; chip.classList.remove('is-up');
      timers.push(setTimeout(function () { start.classList.add('is-pressed'); }, 1200));
      timers.push(setTimeout(function () { start.classList.remove('is-pressed'); setDone(1); }, 1500));
      timers.push(setTimeout(function () { setDone(2); }, 2700));
      timers.push(setTimeout(function () { num.textContent = '12'; chip.classList.add('is-up'); }, 3300));
      timers.push(setTimeout(play, 9000));
    }
    play();
  }
})();
