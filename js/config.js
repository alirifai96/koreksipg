/* KoreksiPG — satu-satunya pengaturan frontend.
   Ganti GAS_API_URL dengan URL Aplikasi web (berakhiran /exec) dari Google Apps Script.
   URL ini bukan rahasia; keamanan dijaga token di server. */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbyg5Txp_SEyA2aOcIrk3-sTflGEyfNIkVHMl5c5wIOpoe5OxNdZ5ugsR9FXhF9E5dhPTA/exec',
  APP_VERSION: '1.0.0'
};