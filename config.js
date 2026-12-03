// ================== SATU-SATUNYA YANG PERLU DIGANTI ==================
// Tempel URL Web App Apps Script Anda (yang berakhiran /exec) di antara tanda kutip.
const API_URL = 'https://script.google.com/macros/s/AKfycbwBlYJpYhayx71O8XV_f7vxj1OaT9ozrR_VTdH2GW7KeohM3kUX7t1J84iOQu3yUhmZLg/exec';
// =====================================================================

// Memanggil fungsi di Apps Script. Otomatis mencoba ulang kalau sinyal putus / server sibuk.
async function api(action, ...args) {
  if (!API_URL || API_URL.indexOf('GANTI_') >= 0) throw new Error('API_URL di config.js belum diisi.');
  const tries = 3;
  let last = '';
  for (let i = 0; i < tries; i++) {
    apiStatus(i ? 'Menghubungkan ulang ke server... (percobaan ' + (i + 1) + ' dari ' + tries + ')' : '');
    let res;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      res = await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain;charset=utf-8'}, // text/plain supaya tidak kena blokir CORS
        body: JSON.stringify({action: action, args: args}),
        signal: ctrl.signal
      });
      clearTimeout(timer);
    } catch (e) {
      last = e.name === 'AbortError' ? 'server tidak menjawab dalam 25 detik'
        : 'koneksi ke Apps Script ditolak (cek akses deployment = "Siapa saja")';
      await wait(1500 * (i + 1));
      continue;
    }
    let j;
    try { j = await res.json(); }
    catch (e) {
      // Biasanya Google mengembalikan halaman login/HTML -> akses deployment belum "Siapa saja"
      apiStatus('');
      throw new Error('Server Apps Script belum bisa diakses publik (HTTP ' + res.status + '). ' +
        'Trainer: buka Deploy > Kelola deployment, set akses "Siapa saja" dan deploy Versi baru.');
    }
    apiStatus('');
    if (j.ok) return j.data;
    if (/sibuk|busy|lock|timed out|service invoked too many/i.test(j.error || '') && i < tries - 1) {
      last = j.error; await wait(1500 * (i + 1)); continue;
    }
    throw new Error(j.error || 'Terjadi kesalahan di server.');
  }
  apiStatus('');
  throw new Error((navigator.onLine === false ? 'Koneksi internet terputus.' : 'Gagal terhubung ke server: ' + last + '.') +
    ' Jawaban Anda tetap tersimpan di perangkat ini, silakan coba lagi.');
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

// Pesan kecil di pojok bawah saat sedang mencoba ulang
function apiStatus(msg) {
  let el = document.getElementById('apistatus');
  if (!el) {
    el = document.createElement('div'); el.id = 'apistatus';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;background:#29251E;color:#F5F2EA;padding:10px 14px;border-radius:8px;font:14px Arial;display:none;z-index:9;text-align:center';
    document.body.appendChild(el);
  }
  el.textContent = msg; el.style.display = msg ? 'block' : 'none';
}

// "Membangunkan" Apps Script saat halaman dibuka supaya permintaan pertama tidak lambat
try { fetch(API_URL + '?api=ping').catch(() => {}); } catch (e) {}

function newId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
