/* KoreksiPG — kamera.js
 * Kamera belakang (getUserMedia) dengan cadangan input foto bawaan HP, kompresi,
 * dan antrean koreksi (maks. 2 foto diproses AI bersamaan, urutan tetap). */
(function () {
  'use strict';
  var Kamera = window.Kamera = {
    stream: null, track: null, senter: false,
    didukung: function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext; },
    nyalakan: function (video) {
      if (!Kamera.didukung()) return Promise.reject(new Error('Kamera langsung tidak didukung browser ini. Pakai tombol Galeri atau Ambil Foto.'));
      Kamera.matikan();
      return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(function (s) {
        Kamera.stream = s; Kamera.track = s.getVideoTracks()[0]; Kamera.senter = false;
        video.srcObject = s; video.setAttribute('playsinline', ''); video.muted = true;
        return video.play().then(function () { return Kamera.bisaSenter(); });
      });
    },
    bisaSenter: function () { try { var c = Kamera.track && Kamera.track.getCapabilities && Kamera.track.getCapabilities(); return !!(c && c.torch); } catch (e) { return false; } },
    alihSenter: function () {
      if (!Kamera.track) return Promise.resolve(false);
      Kamera.senter = !Kamera.senter;
      return Kamera.track.applyConstraints({ advanced: [{ torch: Kamera.senter }] }).then(function () { return Kamera.senter; }, function () { Kamera.senter = false; return false; });
    },
    matikan: function () { if (Kamera.stream) Kamera.stream.getTracks().forEach(function (t) { t.stop(); }); Kamera.stream = null; Kamera.track = null; },
    jepret: function (video) {
      if (!video.videoWidth) return Promise.reject(new Error('Kamera belum siap.'));
      return U.kompres(video, 2048, 0.85);   // cukup tajam agar huruf kecil a–d di LJK terbaca AI
    }
  };

  /* Antrean koreksi satu sesi (satu ujian) */
  var Koreksi = window.Koreksi = {
    ujian: null, item: [], jalan: 0, MAKS: 2, idx: 0, seq: 0, sudahLapor: {},
    mulai: function (ujian) { if (!Koreksi.ujian || Koreksi.ujian.id !== ujian.id) { Koreksi.ujian = ujian; Koreksi.item = []; Koreksi.idx = 0; } },
    tambah: function (dataUrl) {
      var it = { id: ++Koreksi.seq, foto: dataUrl, status: 'antre', pesan: '', hasil: null };
      Koreksi.item.push(it); Koreksi.proses(); Koreksi.berubah(); return it;
    },
    tambahBerkas: function (files) {
      Array.prototype.slice.call(files || [], 0, 10).forEach(function (f) {
        var it = { id: ++Koreksi.seq, foto: null, status: 'kompres', pesan: '', hasil: null };
        Koreksi.item.push(it); Koreksi.berubah();
        U.kompres(f, 2048, 0.85).then(function (d) { it.foto = d; it.status = 'antre'; Koreksi.proses(); Koreksi.berubah(); },
          function (e) { it.status = 'gagal'; it.pesan = e.message; Koreksi.berubah(); });
      });
    },
    proses: function () {
      while (Koreksi.jalan < Koreksi.MAKS) {
        var it = Koreksi.item.filter(function (x) { return x.status === 'antre'; })[0]; if (!it) return;
        (function (it) {
          it.status = 'kirim'; Koreksi.jalan++; Koreksi.berubah();
          var uj = Koreksi.ujian;
          API.panggil('koreksi.proses', { ujian_id: uj.id, foto: it.foto }, { diam: true, bukanTulis: true, batasMs: 90000 }).then(function (h) {
            if (Koreksi.ujian !== uj) return;
            it.status = 'siap'; it.hasil = h; it.jawaban = h.jawaban; it.siswa_id = h.siswa ? h.siswa.id : ''; it.nama = h.siswa ? h.siswa.nama : (h.ai.nama || ''); it.nis = h.ai.nis || '';
          }, function (e) {
            it.status = 'gagal'; it.pesan = e.message; it.kode = e.code;
            if (!Koreksi.sudahLapor[e.code + e.message]) { Koreksi.sudahLapor[e.code + e.message] = 1; Toast.tampil(e.message, 'err', 6000); }   // alasan gagal langsung terlihat
            if (e.code === 'KUOTA_HABIS') { Koreksi.item.forEach(function (x) { if (x.status === 'antre') { x.status = 'tahan'; x.pesan = 'Kuota habis'; } }); Donasi.buka(); }
          }).then(function () { Koreksi.jalan--; Koreksi.berubah(); Koreksi.proses(); });
        })(it);
      }
    },
    ulang: function (id) { var it = Koreksi.item.filter(function (x) { return x.id === id; })[0]; if (it && it.foto) { it.status = 'antre'; it.pesan = ''; Koreksi.proses(); Koreksi.berubah(); } },
    lanjutTahan: function () { Koreksi.item.forEach(function (x) { if (x.status === 'tahan') x.status = 'antre'; }); Koreksi.proses(); Koreksi.berubah(); },
    hapus: function (id) { Koreksi.item = Koreksi.item.filter(function (x) { return x.id !== id; }); Koreksi.berubah(); },
    siap: function () { return Koreksi.item.filter(function (x) { return x.status === 'siap'; }); },
    sibuk: function () { return Koreksi.item.filter(function (x) { return x.status === 'antre' || x.status === 'kirim' || x.status === 'kompres'; }).length; },
    pendengar: null,
    berubah: function () { if (Koreksi.pendengar) Koreksi.pendengar(); }
  };
})();
