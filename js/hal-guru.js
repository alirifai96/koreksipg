/* KoreksiPG — hal-guru.js : halaman guru (masuk tanpa daftar, beranda, ujian, koreksi, hasil, profil) + pop-up donasi */
(function () {
  'use strict';
  var esc = U.esc, R = Router;
  function boot() { return Q('guru.boot'); }
  function kosong(ikon, judul, pesan, tombol) {
    return '<div class="kosong"><div class="ilus">' + ik(ikon) + '</div><div class="h3" style="color:var(--teks)">' + esc(judul) + '</div>' +
      (pesan ? '<div>' + esc(pesan) + '</div>' : '') + (tombol || '') + '</div>';
  }
  function pilStatus(s) {
    return { OK: '<span class="pil ok">OK</span>', PERLU_CEK: '<span class="pil warn">Perlu Cek</span>', DIKOREKSI_MANUAL: '<span class="pil teal">Diperbaiki</span>' }[s] || '<span class="pil">' + esc(s) + '</span>';
  }
  function skor(jw, kunci) {
    var b = 0, s = 0, k = 0; for (var i = 0; i < kunci.length; i++) { var c = jw.charAt(i) || '-'; if (c === '-') k++; else if (c === kunci.charAt(i)) b++; else s++; }
    return { benar: b, salah: s, kosong: k, nilai: kunci.length ? Math.round(b / kunci.length * 10000) / 100 : 0 };
  }
  function ubinSkor(s) {
    return '<div class="grid4"><div class="skor-ubin benar"><span>Benar</span><b>' + s.benar + '</b></div><div class="skor-ubin salah"><span>Salah</span><b>' + s.salah + '</b></div>' +
      '<div class="skor-ubin"><span>Kosong</span><b>' + s.kosong + '</b></div><div class="skor-ubin nilai"><span>Nilai</span><b>' + U.angka(s.nilai) + '</b></div></div>';
  }
  function selJawaban(i, c, k, empat) {
    var cls = c === '*' ? 'ragu' : c === '-' ? (empat ? 'kosong' : 'salah') : c === k ? 'benar' : 'salah';
    var tanda = c === '*' ? '<i>?</i>' : c === '-' ? (empat ? '' : ik('silang', 'kecil')) : c === k ? ik('centang', 'kecil') : ik('silang', 'kecil');
    return '<button class="jaw ' + cls + '" data-no="' + i + '"><span class="no">' + (i + 1) + '.</span><b>' + (c === '*' ? '?' : c) + '</b>' +
      (empat && cls === 'salah' && c !== '-' ? '<span class="kunci-k">(' + k + ')</span>' : '') + tanda + '</button>';
  }
  /* Lembar bawah pilih jawaban per nomor */
  function pilihJawaban(no, opsi, saatPilih) {
    var huruf = 'ABCDE'.slice(0, opsi).split('');
    var l = Lapis.buka('<div class="h3">Jawaban nomor ' + (no + 1) + '</div><div class="opsi-grup" style="justify-content:space-between">' +
      huruf.map(function (h) { return '<button class="opsi" style="width:52px;height:52px;font-size:17px" data-j="' + h + '">' + h + '</button>'; }).join('') + '</div>' +
      '<button class="tbl kedua penuh" data-j="-">Kosong (tidak dijawab)</button>');
    l.el.addEventListener('click', function (e) { var b = e.target.closest('[data-j]'); if (b) { l.tutup(); saatPilih(b.getAttribute('data-j')); } });
  }
  var FOTO = {};
  function muatFoto(p) {
    var k = p.hasil_id || p.foto_id; if (FOTO[k]) return Promise.resolve(FOTO[k]);
    return API.panggil('foto.get', p, { diam: true }).then(function (d) { if (d.gambar) FOTO[k] = d.gambar; return d.gambar; });
  }
  function tanganiPdf(pr, judul) {
    var l = Lapis.buka('<div class="kolom" style="align-items:center;padding:18px 0"><span class="putar" style="width:28px;height:28px;color:var(--primer)"></span><div class="tebal">Membuat PDF…</div><div class="redup kecil">Biasanya 3–10 detik.</div></div>', { wajib: true });
    return pr.then(function (d) {
      l.tutup();
      var file = U.berkasPdf(d.b64, d.nama);
      var s = Lapis.buka('<div class="baris antara"><div class="h3">PDF Siap</div><span class="pil ok">Siap</span></div>' +
        '<div class="baris" style="gap:12px"><div style="width:48px;height:62px;border:1px solid var(--garis);border-radius:8px;display:grid;place-items:center;color:var(--err);box-shadow:var(--bayang)">' + ik('pdf', 'besar') + '</div>' +
        '<div class="kolom" style="gap:2px;min-width:0"><b style="overflow-wrap:anywhere">' + esc(d.nama) + '</b><span class="redup kecil">Ukuran A4 · ' + Math.max(1, Math.round(file.size / 1024)) + ' KB</span></div></div>' +
        '<div class="grid2"><button class="tbl kedua" data-a="unduh">' + ik('unduh') + 'Unduh</button><button class="tbl wa" data-a="bagi">' + ik('wa') + 'Bagikan</button></div>');
      s.el.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.getAttribute('data-a') === 'unduh') U.unduh(file); else U.bagikan(file, judul); });
    }, function (e) { l.tutup(); Toast.galat(e); });
  }

  /* ================================================================ FORMAT LEMBAR JAWABAN MILIK GURU */
  function fotoFormat(id) {
    var k = 'fmt_' + id; if (FOTO[k]) return Promise.resolve(FOTO[k]);
    return API.panggil('format.foto', { id: id }, { diam: true }).then(function (d) { FOTO[k] = d.gambar; return d.gambar; });
  }
  /* Lembar bawah unggah / ubah format. saatSelesai(id) dipanggil setelah tersimpan. */
  function unggahFormat(f, saatSelesai) {
    var gambar = null;
    var l = Lapis.buka('<div class="h3">' + (f ? 'Ubah Format' : 'Unggah Format Lembar Jawaban') + '</div>' +
      '<div class="kartu teal rapat kecil kolom" style="gap:4px"><b>' + ik('info', 'kecil') + ' Agar AI mudah mengenali:</b>' +
      '<span>• Foto lembar jawaban <b>KOSONG</b> (belum diisi siswa), tegak lurus dari atas.</span><span>• Lembar <b>memenuhi layar</b>; lembar mendatar → putar HP mendatar.</span><span>• Hindari pantulan lampu (geser posisi atau matikan lampu di atas).</span><span>• Satu format bisa dipakai untuk banyak ujian.</span></div>' +
      '<div class="foto" id="pvFormat" style="min-height:160px">' + (f ? '<span class="putar"></span>' : '<div class="kolom" style="align-items:center;padding:16px">' + ik('gambar', 'besar') + '<span class="kecil">Belum ada foto</span></div>') + '</div>' +
      '<div class="grid2"><label class="tbl kedua kecil">' + ik('kamera', 'kecil') + 'Foto<input type="file" accept="image/*" capture="environment" hidden data-in></label>' +
      '<label class="tbl kedua kecil">' + ik('galeri', 'kecil') + 'Galeri<input type="file" accept="image/*" hidden data-in></label></div>' +
      '<div class="isian"><label for="fmNama">Nama format</label><input class="masukan" id="fmNama" maxlength="60" placeholder="Mis. LJK Sekolah 40 soal" value="' + esc(f ? f.nama : '') + '"></div>' +
      '<div class="isian"><label for="fmCat">Catatan untuk AI (opsional)</label><textarea class="masukan" id="fmCat" maxlength="300" style="min-height:80px" placeholder="Mis. Jawaban disilang (X) pada huruf a–d. Ganti jawaban: silang lama dicoret =, lalu silang baru. Nomor 1–40 dalam 4 kolom.">' + esc(f ? f.catatan : '') + '</textarea></div>' +
      '<button class="tbl utama penuh" data-s' + (f ? '' : ' disabled') + '>Simpan Format</button>');
    var pv = U.$('#pvFormat', l.el), tbl = U.$('[data-s]', l.el);
    if (f) fotoFormat(f.id).then(function (g) { pv.innerHTML = '<img src="' + g + '" alt="Format lembar">'; }, function () { pv.innerHTML = '<span class="kecil">Gambar tidak tersedia</span>'; });
    U.$$('[data-in]', l.el).forEach(function (inp) {
      inp.onchange = function () {
        var file = inp.files[0]; if (!file) return; pv.innerHTML = '<span class="putar"></span>';
        U.kompres(file, 1600, 0.85).then(function (d) { gambar = d; pv.innerHTML = '<img src="' + d + '" alt="Format lembar">'; tbl.disabled = false;
          var nm = U.$('#fmNama', l.el); if (!nm.value) nm.focus(); }, Toast.galat);
      };
    });
    tbl.onclick = function () {
      var nama = U.$('#fmNama', l.el).value.trim();
      if (nama.length < 3) { Toast.tampil('Beri nama format minimal 3 huruf.', 'err'); U.$('#fmNama', l.el).focus(); return; }
      tbl.disabled = true; tbl.innerHTML = '<span class="putar"></span> Mengunggah…';
      T('format.simpan', { id: f ? f.id : '', nama: nama, catatan: U.$('#fmCat', l.el).value.trim(), gambar: gambar }, { sesudah: [['guru.boot', {}]] }).then(function (r) {
        if (f && gambar) delete FOTO['fmt_' + f.id];
        l.tutup(); Toast.tampil('Format tersimpan', 'ok'); if (saatSelesai) saatSelesai(r.id);
      }, function (e) { tbl.disabled = false; tbl.textContent = 'Simpan Format'; Toast.galat(e); });
    };
  }

  /* ================================================================ W-01 SAMBUTAN */
  var ILUS = '<svg viewBox="0 0 260 148" width="240" height="136" aria-hidden="true"><circle cx="130" cy="74" r="62" fill="#CCFBF1" opacity=".65"/><g transform="translate(86 36) rotate(-6)"><rect width="96" height="104" rx="8" fill="#fff" stroke="#CBD5E1" stroke-width="1.5"/><rect x="12" y="12" width="44" height="6" rx="3" fill="#CBD5E1"/><rect x="12" y="23" width="28" height="4" rx="2" fill="#E2E8F0"/>' +
    [40, 56, 72, 88].map(function (y, r) { return [17, 31, 45, 59].map(function (x, c) { return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + (c === (r + 1) % 4 ? '#0F766E' : '#E2E8F0') + '"/>'; }).join('') + '<path d="M72 ' + y + 'l3 3 6-7" stroke="#0F766E" stroke-width="2" fill="none" stroke-linecap="round"/>'; }).join('') +
    '</g><g transform="translate(122 16) rotate(8)"><rect width="66" height="114" rx="11" fill="#1E293B"/><rect x="4" y="6" width="58" height="102" rx="7" fill="#F8FAFC"/><path d="M14 26v-6h6M52 26v-6h-6M14 74v6h6M52 74v6h-6" stroke="#0F766E" stroke-width="2" fill="none"/><rect x="20" y="28" width="26" height="42" rx="3" fill="#fff" stroke="#CBD5E1"/><circle cx="27" cy="37" r="2" fill="#0F766E"/><circle cx="27" cy="46" r="2" fill="#0F766E"/><circle cx="27" cy="55" r="2" fill="#0F766E"/><circle cx="33" cy="94" r="6" fill="#0F766E"/></g></svg>';
  var LOGO = '<div class="logo"><span class="kotak">' + ik('ujian') + '</span>KoreksiPG</div>';

  R.daftar('sambutan', {
    shell: 'polos', publik: true,
    render: function (ctx) {
      var info = Data.lihat('publik.info', {});
      ctx.el.innerHTML = '<div class="layar-tengah">' + LOGO + '<div class="ilustrasi">' + ILUS + '</div>' +
        '<div class="tengah-teks kolom"><h1 class="h1">Koreksi Pilihan Ganda Cukup dengan Foto</h1><p class="redup" style="margin:0">Tanpa daftar. Isi nama, langsung pakai.</p></div>' +
        '<form class="kolom" style="gap:12px" id="fMulai" novalidate>' +
        '<div class="ber-ikon">' + ik('profil') + '<input class="masukan" id="inNama" placeholder="Nama Guru" autocomplete="name" maxlength="80" aria-label="Nama Guru"></div>' +
        '<div class="ber-ikon">' + ik('sekolah') + '<input class="masukan" id="inSekolah" placeholder="Nama Sekolah" autocomplete="organization" maxlength="120" aria-label="Nama Sekolah"></div>' +
        '<div class="pesan-salah" id="salah" hidden></div><button class="tbl utama penuh" type="submit">Mulai</button></form>' +
        '<div class="baris redup" style="justify-content:center;font-weight:500">' + ik('hadiah', 'kecil') + '<span style="color:var(--primer)"></span>Gratis ' + (info ? info.kuota_gratis : 20) + ' kali koreksi</div>' +
        '<a class="tautan tengah-teks" href="#/pulihkan">Sudah pernah pakai? Masukkan kode pemulihan</a></div>';
      ctx.on('submit', '#fMulai', function (e) {
        e.preventDefault();
        var nama = U.$('#inNama', ctx.el).value.trim(), sek = U.$('#inSekolah', ctx.el).value.trim(), sl = U.$('#salah', ctx.el);
        U.$('#inNama', ctx.el).classList.toggle('salah', nama.length < 3); U.$('#inSekolah', ctx.el).classList.toggle('salah', sek.length < 3);
        if (nama.length < 3 || sek.length < 3) { sl.hidden = false; sl.textContent = 'Nama guru dan nama sekolah minimal 3 huruf.'; return; }
        var b = e.target.querySelector('button'); b.disabled = true; b.innerHTML = '<span class="putar"></span> Menyiapkan…';
        T('guru.mulai', { nama: nama, sekolah: sek }).then(function (d) {
          Sesi.simpanGuru(d.token, d.boot);
          location.hash = '#/beranda';
          setTimeout(function () { tampilKode(d.boot.me.kode, true); }, 250);
        }, function (er) { b.disabled = false; b.textContent = 'Mulai'; sl.hidden = false; sl.textContent = er.message; });
      });
    },
    setelah: function () { if (!Data.lihat('publik.info', {})) Q('publik.info').catch(function () { }); API.hangatkan('guru'); }
  });

  /* ================================================================ W-03 KODE PEMULIHAN (modal sekali) */
  function tampilKode(kode, wajib) {
    var l = Lapis.buka('<div class="lingkar-ikon" style="background:var(--primer-muda);color:var(--primer)">' + ik('kunci', 'besar') + '</div>' +
      '<h3 class="h2">Simpan Kode Pemulihan Anda</h3><div class="kode-kotak"><b class="mono">' + esc(kode) + '</b><button class="tbl kedua kecil" data-salin>' + ik('salin', 'kecil') + 'Salin</button></div>' +
      '<p class="redup" style="margin:0">Gunakan kode ini untuk membuka data Anda di HP lain, atau jika riwayat browser terhapus. Tanpa kode ini data tidak bisa dipulihkan.</p>' +
      (wajib ? '<label class="centang" style="text-align:left"><input type="checkbox" id="cekKode"> Saya sudah menyimpan kode ini</label>' : '') +
      '<div class="aksi"><button class="tbl wa-garis" data-wa>' + ik('wa') + 'Simpan ke WhatsApp saya</button><button class="tbl utama" data-tutup id="tbLanjut"' + (wajib ? ' disabled' : '') + '>Lanjut</button></div>',
      { tengah: true, wajib: wajib });
    l.el.addEventListener('click', function (e) {
      if (e.target.closest('[data-salin]')) U.salin(kode, 'Kode pemulihan');
      if (e.target.closest('[data-wa]')) window.open('https://wa.me/?text=' + encodeURIComponent('Kode pemulihan KoreksiPG saya: ' + kode + '\n(Buka aplikasi → "Sudah pernah pakai?" → masukkan kode ini)'), '_blank');
    });
    var cek = U.$('#cekKode', l.el); if (cek) cek.onchange = function () { U.$('#tbLanjut', l.el).disabled = !cek.checked; };
  }
  window.tampilKode = tampilKode;

  /* ================================================================ W-02 PULIHKAN */
  R.daftar('pulihkan', {
    shell: 'polos', publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="layar-tengah" style="justify-content:flex-start;padding-top:16px"><div><a class="tbl hantu" href="#/sambutan" style="padding-left:0">' + ik('kembali') + 'Kembali</a></div>' +
        '<h1 class="h1">Masukkan Kode Pemulihan</h1><p class="redup" style="margin:0">Kode ada di halaman <b>Profil</b> HP lama Anda, atau di pesan WhatsApp yang Anda simpan.</p>' +
        '<form class="kolom" style="gap:12px" id="fKode"><div class="baris"><span class="tebal" style="font-size:22px">KPG-</span><input class="masukan kode-masukan mono" id="inKode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="••••••" inputmode="text" autofocus></div>' +
        '<div class="pesan-salah" id="salah" hidden></div><button class="tbl utama penuh" type="submit">Masuk</button></form>' +
        '<a class="tautan" id="lupa" href="#" target="_blank" rel="noopener">' + ik('wa', 'kecil') + ' Lupa kode? Hubungi admin via WhatsApp</a></div>';
      var info = Data.lihat('publik.info', {});
      var setLupa = function (i) { var a = U.$('#lupa', ctx.el); if (i && i.wa_admin) a.href = U.waLink(i.wa_admin, 'Halo Admin KoreksiPG, saya lupa kode pemulihan. Nama: …, Sekolah: …'); else a.hidden = true; };
      if (info) setLupa(info); else Q('publik.info').then(setLupa, function () { setLupa(null); });
      ctx.on('input', '#inKode', function (e, t) { t.value = t.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
      ctx.on('submit', '#fKode', function (e) {
        e.preventDefault();
        var sl = U.$('#salah', ctx.el), kode = U.$('#inKode', ctx.el).value.trim(), kunci = +localStorage.getItem('kpg_kunci') || 0;
        if (kunci > Date.now()) { sl.hidden = false; sl.textContent = 'Terlalu banyak percobaan. Coba lagi ' + Math.ceil((kunci - Date.now()) / 60000) + ' menit lagi.'; return; }
        if (kode.length !== 6) { sl.hidden = false; sl.textContent = 'Kode terdiri dari 6 huruf/angka setelah KPG-.'; return; }
        var b = e.target.querySelector('button'); b.disabled = true; b.innerHTML = '<span class="putar"></span> Memeriksa…';
        T('guru.pulihkan', { kode: 'KPG-' + kode }).then(function (d) {
          localStorage.removeItem('kpg_gagal'); Sesi.simpanGuru(d.token, d.boot); Toast.tampil('Selamat datang kembali, ' + d.boot.me.nama, 'ok'); location.hash = '#/beranda';
        }, function (er) {
          b.disabled = false; b.textContent = 'Masuk';
          var n = (+localStorage.getItem('kpg_gagal') || 0) + 1; localStorage.setItem('kpg_gagal', n);
          if (n >= 5) { localStorage.setItem('kpg_kunci', Date.now() + 15 * 60000); localStorage.setItem('kpg_gagal', 0); }
          sl.hidden = false; sl.textContent = er.message + (n < 5 && n >= 2 ? ' Sisa percobaan ' + (5 - n) + '.' : '');
          U.$('#inKode', ctx.el).classList.add('salah');
        });
      });
    }
  });

  /* ================================================================ W-04 BERANDA */
  R.daftar('beranda', {
    judul: 'Beranda',
    muat: function () { return [['guru.boot', {}]]; },
    render: function (ctx) {
      return boot().then(function (b) {
        if (ctx.basi()) return;
        var k = b.kuota, siap = b.ujian.filter(function (u) { return u.kunci_lengkap; }), pct = k.penuh ? 100 : Math.round(k.sisa / k.gratis * 100);
        var kuota = k.penuh
          ? '<div class="kartu teal baris">' + ik('perisai', 'besar') + '<div><div class="tebal">Akses penuh aktif</div><div class="redup kecil">Koreksi tanpa batas. Terima kasih atas dukungannya!</div></div></div>'
          : b.me.status === 'MENUNGGU_DONASI' && k.habis
            ? '<div class="kartu kuning baris">' + ik('jam', 'besar') + '<div><div class="tebal">Donasi sedang dicek admin</div><div class="kecil">Koreksi foto akan terbuka setelah dikonfirmasi.</div></div></div>'
            : '<button class="kartu kolom" data-aksi="donasi" style="text-align:left;cursor:pointer;gap:10px"><div class="baris antara"><span class="tebal">Sisa koreksi gratis ' + k.sisa + ' dari ' + k.gratis + '</span>' +
              (k.sisa <= 3 ? '<span class="pil ' + (k.habis ? 'err' : 'warn') + '">' + (k.habis ? 'Habis' : 'Hampir habis') + '</span>' : '<span class="tebal kecil" style="color:var(--primer)">' + pct + '%</span>') + '</div>' +
              '<div class="progres' + (k.sisa <= 3 ? ' warn' : '') + '"><i style="width:' + pct + '%"></i></div></button>';
        ctx.el.innerHTML =
          '<div class="kolom" style="gap:2px"><h2 class="h1">Halo, ' + esc(b.me.nama.split(' ')[0]) + ' 👋</h2><span class="redup">' + esc(b.me.sekolah) + '</span></div>' + kuota +
          '<div class="kartu teal kolom" style="gap:12px"><div class="baris" style="gap:12px"><span class="kotak-ikon">' + ik('kamera') + '</span><h3 class="h2" style="font-size:18px">Koreksi Sekarang</h3></div>' +
          (siap.length ? '<select class="masukan" id="pilUjian" aria-label="Pilih ujian">' + siap.map(function (u) { return '<option value="' + u.id + '">' + esc(u.nama) + ' · ' + esc(u.kelas) + '</option>'; }).join('') + '</select>' +
            '<button class="tbl utama penuh" data-aksi="mulai">Mulai</button>'
            : '<p class="redup" style="margin:0">Buat ujian dan kunci jawabannya dulu, lalu foto lembar jawaban siswa.</p><a class="tbl utama penuh" href="#/ujian/baru">' + ik('tambah') + 'Buat Ujian</a>') + '</div>' +
          '<div class="grid3"><div class="kartu statistik"><b>' + b.statistik.ujian + '</b><span>Ujian</span></div><div class="kartu statistik"><b>' + U.ribuan(b.statistik.lembar) + '</b><span>Lembar</span></div><div class="kartu statistik"><b>' + b.statistik.mapel + '</b><span>Mapel</span></div></div>' +
          '<div class="judul-bagian"><h3 class="h3">Ujian Terbaru</h3><a class="tautan kecil" href="#/ujian">Lihat Semua</a></div>' +
          (b.ujian.length ? '<div class="daftar">' + b.ujian.slice(0, 3).map(function (u) {
            return '<a class="daftar-item" href="#/hasil?ujian=' + u.id + '"><div class="utama"><span class="h3">' + esc(u.nama) + '</span><span class="redup">' + esc(u.mapel) + ' • Kelas ' + esc(u.kelas) + '</span>' +
              '<span><span class="pil teal">Terkoreksi ' + u.terkoreksi + (u.siswa ? '/' + u.siswa : '') + '</span></span></div>' + ik('kanan') + '</a>';
          }).join('') + '</div>' : kosong('ujian', 'Belum ada ujian', 'Mulai dengan membuat ujian pertama Anda.', '<a class="tbl utama" href="#/ujian/baru">' + ik('tambah') + 'Buat Ujian Pertama</a>'));
        ctx.aksi('mulai', function () { location.hash = '#/koreksi?ujian=' + U.$('#pilUjian', ctx.el).value; });
        ctx.aksi('donasi', function () { if (!k.penuh) Donasi.buka(); });
      });
    },
    setelah: function () { var b = Data.lihat('guru.boot', {}); if (b) Donasi.cekInfo(b); }
  });

  /* ================================================================ W-06 DAFTAR UJIAN */
  R.daftar('ujian', {
    judul: 'Daftar Ujian',
    muat: function () { return [['guru.boot', {}]]; },
    aksiAtas: function () { return '<a class="tbl hantu kecil" href="#/mapel">' + ik('daftar', 'kecil') + 'Mapel & Siswa</a>'; },
    render: function (ctx) {
      var st = HST.ujian = HST.ujian || { cari: '', mapel: '', kelas: '' };
      return boot().then(function (b) {
        if (ctx.basi()) return;
        var gambar = function () {
          var cari = st.cari.toLowerCase(), daftar = b.ujian.filter(function (u) {
            return (!st.mapel || u.mapel_id === st.mapel) && (!st.kelas || u.kelas === st.kelas) && (!cari || (u.nama + ' ' + u.mapel + ' ' + u.kelas).toLowerCase().indexOf(cari) >= 0);
          });
          var kelas = []; b.ujian.forEach(function (u) { if (kelas.indexOf(u.kelas) < 0) kelas.push(u.kelas); });
          U.$('#daftarUjian', ctx.el).innerHTML = daftar.length ? daftar.map(function (u) {
            return '<div class="kartu kolom" style="gap:10px" data-id="' + u.id + '"><div class="baris antara" style="align-items:flex-start"><div class="kolom" style="gap:3px;min-width:0"><span class="h3">' + esc(u.nama) + '</span>' +
              '<span class="redup">' + esc(u.mapel) + ' • Kelas ' + esc(u.kelas) + (u.tanggal ? ' • ' + U.tgl(u.tanggal) : '') + '</span></div><button class="tbl-ikon" data-aksi="menu" aria-label="Opsi">' + ik('titik') + '</button></div>' +
              '<div class="baris" style="flex-wrap:wrap"><span class="pil">' + u.jumlah_soal + ' soal • A–' + 'ABCDE'.charAt(u.jumlah_opsi - 1) + '</span><span class="pil teal">Terkoreksi ' + u.terkoreksi + ' siswa</span>' + (u.kunci_lengkap ? '' : '<span class="pil warn">Kunci belum lengkap</span>') +
              (u.format_id ? '<span class="pil">' + ik('gambar', 'kecil') + esc((b.format.filter(function (f) { return f.id === u.format_id; })[0] || {}).nama || 'Format sendiri') + '</span>' : '') + '</div>' +
              '<div class="baris" style="border-top:1px solid var(--garis);padding-top:10px"><a class="tbl utama kecil" href="#/koreksi?ujian=' + u.id + '">' + ik('kamera', 'kecil') + 'Koreksi</a><a class="tbl kedua kecil" href="#/hasil?ujian=' + u.id + '">Hasil</a></div></div>';
          }).join('') : (b.ujian.length ? kosong('cari', 'Tidak ada ujian yang cocok', 'Ubah kata kunci atau filter.') : kosong('ujian', 'Belum ada ujian', 'Buat ujian, tentukan jumlah soal dan kunci jawaban.', '<a class="tbl utama" href="#/ujian/baru">' + ik('tambah') + 'Buat Ujian</a>'));
          U.$('#chips', ctx.el).innerHTML = '<button class="chip' + (!st.mapel && !st.kelas ? ' aktif' : '') + '" data-f="semua">Semua</button>' +
            b.mapel.map(function (m) { return '<button class="chip' + (st.mapel === m.id ? ' aktif' : '') + '" data-f="m:' + m.id + '">' + esc(m.nama) + '</button>'; }).join('') +
            kelas.map(function (k) { return '<button class="chip' + (st.kelas === k ? ' aktif' : '') + '" data-f="k:' + esc(k) + '">Kelas ' + esc(k) + '</button>'; }).join('');
        };
        ctx.el.innerHTML = '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cari" placeholder="Cari ujian…" value="' + esc(st.cari) + '" aria-label="Cari ujian"></div>' +
          '<div class="chip-baris" id="chips"></div><div class="daftar" id="daftarUjian"></div>' +
          '<a class="fab" href="#/ujian/baru">' + ik('tambah') + 'Buat Ujian</a>';
        gambar();
        ctx.on('input', '#cari', U.debounce(function (e, t) { st.cari = U.$('#cari', ctx.el).value; gambar(); }, 150));
        ctx.on('click', '[data-f]', function (e, t) {
          var f = t.getAttribute('data-f');
          if (f === 'semua') { st.mapel = ''; st.kelas = ''; } else if (f[0] === 'm') st.mapel = st.mapel === f.slice(2) ? '' : f.slice(2); else st.kelas = st.kelas === f.slice(2) ? '' : f.slice(2);
          gambar();
        });
        ctx.aksi('menu', function (t) {
          var id = t.closest('[data-id]').getAttribute('data-id'), u = b.ujian.filter(function (x) { return x.id === id; })[0];
          Lapis.menu(t, (u.format_id ? [] : [
            { ikon: 'unduh', label: 'Unduh Lembar Jawaban', fn: function () { tanganiPdf(API.panggil('ujian.lembar', { id: id }, { diam: true }), 'Lembar jawaban ' + u.nama); } }]).concat([
            { ikon: 'ubah', label: 'Ubah ujian & kunci', fn: function () { location.hash = '#/ujian/ubah/' + id; } },
            { ikon: 'hapus', label: 'Hapus', bahaya: true, fn: function () {
              Lapis.konfirmasi({ judul: 'Hapus ujian ini?', pesan: u.nama + (u.terkoreksi ? ' beserta ' + u.terkoreksi + ' hasil koreksinya' : '') + ' akan dihapus permanen.', ya: 'Hapus', bahaya: true, ikon: 'hapus' })
                .then(function (ya) { if (ya) T('ujian.hapus', { id: id }, { sesudah: [['guru.boot', {}]] }).then(function () { Toast.tampil('Ujian dihapus', 'ok'); R.muatUlang(); }, Toast.galat); });
            } }
          ]));
        });
      });
    }
  });

  /* ================================================================ W-07 BUAT / UBAH UJIAN */
  function formUjian(ctx, b, u) {
    var st = { id: u ? u.id : '', nama: u ? u.nama : '', mapel_id: u ? u.mapel_id : (b.mapel[0] ? b.mapel[0].id : ''), kelas: u ? u.kelas : '', tanggal: u ? u.tanggal : U.hariIni(),
               n: u ? u.jumlah_soal : 40, opsi: u ? u.jumlah_opsi : 5, kunci: u ? u.kunci.split('') : [], mode: 'ketuk', mapelBaru: '',
               format_id: u ? (u.format_id || '') : '' };
    var gambarFormat = function () {
      var w = U.$('#formatWadah', ctx.el), sendiri = st.format_id !== '' || st.pakaiSendiri, fl = b.format;
      w.innerHTML = '<div class="segmen putih" id="segFormat"><button type="button" data-fmt="std" class="' + (sendiri ? '' : 'aktif') + '">Lembar standar</button><button type="button" data-fmt="own" class="' + (sendiri ? 'aktif' : '') + '">Lembar sendiri</button></div>' +
        (sendiri
          ? (fl.length ? '<select class="masukan" id="pilFormat" aria-label="Format lembar jawaban"><option value="">— Pilih format —</option>' + fl.map(function (f) { return '<option value="' + f.id + '"' + (f.id === st.format_id ? ' selected' : '') + '>' + esc(f.nama) + '</option>'; }).join('') + '</select>' : '') +
            '<div class="baris antara"><span class="bantuan">' + (fl.length ? 'AI membandingkan foto siswa dengan contoh lembar kosong ini.' : 'Unggah foto lembar jawaban kosong milik sekolah Anda agar AI mengenali tata letaknya.') + '</span>' +
            '<button type="button" class="tbl kedua kecil" data-aksi="unggahFormat" style="flex:none">' + ik('unggah', 'kecil') + 'Unggah</button></div><div id="pvFmt"></div>'
          : '<div class="bantuan">Cetak lembar jawaban KoreksiPG (tombol Unduh Lembar Jawaban) — paling akurat dibaca AI.</div>');
      var pv = U.$('#pvFmt', ctx.el);
      if (pv && st.format_id) { pv.innerHTML = '<div class="foto" style="min-height:90px;max-height:220px"><span class="putar"></span></div>'; fotoFormat(st.format_id).then(function (g) { if (U.$('#pvFmt', ctx.el)) U.$('#pvFmt', ctx.el).innerHTML = '<div class="foto" style="max-height:220px"><img src="' + g + '" alt="Format" style="object-fit:contain;max-height:220px"></div>'; }, function () { }); }
      var unduh = U.$('[data-aksi="lembar"]', ctx.el); if (unduh) unduh.hidden = sendiri;
    };
    var kunciAwal = u ? u.kunci + '|' + u.jumlah_soal : '';
    var huruf = function () { return 'ABCDE'.slice(0, st.opsi).split(''); };
    var jumlahTerisi = function () { var n = 0; for (var i = 0; i < st.n; i++) if (st.kunci[i] && huruf().indexOf(st.kunci[i]) >= 0) n++; return n; };
    var gambarKunci = function () {
      var w = U.$('#kunciWadah', ctx.el);
      if (st.mode === 'ketuk') {
        var h = ''; for (var i = 0; i < st.n; i++) h += '<div class="kunci-baris"><span class="no">No. ' + (i + 1) + '</span><div class="opsi-grup" data-no="' + i + '">' +
          huruf().map(function (x) { return '<button type="button" class="opsi' + (st.kunci[i] === x ? ' pilih' : '') + '" data-o="' + x + '">' + x + '</button>'; }).join('') + '</div></div>';
        w.innerHTML = '<div class="kunci-daftar">' + h + '</div>';
      } else {
        w.innerHTML = '<textarea class="masukan mono" id="tempel" placeholder="Contoh: ABCDA BCDAE … atau 1.A 2.C 3.B" spellcheck="false" autocapitalize="characters">' + esc(st.kunci.slice(0, st.n).join('')) + '</textarea>' +
          '<div class="bantuan">Huruf selain ' + huruf().join('/') + ' diabaikan; angka dan spasi boleh.</div>';
      }
      hitung();
    };
    var hitung = function () {
      var t = jumlahTerisi(), el = U.$('#hitungKunci', ctx.el);
      el.innerHTML = (t === st.n ? '<span class="pil ok">' + ik('centang', 'kecil') + t + '/' + st.n + ' terisi</span>' : '<span class="pil warn">' + ik('info', 'kecil') + t + '/' + st.n + ' terisi — jumlah kunci harus ' + st.n + '</span>');
    };
    ctx.el.innerHTML =
      '<section class="kolom" style="gap:12px"><h3 class="h3" style="border-bottom:1px solid var(--garis);padding-bottom:6px">Informasi</h3>' +
      '<div class="isian"><label for="nm">Nama Ujian</label><input class="masukan" id="nm" maxlength="100" placeholder="Contoh: UTS Matematika Ganjil" value="' + esc(st.nama) + '"></div>' +
      '<div class="grid2"><div class="isian"><label for="mp">Mapel</label><select class="masukan" id="mp">' + b.mapel.map(function (m) { return '<option value="' + m.id + '"' + (m.id === st.mapel_id ? ' selected' : '') + '>' + esc(m.nama) + '</option>'; }).join('') + '<option value="__baru">+ Mapel baru…</option></select></div>' +
      '<div class="isian"><label for="kl">Kelas</label><input class="masukan" id="kl" list="dlKelas" maxlength="20" placeholder="Mis. 7A" value="' + esc(st.kelas) + '"><datalist id="dlKelas">' + b.kelas.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="isian" id="mpBaruWadah"' + (b.mapel.length ? ' hidden' : '') + '><label for="mpBaru">Nama mapel baru</label><input class="masukan" id="mpBaru" maxlength="60" placeholder="Mis. Matematika"></div>' +
      '<div class="isian"><label for="tg">Tanggal Ujian</label><input class="masukan" type="date" id="tg" value="' + esc(st.tanggal) + '"></div></section>' +
      '<section class="kolom" style="gap:12px"><h3 class="h3" style="border-bottom:1px solid var(--garis);padding-bottom:6px">Soal</h3><div class="kartu kolom" style="gap:12px">' +
      '<div class="baris antara"><span class="tebal">Jumlah Soal</span><div class="stepper"><button type="button" data-aksi="kurang" aria-label="Kurangi">' + ik('kurang') + '</button><input id="jml" inputmode="numeric" value="' + st.n + '" aria-label="Jumlah soal"><button type="button" data-aksi="tambah" aria-label="Tambah">' + ik('tambah') + '</button></div></div>' +
      '<div class="baris antara"><span class="tebal">Jumlah Opsi</span><div class="segmen" style="width:140px" id="segOpsi"><button type="button" data-opsi="4" class="' + (st.opsi === 4 ? 'aktif' : '') + '">A–D</button><button type="button" data-opsi="5" class="' + (st.opsi === 5 ? 'aktif' : '') + '">A–E</button></div></div></div></section>' +
      '<section class="kolom" style="gap:12px"><h3 class="h3" style="border-bottom:1px solid var(--garis);padding-bottom:6px">Format Lembar Jawaban</h3><div class="kolom" style="gap:10px" id="formatWadah"></div></section>' +
      '<section class="kolom" style="gap:12px"><h3 class="h3" style="border-bottom:1px solid var(--garis);padding-bottom:6px">Kunci Jawaban</h3>' +
      '<div class="segmen" id="segMode"><button type="button" data-mode="ketuk" class="aktif">Ketuk</button><button type="button" data-mode="tempel">Tempel Teks</button></div>' +
      '<div id="kunciWadah"></div><div id="hitungKunci"></div></section>' +
      '<div class="lengket-bawah"><button class="tbl kedua" data-aksi="lembar">' + ik('unduh', 'kecil') + '<span style="font-size:13.5px">Unduh Lembar Jawaban</span></button><button class="tbl utama" data-aksi="simpan">Simpan</button></div>';
    gambarKunci(); gambarFormat();
    ctx.on('click', '[data-fmt]', function (e, t) { st.pakaiSendiri = t.getAttribute('data-fmt') === 'own'; if (!st.pakaiSendiri) st.format_id = ''; else if (!st.format_id && b.format.length === 1) st.format_id = b.format[0].id; gambarFormat(); });
    ctx.on('change', '#pilFormat', function (e, t) { st.format_id = t.value; gambarFormat(); });
    ctx.aksi('unggahFormat', function () { unggahFormat(null, function (id) { boot().then(function (b2) { b = b2; st.format_id = id; st.pakaiSendiri = true; gambarFormat(); }); }); });
    var aturN = function (n) { n = Math.max(1, Math.min(100, n || 1)); U.$('#jml', ctx.el).value = n; if (n === st.n) return; st.n = n; gambarKunci(); };
    ctx.aksi('kurang', function () { aturN(st.n - 1); });
    ctx.aksi('tambah', function () { aturN(st.n + 1); });
    ctx.on('change', '#jml', function (e, t) { aturN(parseInt(t.value, 10)); });
    ctx.on('change', '#mp', function (e, t) { U.$('#mpBaruWadah', ctx.el).hidden = t.value !== '__baru'; if (t.value === '__baru') U.$('#mpBaru', ctx.el).focus(); });
    ctx.on('click', '[data-opsi]', function (e, t) { st.opsi = +t.getAttribute('data-opsi'); U.$$('#segOpsi button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); gambarKunci(); });
    ctx.on('click', '[data-mode]', function (e, t) { st.mode = t.getAttribute('data-mode'); U.$$('#segMode button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); gambarKunci(); });
    ctx.on('click', '[data-o]', function (e, t) {
      var no = +t.parentNode.getAttribute('data-no'); st.kunci[no] = t.getAttribute('data-o');
      U.$$('button', t.parentNode).forEach(function (x) { x.classList.toggle('pilih', x === t); }); hitung();
    });
    ctx.on('input', '#tempel', function (e, t) { st.kunci = t.value.toUpperCase().replace(/\d+\s*[.)]?/g, ' ').replace(/[^A-E]/g, '').split(''); hitung(); });
    var data = function () {
      var mp = U.$('#mp', ctx.el).value;
      return { id: st.id, nama: U.$('#nm', ctx.el).value.trim(), kelas: U.$('#kl', ctx.el).value.trim(), tanggal: U.$('#tg', ctx.el).value, jumlah_soal: st.n, jumlah_opsi: st.opsi,
               kunci: st.kunci.slice(0, st.n).join(''), mapel_id: mp === '__baru' || !mp ? '' : mp, mapel_baru: mp === '__baru' || !mp ? U.$('#mpBaru', ctx.el).value.trim() : '',
               format_id: st.format_id };
    };
    var simpan = function (lalu) {
      var d = data();
      if (d.nama.length < 3) { Toast.tampil('Nama ujian minimal 3 huruf.', 'err'); U.$('#nm', ctx.el).focus(); return Promise.reject(); }
      if (!d.kelas) { Toast.tampil('Isi kelas.', 'err'); U.$('#kl', ctx.el).focus(); return Promise.reject(); }
      if (!d.mapel_id && !d.mapel_baru) { Toast.tampil('Pilih atau isi mata pelajaran.', 'err'); return Promise.reject(); }
      if (jumlahTerisi() !== st.n) { Toast.tampil('Kunci jawaban belum lengkap (' + jumlahTerisi() + '/' + st.n + ').', 'err'); return Promise.reject(); }
      if (st.pakaiSendiri && !st.format_id) { Toast.tampil('Pilih atau unggah format lembar sendiri, atau pilih Lembar standar.', 'err'); return Promise.reject(); }
      var berubah = u && kunciAwal !== d.kunci + '|' + d.jumlah_soal;
      var tanya = berubah && u.terkoreksi ? Lapis.konfirmasi({ judul: 'Kunci berubah', pesan: 'Hitung ulang nilai ' + u.terkoreksi + ' hasil yang sudah ada dengan kunci baru?', batal: 'Nanti', ya: 'Hitung Ulang', ikon: 'segarkan' }) : Promise.resolve(false);
      return tanya.then(function (ulang) {
        d.hitungUlang = ulang;
        return T('ujian.simpan', d, { sesudah: [['guru.boot', {}]] }).then(function (r) {
          Toast.tampil(r.dihitungUlang ? 'Tersimpan · ' + r.dihitungUlang + ' nilai dihitung ulang' : 'Ujian tersimpan', 'ok');
          st.id = r.id; u = u || { id: r.id }; kunciAwal = d.kunci + '|' + d.jumlah_soal; return r;
        }, function (e) { Toast.galat(e); throw e; });
      });
    };
    ctx.aksi('simpan', function (t) { t.disabled = true; simpan().then(function () { location.hash = '#/ujian'; }, function () { t.disabled = false; }); });
    ctx.aksi('lembar', function () {
      (st.id ? Promise.resolve({ id: st.id }) : simpan()).then(function (r) {
        tanganiPdf(API.panggil('ujian.lembar', { id: r.id || st.id }, { diam: true }), 'Lembar jawaban');
      }, function () { });
    });
  }
  R.daftar('ujian/baru', { judul: 'Buat Ujian', nav: false, kembali: '#/ujian', render: function (ctx) { return boot().then(function (b) { if (!ctx.basi()) formUjian(ctx, b, null); }); } });
  R.daftar('ujian/ubah', {
    judul: 'Ubah Ujian', nav: false, kembali: '#/ujian', jangkarDiam: true,
    muat: function (q, arg) { return [['ujian.detail', { id: (arg || [])[0] }]]; },
    render: function (ctx) {
      return Promise.all([boot(), Q('ujian.detail', { id: ctx.arg[0] })]).then(function (h) {
        if (ctx.basi()) return;
        var u = h[1].ujian, ring = h[0].ujian.filter(function (x) { return x.id === u.id; })[0]; u.terkoreksi = ring ? ring.terkoreksi : 0;
        formUjian(ctx, h[0], u);
      });
    }
  });

  /* ================================================================ MAPEL & SISWA */
  R.daftar('mapel', {
    judul: 'Mapel & Siswa', kembali: '#/ujian', nav: 'ujian',
    muat: function () { return [['guru.boot', {}], ['siswa.list', {}]]; },
    render: function (ctx) {
      var st = HST.mapel = HST.mapel || { tab: 'mapel', cari: '', kelas: '' };
      return Promise.all([boot(), Q('siswa.list')]).then(function (h) {
        if (ctx.basi()) return;
        var b = h[0], siswa = h[1];
        var kelasL = []; siswa.forEach(function (s) { if (kelasL.indexOf(s.kelas) < 0) kelasL.push(s.kelas); });
        var isi = function () {
          if (st.tab === 'format') {
            var pakai = {}; b.ujian.forEach(function (u) { if (u.format_id) pakai[u.format_id] = (pakai[u.format_id] || 0) + 1; });
            setTimeout(function () { U.$$('[data-thumb]', ctx.el).forEach(function (el) { fotoFormat(el.getAttribute('data-thumb')).then(function (g) { el.innerHTML = '<img src="' + g + '" alt="" style="width:100%;height:100%;object-fit:cover">'; }, function () { }); }); }, 0);
            return '<p class="redup kecil" style="margin:0">Pakai lembar jawaban milik sekolah? Unggah foto lembar <b>kosong</b>-nya sekali, lalu pilih format ini saat membuat ujian. AI akan memakainya sebagai contoh tata letak.</p>' +
              '<div class="daftar">' + (b.format.length ? b.format.map(function (f) {
                return '<div class="daftar-item" data-id="' + f.id + '"><div data-thumb="' + f.id + '" style="width:52px;height:68px;border-radius:8px;background:var(--abu);overflow:hidden;display:grid;place-items:center;flex:none;color:var(--teks3)">' + ik('gambar') + '</div>' +
                  '<div class="utama"><span class="h3">' + esc(f.nama) + '</span><span class="redup kecil">' + (pakai[f.id] || 0) + ' ujian' + (f.catatan ? ' • ' + esc(f.catatan.slice(0, 60)) : '') + '</span></div><button class="tbl-ikon" data-aksi="menuFormat" aria-label="Opsi">' + ik('titik') + '</button></div>';
              }).join('') : kosong('gambar', 'Belum ada format sendiri', 'Lembar standar KoreksiPG tetap bisa dipakai tanpa unggah apa pun.')) + '</div>' +
              '<div class="lengket-bawah"><button class="tbl utama" data-aksi="tambahFormat">' + ik('unggah') + 'Unggah Format</button></div>';
          }
          if (st.tab === 'mapel') {
            var per = {}; b.ujian.forEach(function (u) { per[u.mapel_id] = (per[u.mapel_id] || 0) + 1; });
            return '<div class="daftar">' + (b.mapel.length ? b.mapel.map(function (m) {
              return '<div class="daftar-item" data-id="' + m.id + '"><span class="kotak-ikon" style="width:40px;height:40px">' + ik('buku') + '</span><div class="utama"><span class="h3">' + esc(m.nama) + '</span><span class="redup kecil">' + (per[m.id] || 0) + ' ujian</span></div>' +
                '<button class="tbl-ikon" data-aksi="ubahMapel" aria-label="Ubah">' + ik('ubah') + '</button><button class="tbl-ikon" data-aksi="hapusMapel" aria-label="Hapus" style="color:var(--err)">' + ik('hapus') + '</button></div>';
            }).join('') : kosong('buku', 'Belum ada mata pelajaran', 'Satu guru bisa punya beberapa mapel.')) + '</div>' +
              '<div class="lengket-bawah"><button class="tbl utama" data-aksi="tambahMapel">' + ik('tambah') + 'Tambah Mapel</button></div>';
          }
          var cari = st.cari.toLowerCase(), daftar = siswa.filter(function (s) { return (!st.kelas || s.kelas === st.kelas) && (!cari || (s.nama + ' ' + s.nis).toLowerCase().indexOf(cari) >= 0); });
          return '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cariSiswa" placeholder="Cari nama / NIS" value="' + esc(st.cari) + '"></div>' +
            '<div class="chip-baris"><button class="chip' + (!st.kelas ? ' aktif' : '') + '" data-k="">Semua</button>' + kelasL.map(function (k) { return '<button class="chip' + (st.kelas === k ? ' aktif' : '') + '" data-k="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
            '<div class="redup kecil">' + daftar.length + ' siswa' + (siswa.length ? '' : ' · daftar siswa opsional — nama bisa dibaca otomatis dari lembar jawaban') + '</div>' +
            '<div class="daftar" id="daftarSiswa">' + (daftar.length ? daftar.slice(0, 300).map(function (s) {
              return '<div class="daftar-item" data-id="' + s.id + '"><div class="utama"><span class="h3">' + esc(s.nama) + '</span><span class="redup kecil">' + esc(s.nis || 'Tanpa NIS') + ' • ' + esc(s.kelas) + '</span></div><button class="tbl-ikon" data-aksi="menuSiswa" aria-label="Opsi">' + ik('titik') + '</button></div>';
            }).join('') : kosong('guru', 'Belum ada siswa', 'Tempel daftar dari Excel agar nama siswa cocok otomatis saat koreksi.')) + '</div>' +
            '<div class="lengket-bawah"><button class="tbl kedua" data-aksi="tempelSiswa">' + ik('salin', 'kecil') + 'Tempel dari Excel</button><button class="tbl utama" data-aksi="tambahSiswa">' + ik('tambah', 'kecil') + 'Tambah Siswa</button></div>';
        };
        ctx.el.innerHTML = '<div class="segmen putih"><button data-tab="mapel" class="' + (st.tab === 'mapel' ? 'aktif' : '') + '">Mapel</button><button data-tab="siswa" class="' + (st.tab === 'siswa' ? 'aktif' : '') + '">Siswa</button><button data-tab="format" class="' + (st.tab === 'format' ? 'aktif' : '') + '">Format LJ</button></div><div class="kolom" style="gap:12px" id="tabIsi">' + isi() + '</div>';
        var ulang = function () { U.$('#tabIsi', ctx.el).innerHTML = isi(); };
        ctx.on('click', '[data-tab]', function (e, t) { st.tab = t.getAttribute('data-tab'); U.$$('[data-tab]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); ulang(); });
        ctx.on('click', '[data-k]', function (e, t) { st.kelas = t.getAttribute('data-k'); ulang(); });
        ctx.on('input', '#cariSiswa', U.debounce(function () { var i = U.$('#cariSiswa', ctx.el); st.cari = i.value; var pos = i.selectionStart; ulang(); var j = U.$('#cariSiswa', ctx.el); j.focus(); j.setSelectionRange(pos, pos); }, 200));
        var formMapel = function (m) {
          var l = Lapis.buka('<div class="h3">' + (m ? 'Ubah' : 'Tambah') + ' Mata Pelajaran</div><input class="masukan" id="inMp" maxlength="60" placeholder="Mis. Matematika" value="' + esc(m ? m.nama : '') + '" autofocus><button class="tbl utama penuh" data-s>Simpan</button>');
          U.$('[data-s]', l.el).onclick = function () {
            var v = U.$('#inMp', l.el).value.trim(); if (!v) return;
            T('mapel.simpan', { id: m ? m.id : '', nama: v }, { sesudah: [['guru.boot', {}]] }).then(function () { l.tutup(); Toast.tampil('Mapel tersimpan', 'ok'); R.muatUlang(); }, Toast.galat);
          };
        };
        ctx.aksi('tambahMapel', function () { formMapel(null); });
        ctx.aksi('tambahFormat', function () { unggahFormat(null, function () { R.muatUlang(); }); });
        ctx.aksi('menuFormat', function (t) {
          var id = t.closest('[data-id]').getAttribute('data-id'), f = b.format.filter(function (x) { return x.id === id; })[0];
          Lapis.menu(t, [{ ikon: 'perbesar', label: 'Lihat gambar', fn: function () { fotoFormat(id).then(Lapis.zoom, Toast.galat); } },
            { ikon: 'ubah', label: 'Ubah / ganti foto', fn: function () { unggahFormat(f, function () { R.muatUlang(); }); } },
            { ikon: 'hapus', label: 'Hapus', bahaya: true, fn: function () {
              Lapis.konfirmasi({ judul: 'Hapus format ' + f.nama + '?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (ya) T('format.hapus', { id: id }, { sesudah: [['guru.boot', {}]] }).then(function () { Toast.tampil('Format dihapus', 'ok'); R.muatUlang(); }, Toast.galat); });
            } }]);
        });
        ctx.aksi('ubahMapel', function (t) { var id = t.closest('[data-id]').getAttribute('data-id'); formMapel(b.mapel.filter(function (m) { return m.id === id; })[0]); });
        ctx.aksi('hapusMapel', function (t) {
          var id = t.closest('[data-id]').getAttribute('data-id');
          Lapis.konfirmasi({ judul: 'Hapus mapel?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (ya) T('mapel.hapus', { id: id }, { sesudah: [['guru.boot', {}]] }).then(function () { R.muatUlang(); }, Toast.galat); });
        });
        var formSiswa = function (s) {
          var l = Lapis.buka('<div class="h3">' + (s ? 'Ubah' : 'Tambah') + ' Siswa</div><div class="isian"><label>Nama</label><input class="masukan" id="sNm" maxlength="80" value="' + esc(s ? s.nama : '') + '" autofocus></div>' +
            '<div class="grid2"><div class="isian"><label>NIS</label><input class="masukan" id="sNis" inputmode="numeric" maxlength="30" value="' + esc(s ? s.nis : '') + '"></div><div class="isian"><label>Kelas</label><input class="masukan" id="sKl" maxlength="20" list="dlK2" value="' + esc(s ? s.kelas : st.kelas) + '"><datalist id="dlK2">' + kelasL.concat(b.kelas).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div></div>' +
            '<button class="tbl utama penuh" data-s>Simpan</button>');
          U.$('[data-s]', l.el).onclick = function () {
            T('siswa.simpan', { id: s ? s.id : '', nama: U.$('#sNm', l.el).value, nis: U.$('#sNis', l.el).value, kelas: U.$('#sKl', l.el).value }, { sesudah: [['siswa.list', {}], ['guru.boot', {}]] })
              .then(function () { l.tutup(); Toast.tampil('Siswa tersimpan', 'ok'); R.muatUlang(); }, Toast.galat);
          };
        };
        ctx.aksi('tambahSiswa', function () { formSiswa(null); });
        ctx.aksi('menuSiswa', function (t) {
          var id = t.closest('[data-id]').getAttribute('data-id'), s = siswa.filter(function (x) { return x.id === id; })[0];
          Lapis.menu(t, [{ ikon: 'ubah', label: 'Ubah', fn: function () { formSiswa(s); } },
            { ikon: 'hapus', label: 'Hapus', bahaya: true, fn: function () { T('siswa.hapus', { id: id }, { sesudah: [['siswa.list', {}]] }).then(function () { Toast.tampil('Siswa dihapus', 'ok'); R.muatUlang(); }, Toast.galat); } }]);
        });
        ctx.aksi('tempelSiswa', function () {
          var l = Lapis.buka('<div class="h3">Tempel Daftar Siswa</div><p class="redup" style="margin:0">Di Excel/Google Sheets, blok kolom <b>NIS, Nama, Kelas</b> (berurutan), salin, lalu tempel di sini. Kolom kelas boleh kosong bila diisi di bawah.</p>' +
            '<textarea class="masukan" id="tTempel" placeholder="2301	Ahmad Fauzi	7A&#10;2302	Budi Santoso	7A" style="min-height:140px"></textarea>' +
            '<div class="isian"><label>Kelas (bila kolom kelas kosong)</label><input class="masukan" id="tKelas" maxlength="20" value="' + esc(st.kelas) + '"></div><div id="pratinjau" class="redup kecil"></div><button class="tbl utama penuh" data-s disabled>Impor</button>');
          var baris = [];
          var urai = function () {
            var kls = U.$('#tKelas', l.el).value.trim();
            baris = U.$('#tTempel', l.el).value.split(/\r?\n/).map(function (r) {
              var c = r.split(/\t|;|,(?=\s*\S)/).map(function (x) { return x.trim(); }).filter(function (x, i, a) { return x || i < a.length - 1; });
              if (!c.length || !c.join('')) return null;
              if (c.length === 1) return { nis: '', nama: c[0], kelas: kls };
              if (/^\d+$/.test(c[0])) return { nis: c[0], nama: c[1], kelas: c[2] || kls };
              return { nis: c[1] && /^\d+$/.test(c[1]) ? c[1] : '', nama: c[0], kelas: c[2] || (c[1] && !/^\d+$/.test(c[1]) ? c[1] : kls) };
            }).filter(function (x) { return x && x.nama && !/^nama$/i.test(x.nama); });
            var tanpaKelas = baris.filter(function (x) { return !x.kelas; }).length;
            U.$('#pratinjau', l.el).innerHTML = baris.length ? '<b style="color:var(--ok-teks)">' + baris.length + ' siswa terbaca</b>' + (tanpaKelas ? ' · <span style="color:var(--err)">' + tanpaKelas + ' tanpa kelas</span>' : '') + ' — contoh: ' + esc(baris[0].nama) + ' (' + esc(baris[0].nis || '-') + ', ' + esc(baris[0].kelas || '?') + ')' : '';
            U.$('[data-s]', l.el).disabled = !baris.length || tanpaKelas > 0;
          };
          l.el.addEventListener('input', urai);
          U.$('[data-s]', l.el).onclick = function () {
            T('siswa.impor', { rows: baris }, { sesudah: [['siswa.list', {}], ['guru.boot', {}]] }).then(function (r) { l.tutup(); Toast.tampil(r.ditambah + ' siswa ditambahkan' + (r.dilewati ? ', ' + r.dilewati + ' dilewati (sudah ada)' : ''), 'ok'); st.tab = 'siswa'; R.muatUlang(); }, Toast.galat);
          };
        });
      });
    }
  });

  /* ================================================================ W-08 KOREKSI: kamera & antrean */
  R.daftar('koreksi', {
    judul: function (r) { var b = Data.lihat('guru.boot', {}), u = b && r.q.ujian && b.ujian.filter(function (x) { return x.id === r.q.ujian; })[0]; return u ? u.nama + ' • ' + u.kelas : 'Pilih Ujian'; },
    nav: function (r) { return r.q.ujian ? false : 'koreksi'; },
    kembali: function (r) { return r.q.ujian ? '#/koreksi' : '#/beranda'; },
    aksiAtas: function (r) { return r.q.ujian ? '<a class="tbl hantu kecil" href="#/koreksi">Ganti</a>' : Shell.pilKuota(); },
    jangkarDiam: true,
    render: function (ctx) {
      return boot().then(function (b) {
        if (ctx.basi()) return;
        var u = ctx.q.ujian && b.ujian.filter(function (x) { return x.id === ctx.q.ujian; })[0];
        if (!u) {
          var siap = b.ujian.filter(function (x) { return x.kunci_lengkap; });
          ctx.el.innerHTML = '<p class="redup" style="margin:0">Pilih ujian yang akan dikoreksi.</p>' + (siap.length ? '<div class="daftar">' + siap.map(function (x) {
            return '<a class="daftar-item" href="#/koreksi?ujian=' + x.id + '"><span class="kotak-ikon" style="width:40px;height:40px">' + ik('kamera') + '</span><div class="utama"><span class="h3">' + esc(x.nama) + '</span><span class="redup kecil">' + esc(x.mapel) + ' • Kelas ' + esc(x.kelas) + ' • ' + x.jumlah_soal + ' soal</span></div>' + ik('kanan') + '</a>';
          }).join('') + '</div>' : kosong('ujian', 'Belum ada ujian siap koreksi', 'Buat ujian dan isi kunci jawaban lengkap dulu.', '<a class="tbl utama" href="#/ujian/baru">' + ik('tambah') + 'Buat Ujian</a>'));
          return;
        }
        if (!u.kunci_lengkap) { ctx.el.innerHTML = kosong('kunci', 'Kunci jawaban belum lengkap', 'Lengkapi kunci jawaban sebelum mengoreksi.', '<a class="tbl utama" href="#/ujian/ubah/' + u.id + '">Lengkapi Kunci</a>'); return; }
        Koreksi.mulai(u);
        Data.prefetch([['ujian.detail', { id: u.id }], ['siswa.list', {}]], true);   // halaman Periksa langsung tampil
        var k = b.kuota;
        var fmt = u.format_id ? (b.format.filter(function (f) { return f.id === u.format_id; })[0] || {}) : null;
        ctx.el.innerHTML = '<div class="redup kecil baris antara"><span>' + esc(u.mapel) + ' • ' + u.jumlah_soal + ' soal' + (fmt ? ' • ' + ik('gambar', 'kecil') + ' ' + esc(fmt.nama || 'Format sendiri') : '') + '</span>' + (k.penuh ? '' : '<span class="pil ' + (k.habis ? 'err' : k.sisa <= 3 ? 'warn' : '') + '">Sisa gratis ' + k.sisa + '</span>') + '</div>' +
          '<div class="jendela-kamera" id="jendela"><video id="video" autoplay playsinline muted></video><span class="sudut a"></span><span class="sudut b"></span><span class="sudut c"></span><span class="sudut d"></span>' +
          '<div class="pil-kaca" id="petunjuk">Menyalakan kamera…</div><div class="kilat" id="kilat"></div></div>' +
          '<div class="kontrol-kamera"><label class="kecil-bulat"><span class="b">' + ik('galeri') + '</span>Galeri<input type="file" accept="image/*" multiple hidden id="inGaleri"></label>' +
          '<button class="rana" data-aksi="jepret" aria-label="Ambil foto"><i></i></button>' +
          '<button class="kecil-bulat" data-aksi="senter" id="tbSenter"><span class="b" id="ikSenter">' + ik('kilatmati') + '</span>Flash</button></div>' +
          '<label class="tbl kedua penuh" id="tbAmbil" hidden>' + ik('kamera') + 'Ambil Foto dengan Kamera HP<input type="file" accept="image/*" capture="environment" hidden id="inAmbil"></label>' +
          '<div class="kartu rapat kolom" style="gap:8px"><div class="baris antara"><span class="h3" id="judulAntre">Antrean</span><span class="redup kecil">Ketuk untuk detail</span></div><div class="antre" id="antre"></div></div>' +
          '<p class="redup kecil" style="margin:0">' + ik('info', 'kecil') + (fmt ? ' Format "' + esc(fmt.nama || '') + '": lembar memenuhi layar (lembar mendatar → putar HP), tegak lurus, tanpa pantulan lampu.' : ' Pakai lembar jawaban standar, foto tegak lurus, cahaya cukup, dan 4 tanda sudut terlihat.') + '</p>' +
          '<div class="lengket-bawah"><span class="info" id="infoAntre">0 siap</span><button class="tbl utama" data-aksi="periksa" id="tbPeriksa" disabled>Periksa Hasil</button></div>';
        var gambarAntre = function () {
          var w = U.$('#antre', ctx.el); if (!w) return;
          var it = Koreksi.item;
          w.innerHTML = it.length ? it.map(function (x) {
            var p = { kompres: '<span class="pil">Kompres…</span>', antre: '<span class="pil">Menunggu</span>', kirim: '<span class="pil teal"><span class="putar"></span> Dibaca AI…</span>', siap: '<span class="pil ok">Siap</span>',
                      gagal: '<span class="pil err">Gagal ↻</span>', tahan: '<span class="pil warn">Ditahan</span>', disimpan: '<span class="pil teal">' + ik('centang', 'kecil') + 'Tersimpan</span>', lewat: '<span class="pil">Dilewati</span>' }[x.status];
            return '<div class="antre-item" data-id="' + x.id + '">' + (x.foto ? '<img src="' + x.foto + '" alt="">' : '') + p + '</div>';
          }).join('') : '<div class="redup kecil" style="grid-column:1/-1;padding:16px 4px">Belum ada foto. Arahkan kamera ke lembar jawaban lalu tekan tombol bulat.</div>';
          var siap = Koreksi.siap().length + Koreksi.item.filter(function (x) { return x.status === 'lewat'; }).length, sibuk = Koreksi.sibuk();
          U.$('#infoAntre', ctx.el).textContent = siap + ' dari ' + it.filter(function (x) { return x.status !== 'disimpan'; }).length + ' siap' + (sibuk ? ' · ' + sibuk + ' diproses' : '');
          U.$('#judulAntre', ctx.el).textContent = 'Antrean (' + it.length + ')';
          U.$('#tbPeriksa', ctx.el).disabled = !siap;
        };
        Koreksi.pendengar = gambarAntre;
        ctx.saatKeluar(function () { Kamera.matikan(); Koreksi.pendengar = null; });
        ctx.nanti(function () {
          gambarAntre();
          var video = U.$('#video', ctx.el), pet = U.$('#petunjuk', ctx.el);
          Kamera.nyalakan(video).then(function (senter) {
            pet.textContent = 'Pas-kan 4 tanda sudut'; U.$('#tbSenter', ctx.el).hidden = !senter;
          }, function (e) {
            pet.textContent = e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Pakai tombol di bawah.' : 'Kamera langsung tidak tersedia. Pakai tombol di bawah.';
            U.$('#tbAmbil', ctx.el).hidden = false; U.$('#tbSenter', ctx.el).hidden = true; U.$('.rana', ctx.el).style.opacity = '.4';
          });
        });
        ctx.aksi('jepret', function () {
          var video = U.$('#video', ctx.el);
          if (!Kamera.stream) { U.$('#inAmbil', ctx.el).click(); return; }
          Kamera.jepret(video).then(function (d) {
            var f = U.$('#kilat', ctx.el); f.classList.remove('jalan'); void f.offsetWidth; f.classList.add('jalan');
            if (navigator.vibrate) navigator.vibrate(30);
            Koreksi.tambah(d);
          }, Toast.galat);
        });
        ctx.aksi('senter', function () { Kamera.alihSenter().then(function (on) { U.$('#ikSenter', ctx.el).innerHTML = ik(on ? 'kilat' : 'kilatmati'); }); });
        ctx.on('change', '#inGaleri, #inAmbil', function (e, t) { Koreksi.tambahBerkas(t.files); t.value = ''; });
        ctx.aksi('periksa', function () { Koreksi.idx = 0; location.hash = '#/periksa'; });
        ctx.on('click', '.antre-item', function (e, t) {
          var it = Koreksi.item.filter(function (x) { return x.id === +t.getAttribute('data-id'); })[0]; if (!it) return;
          if (it.status === 'siap' || it.status === 'lewat') { it.status = 'siap'; Koreksi.idx = Koreksi.siap().indexOf(it); location.hash = '#/periksa'; return; }
          var l = Lapis.buka((it.foto ? '<img src="' + it.foto + '" style="width:100%;border-radius:12px;max-height:40dvh;object-fit:contain;background:#000" alt="">' : '') +
            '<div class="h3">' + { gagal: 'Gagal dibaca', tahan: 'Ditahan', kirim: 'Sedang dibaca AI', antre: 'Menunggu giliran', kompres: 'Mengompres', disimpan: 'Sudah tersimpan' }[it.status] + '</div>' +
            (it.pesan ? '<p class="redup" style="margin:0">' + esc(it.pesan) + '</p>' : '') +
            '<div class="grid2">' + (it.status === 'gagal' ? '<button class="tbl utama" data-u>' + ik('segarkan') + 'Coba Lagi</button>' : it.status === 'tahan' ? '<button class="tbl utama" data-t>Lanjutkan</button>' : '<span></span>') +
            '<button class="tbl bahaya" data-h>' + ik('hapus') + 'Hapus Foto</button></div>');
          l.el.addEventListener('click', function (e2) {
            if (e2.target.closest('[data-u]')) { Koreksi.ulang(it.id); l.tutup(); }
            if (e2.target.closest('[data-t]')) { Koreksi.lanjutTahan(); l.tutup(); }
            if (e2.target.closest('[data-h]')) { Koreksi.hapus(it.id); l.tutup(); }
          });
        });
      });
    }
  });

  /* ================================================================ W-09 PERIKSA HASIL */
  R.daftar('periksa', {
    judul: 'Periksa Hasil', nav: false, jangkarDiam: true,
    kembali: function () { return Koreksi.ujian ? '#/koreksi?ujian=' + Koreksi.ujian.id : '#/koreksi'; },
    render: function (ctx) {
      var u = Koreksi.ujian;
      if (!u) { location.replace('#/koreksi'); return; }
      return Promise.all([Q('ujian.detail', { id: u.id }), Q('siswa.list')]).then(function (h) {
        if (ctx.basi()) return;
        var uj = h[0].ujian, siswaKelas = h[1].filter(function (s) { return s.kelas === uj.kelas; }), siswaLain = h[1].filter(function (s) { return s.kelas !== uj.kelas; });
        var gambar = function () {
          var daftar = Koreksi.siap();
          if (!daftar.length) {
            var sib = Koreksi.sibuk();
            ctx.el.innerHTML = kosong(sib ? 'jam' : 'centang', sib ? 'Masih ada ' + sib + ' foto diproses' : 'Semua lembar sudah diperiksa', sib ? 'Tunggu sebentar, hasilnya akan muncul di sini.' : 'Lanjut foto lembar berikutnya atau lihat rekap nilai.',
              '<div class="grid2" style="width:100%"><a class="tbl kedua" href="#/koreksi?ujian=' + u.id + '">' + ik('kamera') + 'Foto Lagi</a><a class="tbl utama" href="#/hasil?ujian=' + u.id + '">Lihat Hasil</a></div>');
            return;
          }
          if (Koreksi.idx >= daftar.length) Koreksi.idx = daftar.length - 1;
          if (Koreksi.idx < 0) Koreksi.idx = 0;
          var it = daftar[Koreksi.idx], s = skor(it.jawaban.replace(/\*/g, '?'), uj.kunci), cara = it.hasil.siswa ? 'Cocok otomatis' : '';
          var opsiSiswa = '<option value="">— Pilih siswa —</option>' + (siswaKelas.length ? '<optgroup label="Kelas ' + esc(uj.kelas) + '">' + siswaKelas.map(function (x) { return '<option value="' + x.id + '"' + (x.id === it.siswa_id ? ' selected' : '') + '>' + esc(x.nama) + (x.nis ? ' — ' + esc(x.nis) : '') + '</option>'; }).join('') + '</optgroup>' : '') +
            (siswaLain.length ? '<optgroup label="Kelas lain">' + siswaLain.map(function (x) { return '<option value="' + x.id + '"' + (x.id === it.siswa_id ? ' selected' : '') + '>' + esc(x.nama) + ' (' + esc(x.kelas) + ')</option>'; }).join('') + '</optgroup>' : '') +
            '<option value="__manual"' + (!it.siswa_id ? ' selected' : '') + '>Ketik nama manual…</option>';
          var ragu = (it.jawaban.match(/\*/g) || []).length;
          ctx.el.innerHTML =
            '<div class="foto bisa-zoom" data-aksi="zoom" style="max-height:34dvh"><img src="' + it.foto + '" alt="Foto lembar jawaban" style="object-fit:contain;max-height:34dvh;background:#0F172A"><span class="pil" style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#fff">' + ik('perbesar', 'kecil') + 'Ketuk untuk perbesar</span></div>' +
            '<div class="baris antara" style="background:var(--abu);border-radius:12px;padding:2px 4px"><button class="tbl-ikon" data-aksi="sebelum" aria-label="Sebelumnya"' + (Koreksi.idx ? '' : ' disabled style="opacity:.3"') + '>' + ik('kiri') + '</button><span class="tebal">Lembar ' + (Koreksi.idx + 1) + ' dari ' + daftar.length + '</span><button class="tbl-ikon" data-aksi="sesudah" aria-label="Berikutnya"' + (Koreksi.idx < daftar.length - 1 ? '' : ' disabled style="opacity:.3"') + '>' + ik('kanan') + '</button></div>' +
            (it.hasil.ai.kode_cocok ? '' : '<div class="kartu kuning rapat baris kecil">' + ik('awas') + '<span>Kode ujian di lembar (' + esc(it.hasil.ai.kode_ujian) + ') berbeda dengan ujian ini (' + esc(uj.id) + '). Pastikan lembarnya benar.</span></div>') +
            '<div class="baris"><select class="masukan" id="pilSiswa" style="flex:1" aria-label="Siswa">' + opsiSiswa + '</select>' + (cara && it.siswa_id === (it.hasil.siswa || {}).id ? '<span class="pil ok">' + cara + '</span>' : '') + '</div>' +
            '<input class="masukan" id="namaManual" placeholder="Nama siswa (dibaca AI: ' + esc(it.hasil.ai.nama || '-') + ')" value="' + esc(it.siswa_id ? '' : it.nama) + '"' + (it.siswa_id ? ' hidden' : '') + '>' +
            ubinSkor(s) +
            '<div class="legenda"><span class="pil ok">' + ik('centang', 'kecil') + 'benar</span><span class="pil err">' + ik('silang', 'kecil') + 'salah</span><span class="pil warn">? perlu cek' + (ragu ? ' (' + ragu + ')' : '') + '</span></div>' +
            '<div class="jaw-grid">' + it.jawaban.split('').map(function (c, i) { return selJawaban(i, c, uj.kunci.charAt(i)); }).join('') + '</div>' +
            '<div class="lengket-bawah"><button class="tbl kedua" data-aksi="lewati">Lewati</button><button class="tbl utama" data-aksi="simpan">Simpan &amp; Lanjut</button></div>';
        };
        gambar();
        var it = function () { return Koreksi.siap()[Koreksi.idx]; };
        ctx.aksi('zoom', function () { Lapis.zoom(it().foto); });
        ctx.aksi('sebelum', function () { Koreksi.idx--; gambar(); window.scrollTo(0, 0); });
        ctx.aksi('sesudah', function () { Koreksi.idx++; gambar(); window.scrollTo(0, 0); });
        ctx.on('change', '#pilSiswa', function (e, t) {
          var x = it(); x.siswa_id = t.value === '__manual' ? '' : t.value; var m = U.$('#namaManual', ctx.el); m.hidden = !!x.siswa_id; if (!x.siswa_id) m.focus();
        });
        ctx.on('input', '#namaManual', function (e, t) { it().nama = t.value; });
        ctx.on('click', '.jaw', function (e, t) {
          var no = +t.getAttribute('data-no'), x = it();
          pilihJawaban(no, uj.jumlah_opsi, function (j) { x.jawaban = x.jawaban.slice(0, no) + j + x.jawaban.slice(no + 1); x.diperbaiki = true; var y = window.scrollY; gambar(); window.scrollTo(0, y); });
        });
        ctx.aksi('lewati', function () { var x = it(); x.status = 'lewat'; Koreksi.berubah(); gambar(); window.scrollTo(0, 0); });
        var simpan = function (timpa, tombol) {
          var x = it();
          if (!x.siswa_id && (x.nama || '').trim().length < 2) { Toast.tampil('Pilih siswa atau ketik namanya.', 'err'); U.$('#pilSiswa', ctx.el).focus(); return; }
          if (x.jawaban.indexOf('*') >= 0 && !timpa && !x.yakin) {
            return Lapis.konfirmasi({ judul: 'Masih ada jawaban "?"', pesan: 'Nomor bertanda "?" dihitung salah. Ketuk nomornya untuk memperbaiki, atau simpan apa adanya.', batal: 'Perbaiki', ya: 'Simpan Saja', ikon: 'tandatanya' })
              .then(function (ya) { if (ya) { x.yakin = true; simpan(false, tombol); } });
          }
          tombol.disabled = true; tombol.innerHTML = '<span class="putar"></span> Menyimpan…';
          T('hasil.simpan', { ujian_id: uj.id, foto_id: x.hasil.foto_id, siswa_id: x.siswa_id, nama_siswa: x.nama, nis: x.nis, kelas: uj.kelas, jawaban: x.jawaban, diperbaiki: !!x.diperbaiki, timpa: !!timpa },
            { sesudah: [['guru.boot', {}], ['hasil.list', {}]] }).then(function (r) {
            x.status = 'disimpan'; Koreksi.berubah();
            Toast.tampil('Tersimpan · Nilai ' + U.angka(r.skor.nilai), 'ok');
            if (r.tampilDonasi) Donasi.buka();
            gambar(); window.scrollTo(0, 0);
          }, function (e) {
            tombol.disabled = false; tombol.textContent = 'Simpan & Lanjut';
            if (e.code === 'ADA_HASIL') Lapis.konfirmasi({ judul: 'Sudah ada nilai', pesan: e.message, batal: 'Batal', ya: 'Timpa', ikon: 'awas' }).then(function (ya) { if (ya) simpan(true, tombol); });
            else if (e.code === 'KUOTA_HABIS') Donasi.buka();
            else Toast.galat(e);
          });
        };
        ctx.aksi('simpan', function (t) { simpan(false, t); });
      });
    }
  });

  /* ================================================================ W-10 HASIL */
  R.daftar('hasil', {
    judul: 'Hasil',
    muat: function () { return [['hasil.list', {}], ['guru.boot', {}]]; },
    render: function (ctx) {
      var st = HST.hasil = HST.hasil || { ujian: '', kelas: '', mapel: '', cari: '', urut: 'nama' };
      if (ctx.q.ujian) { st.ujian = ctx.q.ujian; st.kelas = ''; st.mapel = ''; }
      return Promise.all([Q('hasil.list'), boot()]).then(function (h) {
        if (ctx.basi()) return;
        var semua = h[0], b = h[1];
        var saring = function () {
          var cari = st.cari.toLowerCase();
          var d = semua.filter(function (x) { return (!st.ujian || x.ujian_id === st.ujian) && (!st.mapel || x.mapel_id === st.mapel) && (!st.kelas || x.kelas === st.kelas) && (!cari || (x.nama + ' ' + x.nis).toLowerCase().indexOf(cari) >= 0); });
          d.sort(st.urut === 'nilai' ? function (a, c) { return c.nilai - a.nilai; } : st.urut === 'terbaru' ? function (a, c) { return String(c.waktu).localeCompare(String(a.waktu)); } : function (a, c) { return String(a.nama).localeCompare(String(c.nama)); });
          return d;
        };
        var nFilter = function () { return (st.ujian ? 1 : 0) + (st.kelas ? 1 : 0) + (st.mapel ? 1 : 0); };
        var gambar = function () {
          var d = saring(), nil = d.map(function (x) { return x.nilai; }), rata = nil.length ? nil.reduce(function (a, c) { return a + c; }, 0) / nil.length : 0;
          var ujNama = st.ujian ? (b.ujian.filter(function (u) { return u.id === st.ujian; })[0] || {}).nama : '';
          U.$('#ringkas', ctx.el).innerHTML = d.length ? '<div class="kartu statistik" style="padding:10px 4px"><b style="font-size:18px">' + d.length + '</b><span>siswa</span></div><div class="kartu statistik" style="padding:10px 4px"><b style="font-size:18px">' + U.angka(rata) + '</b><span>Rata-rata</span></div>' +
            '<div class="kartu statistik" style="padding:10px 4px"><b style="font-size:18px" class="n-tinggi">' + U.angka(Math.max.apply(null, nil)) + '</b><span>Tertinggi</span></div><div class="kartu statistik" style="padding:10px 4px"><b style="font-size:18px" class="n-rendah">' + U.angka(Math.min.apply(null, nil)) + '</b><span>Terendah</span></div>' : '';
          U.$('#lencanaF', ctx.el).innerHTML = nFilter() ? '<span class="lencana teal">' + nFilter() + '</span>' : '';
          U.$('#judulFilter', ctx.el).innerHTML = ujNama ? '<span class="pil teal">' + esc(ujNama) + ' <button class="tbl-ikon" style="width:22px;height:22px;color:inherit" data-aksi="hapusUjian" aria-label="Hapus filter">' + ik('silang', 'kecil') + '</button></span>' : '';
          U.$('#daftarHasil', ctx.el).innerHTML = d.length ? '<div class="redup kecil">Menampilkan ' + Math.min(d.length, 200) + ' dari ' + d.length + ' siswa</div>' + d.slice(0, 200).map(function (x) {
            return '<a class="kartu kolom" style="gap:0;padding:14px" href="#/nilai/' + x.id + '"><div class="baris antara" style="align-items:flex-start"><div class="kolom" style="gap:2px;min-width:0"><span class="h3">' + esc(x.nama) + '</span><span class="redup kecil">' + esc(x.nis || '-') + ' • ' + esc(x.kelas) + (st.ujian ? '' : ' • ' + esc(x.ujian)) + '</span></div>' + pilStatus(x.status) + '</div>' +
              '<div class="baris antara" style="border-top:1px solid var(--abu);margin-top:10px;padding-top:8px"><span class="redup">Benar ' + x.benar + '/' + x.n + '</span><span class="nilai-besar ' + U.kelasNilai(x.nilai) + '">' + U.angka(x.nilai) + '</span></div></a>';
          }).join('') : (semua.length ? kosong('cari', 'Tidak ada hasil yang cocok', 'Ubah filter atau kata kunci.') : kosong('hasil', 'Belum ada hasil', 'Mulai koreksi untuk melihat nilai.', '<a class="tbl utama" href="#/koreksi">' + ik('kamera') + 'Koreksi Sekarang</a>'));
        };
        ctx.el.innerHTML = '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cari" placeholder="Cari nama / NIS" value="' + esc(st.cari) + '"></div>' +
          '<div class="grid2"><button class="tbl kedua kecil" data-aksi="filter">' + ik('filter', 'kecil') + 'Filter <span id="lencanaF"></span></button>' +
          '<select class="masukan" id="urut" style="min-height:38px;font-size:13.5px" aria-label="Urutkan"><option value="nama">Urut: Nama</option><option value="nilai">Urut: Nilai tertinggi</option><option value="terbaru">Urut: Terbaru</option></select></div>' +
          '<div id="judulFilter"></div><div class="grid4" id="ringkas"></div><div class="daftar" id="daftarHasil"></div>' +
          (semua.length ? '<div class="lengket-bawah"><button class="tbl utama" data-aksi="pdf">' + ik('pdf') + 'Cetak PDF</button></div>' : '');
        U.$('#urut', ctx.el).value = st.urut;
        gambar();
        ctx.on('input', '#cari', U.debounce(function () { st.cari = U.$('#cari', ctx.el).value; gambar(); }, 150));
        ctx.on('change', '#urut', function (e, t) { st.urut = t.value; gambar(); });
        ctx.aksi('hapusUjian', function () { st.ujian = ''; if (location.hash.indexOf('?') > 0) history.replaceState(null, '', '#/hasil'); gambar(); });
        var kelasL = []; semua.forEach(function (x) { if (kelasL.indexOf(x.kelas) < 0) kelasL.push(x.kelas); }); kelasL.sort();
        ctx.aksi('filter', function () {
          var l = Lapis.buka('<div class="baris antara"><div class="h3">Filter</div><button class="tautan" data-r>Reset</button></div>' +
            '<div class="isian"><label>Mapel</label><select class="masukan" id="fMp"><option value="">Semua mapel</option>' + b.mapel.map(function (m) { return '<option value="' + m.id + '"' + (st.mapel === m.id ? ' selected' : '') + '>' + esc(m.nama) + '</option>'; }).join('') + '</select></div>' +
            '<div class="isian"><label>Ujian</label><select class="masukan" id="fUj"><option value="">Semua ujian</option>' + b.ujian.map(function (u) { return '<option value="' + u.id + '"' + (st.ujian === u.id ? ' selected' : '') + '>' + esc(u.nama) + ' · ' + esc(u.kelas) + '</option>'; }).join('') + '</select></div>' +
            '<div class="isian"><label>Kelas</label><select class="masukan" id="fKl"><option value="">Semua kelas</option>' + kelasL.map(function (k) { return '<option' + (st.kelas === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div>' +
            '<button class="tbl utama penuh" data-t>Terapkan</button>');
          l.el.addEventListener('click', function (e) {
            if (e.target.closest('[data-r]')) { st.mapel = st.ujian = st.kelas = ''; l.tutup(); gambar(); }
            if (e.target.closest('[data-t]')) { st.mapel = U.$('#fMp', l.el).value; st.ujian = U.$('#fUj', l.el).value; st.kelas = U.$('#fKl', l.el).value; l.tutup(); gambar(); }
          });
        });
        ctx.aksi('pdf', function () {
          var punya = b.ujian.filter(function (u) { return u.terkoreksi; });
          var l = Lapis.buka('<div class="h3">Cetak PDF</div><div class="isian"><label>Ujian</label><select class="masukan" id="pUj">' + punya.map(function (u) { return '<option value="' + u.id + '"' + (st.ujian === u.id ? ' selected' : '') + '>' + esc(u.nama) + ' · ' + esc(u.kelas) + '</option>'; }).join('') + '</select></div>' +
            '<label class="centang"><input type="radio" name="jenis" value="rekap" checked> <span><b>Rekap Nilai</b><br><span class="redup kecil">Tabel nilai satu kelas + tanda tangan guru</span></span></label>' +
            '<label class="centang"><input type="radio" name="jenis" value="per_siswa"> <span><b>Lembar Hasil per Siswa</b><br><span class="redup kecil">Jawaban tiap nomor, benar/salah, satu halaman per siswa</span></span></label>' +
            '<button class="tbl utama penuh" data-b>' + ik('pdf') + 'Buat PDF</button>');
          U.$('[data-b]', l.el).onclick = function () {
            var p = { ujian_id: U.$('#pUj', l.el).value, jenis: U.$('input[name=jenis]:checked', l.el).value, kelas: st.kelas };
            l.tutup(); tanganiPdf(API.panggil('pdf.rekap', p, { diam: true }), 'Rekap nilai');
          };
        });
      });
    }
  });

  /* ================================================================ W-11 DETAIL NILAI */
  R.daftar('nilai', {
    judul: 'Detail Hasil', kembali: '#/hasil', nav: 'hasil', jangkarDiam: true,
    muat: function (q, arg) { return [['hasil.detail', { id: (arg || [])[0] }]]; },
    render: function (ctx) {
      var edit = false, jw = null;
      return Q('hasil.detail', { id: ctx.arg[0] }).then(function (d) {
        if (ctx.basi()) return;
        var h = d.hasil, uj = d.ujian; jw = h.jawaban;
        var gambar = function () {
          var s = skor(jw.replace(/\*/g, '?'), uj.kunci);
          ctx.el.innerHTML = '<div class="kolom" style="gap:2px"><h2 class="h2">' + esc(h.nama) + '</h2><span class="redup">' + esc(uj.nama) + ' • ' + esc(h.kelas) + (h.nis ? ' • NIS ' + esc(h.nis) : '') + '</span></div>' +
            '<div class="foto bisa-zoom" id="foto" data-aksi="zoom">' + (FOTO[h.id] ? '<img src="' + FOTO[h.id] + '" alt="Foto lembar jawaban">' : '<div class="kolom" style="align-items:center">' + ik('gambar', 'besar') + '<span class="kecil">Memuat foto…</span></div>') + '</div>' +
            ubinSkor(s) +
            '<div class="baris antara"><h3 class="h3">Jawaban (1–' + uj.jumlah_soal + ')</h3><span class="redup kecil">' + (edit ? '<b style="color:var(--primer)">Ketuk nomor untuk mengubah</b>' : pilStatus(h.status)) + '</span></div>' +
            '<div class="jaw-grid empat">' + jw.split('').map(function (c, i) { return selJawaban(i, c, uj.kunci.charAt(i), true); }).join('') + '</div>' +
            '<div class="redup kecil">Dikoreksi ' + U.tgl(h.waktu) + '</div>' +
            '<div class="lengket-bawah">' + (edit ? '<button class="tbl kedua" data-aksi="batal">Batal</button><button class="tbl utama" data-aksi="simpan">Simpan Perubahan</button>'
              : '<button class="tbl kedua" data-aksi="ubah">' + ik('ubah', 'kecil') + 'Perbaiki</button><button class="tbl utama" data-aksi="cetak">' + ik('pdf', 'kecil') + 'Cetak</button><button class="tbl-ikon" data-aksi="menu" style="flex:none" aria-label="Opsi">' + ik('titik') + '</button>') + '</div>';
          if (!FOTO[h.id] && h.foto_id) muatFoto({ hasil_id: h.id }).then(function (g) { var f = U.$('#foto', ctx.el); if (f && g) f.innerHTML = '<img src="' + g + '" alt="Foto lembar jawaban">'; else if (f) f.innerHTML = '<span class="kecil">Foto tidak tersedia</span>'; });
        };
        gambar();
        ctx.aksi('zoom', function () { if (FOTO[h.id]) Lapis.zoom(FOTO[h.id]); });
        ctx.on('click', '.jaw', function (e, t) { if (!edit) return; var no = +t.getAttribute('data-no'); pilihJawaban(no, uj.jumlah_opsi, function (j) { jw = jw.slice(0, no) + j + jw.slice(no + 1); var y = window.scrollY; gambar(); window.scrollTo(0, y); }); });
        ctx.aksi('ubah', function () { edit = true; gambar(); });
        ctx.aksi('batal', function () { edit = false; jw = h.jawaban; gambar(); });
        ctx.aksi('simpan', function (t) {
          t.disabled = true;
          T('hasil.ubah', { id: h.id, jawaban: jw }, { sesudah: [['hasil.detail', { id: h.id }]] }).then(function () { Toast.tampil('Perubahan tersimpan', 'ok'); R.muatUlang(); }, function (e) { t.disabled = false; Toast.galat(e); });
        });
        ctx.aksi('cetak', function () { tanganiPdf(API.panggil('pdf.rekap', { ujian_id: uj.id, jenis: 'per_siswa', hasil_id: h.id }, { diam: true }), 'Hasil ' + h.nama); });
        ctx.aksi('menu', function (t) {
          Lapis.menu(t, [{ ikon: 'hapus', label: 'Hapus hasil ini', bahaya: true, fn: function () {
            Lapis.konfirmasi({ judul: 'Hapus hasil ' + h.nama + '?', pesan: 'Kuota koreksi yang sudah terpakai tidak dikembalikan.', ya: 'Hapus', bahaya: true }).then(function (ya) {
              if (ya) T('hasil.hapus', { id: h.id }, { sesudah: [['guru.boot', {}]] }).then(function () { Toast.tampil('Hasil dihapus', 'ok'); location.hash = '#/hasil'; }, Toast.galat);
            });
          } }]);
        });
      });
    }
  });

  /* ================================================================ W-12 PROFIL */
  R.daftar('profil', {
    judul: 'Profil',
    muat: function () { return [['guru.boot', {}]]; },
    render: function (ctx) {
      return boot().then(function (b) {
        if (ctx.basi()) return;
        var me = b.me, k = b.kuota, inisial = me.nama.split(' ').map(function (x) { return x.charAt(0); }).slice(0, 2).join('').toUpperCase();
        var status = { GRATIS: '<span class="pil">GRATIS</span>', MENUNGGU_DONASI: '<span class="pil warn">MENUNGGU KONFIRMASI</span>', PENUH: '<span class="pil teal">AKSES PENUH</span>' }[me.status] || '';
        ctx.el.innerHTML =
          '<div class="kartu baris" style="gap:14px"><div style="width:56px;height:56px;border-radius:50%;background:var(--primer-muda2);color:var(--primer-gelap);display:grid;place-items:center;font-weight:700;font-size:19px;flex:none">' + esc(inisial) + '</div>' +
          '<div class="kolom" style="gap:2px;flex:1;min-width:0"><span class="h3">' + esc(me.nama) + '</span><span class="redup">' + esc(me.sekolah) + '</span></div><button class="tautan" data-aksi="ubahProfil">Ubah</button></div>' +
          '<div class="kartu baris antara"><div class="kolom" style="gap:4px">' + status + '<span class="redup kecil">' + (k.penuh ? 'Koreksi tanpa batas' : 'Gratis: ' + k.sisa + ' dari ' + k.gratis + ' tersisa') + '</span></div>' + (k.penuh ? '' : '<button class="tbl utama kecil" data-aksi="donasi">' + ik('hati', 'kecil') + 'Donasi</button>') + '</div>' +
          '<div class="kartu kolom" style="gap:10px"><div class="baris">' + ik('kunci') + '<span class="tebal">Kode Pemulihan</span></div><div class="baris antara"><b class="mono" style="font-size:22px">' + esc(me.kode) + '</b><button class="tbl kedua kecil" data-aksi="salinKode">' + ik('salin', 'kecil') + 'Salin</button></div>' +
          '<span class="redup kecil">Pakai kode ini untuk membuka data Anda di HP lain. Jangan bagikan ke orang lain.</span><button class="tbl wa-garis kecil" data-aksi="simpanWa">' + ik('wa', 'kecil') + 'Simpan ke WhatsApp saya</button></div>' +
          '<div class="daftar"><a class="daftar-item" href="#/mapel">' + ik('daftar') + '<div class="utama"><span class="tebal">Mapel & Siswa</span></div>' + ik('kanan') + '</a>' +
          (b.info.wa_admin ? '<a class="daftar-item" href="' + U.waLink(b.info.wa_admin, 'Halo Admin KoreksiPG, saya ' + me.nama + ' (' + me.id + ').') + '" target="_blank" rel="noopener">' + ik('wa') + '<div class="utama"><span class="tebal">Hubungi Admin</span></div>' + ik('kanan') + '</a>' : '') +
          '<button class="daftar-item" data-aksi="pasang" id="tbPasang" hidden style="text-align:left;cursor:pointer">' + ik('pasang') + '<div class="utama"><span class="tebal">Pasang di layar HP</span><span class="redup kecil">Buka seperti aplikasi biasa</span></div>' + ik('kanan') + '</button></div>' +
          '<button class="tbl bahaya penuh" data-aksi="keluar">' + ik('keluar') + 'Keluar dari HP ini</button>' +
          '<div class="redup kecil tengah-teks">KoreksiPG v' + esc((window.CONFIG || {}).APP_VERSION || '') + ' · ID ' + esc(me.id) + '</div>';
        if (App.promptPasang) U.$('#tbPasang', ctx.el).hidden = false;
        ctx.aksi('pasang', function () { App.pasang(); });
        ctx.aksi('donasi', function () { Donasi.buka(); });
        ctx.aksi('salinKode', function () { U.salin(me.kode, 'Kode pemulihan'); });
        ctx.aksi('simpanWa', function () { window.open('https://wa.me/?text=' + encodeURIComponent('Kode pemulihan KoreksiPG saya: ' + me.kode), '_blank'); });
        ctx.aksi('ubahProfil', function () {
          var l = Lapis.buka('<div class="h3">Ubah Profil</div><div class="isian"><label>Nama Guru</label><input class="masukan" id="pNm" maxlength="80" value="' + esc(me.nama) + '"></div>' +
            '<div class="isian"><label>Nama Sekolah</label><input class="masukan" id="pSk" maxlength="120" value="' + esc(me.sekolah) + '"></div><div class="isian"><label>No. WhatsApp (opsional)</label><input class="masukan" id="pHp" inputmode="tel" value="' + esc(me.no_hp || '') + '"></div><button class="tbl utama penuh" data-s>Simpan</button>');
          U.$('[data-s]', l.el).onclick = function () {
            T('guru.profil', { nama: U.$('#pNm', l.el).value, sekolah: U.$('#pSk', l.el).value, no_hp: U.$('#pHp', l.el).value }, { sesudah: [['guru.boot', {}]] }).then(function () { l.tutup(); Toast.tampil('Profil tersimpan', 'ok'); R.muatUlang(); }, Toast.galat);
          };
        });
        ctx.aksi('keluar', function () {
          Lapis.konfirmasi({ judul: 'Keluar dari HP ini?', pesan: 'Pastikan kode pemulihan ' + me.kode + ' sudah disimpan. Tanpa kode itu data Anda tidak bisa dibuka lagi.', ya: 'Keluar', bahaya: true, ikon: 'keluar' })
            .then(function (ya) { if (ya) Sesi.keluarGuru(); });
        });
      });
    }
  });

  /* ================================================================ W-13 POP-UP DONASI */
  var Donasi = window.Donasi = {
    terbuka: false,
    buka: function () {
      if (Donasi.terbuka) return;
      var b = Data.lihat('guru.boot', {}); if (!b) return;
      if (b.kuota.penuh) return;
      if (b.me.status === 'MENUNGGU_DONASI') return Donasi.menunggu(b, null);
      Donasi.terbuka = true;
      var i = b.info, adaWa = !!i.wa_admin, bukti = null;
      var l = Lapis.buka(
        '<div class="lingkar-ikon" style="background:var(--primer-muda);color:var(--primer)">' + ik('hati', 'besar') + '</div>' +
        '<div class="tengah-teks kolom" style="gap:6px"><h3 class="h2">' + (b.kuota.habis ? b.kuota.gratis + ' koreksi gratis sudah terpakai' : 'Dukung KoreksiPG') + '</h3><p class="redup" style="margin:0">Dukung aplikasi ini dengan donasi ' + U.rp(i.nominal) + ' untuk lanjut memakai tanpa batas.</p></div>' +
        '<div class="tengah-teks" style="font-size:30px;font-weight:700;color:var(--primer)">' + U.rp(i.nominal) + '</div>' +
        (i.rekening ? '<div class="bank"><span class="kotak-ikon">' + ik('dompet') + '</span><div class="kolom" style="gap:1px;flex:1;min-width:0"><span class="redup kecil">' + esc(i.bank || 'Rekening') + '</span><b class="mono" style="font-size:16px">' + esc(i.rekening) + '</b><span class="kecil">a.n. ' + esc(i.atas_nama || '-') + '</span></div><button class="tbl kedua kecil" data-salin>' + ik('salin', 'kecil') + 'Salin</button></div>' : '<div class="kartu kuning rapat kecil">Nomor rekening belum diatur admin.</div>') +
        (i.ada_qris ? '<details class="akordion" id="dQris"><summary>Bayar dengan QRIS ' + ik('bawah') + '</summary><div id="qris" class="foto" style="min-height:200px"><span class="putar"></span></div></details>' : '') +
        '<label class="zona-unggah" id="zona">' + ik('unggah') + '<span id="zonaTeks">Unggah bukti transfer' + (adaWa ? ' (opsional)' : '') + '</span><input type="file" accept="image/*" hidden id="inBukti"></label>' +
        '<div class="isian"><label for="inHp">No. WhatsApp Anda (opsional)</label><input class="masukan" id="inHp" inputmode="tel" placeholder="08…" value="' + esc(b.me.no_hp || '') + '"></div>' +
        (adaWa ? '<button class="tbl wa penuh" data-kirim>' + ik('wa') + 'Sudah Transfer — Konfirmasi via WhatsApp</button>' : '<button class="tbl utama penuh" data-kirim disabled>Kirim Bukti Transfer</button>') +
        '<button class="tbl hantu penuh" data-tutup>Nanti Saja</button>',
        { saatTutup: function () { Donasi.terbuka = false; } });
      l.el.addEventListener('click', function (e) { if (e.target.closest('[data-salin]')) U.salin(i.rekening, 'Nomor rekening'); });
      var dq = U.$('#dQris', l.el);
      if (dq) dq.addEventListener('toggle', function () { if (dq.open) Q('publik.qris').then(function (q) { U.$('#qris', l.el).innerHTML = q.gambar ? '<img src="' + q.gambar + '" alt="QRIS">' : 'QRIS tidak tersedia'; }, function () { U.$('#qris', l.el).textContent = 'Gagal memuat QRIS'; }); });
      U.$('#inBukti', l.el).onchange = function () {
        var f = this.files[0]; if (!f) return;
        U.$('#zonaTeks', l.el).textContent = 'Memproses…';
        U.kompres(f, 1400, 0.8).then(function (d) { bukti = d; U.$('#zona', l.el).classList.add('ada'); U.$('#zonaTeks', l.el).textContent = 'Bukti siap: ' + f.name; if (!adaWa) U.$('[data-kirim]', l.el).disabled = false; }, Toast.galat);
      };
      U.$('[data-kirim]', l.el).onclick = function () {
        var t = this, jendela = null;
        if (adaWa) { try { jendela = window.open('', '_blank'); } catch (e) { jendela = null; } }   // dibuka di dalam klik agar tidak diblokir
        t.disabled = true; t.innerHTML = '<span class="putar"></span> Mengirim…';
        T('donasi.kirim', { via_wa: adaWa, no_hp: U.$('#inHp', l.el).value, bukti: bukti, bukti_mime: 'image/jpeg' }, { sesudah: [['guru.boot', {}]] }).then(function (r) {
          var url = r.wa_admin ? U.waLink(r.wa_admin, r.pesan) : '';
          if (url) { if (jendela) jendela.location.href = url; else window.open(url, '_blank'); } else if (jendela) jendela.close();
          l.tutup(); Donasi.menunggu(Data.lihat('guru.boot', {}), r);
        }, function (e) { if (jendela) jendela.close(); t.disabled = false; t.innerHTML = adaWa ? ik('wa') + 'Sudah Transfer — Konfirmasi via WhatsApp' : 'Kirim Bukti Transfer'; Toast.galat(e); });
      };
    },
    menunggu: function (b, r) {
      var url = r && r.wa_admin ? U.waLink(r.wa_admin, r.pesan) : (b && b.info.wa_admin ? U.waLink(b.info.wa_admin, 'Halo Admin, saya ' + b.me.nama + ' (' + b.me.id + ') sudah transfer donasi ' + (b.donasi ? 'ID ' + b.donasi.id : '') + '. Mohon dicek.') : '');
      Lapis.buka('<div class="lingkar-ikon" style="background:var(--warn-muda);color:var(--warn)">' + ik('jam', 'besar') + '</div><h3 class="h2">Terima kasih!</h3>' +
        '<p class="redup" style="margin:0">Donasi sedang dicek admin. Anda tetap bisa melihat hasil dan mencetak PDF. Koreksi foto terbuka setelah dikonfirmasi.</p>' +
        '<div class="aksi">' + (url ? '<a class="tbl wa-garis" href="' + url + '" target="_blank" rel="noopener">' + ik('wa') + 'Buka WhatsApp Lagi</a>' : '') + '<button class="tbl utama" data-tutup>Tutup</button></div>', { tengah: true });
      R.muatUlang();
    },
    cekInfo: function (b) {
      var d = b.donasi; if (!d || d.dilihat || U.$('.latar-gelap')) return;
      if (d.status === 'DITERIMA') {
        Lapis.buka('<div class="lingkar-ikon" style="background:var(--ok-muda);color:var(--ok)">' + ik('centang', 'besar') + '</div><h3 class="h2">Akses penuh aktif!</h3><p class="redup" style="margin:0">Terima kasih atas dukungannya. Sekarang Anda bisa mengoreksi tanpa batas.</p><button class="tbl utama" data-tutup>Mulai Koreksi</button>',
          { tengah: true, saatTutup: function () { T('donasi.tutupInfo', { id: d.id }, { diam: true, sesudah: [['guru.boot', {}]] }).catch(function () { }); } });
      } else if (d.status === 'DITOLAK') {
        Lapis.buka('<div class="lingkar-ikon" style="background:var(--err-muda);color:var(--err)">' + ik('awas', 'besar') + '</div><h3 class="h2">Donasi belum dapat dikonfirmasi</h3><p class="redup" style="margin:0">Alasan admin: ' + esc(d.catatan || '-') + '</p>' +
          '<div class="aksi"><button class="tbl utama" data-tutup="ulang">Kirim Ulang</button><button class="tbl kedua" data-tutup>Tutup</button></div>',
          { tengah: true, saatTutup: function (v) { T('donasi.tutupInfo', { id: d.id }, { diam: true, sesudah: [['guru.boot', {}]] }).then(function () { if (v === 'ulang') Donasi.buka(); }, function () { }); } });
      }
    }
  };
  document.addEventListener('click', function (e) { if (e.target.closest('[data-kuota]')) { var b = Data.lihat('guru.boot', {}); if (b && !b.kuota.penuh) Donasi.buka(); } });
})();
