// ================== SATU-SATUNYA YANG PERLU DIGANTI ==================
// Tempel URL Web App Apps Script Anda (yang berakhiran /exec) di antara tanda kutip.
const API_URL = 'https://script.google.com/macros/s/AKfycbwBlYJpYhayx71O8XV_f7vxj1OaT9ozrR_VTdH2GW7KeohM3kUX7t1J84iOQu3yUhmZLg/exec';
// =====================================================================

// Memanggil fungsi di Apps Script. Otomatis mencoba ulang kalau sinyal putus / server sibuk.
async function api(action, ...args) {
  if (!API_URL || API_URL.indexOf('GANTI_') >= 0) throw new Error('API_URL di config.js belum diisi.');
  const tries = 3;
  for (let i = 0; i < tries; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 60000);
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain;charset=utf-8'}, // text/plain supaya tidak kena blokir CORS
        body: JSON.stringify({action: action, args: args}),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      const j = await res.json();
      if (j.ok) return j.data;
      const err = new Error(j.error || 'Terjadi kesalahan di server.');
      err.server = true;
      throw err;
    } catch (e) {
      const busy = /sibuk|busy|lock|timed out|service invoked too many/i.test(e.message || '');
      if (e.server && !busy) throw e;            // salah token, nama tidak terdaftar, dll -> jangan diulang
      if (i === tries - 1) {
        throw new Error(navigator.onLine === false
          ? 'Koneksi internet terputus. Jawaban Anda tetap tersimpan di perangkat ini, silakan coba lagi.'
          : (busy ? e.message : 'Gagal terhubung ke server. Jawaban Anda tetap tersimpan di perangkat ini, silakan coba lagi.'));
      }
      await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
}

function newId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
