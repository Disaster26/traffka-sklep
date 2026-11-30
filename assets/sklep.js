(function () {
  'use strict';
  var PROG = 499, KLUCZ = 'tk_koszyk';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var R = (function () { var l = $('link[rel=stylesheet][href*="sklep.css"]'); return l ? l.getAttribute('href').replace(/assets\/sklep\.css.*$/, '') : ''; })();
  function zl(v) { var s = (Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return s.replace(/,00$/, '') + ' zł'; }
  function wczytaj() { try { return JSON.parse(localStorage.getItem(KLUCZ)) || []; } catch (e) { return []; } }
  function zapisz(k) { try { localStorage.setItem(KLUCZ, JSON.stringify(k)); } catch (e) {} licznik(); }
  function suma(k) { return k.reduce(function (s, p) { return s + p.c * p.q; }, 0); }
  function licznik() {
    var k = wczytaj(), n = k.reduce(function (s, p) { return s + p.q; }, 0);
    $$('[data-licznik]').forEach(function (el) { el.textContent = n; });
    $$('[data-suma]').forEach(function (el) { el.textContent = n ? zl(suma(k)) : ''; });
  }
  var tt;
  function toast(html) { var t = $('#toast'); if (!t) return; t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3500); }
  function dodaj(btn, ile) {
    var k = wczytaj(), s = btn.getAttribute('data-kup'), p = k.filter(function (x) { return x.s === s; })[0];
    if (p) p.q = Math.min(99, p.q + ile); else k.push({ s: s, n: btn.getAttribute('data-n'), c: parseFloat(btn.getAttribute('data-c')), i: btn.getAttribute('data-i'), q: ile });
    zapisz(k);
    toast('Dodano do koszyka <a href="' + R + 'koszyk.html">Przejdź do koszyka</a>');
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-kup]');
    if (b) { ev.preventDefault(); var il = $('[data-ilosc]'); dodaj(b, b.classList.contains('karta-kup') ? 1 : Math.max(1, parseInt(il && il.value, 10) || 1)); }
    var q = ev.target.closest('[data-il]');
    if (q) { var inp = $('[data-ilosc]'); inp.value = Math.min(99, Math.max(1, (parseInt(inp.value, 10) || 1) + parseInt(q.getAttribute('data-il'), 10))); }
    var g = ev.target.closest('[data-gal]');
    if (g) { var im = $('[data-gal-img]'), u = g.getAttribute('data-gal'); im.src = u + '-800.webp'; im.srcset = u + '-400.webp 400w, ' + u + '-800.webp 800w'; $$('[data-gal]').forEach(function (x) { x.classList.toggle('akt', x === g); }); }
    var c = ev.target.closest('[data-cookies]');
    if (c) { try { localStorage.setItem('tk_cookies', c.getAttribute('data-cookies')); } catch (e) {} $('#cookies').hidden = true; }
  });
  // menu
  var burger = $('.burger'), nav = $('#nav');
  if (burger) burger.addEventListener('click', function () {
    var on = nav.classList.toggle('on'); burger.setAttribute('aria-expanded', on);
    document.documentElement.style.setProperty('--top-h', $('#top').getBoundingClientRect().bottom + 'px');
    document.body.style.overflow = on ? 'hidden' : '';
  });
  licznik();

  // lista z filtrami
  var lista = $('[data-lista]');
  if (lista) {
    var karty = $$('.karta', lista), siatka = $('.siatka', lista), kolej = karty.slice();
    var f = $('#filtry'), prm = new URLSearchParams(location.search);
    ['pow', 'naped', 'nav', 'przewod', 'marka', 'pod'].forEach(function (n) { prm.getAll(n).forEach(function (v) { var i = $('input[name="' + n + '"][value="' + v.replace(/"/g, '') + '"]', f); if (i) i.checked = true; }); });
    if (prm.get('promo')) { var pi = $('input[name=promo]', f); if (pi) pi.checked = true; }
    var szukane = (prm.get('q') || '').toLowerCase().trim();
    if (szukane) { var qi = $('#q'); if (qi) qi.value = prm.get('q'); }
    // pole moze miec kilka wartosci rozdzielonych | (np. nawigacja hybrydowa: hybryda|rtk|wizja)
    function ma(v, x) { return (v || '').split('|').indexOf(x) >= 0; }
    function wart(n) { return $$('input[name="' + n + '"]:checked', f).map(function (i) { return i.value; }); }
    function pasuje(k, pomin) {
      var d = k.dataset, w;
      if (szukane && szukane.split(/\s+/).some(function (s) { return (d.nazwa + ' ' + d.marka.toLowerCase()).indexOf(s) < 0; })) return false;
      var pola = ['pow', 'naped', 'nav', 'przewod', 'marka', 'pod'];
      for (var i = 0; i < pola.length; i++) { if (pola[i] === pomin) continue; w = wart(pola[i]); if (w.length && !w.some(function (x) { return ma(d[pola[i]], x); })) return false; }
      var c = parseFloat(d.cena), mn = parseFloat($('input[name=cmin]', f).value), mx = parseFloat($('input[name=cmax]', f).value);
      if ((mn || mx) && !c) return false;
      if (mn && c < mn) return false; if (mx && c > mx) return false;
      if ($('input[name=promo]', f).checked && d.promo !== '1') return false;
      if ($('input[name=zcena]', f).checked && !c) return false;
      return true;
    }
    function odswiez(zapiszUrl) {
      var n = 0;
      karty.forEach(function (k) { var ok = pasuje(k); k.hidden = !ok; if (ok) n++; });
      $('[data-wynik]').textContent = n; $('[data-brak]').hidden = n > 0;
      $$('.ch', f).forEach(function (l) {
        var i = $('input', l), em = $('[data-ile]', l); if (!em) return;
        var ile = karty.filter(function (k) { return pasuje(k, i.name) && ma(k.dataset[i.name], i.value); }).length;
        em.textContent = ile; l.classList.toggle('zero', !ile && !i.checked);
      });
      var akt = $('[data-aktywne]'); akt.innerHTML = '';
      $$('input[type=checkbox]:checked', f).forEach(function (i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = i.parentNode.querySelector('span').textContent; b.onclick = function () { i.checked = false; odswiez(true); }; akt.appendChild(b); });
      if (szukane) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Szukane: ' + szukane; b.onclick = function () { szukane = ''; odswiez(true); }; akt.appendChild(b); }
      if (zapiszUrl && history.replaceState) {
        var p = new URLSearchParams();
        ['pow', 'naped', 'nav', 'przewod', 'marka', 'pod'].forEach(function (nm) { wart(nm).forEach(function (v) { p.append(nm, v); }); });
        if (szukane) p.set('q', szukane);
        history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
      }
    }
    f.addEventListener('change', function () { odswiez(true); });
    f.addEventListener('input', function (e) { if (e.target.type === 'number') odswiez(false); });
    $$('[data-wyczysc]').forEach(function (b) { b.addEventListener('click', function () { $$('input', f).forEach(function (i) { if (i.type === 'checkbox') i.checked = false; else i.value = ''; }); szukane = ''; odswiez(true); }); });
    $('select[name=sort]', lista).addEventListener('change', function () {
      var v = this.value, l = kolej.slice();
      var cena = function (k) { return parseFloat(k.dataset.cena) || (v === 'cena-r' ? 1e12 : -1); };
      if (v === 'cena-r') l.sort(function (a, b) { return cena(a) - cena(b); });
      if (v === 'cena-m') l.sort(function (a, b) { return cena(b) - cena(a); });
      if (v === 'nazwa') l.sort(function (a, b) { return a.dataset.nazwa.localeCompare(b.dataset.nazwa, 'pl'); });
      l.forEach(function (k) { siatka.appendChild(k); });
    });
    $$('[data-otworz-filtry]').forEach(function (b) { b.addEventListener('click', function () { f.classList.add('on'); document.body.style.overflow = 'hidden'; }); });
    $$('[data-zamknij-filtry]').forEach(function (b) { b.addEventListener('click', function () { f.classList.remove('on'); document.body.style.overflow = ''; }); });
    $$('.chipy a[href^="?"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var v = a.getAttribute('href').split('=')[1]; $$('input[name=pow]', f).forEach(function (i) { i.checked = i.value === v; }); odswiez(true); siatka.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
    odswiez(false);
  }

  // koszyk
  var kosz = $('[data-koszyk]');
  function podsum(dost) {
    var k = wczytaj(), s = suma(k);
    $$('[data-produkty]').forEach(function (e) { e.textContent = zl(s); });
    var d = dost === undefined ? null : dost;
    $$('[data-razem]').forEach(function (e) { e.textContent = zl(s + (d || 0)); });
    var pr = $('[data-prog]');
    if (pr) { var brak = Math.max(0, PROG - s); $('[data-prog-pas]').style.width = Math.min(100, s / PROG * 100) + '%'; $('[data-prog-t]').textContent = brak ? 'Do darmowej dostawy brakuje ' + zl(brak) + '.' : 'Masz darmową dostawę.'; pr.hidden = !k.length; }
    var dl = $('[data-dalej]'); if (dl) dl.hidden = !k.length;
    return s;
  }
  function rysujKoszyk() {
    var k = wczytaj(), box = $('[data-pozycje]');
    $('[data-pusty]').hidden = k.length > 0; box.innerHTML = '';
    k.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'poz';
      d.innerHTML = (p.i ? '<img src="' + R + 'assets/p/' + p.i + '-400.webp" alt="" width="84" height="84">' : '<span></span>') +
        '<div><a href="' + R + 'produkt/' + p.s + '.html"></a><small>' + zl(p.c) + ' / szt.</small><button type="button" class="poz-usun">Usuń</button></div>' +
        '<div class="ilosc"><button type="button" data-z="-1" aria-label="Mniej">-</button><input type="number" min="1" max="99" aria-label="Ilość"><button type="button" data-z="1" aria-label="Więcej">+</button></div><b class="poz-c"></b>';
      $('a', d).textContent = p.n; $('input', d).value = p.q; $('.poz-c', d).textContent = zl(p.c * p.q);
      var ustaw = function (q) { var kk = wczytaj(); kk[i].q = Math.min(99, Math.max(1, q)); zapisz(kk); rysujKoszyk(); };
      $$('[data-z]', d).forEach(function (b) { b.onclick = function () { ustaw(p.q + parseInt(b.getAttribute('data-z'), 10)); }; });
      $('input', d).onchange = function () { ustaw(parseInt(this.value, 10) || 1); };
      $('.poz-usun', d).onclick = function () { var kk = wczytaj(); kk.splice(i, 1); zapisz(kk); rysujKoszyk(); };
      box.appendChild(d);
    });
    podsum();
  }
  if (kosz) {
    rysujKoszyk();
    $('[data-kod]').addEventListener('submit', function (e) { e.preventDefault(); $('[data-kod-info]').textContent = this.kod.value.trim() ? 'Ten kod nie jest aktywny. Kody rabatowe i rabaty procentowe na markę lub kategorię ustawia się w panelu sklepu.' : 'Wpisz kod rabatowy.'; });
  }
  // zamowienie
  var zam = $('[data-zamowienie]');
  if (zam) {
    var k = wczytaj(), mini = $('[data-mini]');
    if (!k.length) mini.innerHTML = '<p>Koszyk jest pusty. <a href="' + R + 'index.html">Wróć do sklepu</a></p>';
    k.forEach(function (p) { var d = document.createElement('div'); d.className = 'mini'; d.innerHTML = '<span></span><b></b>'; d.firstChild.textContent = p.q + ' × ' + p.n; d.lastChild.textContent = zl(p.c * p.q); mini.appendChild(d); });
    var s = podsum();
    zam.addEventListener('change', function () {
      var d = (zam.dostawa && zam.dostawa.value) || '';
      $('[data-paczkomat]').hidden = d !== 'paczkomat';
      var t = d === 'odbior' ? 'bezpłatnie' : !d ? '-' : (s >= PROG ? 'darmowa' : 'wg cennika dostawy');
      $('[data-dostawa-z]').textContent = t;
    });
    zam.addEventListener('submit', function (e) { e.preventDefault(); $('.form-info', zam).hidden = false; $('.form-info', zam).scrollIntoView({ block: 'center' }); });
  }
  // formularz kontaktowy (podglad)
  $$('[data-podglad-form]').forEach(function (fm) {
    var pr = new URLSearchParams(location.search).get('produkt'), pi = $('[data-produkt]', fm);
    if (pr && pi) pi.value = (new URLSearchParams(location.search).get('temat') === 'test' ? 'Bezpłatny test: ' : 'Zapytanie o cenę: ') + pr;
    fm.addEventListener('submit', function (e) { e.preventDefault(); $('.form-info', fm).hidden = false; });
  });
  // mapa po kliknieciu lub przewinieciu
  $$('[data-mapa]').forEach(function (m) {
    var wstaw = function () { if (m.dataset.ok) return; m.dataset.ok = 1; m.innerHTML = '<iframe src="' + m.getAttribute('data-mapa') + '" title="Mapa dojazdu: Studzianki 118a, Rzeszów" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>'; };
    m.addEventListener('click', wstaw);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { wstaw(); o.disconnect(); } }, { rootMargin: '200px' }).observe(m);
  });
  // raty: kalkulator na karcie produktu
  $$('[data-raty]').forEach(function (b) {
    // liczba rat 0% osobno dla kazdego banku (data-raty-cfg)
    var k = $('[data-raty-k]', b), n = 10, bank = '', cfg = {};
    try { cfg = JSON.parse(b.getAttribute('data-raty-cfg') || '{}'); } catch (e) {}
    var nazwy = { santander: 'Santander Consumer Bank', bnp: 'BNP Paribas' };
    function licz() {
      var cena = parseFloat(b.getAttribute('data-raty')) || 0;
      $$('.raty-l button', b).forEach(function (x) { x.classList.toggle('akt', +x.getAttribute('data-n') === n); });
      $('[data-raty-x]', b).textContent = n; $('[data-raty-r]', b).textContent = cena ? zl(Math.ceil(cena / n * 100) / 100) : '-';
      $('[data-raty-n]', b).textContent = 'Raty ' + nazwy[bank] + (cena ? ' dla ceny ' + zl(cena) : '');
      var o = $('[data-raty-o]', b); if (o) o.textContent = (cfg[bank] && cfg[bank].opis) || '';
    }
    function przyciski() {
      var l = $('.raty-l', b), r = (cfg[bank] && cfg[bank].raty) || [10];
      n = r[r.length - 1];
      l.innerHTML = r.map(function (x) { return '<button type="button" data-n="' + x + '">' + x + '</button>'; }).join('');
      $$('button', l).forEach(function (x) { x.onclick = function () { n = +x.getAttribute('data-n'); licz(); }; });
    }
    b.licz = function () { if (!k.hidden) licz(); };
    $$('.raty-bank', b).forEach(function (x) { x.onclick = function () { var nb = x.getAttribute('data-bank'); var zw = !k.hidden && bank === nb; bank = nb; k.hidden = zw; $$('.raty-bank', b).forEach(function (y) { y.classList.toggle('akt', !zw && y === x); y.setAttribute('aria-expanded', String(!zw && y === x)); }); if (!zw) { przyciski(); licz(); } }; });
  });
  // wersje produktu (samo urzadzenie / zestaw): cena, koszyk i raty
  $$('[data-wersje]').forEach(function (f) {
    var box = f.closest('.p-info-k'), btn = $('.p-kup [data-kup]', box), cb = $('.p-cena b', box), r = $('[data-raty]', box);
    var baza = f.getAttribute('data-baza') || '';
    $$('input', f).forEach(function (i) {
      i.onchange = function () {
        var c = parseFloat(i.getAttribute('data-wc'));
        btn.setAttribute('data-c', c); btn.setAttribute('data-n', i.getAttribute('data-wn'));
        btn.setAttribute('data-kup', baza + i.value);
        if (cb) cb.textContent = zl(c);
        if (r) { r.setAttribute('data-raty', c); if (r.licz) r.licz(); }
      };
    });
  });
})();
