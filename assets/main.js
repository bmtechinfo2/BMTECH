// Menu mobile e ano do rodapé
(function () {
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
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();
