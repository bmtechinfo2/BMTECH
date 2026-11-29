// BMTech: menu, tema, ano, movimento (JS nativo, sem dependências)
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Menu mobile
  var btn = document.getElementById('menu-btn');
  var nav = document.getElementById('menu');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var aberto = nav.classList.toggle('aberto');
      btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('aberto');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Ano do rodapé
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  // Alternador de tema (Dark padrão / Claro)
  var tbtn = document.getElementById('theme-btn');
  var meta = document.querySelector('meta[name="theme-color"]');
  function syncTheme() {
    var claro = doc.getAttribute('data-theme') === 'light';
    if (tbtn) tbtn.setAttribute('aria-label', claro ? 'Alternar para modo escuro' : 'Alternar para modo claro');
    if (meta) meta.content = claro ? '#ffffff' : '#0B0C0E';
  }
  if (tbtn) {
    tbtn.addEventListener('click', function () {
      var novo = doc.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      doc.setAttribute('data-theme', novo);
      try { localStorage.setItem('bmtech-theme', novo); } catch (e) {}
      syncTheme();
    });
  }
  syncTheme();

  // Revelação ao rolar (fade + deslize escalonado)
  var alvos = document.querySelectorAll('.section .container > :not(.grid), .section .grid > *');
  alvos.forEach(function (el) {
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--i', Math.min(i, 5));
  });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    alvos.forEach(function (el) { io.observe(el); });
  } else {
    alvos.forEach(function (el) { el.classList.add('in'); });
  }

  // Spotlight nos cards (posição do cursor dentro do card)
  if (fine && !reduce) {
    document.querySelectorAll('.card').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--x', (e.clientX - r.left) + 'px');
        c.style.setProperty('--y', (e.clientY - r.top) + 'px');
      });
    });
  }

  // Linha conectora dos passos (vertical no mobile): mede a distância entre o 1º e o último círculo
  var steps = document.querySelector('.steps');
  function medir() {
    if (!steps) return;
    var ult = steps.querySelector('.step:last-child');
    if (ult) steps.style.setProperty('--lh', ult.offsetTop + 'px');
  }
  medir();
  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);

  // Movimento contínuo vinculado ao scroll (uma única rAF; só elementos visíveis)
  if (!reduce) {
    var header = document.querySelector('.header');
    var camadas = [];
    document.querySelectorAll('.section .eyebrow, .section h2, .section .lead, .section .grid:not(.steps) > *').forEach(function (el) {
      var k;
      if (el.classList.contains('eyebrow')) k = 14;
      else if (el.tagName === 'H2') k = 8;
      else if (el.classList.contains('lead')) k = 4;
      else {
        var i = Array.prototype.indexOf.call(el.parentNode.children, el);
        k = el.parentNode.classList.contains('grid--3') ? [10, 0, -10][i % 3] : (i % 2 === 0 ? 10 : -10);
      }
      el.setAttribute('data-depth', '');
      el.style.setProperty('--k', k);
      camadas.push(el);
    });

    var visiveis = new Set();
    if ('IntersectionObserver' in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) visiveis.add(en.target); else visiveis.delete(en.target);
        });
        agendar();
      }, { rootMargin: '25% 0px 25% 0px' });
      camadas.forEach(function (el) { vio.observe(el); });
    } else {
      camadas.forEach(function (el) { visiveis.add(el); });
    }

    var sujo = false;
    function agendar() { if (!sujo) { sujo = true; requestAnimationFrame(atualizar); } }
    function atualizar() {
      sujo = false;
      var vh = window.innerHeight || 1;
      var max = document.documentElement.scrollHeight - vh;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      var lp = null;
      if (steps) {
        var sr = steps.getBoundingClientRect();
        lp = Math.min(1, Math.max(0, (vh * 0.8 - sr.top) / (vh * 0.25 + sr.height)));
      }
      // leitura de todos os rects antes de qualquer escrita
      var leituras = [];
      visiveis.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var d = ((r.top + r.height / 2) - vh / 2) / (vh / 2);
        leituras.push([el, Math.max(-1, Math.min(1, d))]);
      });
      if (header) header.style.setProperty('--scroll-p', p.toFixed(4));
      if (steps && lp !== null) steps.style.setProperty('--lp', lp.toFixed(4));
      leituras.forEach(function (x) { x[0].style.setProperty('--d', x[1].toFixed(3)); });
    }
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    atualizar();
  }

  // Hero: luz que segue o cursor + parallax no scroll
  var hero = document.querySelector('.hero');
  if (!hero || reduce) return;
  var cursor = hero.querySelector('.hero__cursor');
  var tx = 0, ty = 0, cx = 0, cy = 0, rodando = false, ativo = false;

  function frame() {
    cx += (tx - cx) * 0.12;
    cy += (ty - cy) * 0.12;
    hero.style.setProperty('--mx', cx + 'px');
    hero.style.setProperty('--my', cy + 'px');
    if (cursor) {
      cursor.style.setProperty('--cx', cx + 'px');
      cursor.style.setProperty('--cy', cy + 'px');
    }
    if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) {
      requestAnimationFrame(frame);
    } else {
      rodando = false;
    }
  }
  function iniciar() { if (!rodando) { rodando = true; requestAnimationFrame(frame); } }

  if (fine) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!ativo) { ativo = true; cx = tx; cy = ty; if (cursor) cursor.classList.add('on'); }
      iniciar();
    });
    hero.addEventListener('pointerleave', function () {
      ativo = false;
      if (cursor) cursor.classList.remove('on');
    });
  }

  // Parallax: desloca e esmaece o fundo conforme a rolagem
  var ticking = false;
  function parallax() {
    var y = Math.max(0, window.scrollY);
    var h = hero.offsetHeight || 1;
    hero.style.setProperty('--sy', y.toFixed(1));
    hero.style.setProperty('--sp', Math.min(1, y / h).toFixed(3));
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
  }, { passive: true });
  parallax();
})();
