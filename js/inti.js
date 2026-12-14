/* KoreksiPG — inti.js
 * Klien API (POST text/plain, ulang otomatis untuk baca), lapisan data SWR (dedupe, batch,
 * epoch tulis, prefetch, sessionStorage), sesi, router instan, dan komponen UI kecil. */
(function () {
  'use strict';
  var CFG = window.CONFIG || {};

  /* ================================================================ utilitas */
  var U = window.U = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    $: function (s, r) { return (r || document).querySelector(s); },
    $$: function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); },
    jeda: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); },
    debounce: function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; },
    rp: function (n) { return 'Rp' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    angka: function (n) { n = +n || 0; return (Math.round(n * 100) / 100).toString().replace('.', ','); },
    ribuan: function (n) { return String(+n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    tgl: function (s) {
      if (!s) return '-'; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); if (!m) return s;
      var bl = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][+m[2] - 1];
      return +m[3] + ' ' + bl + ' ' + m[1] + (m[4] ? ', ' + m[4] + ':' + m[5] : '');
    },
    hariIni: function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); },
    kelasNilai: function (n) { return n >= 75 ? 'n-tinggi' : n >= 60 ? 'n-sedang' : 'n-rendah'; },
    hash: function (d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; },
    salin: function (teks, label) {
      var ok = function () { Toast.tampil((label || 'Teks') + ' tersalin', 'ok'); };
      var cadangan = function () {
        var ta = document.createElement('textarea'); ta.value = teks; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (e) { Toast.tampil('Salin manual: ' + teks, 'info'); } ta.remove();
      };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(ok, cadangan); else cadangan(); } catch (e) { cadangan(); }
    },
    waLink: function (no, teks) { return 'https://wa.me/' + String(no || '').replace(/\D/g, '') + (teks ? '?text=' + encodeURIComponent(teks) : ''); },
    /* Gambar → JPEG terkompres (lebar maks 1600 px, kualitas 0.8) */
    kompres: function (sumber, maks, kualitas) {
      maks = maks || 1600; kualitas = kualitas || 0.8;
      return new Promise(function (ok, gagal) {
        var gambar = function (img) {
          var w = img.naturalWidth || img.videoWidth || img.width, h = img.naturalHeight || img.videoHeight || img.height, s = Math.min(1, maks / Math.max(w, h));
          var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', kualitas));
        };
        if (sumber instanceof HTMLVideoElement || sumber instanceof HTMLCanvasElement) return gambar(sumber);
        var url = URL.createObjectURL(sumber), img = new Image();
        img.onload = function () { URL.revokeObjectURL(url); gambar(img); };
        img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
        img.src = url;
      });
    },
    /* PDF base64 → bagikan (WhatsApp, dll.) atau unduh */
    berkasPdf: function (b64, nama) {
      var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], nama, { type: 'application/pdf' });
    },
    unduh: function (file) { var a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); },
    bagikan: function (file, judul) {
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: judul || file.name }).catch(function () { });
      U.unduh(file); Toast.tampil('PDF diunduh. Bagikan dari folder Unduhan.', 'info'); return Promise.resolve();
    }
  };

  /* ================================================================ progres & toast */
  var Muat = window.Muat = {
    n: 0, el: null,
    mulai: function () { this.n++; if (!this.el) this.el = U.$('#bilahMuat'); if (this.el && this.n === 1) { this.el.className = 'bilah-muat'; void this.el.offsetWidth; this.el.className = 'bilah-muat jalan'; } },
    selesai: function () { this.n = Math.max(0, this.n - 1); if (this.el && this.n === 0) this.el.className = 'bilah-muat selesai'; }
  };
  var Toast = window.Toast = {
    tampil: function (pesan, jenis, ms) {
      var w = U.$('#toast'); if (!w) return;
      var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
      t.innerHTML = ik(jenis === 'err' ? 'awas' : jenis === 'ok' ? 'centang' : 'info') + '<span></span>'; t.lastChild.textContent = pesan;
      w.appendChild(t); setTimeout(function () { t.remove(); }, ms || (jenis === 'err' ? 4200 : 2600));
    },
    galat: function (e) { Toast.tampil((e && e.message) || 'Terjadi kesalahan.', 'err'); }
  };

  /* ================================================================ lapisan: lembar bawah & modal */
  var Lapis = window.Lapis = {
    aktif: [],
    tutupSemua: function () { Lapis.aktif.slice().forEach(function (f) { f(); }); U.$$('.menu-titik, .pratinjau-zoom').forEach(function (m) { m.remove(); }); },
    buka: function (html, o) {
      o = o || {};
      var lat = document.createElement('div'); lat.className = 'latar-gelap' + (o.tengah ? ' tengah' : '');
      lat.innerHTML = o.tengah ? '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>' : '<div class="lembar" role="dialog" aria-modal="true"><div class="pegangan"></div>' + html + '</div>';
      document.body.appendChild(lat);
      var kotak = lat.firstChild, selesai = false;
      var tutup = function (nilai) { if (selesai) return; selesai = true; lat.remove(); document.removeEventListener('keydown', esc); Lapis.aktif = Lapis.aktif.filter(function (f) { return f !== tutup; }); if (o.saatTutup) o.saatTutup(nilai); };
      Lapis.aktif.push(tutup);
      var esc = function (e) { if (e.key === 'Escape' && !o.wajib) tutup(); };
      document.addEventListener('keydown', esc);
      lat.addEventListener('click', function (e) { if (e.target === lat && !o.wajib) tutup(); var b = e.target.closest('[data-tutup]'); if (b && lat.contains(b)) tutup(b.getAttribute('data-tutup') || undefined); });
      var f = kotak.querySelector('[autofocus]'); if (f) setTimeout(function () { f.focus(); }, 60);
      return { el: kotak, tutup: tutup };
    },
    konfirmasi: function (o) {
      return new Promise(function (ok) {
        Lapis.buka((o.ikon ? '<div class="lingkar-ikon" style="background:' + (o.bahaya ? 'var(--err-muda);color:var(--err)' : 'var(--primer-muda);color:var(--primer)') + '">' + ik(o.ikon, 'besar') + '</div>' : '') +
          '<h3 class="h2">' + U.esc(o.judul) + '</h3>' + (o.pesan ? '<p class="redup" style="margin:0">' + U.esc(o.pesan) + '</p>' : '') +
          '<div class="aksi dua"><button class="tbl kedua" data-tutup="0">' + U.esc(o.batal || 'Batal') + '</button><button class="tbl ' + (o.bahaya ? 'bahaya-penuh' : 'utama') + '" data-tutup="1">' + U.esc(o.ya || 'Ya') + '</button></div>',
          { tengah: true, saatTutup: function (v) { ok(v === '1'); } });
      });
    },
    menu: function (tombol, item) {
      U.$$('.menu-titik').forEach(function (m) { m.remove(); });
      var m = document.createElement('div'); m.className = 'menu-titik';
      m.innerHTML = item.map(function (x, i) { return '<button data-i="' + i + '" class="' + (x.bahaya ? 'bahaya' : '') + '">' + ik(x.ikon) + U.esc(x.label) + '</button>'; }).join('');
      var wadah = tombol.closest('.daftar-item, .kartu') || tombol.parentNode; wadah.style.position = 'relative'; wadah.appendChild(m);
      var tutup = function (e) { if (e && m.contains(e.target)) return; m.remove(); document.removeEventListener('click', tutup, true); };
      setTimeout(function () { document.addEventListener('click', tutup, true); }, 0);
      m.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; m.remove(); document.removeEventListener('click', tutup, true); item[+b.getAttribute('data-i')].fn(); });
    },
    zoom: function (src) {
      var d = document.createElement('div'); d.className = 'pratinjau-zoom'; d.innerHTML = '<img alt="Foto lembar jawaban"><button class="tbl-ikon tutup" aria-label="Tutup">' + ik('silang') + '</button>';
      d.firstChild.src = src; document.body.appendChild(d); d.lastChild.onclick = function () { d.remove(); };
    }
  };

  /* ================================================================ sesi */
  var Sesi = window.Sesi = {
    get token() { try { return localStorage.getItem('kpg_token') || ''; } catch (e) { return ''; } },
    get tokenAdmin() { try { var t = localStorage.getItem('kpg_admin') || ''; return t; } catch (e) { return ''; } },
    get uid() { try { return localStorage.getItem('kpg_uid') || 'tamu'; } catch (e) { return 'tamu'; } },
    simpanGuru: function (token, boot) {
      try { localStorage.setItem('kpg_token', token); localStorage.setItem('kpg_uid', boot.me.id); } catch (e) { }
      Data.hapusSemua(); Sesi.terapkanBoot(boot);
    },
    simpanToken: function (t, admin) { try { localStorage.setItem(admin ? 'kpg_admin' : 'kpg_token', t); } catch (e) { } },
    simpanAdmin: function (t) { try { localStorage.setItem('kpg_admin', t); } catch (e) { } },
    terapkanBoot: function (b) {
      Data.isi('guru.boot', {}, b);
      try { sessionStorage.setItem('boot_' + b.me.id, JSON.stringify(b)); } catch (e) { }
      Shell.segarkanKuota(b);
    },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + Sesi.uid) || 'null'); } catch (e) { return null; } },
    keluarGuru: function () {
      Data.hapusSemua();
      try { sessionStorage.removeItem('boot_' + Sesi.uid); localStorage.removeItem('kpg_token'); localStorage.removeItem('kpg_uid'); } catch (e) { }
      location.hash = '#/sambutan';
    },
    keluarAdmin: function () { try { localStorage.removeItem('kpg_admin'); } catch (e) { } Data.hapusSemua(); location.hash = '#/admin/masuk'; },
    berakhir: function (pesan, admin) {
      if (admin) { Sesi.keluarAdmin(); Toast.tampil(pesan || 'Sesi admin berakhir. Masuk lagi.', 'warn'); return; }
      Data.hapusSemua();
      try { localStorage.removeItem('kpg_token'); sessionStorage.removeItem('boot_' + Sesi.uid); } catch (e) { }
      location.hash = '#/pulihkan'; Toast.tampil(pesan || 'Sesi berakhir. Masuk lagi dengan kode pemulihan.', 'warn', 5000);
    }
  };

  /* ================================================================ API */
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  window.ApiError = ApiError;
  var BACA = {};
  ('guru.boot publik.info publik.qris siswa.list ujian.detail ujian.lembar hasil.list hasil.detail foto.get pdf.rekap guru.pulihkan ' +
   'admin.dash admin.donasi.list admin.donasi.bukti admin.guru.list admin.guru.detail admin.data.list admin.pengaturan admin.login').split(' ').forEach(function (a) { BACA[a] = 1; });
  var adminAksi = function (a) { return a.indexOf('admin.') === 0; };

  var API = window.API = {
    putus: false, lastMs: 0, versiServer: '',
    siap: function () { return CFG.GAS_API_URL && !/GANTI|XXXX/.test(CFG.GAS_API_URL); },
    panggil: function (action, payload, o) {
      o = o || {};
      if (!API.siap()) return Promise.reject(new ApiError('CONFIG', 'Konfigurasi belum lengkap: isi alamat server (URL /exec) di js/config.js.'));
      var adm = adminAksi(action) || (action === 'batch' && o.admin);
      var req = { action: action, token: adm ? Sesi.tokenAdmin : Sesi.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return API._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru, adm);
        if (res.ms != null) API.lastMs = res.ms;
        if (res.v) API.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'admin.login') Sesi.berakhir(er.message, adm);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !o.bukanTulis) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 60000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          API.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return U.jeda(700 * (coba + 1)).then(function () { return API._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return U.jeda(600 * (coba + 1)).then(function () { return API._kirim(req, o, coba + 1); });
          API.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Periksa sinyal lalu coba lagi.' : (navigator.onLine === false ? 'Tidak ada koneksi internet.' : (err.message || 'Tidak dapat terhubung ke server.')));
        });
    },
    hangatkan: function (lingkup) {
      if (!API.siap()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  /* ================================================================ lapisan data (SWR) */
  var Data = window.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: U.hash(d) }; this.simpanSesi(); },
    lihat: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : null; },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, fresh) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var payload = fresh ? Object.assign({ _fresh: true }, p || {}) : p;
      var pr = this._antre(a, payload, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = U.hash(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (a === 'guru.boot') { try { sessionStorage.setItem('boot_' + d.me.id, JSON.stringify(d)); } catch (e) { } Shell.segarkanKuota(d); }
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      var grup = { admin: q.filter(function (j) { return adminAksi(j.a); }), guru: q.filter(function (j) { return !adminAksi(j.a); }) };
      Object.keys(grup).forEach(function (g) {
        var daftar = grup[g];
        while (daftar.length) {
          var paket = daftar.splice(0, 10);
          if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
          (function (paket) {
            API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { admin: g === 'admin', diam: paket.every(function (j) { return j.diam; }) })
              .then(function (hasil) {
                paket.forEach(function (j, i) {
                  var r = hasil[i] || {};
                  if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru, g === 'admin');
                  if (r.ok) j.ok(r.data);
                  else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message, g === 'admin'); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
                });
              }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
          })(paket);
        }
      });
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) { self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: U.hash(r.data) }; if (q[0] === 'guru.boot') { try { sessionStorage.setItem('boot_' + r.data.me.id, JSON.stringify(r.data)); } catch (e) { } Shell.segarkanKuota(r.data); } }
      });
      this.simpanSesi();
    },
    hapusSemua: function () { var uid = Sesi.uid; this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: U.debounce(function () {
      try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
    }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; if (!Data.c[k]) Data.c[k] = o[k]; }); } catch (e) { } }
  };
  window.Q = function (a, p, o) { return Data.ambil(a, p || {}, o); };
  window.T = function (a, p, o) { return API.panggil(a, p, o); };

  /* ================================================================ router */
  var Halaman = window.Halaman = {};
  var HST = window.HST = {};
  var Router = window.Router = {
    seq: 0, sekarang: null, keluarFn: [],
    daftar: function (id, def) { Halaman[id] = def; },
    urai: function () {
      var h = (location.hash || '').replace(/^#\/?/, ''), qs = '', i = h.indexOf('?');
      if (i >= 0) { qs = h.slice(i + 1); h = h.slice(0, i); }
      var seg = h.split('/').filter(Boolean), q = {};
      qs.split('&').forEach(function (p) { if (!p) return; var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
      var id = seg.length > 1 && Halaman[seg[0] + '/' + seg[1]] ? seg[0] + '/' + seg[1] : seg[0] || '';
      var arg = seg.slice(id.split('/').length);
      return { id: id, arg: arg, q: q };
    },
    ke: function (hash) { if (location.hash === hash) Router.tampilkan(); else location.hash = hash; },
    tampilkan: function (diam) {
      var r = Router.urai(), def = Halaman[r.id];
      var jalur = def ? def : null;
      var tujuan = App.penjaga(r, jalur);
      if (tujuan) { if (location.hash !== tujuan) { location.replace(tujuan); return; } r = Router.urai(); def = Halaman[r.id]; }
      if (!def) { location.replace(Sesi.token ? '#/beranda' : '#/sambutan'); return; }
      if (!diam) { Router.keluarFn.forEach(function (f) { try { f(); } catch (e) { } }); Router.keluarFn = []; Lapis.tutupSemua(); }
      var seq = ++Router.seq, wadah = Shell.siapkan(def, r);
      var el = document.createElement('div'); el.className = 'isi-hal';
      var pendengar = [];
      var ctx = {
        el: el, q: r.q, arg: r.arg, id: r.id,
        basi: function () { return seq !== Router.seq; },
        on: function (ev, sel, fn) { var h = function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }; el.addEventListener(ev, h); pendengar.push(h); },
        aksi: function (nama, fn) { ctx.on('click', '[data-aksi="' + nama + '"]', function (e, t) { e.preventDefault(); fn(t, e); }); },
        nanti: function (fn) { setTimeout(function () { if (!ctx.basi()) fn(); }, 0); },
        saatKeluar: function (fn) { Router.keluarFn.push(fn); },
        render: function () { Router.tampilkan(true); }
      };
      Router.sekarang = { r: r, def: def, ctx: ctx };
      var skeleton = null;
      if (!diam) skeleton = setTimeout(function () { if (seq === Router.seq && !el.parentNode) wadah.innerHTML = def.kerangka || Shell.kerangka(); }, 90);
      else { var lama = wadah.firstChild; if (lama) lama.classList.add('memuat-ulang'); }
      var y = window.scrollY;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(skeleton);
        if (ctx.basi()) return;
        wadah.innerHTML = ''; wadah.appendChild(el);
        if (diam) window.scrollTo(0, y); else window.scrollTo(0, 0);
        if (def.setelah) def.setelah(ctx);
      }, function (e) {
        clearTimeout(skeleton);
        if (ctx.basi()) return;
        wadah.innerHTML = '<div class="isi-hal"><div class="kosong"><div class="ilus" style="background:var(--err-muda);color:var(--err)">' + ik('awas') + '</div><div class="h3" style="color:var(--teks)">Gagal memuat</div><div></div><button class="tbl utama" data-ulang>' + ik('segarkan') + 'Coba lagi</button></div></div>';
        U.$('.kosong div:nth-child(3)', wadah).textContent = e.message || 'Terjadi kesalahan.';
        U.$('[data-ulang]', wadah).onclick = function () { Router.tampilkan(); };
      });
    },
    segarkanDiam: U.debounce(function () { if (Router.sekarang && !U.$('.latar-gelap') && !Router.sekarang.def.jangkarDiam) Router.tampilkan(true); }, 120),
    muatUlang: function () { Router.tampilkan(true); }
  };

  /* ================================================================ shell (atas + navigasi bawah) */
  var NAV_GURU = [['beranda', 'Beranda', 'beranda'], ['ujian', 'Ujian', 'ujian'], ['koreksi', 'Koreksi', 'kamera'], ['hasil', 'Hasil', 'hasil'], ['profil', 'Profil', 'profil']];
  var NAV_ADMIN = [['admin', 'Dasbor', 'papan'], ['admin/donasi', 'Donasi', 'hati'], ['admin/guru', 'Guru', 'guru'], ['admin/data', 'Data', 'data'], ['admin/pengaturan', 'Pengaturan', 'atur']];
  var Shell = window.Shell = {
    mode: null,
    siapkan: function (def, r) {
      var app = U.$('#app'), jenis = def.shell || 'guru', navv = typeof def.nav === 'function' ? def.nav(r) : def.nav;
      if (Shell.mode !== jenis + (navv === false ? '-x' : '')) {
        Shell.mode = jenis + (navv === false ? '-x' : '');
        if (jenis === 'polos') app.innerHTML = '<main id="isi"></main>';
        else app.innerHTML = '<header class="atas" id="atas"></header><main class="isi" id="isi"></main>' + (navv === false ? '' : '<nav class="nav" id="nav" aria-label="Navigasi utama"></nav>');
        app.classList.toggle('ada-nav', jenis !== 'polos' && navv !== false);
      }
      if (jenis !== 'polos') {
        var atas = U.$('#atas'), judul = typeof def.judul === 'function' ? def.judul(r) : def.judul;
        var kmb = typeof def.kembali === 'function' ? def.kembali(r) : def.kembali;
        atas.innerHTML = (kmb ? '<a class="tbl-ikon kembali" href="' + kmb + '" aria-label="Kembali">' + ik('kembali') + '</a>' : '') +
          '<h1></h1>' + (def.aksiAtas ? def.aksiAtas(r) : (jenis === 'guru' ? Shell.pilKuota() : ''));
        atas.querySelector('h1').textContent = judul || '';
        var nav = U.$('#nav');
        if (nav) {
          var aktif = navv || r.id, daftar = jenis === 'admin' ? NAV_ADMIN : NAV_GURU;
          nav.innerHTML = daftar.map(function (n) {
            var badge = jenis === 'admin' && n[0] === 'admin/donasi' && Shell.badgeDonasi ? '<span class="lencana">' + Shell.badgeDonasi + '</span>' : '';
            if (n[0] === 'koreksi') return '<a href="#/koreksi" class="tengah' + (aktif === 'koreksi' ? ' aktif' : '') + '"><span class="bulat">' + ik('kamera', 'besar') + '</span><span>Koreksi</span></a>';
            return '<a href="#/' + n[0] + '" class="' + (aktif === n[0] ? 'aktif' : '') + '">' + ik(n[2], 'besar') + badge + '<span>' + n[1] + '</span></a>';
          }).join('');
        }
        U.$('#isi').className = 'isi' + (navv === false ? ' tanpa-nav' : '');
      }
      return U.$('#isi');
    },
    pilKuota: function () {
      var b = Data.lihat('guru.boot', {}); if (!b) return '';
      var k = b.kuota, teks = k.penuh ? 'Tanpa batas' : 'Gratis: ' + k.sisa + '/' + k.gratis, cls = k.penuh ? 'teal' : k.habis ? 'err' : k.sisa <= 3 ? 'warn' : '';
      return '<button class="pil kuota-pil ' + cls + '" id="pilKuota" data-kuota>' + U.esc(teks) + '</button>';
    },
    segarkanKuota: function (b) { var el = U.$('#pilKuota'); if (el && b) el.outerHTML = Shell.pilKuota(); },
    kerangka: function () { return '<div class="isi-hal"><div class="kerangka h20"></div><div class="kerangka h120"></div><div class="kerangka h80"></div><div class="kerangka h80"></div></div>'; }
  };
})();
