/* KoreksiPG — app.js : penjaga rute, boot tanpa menunggu (F5), prefetch, polling adaptif, PWA */
(function () {
  'use strict';
  var App = window.App = {
    promptPasang: null,
    penjaga: function (r, def) {
      if (!API.siap() && r.id !== 'konfig') return '#/konfig';
      var admin = r.id.indexOf('admin') === 0;
      if (admin) {
        if (r.id === 'admin/masuk') return Sesi.tokenAdmin ? '#/admin' : null;
        return Sesi.tokenAdmin ? null : '#/admin/masuk';
      }
      if (r.id === 'konfig') return API.siap() ? '#/' : null;
      if (!r.id) return Sesi.token ? '#/beranda' : '#/sambutan';
      if (def && def.publik) return Sesi.token ? '#/beranda' : null;
      return Sesi.token ? null : '#/sambutan';
    },
    pasang: function () {
      if (!App.promptPasang) { Toast.tampil('Buka menu browser → "Tambahkan ke layar utama".', 'info', 4000); return; }
      App.promptPasang.prompt();
      App.promptPasang.userChoice.then(function () { App.promptPasang = null; var b = U.$('#tbPasang'); if (b) b.hidden = true; });
    }
  };

  /* Halaman konfigurasi belum lengkap */
  Router.daftar('konfig', {
    shell: 'polos', publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="layar-tengah"><div class="kosong"><div class="ilus" style="background:var(--warn-muda);color:var(--warn)">' + ik('atur') + '</div><div class="h2" style="color:var(--teks)">Konfigurasi belum lengkap</div>' +
        '<div>Isi alamat server (URL <b>/exec</b> dari Google Apps Script) di berkas <code>js/config.js</code>, lalu unggah ulang ke GitHub.</div></div></div>';
    }
  });

  /* Prefetch berdasarkan niat: jari/kursor mendekati tautan menu */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var h = a.getAttribute('href').slice(2), q = {}, i = h.indexOf('?');
      if (i >= 0) { h.slice(i + 1).split('&').forEach(function (p) { var kv = p.split('='); q[kv[0]] = decodeURIComponent(kv[1] || ''); }); h = h.slice(0, i); }
      var seg = h.split('/'), id = seg.length > 1 && Halaman[seg[0] + '/' + seg[1]] ? seg[0] + '/' + seg[1] : seg[0], d = Halaman[id], arg = seg.slice(id.split('/').length);
      if (!d || !d.muat || Date.now() - (niat[h] || 0) < 30000) return;
      niat[h] = Date.now(); Data.prefetch(d.muat(q, arg), true);
    }, { passive: true });
  });

  /* Polling adaptif: hanya saat tab terlihat; 60 dtk saat aktif, 180 dtk saat diam */
  var terakhirAktif = Date.now(), terakhirCek = Date.now();
  ['touchstart', 'keydown', 'mousemove'].forEach(function (ev) { document.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true }); });
  setInterval(function () {
    if (document.hidden || !API.siap()) return;
    var jeda = Date.now() - terakhirAktif > 120000 ? 180000 : 60000;
    if (Date.now() - terakhirCek < jeda) return;
    terakhirCek = Date.now();
    var r = Router.urai(), segarkan = function (a) { var e = Data.c[Data.kunci(a, {})]; if (e) { e.basi = true; Q(a).catch(function () { }); } };
    if (r.id.indexOf('admin') === 0) { if (Sesi.tokenAdmin && r.id !== 'admin/masuk') segarkan('admin.dash'); }
    else if (Sesi.token) { var b = Data.lihat('guru.boot', {}); if (b && (b.me.status === 'MENUNGGU_DONASI' || (b.donasi && !b.donasi.dilihat))) segarkan('guru.boot'); }
  }, 15000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) terakhirCek = 0; });

  /* PWA */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.promptPasang = e; var b = U.$('#tbPasang'); if (b) b.hidden = false; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
  }
  window.addEventListener('online', function () { Toast.tampil('Koneksi kembali', 'ok'); });
  window.addEventListener('offline', function () { Toast.tampil('Koneksi internet terputus', 'warn'); });

  /* Boot: tampilkan dari data tersimpan dulu (0 menunggu), segarkan di latar */
  function mulai() {
    var r = Router.urai(), admin = r.id.indexOf('admin') === 0;
    if (Sesi.token && !admin) {
      var b = Sesi.bootTersimpan();
      Data.pulihkanSesi();
      if (b) { Data.c[Data.kunci('guru.boot', {})] = { d: b, t: 0, h: U.hash(b), basi: true }; }
    } else if (admin && Sesi.tokenAdmin) Data.pulihkanSesi();
    API.hangatkan(admin ? 'admin' : 'guru');
    window.addEventListener('hashchange', function () { Router.tampilkan(); });
    Router.tampilkan();
    setTimeout(function () {
      if (admin && Sesi.tokenAdmin) Data.prefetch([['admin.donasi.list', {}], ['admin.guru.list', {}]]);
      else if (Sesi.token) Data.prefetch([['hasil.list', {}], ['siswa.list', {}]]);
    }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
