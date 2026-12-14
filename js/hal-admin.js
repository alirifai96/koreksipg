/* KoreksiPG — hal-admin.js : panel admin (masuk, dasbor, konfirmasi donasi, guru, data, pengaturan & impor) */
(function () {
  'use strict';
  var esc = U.esc, R = Router;
  var STATUS = { GRATIS: '<span class="pil">Gratis</span>', MENUNGGU_DONASI: '<span class="pil warn">Menunggu</span>', PENUH: '<span class="pil teal">Penuh</span>', NONAKTIF: '<span class="pil err">Nonaktif</span>' };
  var DSTATUS = { MENUNGGU: '<span class="pil warn">Menunggu</span>', DITERIMA: '<span class="pil ok">Diterima</span>', DITOLAK: '<span class="pil err">Ditolak</span>' };
  function kosong(ikon, judul, pesan) { return '<div class="kosong"><div class="ilus">' + ik(ikon) + '</div><div class="h3" style="color:var(--teks)">' + esc(judul) + '</div>' + (pesan ? '<div>' + esc(pesan) + '</div>' : '') + '</div>'; }
  function lonceng() { return '<a class="tbl-ikon" href="#/admin/donasi" aria-label="Donasi menunggu" style="position:relative">' + ik('jam') + (Shell.badgeDonasi ? '<span class="lencana" style="position:absolute;top:4px;right:2px">' + Shell.badgeDonasi + '</span>' : '') + '</a>'; }
  function setBadge(n) { if (Shell.badgeDonasi !== n) { Shell.badgeDonasi = n; var nav = U.$('#nav a[href="#/admin/donasi"]'); if (nav) { var l = U.$('.lencana', nav); if (n) { if (!l) { l = document.createElement('span'); l.className = 'lencana'; nav.insertBefore(l, nav.children[1]); } l.textContent = n; } else if (l) l.remove(); } } }

  /* ================================================================ W-14 MASUK ADMIN */
  R.daftar('admin/masuk', {
    shell: 'polos', publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="layar-tengah"><div class="kartu kolom" style="gap:16px;padding:24px 20px"><div class="kolom" style="align-items:center;gap:8px"><span class="logo"><span class="kotak">' + ik('perisai') + '</span></span><span class="tebal">KoreksiPG Admin</span></div>' +
        '<h1 class="h2 tengah-teks">Masuk Admin</h1><form class="kolom" style="gap:14px" id="fAdm"><div class="isian"><label for="sandi">Kata Sandi Admin</label><div style="position:relative"><input class="masukan" type="password" id="sandi" autocomplete="current-password" placeholder="Kata Sandi Admin" style="padding-right:48px" autofocus>' +
        '<button type="button" class="tbl-ikon" data-aksi="lihat" style="position:absolute;right:2px;top:2px" aria-label="Tampilkan sandi">' + ik('mata') + '</button></div></div><div class="pesan-salah" id="salah" hidden></div>' +
        '<button class="tbl utama penuh" type="submit">Masuk</button></form></div><a class="tautan tengah-teks" href="#/sambutan">Halaman guru</a></div>';
      ctx.aksi('lihat', function (t) { var i = U.$('#sandi', ctx.el); i.type = i.type === 'password' ? 'text' : 'password'; t.innerHTML = ik(i.type === 'password' ? 'mata' : 'matatutup'); });
      ctx.on('submit', '#fAdm', function (e) {
        e.preventDefault();
        var b = e.target.querySelector('button[type=submit]'), sl = U.$('#salah', ctx.el); b.disabled = true; b.innerHTML = '<span class="putar"></span> Memeriksa…';
        API.panggil('admin.login', { sandi: U.$('#sandi', ctx.el).value }, { sesudah: [['admin.dash', {}]], lengkap: true }).then(function (res) {
          Sesi.simpanAdmin(res.data.token);
          if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Data.isi('admin.dash', {}, res.sesudah[0].data);
          location.hash = '#/admin';
        }, function (er) { b.disabled = false; b.textContent = 'Masuk'; sl.hidden = false; sl.textContent = er.message; });
      });
    },
    setelah: function () { API.hangatkan('admin'); }
  });

  /* ================================================================ W-15 DASBOR */
  R.daftar('admin', {
    shell: 'admin', judul: 'Dasbor Admin', aksiAtas: lonceng,
    muat: function () { return [['admin.dash', {}]]; },
    render: function (ctx) {
      return Q('admin.dash').then(function (d) {
        if (ctx.basi()) return;
        setBadge(d.donasi_menunggu);
        var ubin = function (label, n, ikon, teal) { return '<div class="kartu kolom" style="gap:8px;min-height:96px;justify-content:space-between"><div class="baris antara"><span class="redup kecil tebal">' + label + '</span><span class="kotak-ikon" style="width:28px;height:28px;border-radius:8px;' + (teal ? '' : 'background:var(--abu);border:0;color:var(--abu-teks)') + '">' + ik(ikon, 'kecil') + '</span></div><b style="font-size:28px;line-height:1' + (teal ? ';color:var(--primer)' : '') + '">' + U.ribuan(n) + '</b></div>'; };
        ctx.el.innerHTML =
          (!d.ai_siap ? '<a class="kartu rapat baris" style="border-color:#FECACA;background:var(--err-muda);color:var(--err-teks)" href="#/admin/pengaturan">' + ik('awas') + '<span class="kecil"><b>Kunci AI belum diisi.</b> Guru belum bisa mengoreksi foto. Isi di Pengaturan.</span></a>' : '') +
          (!d.wa_siap ? '<a class="kartu kuning rapat baris" href="#/admin/pengaturan">' + ik('wa') + '<span class="kecil"><b>Nomor WhatsApp admin belum diisi.</b> Tombol konfirmasi donasi disembunyikan.</span></a>' : '') +
          '<div class="grid2">' + ubin('Total Guru', d.total_guru, 'guru') + ubin('Gratis', d.gratis, 'profil') + ubin('Akses Penuh', d.penuh, 'perisai', true) + ubin('Total Koreksi', d.total_koreksi, 'centang', true) + '</div>' +
          (d.donasi_menunggu ? '<div class="kartu kuning baris antara"><div class="baris" style="align-items:flex-start">' + ik('jam') + '<div class="kolom" style="gap:2px"><b>' + d.donasi_menunggu + ' donasi menunggu konfirmasi</b><span class="kecil">Perlu verifikasi bukti transfer</span></div></div><a class="tbl utama kecil" href="#/admin/donasi">Tinjau</a></div>'
            : '<div class="kartu teal baris">' + ik('centang') + '<span>Tidak ada donasi yang menunggu.</span></div>') +
          '<div class="judul-bagian"><h3 class="h3">Guru Baru</h3><a class="tautan kecil" href="#/admin/guru">Lihat semua</a></div><div class="daftar">' +
          (d.guru_baru.length ? d.guru_baru.map(function (g) { return '<a class="daftar-item" href="#/admin/guru/' + g.id + '"><div class="utama"><span class="h3">' + esc(g.nama) + '</span><span class="redup">' + esc(g.sekolah) + '</span><span class="redup kecil">' + U.tgl(g.dibuat) + '</span></div>' + (STATUS[g.status] || '') + '</a>'; }).join('') : kosong('guru', 'Belum ada guru', 'Bagikan link aplikasi ke guru.')) + '</div>' +
          '<button class="tbl kedua penuh" data-aksi="segarkan">' + ik('segarkan') + 'Segarkan data</button><button class="tbl hantu penuh" data-aksi="keluar" style="color:var(--err)">' + ik('keluar') + 'Keluar admin</button>';
        ctx.aksi('segarkan', function () { Q('admin.dash', {}, { paksa: true }).then(function () { R.muatUlang(); }); });
        ctx.aksi('keluar', function () { Sesi.keluarAdmin(); });
      });
    }
  });

  /* ================================================================ W-16 KONFIRMASI DONASI */
  R.daftar('admin/donasi', {
    shell: 'admin', nav: 'admin/donasi', jangkarDiam: true,
    judul: function (r) { return r.arg[0] ? r.arg[0] : 'Konfirmasi Donasi'; },
    kembali: function (r) { return r.arg[0] ? '#/admin/donasi' : ''; },
    aksiAtas: function (r) { return r.arg[0] ? '' : lonceng(); },
    muat: function () { return [['admin.donasi.list', {}]]; },
    render: function (ctx) {
      var st = HST.adonasi = HST.adonasi || { tab: 'MENUNGGU', cari: '' };
      return Q('admin.donasi.list').then(function (semua) {
        if (ctx.basi()) return;
        setBadge(semua.filter(function (d) { return d.status === 'MENUNGGU'; }).length);
        if (ctx.arg[0]) return detail(ctx, semua.filter(function (d) { return d.id === ctx.arg[0]; })[0]);
        var gambar = function () {
          var cari = st.cari.toLowerCase().trim(), d = semua.filter(function (x) { return x.status === st.tab && (!cari || (x.id + ' ' + x.guru_id + ' ' + x.nama + ' ' + x.sekolah).toLowerCase().indexOf(cari) >= 0); });
          U.$('#daftarD', ctx.el).innerHTML = d.length ? d.map(function (x) {
            return '<a class="daftar-item" href="#/admin/donasi/' + x.id + '"><div class="utama"><span class="h3">' + esc(x.nama) + '</span><span class="redup">' + esc(x.sekolah) + '</span><span class="redup kecil mono">' + x.id + ' • ' + x.guru_id + '</span>' +
              '<span class="tebal">' + U.rp(x.nominal) + ' <span class="redup kecil" style="font-weight:400">• ' + U.tgl(x.diajukan) + '</span></span><span class="baris" style="flex-wrap:wrap;gap:6px">' + (x.via_wa ? '<span class="pil wa">Dikonfirmasi via WA</span>' : '') + '<span class="pil">' + (x.ada_bukti ? 'Ada bukti' : 'Bukti di WA') + '</span></span></div>' + ik('kanan') + '</a>';
          }).join('') : kosong('hati', st.tab === 'MENUNGGU' ? 'Tidak ada donasi menunggu' : 'Belum ada data', '');
        };
        var n = function (s) { return semua.filter(function (x) { return x.status === s; }).length; };
        ctx.el.innerHTML = '<div class="segmen" id="seg">' + [['MENUNGGU', 'Menunggu (' + n('MENUNGGU') + ')'], ['DITERIMA', 'Diterima'], ['DITOLAK', 'Ditolak']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
          '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cari" placeholder="Cari ID Donasi / ID Guru / nama" value="' + esc(st.cari) + '"></div><div class="daftar" id="daftarD"></div>';
        gambar();
        ctx.on('click', '[data-tab]', function (e, t) { st.tab = t.getAttribute('data-tab'); U.$$('#seg button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); gambar(); });
        ctx.on('input', '#cari', U.debounce(function () { st.cari = U.$('#cari', ctx.el).value; gambar(); }, 150));
      });
    }
  });
  function detail(ctx, d) {
    if (!d) { ctx.el.innerHTML = kosong('hati', 'Donasi tidak ditemukan', ''); return; }
    ctx.el.innerHTML = '<div class="foto" id="bukti">' + (d.ada_bukti ? '<span class="putar"></span>' : '<div class="kolom" style="align-items:center;padding:20px">' + ik('wa', 'besar') + '<span class="kecil">Bukti dikirim lewat WhatsApp</span></div>') + '</div>' +
      '<div class="kartu kv"><div><span>Status</span><b>' + DSTATUS[d.status] + '</b></div><div><span>Nama</span><b>' + esc(d.nama) + '</b></div><div><span>Sekolah</span><b>' + esc(d.sekolah) + '</b></div><div><span>ID Guru</span><b class="mono">' + esc(d.guru_id) + '</b></div>' +
      '<div><span>No. WA</span><b>' + esc(d.no_hp || '-') + '</b></div><div><span>Nominal</span><b>' + U.rp(d.nominal) + '</b></div><div><span>Kuota</span><b>' + esc(d.kuota) + '</b></div><div><span>Waktu kirim</span><b>' + U.tgl(d.diajukan) + '</b></div>' +
      (d.catatan ? '<div><span>Catatan</span><b>' + esc(d.catatan) + '</b></div>' : '') + (d.diproses ? '<div><span>Diproses</span><b>' + U.tgl(d.diproses) + '</b></div>' : '') + '</div>' +
      (d.no_hp ? '<a class="tbl wa-garis penuh" target="_blank" rel="noopener" href="' + U.waLink(d.no_hp.replace(/^0/, '62'), 'Halo ' + d.nama + ', terkait donasi KoreksiPG ' + d.id + '…') + '">' + ik('wa') + 'Chat Guru via WhatsApp</a>' : '') +
      '<a class="tbl kedua penuh" href="#/admin/guru/' + d.guru_id + '">' + ik('profil') + 'Lihat data guru</a>' +
      (d.status === 'MENUNGGU' ? '<div class="lengket-bawah"><button class="tbl bahaya" data-aksi="tolak">Tolak</button><button class="tbl ok-penuh" data-aksi="terima">' + ik('centang') + 'Terima</button></div>' : '');
    if (d.ada_bukti) API.panggil('admin.donasi.bukti', { id: d.id }, { diam: true }).then(function (r) { var f = U.$('#bukti', ctx.el); if (f) { f.innerHTML = r.gambar ? '<img src="' + r.gambar + '" alt="Bukti transfer">' : 'Bukti tidak tersedia'; if (r.gambar) { f.classList.add('bisa-zoom'); f.onclick = function () { Lapis.zoom(r.gambar); }; } } }, function () { });
    var proses = function (terima, catatan, tombol) {
      if (tombol) tombol.disabled = true;
      return T('admin.donasi.proses', { id: d.id, terima: terima, catatan: catatan }, { sesudah: [['admin.donasi.list', {}], ['admin.dash', {}]] }).then(function () {
        Toast.tampil(terima ? 'Donasi ' + d.id + ' diterima. Guru kini akses penuh.' : 'Donasi ' + d.id + ' ditolak.', 'ok'); location.hash = '#/admin/donasi';
      }, function (e) { if (tombol) tombol.disabled = false; Toast.galat(e); });
    };
    ctx.aksi('terima', function (t) { Lapis.konfirmasi({ judul: 'Terima donasi ' + d.id + '?', pesan: 'Pastikan dana ' + U.rp(d.nominal) + ' sudah masuk di mutasi rekening. ' + d.nama + ' akan mendapat akses penuh.', ya: 'Terima', ikon: 'centang' }).then(function (ya) { if (ya) proses(true, '', t); }); });
    ctx.aksi('tolak', function () {
      var l = Lapis.buka('<div class="baris antara"><div class="h3">Tolak Donasi ' + d.id + '</div><button class="tbl-ikon" data-tutup aria-label="Tutup">' + ik('silang') + '</button></div><div class="isian"><label>Alasan penolakan *</label><textarea class="masukan" id="alasan" placeholder="Mis. Dana belum masuk, mohon kirim ulang bukti yang jelas." autofocus></textarea></div><button class="tbl bahaya-penuh penuh" data-k>Konfirmasi Tolak</button>');
      U.$('[data-k]', l.el).onclick = function () { var a = U.$('#alasan', l.el).value.trim(); if (a.length < 3) { Toast.tampil('Isi alasan penolakan.', 'err'); return; } l.tutup(); proses(false, a); };
    });
  }

  /* ================================================================ W-17 KELOLA GURU */
  R.daftar('admin/guru', {
    shell: 'admin', nav: 'admin/guru', jangkarDiam: true,
    judul: function (r) { return r.arg[0] ? 'Detail Guru' : 'Kelola Guru'; },
    kembali: function (r) { return r.arg[0] ? '#/admin/guru' : ''; },
    aksiAtas: function () { return ''; },
    muat: function (q, arg) { return arg && arg[0] ? [['admin.guru.detail', { id: arg[0] }]] : [['admin.guru.list', {}]]; },
    render: function (ctx) {
      if (ctx.arg[0]) return detailGuru(ctx, ctx.arg[0]);
      var st = HST.aguru = HST.aguru || { cari: '', status: '' };
      return Q('admin.guru.list').then(function (semua) {
        if (ctx.basi()) return;
        var gambar = function () {
          var cari = st.cari.toLowerCase(), d = semua.filter(function (g) { return (!st.status || g.status === st.status) && (!cari || (g.nama + ' ' + g.sekolah + ' ' + g.id).toLowerCase().indexOf(cari) >= 0); });
          U.$('#daftarG', ctx.el).innerHTML = '<div class="redup kecil">' + d.length + ' guru</div>' + (d.length ? d.slice(0, 300).map(function (g) {
            return '<a class="daftar-item" href="#/admin/guru/' + g.id + '"><div class="utama"><span class="h3">' + esc(g.nama) + (g.data_ganda ? ' <span class="pil err">Ganda</span>' : '') + '</span><span class="redup">' + esc(g.sekolah) + '</span><span class="redup kecil">' + g.id + ' • ' + g.ujian + ' ujian • ' + g.lembar + ' lembar</span></div>' +
              '<div class="kolom" style="align-items:flex-end;gap:4px">' + (STATUS[g.status] || '') + '<span class="kecil tebal">' + esc(g.kuota) + '</span></div></a>';
          }).join('') : kosong('guru', 'Tidak ada guru', ''));
        };
        ctx.el.innerHTML = '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cari" placeholder="Cari nama / sekolah / ID" value="' + esc(st.cari) + '"></div><div class="chip-baris">' +
          [['', 'Semua'], ['GRATIS', 'Gratis'], ['MENUNGGU_DONASI', 'Menunggu'], ['PENUH', 'Penuh'], ['NONAKTIF', 'Nonaktif']].map(function (c) { return '<button class="chip' + (st.status === c[0] ? ' aktif' : '') + '" data-s="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div class="daftar" id="daftarG"></div>';
        gambar();
        ctx.on('input', '#cari', U.debounce(function () { st.cari = U.$('#cari', ctx.el).value; gambar(); }, 150));
        ctx.on('click', '[data-s]', function (e, t) { st.status = t.getAttribute('data-s'); U.$$('[data-s]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); gambar(); });
      });
    }
  });
  function detailGuru(ctx, id) {
    return Q('admin.guru.detail', { id: id }).then(function (d) {
      if (ctx.basi()) return;
      var g = d.guru;
      ctx.el.innerHTML = '<div class="kartu kolom" style="gap:6px;background:var(--latar)"><div class="baris antara"><span class="h2">' + esc(g.nama) + '</span><span class="pil mono">' + g.id + '</span></div><span class="redup">' + esc(g.sekolah) + '</span>' +
        '<span class="redup kecil" style="border-top:1px solid var(--garis);padding-top:6px">Terdaftar ' + U.tgl(g.dibuat) + ' • Aktif terakhir ' + U.tgl(g.aktif) + '</span></div>' +
        '<div class="kartu kolom" style="gap:10px"><span class="redup kecil">Kode Pemulihan</span><div class="baris antara"><b class="mono" style="font-size:22px">' + esc(g.kode) + '</b><button class="tbl kedua kecil" data-aksi="salin">' + ik('salin', 'kecil') + 'Salin</button></div>' +
        (g.no_hp ? '<a class="tbl wa-garis kecil" target="_blank" rel="noopener" href="' + U.waLink(g.no_hp.replace(/^0/, '62'), 'Halo ' + g.nama + ', kode pemulihan KoreksiPG Anda: ' + g.kode + '\n(Buka aplikasi → "Sudah pernah pakai?" → masukkan kode ini)') + '">' + ik('wa', 'kecil') + 'Kirim ke WhatsApp guru</a>' : '<span class="redup kecil">Guru belum mengisi nomor WhatsApp.</span>') + '</div>' +
        '<div class="kartu teal"><b>' + d.mapel + ' mapel • ' + d.ujian + ' ujian • ' + d.lembar + ' lembar</b><div class="redup kecil" style="margin-top:4px">Kuota: ' + (g.kuota.penuh ? 'tanpa batas' : g.kuota.terpakai + '/' + g.kuota.gratis) + '</div></div>' +
        (d.mirip.length ? '<div class="kartu kuning rapat kecil">' + ik('awas', 'kecil') + ' Ada ' + d.mirip.length + ' akun lain dengan nama & sekolah sama: ' + d.mirip.map(function (m) { return '<a class="tebal" style="text-decoration:underline" href="#/admin/guru/' + m.id + '">' + m.id + '</a>'; }).join(', ') + '</div>' : '') +
        '<h3 class="h3">Riwayat Donasi</h3>' + (d.donasi.length ? '<div class="daftar">' + d.donasi.map(function (x) { return '<a class="daftar-item" href="#/admin/donasi/' + x.id + '"><div class="utama"><b class="mono">' + x.id + '</b><span class="redup kecil">' + U.rp(x.nominal) + ' • ' + U.tgl(x.diajukan) + '</span></div>' + DSTATUS[x.status] + '</a>'; }).join('') + '</div>' : '<p class="redup" style="margin:0">Belum ada donasi.</p>') +
        '<h3 class="h3" style="border-top:1px solid var(--garis);padding-top:14px">Tindakan Admin</h3><div class="isian"><label>Ubah Status</label><select class="masukan" id="st">' + ['GRATIS', 'MENUNGGU_DONASI', 'PENUH', 'NONAKTIF'].map(function (s) { return '<option' + (g.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '<button class="tbl utama penuh" data-aksi="simpanStatus">Simpan Status</button><button class="tbl kedua penuh" data-aksi="resetKuota">' + ik('segarkan') + 'Reset kuota gratis</button>' +
        '<button class="tbl kedua penuh" data-aksi="kodeBaru">' + ik('kunci') + 'Buat kode pemulihan baru</button>' +
        (g.data_ganda ? '' : '<button class="tbl kedua penuh" data-aksi="ganda">Tandai sebagai Data Ganda</button>') +
        '<button class="tbl bahaya penuh" data-aksi="nonaktif">' + ik('awas') + 'Nonaktifkan</button>';
      var ubah = function (p, pesan) { return T('admin.guru.ubah', Object.assign({ id: g.id }, p), { sesudah: [['admin.guru.detail', { id: g.id }]] }).then(function () { Toast.tampil(pesan, 'ok'); R.muatUlang(); }, Toast.galat); };
      ctx.aksi('salin', function () { U.salin(g.kode, 'Kode pemulihan'); });
      ctx.aksi('simpanStatus', function () { ubah({ status: U.$('#st', ctx.el).value }, 'Status disimpan'); });
      ctx.aksi('resetKuota', function () { Lapis.konfirmasi({ judul: 'Reset kuota gratis?', pesan: 'Kuota terpakai ' + g.nama + ' kembali ke 0.', ya: 'Reset' }).then(function (ya) { if (ya) ubah({ reset_kuota: true }, 'Kuota direset'); }); });
      ctx.aksi('kodeBaru', function () { Lapis.konfirmasi({ judul: 'Buat kode baru?', pesan: 'Kode lama tidak berlaku dan guru keluar dari semua HP. Kirim kode baru ke guru.', ya: 'Buat Kode Baru', bahaya: true }).then(function (ya) { if (ya) ubah({ kode_baru: true }, 'Kode baru dibuat'); }); });
      ctx.aksi('ganda', function () { Lapis.konfirmasi({ judul: 'Tandai data ganda?', pesan: 'Akun ini akan dinonaktifkan. Data ujian/hasilnya tetap tersimpan.', ya: 'Tandai', bahaya: true }).then(function (ya) { if (ya) ubah({ data_ganda: true }, 'Ditandai sebagai data ganda'); }); });
      ctx.aksi('nonaktif', function () { Lapis.konfirmasi({ judul: 'Nonaktifkan ' + g.nama + '?', pesan: 'Guru tidak bisa membuka aplikasi sampai diaktifkan lagi.', ya: 'Nonaktifkan', bahaya: true }).then(function (ya) { if (ya) ubah({ status: 'NONAKTIF' }, 'Guru dinonaktifkan'); }); });
    });
  }

  /* ================================================================ W-18 SEMUA DATA */
  R.daftar('admin/data', {
    shell: 'admin', judul: 'Semua Data', aksiAtas: function () { return ''; },
    muat: function () { return [['admin.data.list', { jenis: (HST.adata || {}).jenis || 'ujian' }]]; },
    render: function (ctx) {
      var st = HST.adata = HST.adata || { jenis: 'ujian', cari: '', pilih: {} };
      return Q('admin.data.list', { jenis: st.jenis }).then(function (semua) {
        if (ctx.basi()) return;
        var gambar = function () {
          var cari = st.cari.toLowerCase(), d = semua.filter(function (x) { return !cari || JSON.stringify(x).toLowerCase().indexOf(cari) >= 0; }), n = Object.keys(st.pilih).length;
          U.$('#bar', ctx.el).innerHTML = n ? '<div class="kartu rapat baris antara" style="background:var(--primer);color:#fff;border:0"><b>' + n + ' dipilih</b><div class="baris"><button class="tbl kecil" style="background:#fff;color:var(--teks)" data-aksi="batalPilih">Batal</button><button class="tbl bahaya-penuh kecil" data-aksi="hapus">' + ik('hapus', 'kecil') + 'Hapus</button></div></div>' : '';
          U.$('#daftarX', ctx.el).innerHTML = '<div class="redup kecil">' + d.length + ' data</div>' + (d.length ? d.slice(0, 300).map(function (x) {
            var cek = '<label class="centang" style="min-height:0"><input type="checkbox" data-pilih="' + x.id + '"' + (st.pilih[x.id] ? ' checked' : '') + '></label>';
            return st.jenis === 'ujian'
              ? '<div class="daftar-item">' + cek + '<div class="utama"><span class="h3">' + esc(x.nama) + '</span><span class="redup kecil">' + esc(x.guru) + ' • ' + esc(x.mapel) + ' • ' + esc(x.kelas) + '</span><span class="baris"><span class="pil">' + x.soal + ' soal</span><span class="pil teal">' + x.terkoreksi + ' terkoreksi</span></span></div></div>'
              : '<div class="daftar-item">' + cek + '<div class="utama"><span class="h3">' + esc(x.nama) + '</span><span class="redup kecil">' + esc(x.ujian) + ' • ' + esc(x.guru) + ' • ' + U.tgl(x.waktu) + '</span></div><span class="nilai-besar ' + U.kelasNilai(x.nilai) + '" style="font-size:18px">' + U.angka(x.nilai) + '</span></div>';
          }).join('') : kosong('data', 'Belum ada data', ''));
        };
        ctx.el.innerHTML = '<div class="segmen" id="seg"><button data-j="ujian" class="' + (st.jenis === 'ujian' ? 'aktif' : '') + '">Ujian</button><button data-j="hasil" class="' + (st.jenis === 'hasil' ? 'aktif' : '') + '">Hasil</button></div>' +
          '<div class="ber-ikon">' + ik('cari') + '<input class="masukan" id="cari" placeholder="Cari" value="' + esc(st.cari) + '"></div><div id="bar"></div><div class="daftar" id="daftarX"></div>';
        gambar();
        ctx.on('click', '[data-j]', function (e, t) { st.jenis = t.getAttribute('data-j'); st.pilih = {}; R.muatUlang(); });
        ctx.on('input', '#cari', U.debounce(function () { st.cari = U.$('#cari', ctx.el).value; gambar(); }, 150));
        ctx.on('change', '[data-pilih]', function (e, t) { var id = t.getAttribute('data-pilih'); if (t.checked) st.pilih[id] = 1; else delete st.pilih[id]; gambar(); });
        ctx.aksi('batalPilih', function () { st.pilih = {}; gambar(); });
        ctx.aksi('hapus', function () {
          var ids = Object.keys(st.pilih);
          var l = Lapis.buka('<div class="lingkar-ikon" style="background:var(--err-muda);color:var(--err)">' + ik('awas', 'besar') + '</div><h3 class="h2">Hapus ' + ids.length + ' ' + st.jenis + '?</h3><p class="redup" style="margin:0">Data yang dihapus tidak bisa dikembalikan' + (st.jenis === 'ujian' ? ', termasuk semua hasilnya' : '') + '. Ketik <b>HAPUS</b> untuk konfirmasi.</p>' +
            '<input class="masukan tengah-teks" id="ketik" autocapitalize="characters" autofocus><div class="aksi dua"><button class="tbl kedua" data-tutup>Batal</button><button class="tbl bahaya-penuh" data-h disabled>Hapus</button></div>', { tengah: true });
          U.$('#ketik', l.el).oninput = function () { U.$('[data-h]', l.el).disabled = this.value.trim().toUpperCase() !== 'HAPUS'; };
          U.$('[data-h]', l.el).onclick = function () { l.tutup(); T('admin.data.hapus', { jenis: st.jenis, ids: ids }, { sesudah: [['admin.data.list', { jenis: st.jenis }]] }).then(function (r) { st.pilih = {}; Toast.tampil(r.dihapus + ' data dihapus', 'ok'); R.muatUlang(); }, Toast.galat); };
        });
      });
    }
  });

  /* ================================================================ W-19 PENGATURAN */
  R.daftar('admin/pengaturan', {
    shell: 'admin', judul: 'Pengaturan', aksiAtas: function () { return ''; }, jangkarDiam: true,
    muat: function () { return [['admin.pengaturan', {}]]; },
    render: function (ctx) {
      return Q('admin.pengaturan').then(function (d) {
        if (ctx.basi()) return;
        var s = d.set, r = d.rahasia;
        var bagian = function (judul, isi) { return '<section class="kartu kolom" style="gap:12px"><h3 class="h3">' + judul + '</h3>' + isi + '</section>'; };
        var isian = function (id, label, val, attr) { return '<div class="isian"><label for="' + id + '">' + label + '</label><input class="masukan" id="' + id + '" value="' + esc(val) + '" ' + (attr || '') + '></div>'; };
        ctx.el.innerHTML =
          bagian('Kunci AI (Gemini)', '<p class="redup kecil" style="margin:0">Dipakai server untuk membaca foto lembar jawaban. Buat gratis di <a class="tautan" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. Kunci disimpan di Script Properties dan tidak pernah dikirim ke HP guru.</p>' +
            '<div class="baris antara"><span class="redup">Status</span>' + (r.GEMINI_API_KEY.ada ? '<span class="pil ok">Terpasang · ' + esc(r.GEMINI_API_KEY.samar) + '</span>' : '<span class="pil err">Belum diisi</span>') + '</div>' +
            '<div class="isian"><label for="aiKey">API key baru</label><input class="masukan mono" type="password" id="aiKey" autocomplete="off" placeholder="' + (r.GEMINI_API_KEY.ada ? esc(r.GEMINI_API_KEY.samar) + ' (kosongkan bila tidak diganti)' : 'AQ.… atau AIza…') + '"></div>' +
            isian('aiModel', 'Model', r.GEMINI_MODEL.nilai, 'class="masukan mono" spellcheck="false"') + '<div class="bantuan">Bawaan: gemini-2.5-flash. Ganti bila Google merilis model baru.</div>' +
            '<div class="grid2"><button class="tbl utama" data-aksi="simpanAI">Simpan</button><button class="tbl kedua" data-aksi="ujiAI"' + (r.GEMINI_API_KEY.ada ? '' : ' disabled') + '>' + ik('centang', 'kecil') + 'Uji Kunci AI</button></div><div id="hasilUjiAI"></div>') +
          bagian('Kuota & Donasi', '<div class="grid2">' + isian('kuota_gratis', 'Kuota Gratis', s.kuota_gratis, 'inputmode="numeric"') + isian('nominal_donasi', 'Nominal Donasi (Rp)', s.nominal_donasi, 'inputmode="numeric"') + '</div>') +
          bagian('Rekening', isian('bank_nama', 'Nama Bank', s.bank_nama, 'placeholder="Mis. BSI"') + isian('rekening_no', 'No. Rekening', s.rekening_no, 'inputmode="numeric"') + isian('rekening_nama', 'Atas Nama', s.rekening_nama) +
            '<div class="baris antara"><span>QRIS</span>' + (s.qris_id ? '<span class="pil ok">Terpasang</span>' : '<span class="pil">Belum ada</span>') + '</div><label class="zona-unggah">' + ik('unggah') + '<span>Unggah gambar QRIS</span><input type="file" accept="image/*" hidden id="inQris"></label>' +
            (s.qris_id ? '<button class="tbl bahaya kecil" data-aksi="hapusQris">Hapus QRIS</button>' : '')) +
          bagian('WhatsApp Admin', isian('wa_admin', 'No. WhatsApp Admin', s.wa_admin, 'inputmode="tel" placeholder="6281234567890"') + '<div class="bantuan">Dipakai untuk tombol konfirmasi donasi dan "Hubungi Admin".</div>' +
            (s.wa_admin ? '<a class="tbl wa-garis kecil" target="_blank" rel="noopener" href="' + U.waLink(s.wa_admin, 'Tes tautan WhatsApp KoreksiPG') + '">' + ik('wa', 'kecil') + 'Uji Tautan WhatsApp</a>' : '')) +
          bagian('Aplikasi', isian('nama_aplikasi', 'Nama Aplikasi', s.nama_aplikasi) + '<button class="tbl utama penuh" data-aksi="simpan">Simpan Pengaturan</button>') +
          bagian('Keamanan', '<div class="isian"><label>Sandi admin lama</label><input class="masukan" type="password" id="sLama" autocomplete="current-password"></div><div class="isian"><label>Sandi baru (min. 10, huruf + angka)</label><input class="masukan" type="password" id="sBaru" autocomplete="new-password"></div><button class="tbl kedua penuh" data-aksi="sandi">' + ik('kunci') + 'Ganti Sandi Admin</button>') +
          bagian('Arsip & Cadangan', '<button class="tbl kedua penuh" data-aksi="cadang">' + ik('data') + 'Cadangkan Database Sekarang</button><div class="redup kecil">Terakhir: ' + (s.terakhir_cadangan ? U.tgl(s.terakhir_cadangan) : 'belum pernah') + '</div>' +
            '<div class="isian"><label>Hapus foto lembar jawaban sebelum tanggal</label><div class="baris"><input class="masukan" type="date" id="tglArsip" style="flex:1"><button class="tbl bahaya kecil" data-aksi="arsip">Hapus</button></div><div class="bantuan">Foto dipindah ke Sampah Drive. Nilai tetap tersimpan.</div></div>' +
            '<button class="tbl kedua penuh" data-aksi="cache">' + ik('segarkan') + 'Bersihkan Cache Server</button><div class="bantuan">Pakai setelah mengedit data langsung di Google Sheets.</div>' +
            '<a class="tbl hantu" target="_blank" rel="noopener" href="' + esc(d.spreadsheet_url) + '">' + ik('data', 'kecil') + 'Buka spreadsheet database</a>') +
          bagian('Impor dari Spreadsheet KoreksiPG Lain', '<p class="redup kecil" style="margin:0">Untuk pindah server/akun: tempel URL spreadsheet database KoreksiPG lama (akun Google yang sama). Sumber hanya dibaca, aman diulang, data yang sudah ada tidak dobel.</p>' +
            '<input class="masukan" id="sumber" placeholder="https://docs.google.com/spreadsheets/d/…">' +
            '<label class="centang"><input type="checkbox" id="timpa"> Perbarui data yang sudah ada (bawaan: dilewati)</label>' +
            '<div class="grid2"><button class="tbl kedua" data-aksi="pindai">Pindai (uji)</button><button class="tbl utama" data-aksi="impor">Jalankan Impor</button></div><div id="hasilImpor"></div>') +
          '<div class="redup kecil tengah-teks">Server v' + esc(d.versi) + ' · Frontend v' + esc((window.CONFIG || {}).APP_VERSION || '') + '</div>';
        var v = function (id) { return U.$('#' + id, ctx.el).value.trim(); };
        ctx.aksi('simpanAI', function (t) {
          var key = v('aiKey'), model = v('aiModel'), tugas = [];
          if (key) tugas.push(function () { return API.panggil('admin.rahasia.simpan', { kunci: 'GEMINI_API_KEY', nilai: key }); });
          if (model && model !== r.GEMINI_MODEL.nilai) tugas.push(function () { return API.panggil('admin.rahasia.simpan', { kunci: 'GEMINI_MODEL', nilai: model }); });
          if (!tugas.length) { Toast.tampil('Tidak ada yang berubah.', 'info'); return; }
          t.disabled = true;
          tugas.reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () { U.$('#aiKey', ctx.el).value = ''; Toast.tampil('Kunci AI tersimpan', 'ok'); Q('admin.pengaturan', {}, { paksa: true }).then(function () { R.muatUlang(); }); }, function (e) { t.disabled = false; Toast.galat(e); });
        });
        ctx.aksi('ujiAI', function (t) {
          var w = U.$('#hasilUjiAI', ctx.el); t.disabled = true; w.innerHTML = '<div class="baris redup kecil"><span class="putar"></span> Menghubungi Gemini…</div>';
          API.panggil('admin.ai.uji', {}, { bukanTulis: true, diam: true }).then(function (h) {
            t.disabled = false; w.innerHTML = '<div class="kartu teal rapat baris kecil">' + ik('centang') + '<span><b>Kunci AI berfungsi.</b> Model ' + esc(h.model) + ' menjawab "' + esc(h.jawaban) + '" dalam ' + (h.ms / 1000).toFixed(1) + ' dtk.</span></div>';
          }, function (e) { t.disabled = false; w.innerHTML = '<div class="kartu rapat baris kecil" style="background:var(--err-muda);color:var(--err-teks);border-color:#FECACA">' + ik('awas') + '<span></span></div>'; w.querySelector('span').textContent = e.message; });
        });
        ctx.aksi('simpan', function (t) {
          var set = {}; ['kuota_gratis', 'nominal_donasi', 'bank_nama', 'rekening_no', 'rekening_nama', 'wa_admin', 'nama_aplikasi'].forEach(function (k) { set[k] = v(k); });
          t.disabled = true;
          T('admin.pengaturan.simpan', { set: set }, { sesudah: [['admin.pengaturan', {}]] }).then(function () { Toast.tampil('Pengaturan tersimpan', 'ok'); R.muatUlang(); }, function (e) { t.disabled = false; Toast.galat(e); });
        });
        ctx.on('change', '#inQris', function (e, t) {
          var f = t.files[0]; if (!f) return;
          U.kompres(f, 1000, 0.9).then(function (g) { return T('admin.qris.unggah', { gambar: g, mime: 'image/jpeg' }, { sesudah: [['admin.pengaturan', {}]] }); }).then(function () { Toast.tampil('QRIS terpasang', 'ok'); R.muatUlang(); }, Toast.galat);
        });
        ctx.aksi('hapusQris', function () { T('admin.qris.unggah', { hapus: true }, { sesudah: [['admin.pengaturan', {}]] }).then(function () { R.muatUlang(); }, Toast.galat); });
        ctx.aksi('sandi', function () {
          API.panggil('admin.sandi.ganti', { lama: U.$('#sLama', ctx.el).value, baru: U.$('#sBaru', ctx.el).value }, { bukanTulis: true }).then(function (r2) { Sesi.simpanAdmin(r2.token); U.$('#sLama', ctx.el).value = U.$('#sBaru', ctx.el).value = ''; Toast.tampil('Sandi admin diganti. Simpan sandi baru Anda.', 'ok'); }, Toast.galat);
        });
        ctx.aksi('cadang', function (t) { t.disabled = true; API.panggil('admin.cadangkan', {}).then(function (r2) { Toast.tampil('Cadangan dibuat: ' + r2.nama, 'ok'); R.muatUlang(); }, function (e) { t.disabled = false; Toast.galat(e); }); });
        ctx.aksi('arsip', function () {
          var tg = v('tglArsip'); if (!tg) { Toast.tampil('Pilih tanggal dulu.', 'err'); return; }
          Lapis.konfirmasi({ judul: 'Hapus foto sebelum ' + U.tgl(tg) + '?', pesan: 'Foto lembar jawaban lama dipindah ke Sampah Google Drive. Nilai siswa tidak terhapus.', ya: 'Hapus Foto', bahaya: true }).then(function (ya) {
            if (ya) API.panggil('admin.arsip.hapus', { sebelum: tg }, { bukanTulis: true }).then(function (r2) { Toast.tampil(r2.dihapus + ' foto dipindah ke Sampah' + (r2.selesai ? '' : ' (jalankan lagi untuk sisanya)'), 'ok'); }, Toast.galat);
          });
        });
        ctx.aksi('cache', function () { API.panggil('admin.cache.bersihkan', {}).then(function () { Data.hapusSemua(); Toast.tampil('Cache server dibersihkan', 'ok'); }, Toast.galat); });
        var impor = function (dry, t) {
          var src = v('sumber'); if (!src) { Toast.tampil('Tempel URL spreadsheet sumber.', 'err'); return; }
          t.disabled = true; t.innerHTML = '<span class="putar"></span>';
          API.panggil('admin.impor', { sumber: src, dryRun: dry, timpa: U.$('#timpa', ctx.el).checked }, { batasMs: 330000, bukanTulis: dry }).then(function (h) {
            t.disabled = false; t.textContent = dry ? 'Pindai (uji)' : 'Jalankan Impor';
            U.$('#hasilImpor', ctx.el).innerHTML = '<div class="kolom" style="gap:8px"><b>' + (h.dryRun ? 'Hasil pindai (belum ada yang ditulis)' : 'Impor selesai') + ' — ' + esc(h.sumber.nama) + '</b><div class="tabel-bungkus"><table class="tabel"><tr><th>Data</th><th>Sumber</th><th>Tambah</th><th>Perbarui</th><th>Lewati</th></tr>' +
              Object.keys(h.laporan).map(function (k) { var x = h.laporan[k]; return '<tr><td>' + k + '</td><td>' + x.sumber + '</td><td>' + x.ditambah + '</td><td>' + x.diperbarui + '</td><td>' + x.dilewati + '</td></tr>'; }).join('') + '</table></div>' +
              (h.peringatan.length ? '<div class="kartu kuning rapat kecil">' + h.peringatan.map(esc).join('<br>') + '</div>' : '') + '</div>';
          }, function (e) { t.disabled = false; t.textContent = dry ? 'Pindai (uji)' : 'Jalankan Impor'; Toast.galat(e); });
        };
        ctx.aksi('pindai', function (t) { impor(true, t); });
        ctx.aksi('impor', function (t) { Lapis.konfirmasi({ judul: 'Jalankan impor?', pesan: 'Data dari spreadsheet sumber akan ditambahkan ke database ini. Aman diulang.', ya: 'Jalankan' }).then(function (ya) { if (ya) impor(false, t); }); });
      });
    }
  });
})();
