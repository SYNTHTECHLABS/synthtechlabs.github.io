/* SYNTH.UNIVERSE site: project filter, copy buttons, scroll reveal. No dependencies, no network calls. */
(function () {
  'use strict';
  var d = document;
  d.documentElement.classList.add('js');

  // project filter
  var bar = d.querySelector('.filters');
  if (bar) {
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]');
      if (!b) return;
      bar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.getAttribute('data-f');
      d.querySelectorAll('#projects .card').forEach(function (c) { c.hidden = !(f === '*' || c.getAttribute('data-cat') === f); });
    });
  }

  // copy buttons
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.copy');
    if (!b) return;
    var text = b.getAttribute('data-copy'), orig = b.textContent;
    var done = function () { b.textContent = b.getAttribute('data-done') || 'OK'; setTimeout(function () { b.textContent = orig; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    else { var t = d.createElement('textarea'); t.value = text; d.body.appendChild(t); t.select(); try { d.execCommand('copy'); done(); } catch (x) {} t.remove(); }
  });

  // scroll reveal: elements fade in when they enter from below and fade out again when you scroll back up
  var els = d.querySelectorAll('.sec h2,.card,.principles li,.steps li');
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (en) {
      if (en.isIntersecting) en.target.classList.add('in');
      else if (en.boundingClientRect.top > 0) en.target.classList.remove('in');   // left through the bottom edge = scrolling up
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { io.observe(el); });
})();
