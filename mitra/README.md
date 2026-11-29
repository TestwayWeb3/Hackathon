# Pasar Terbuka — Mitra: Antar Desa

Situs mitra **lintas origin** untuk Pasar Terbuka (hackathon agentic-web). Berbeda folder
*and* kalau di-host, berbeda origin dari `toko-1/`, jadi panggilan asisten toko ke sini
benar-benar melewati batas situs: kartu izin pengunjung, `allowed_peers` milik pemanggil,
dan jembatan aksi di origin situs ini.

Jaringan: `antar_desa`. Front man: `asisten_antar_desa`.

URL publik:

```
https://testwayweb3.github.io/Hackathon/mitra/antar_desa
```

Runtime membaca `<base>/agent-manifest.json` lalu network bernama segmen path terakhir
(`antar_desa`), jadi base-nya folder `mitra/` dan nama jaringannya harus `antar_desa`.

## Jalankan

```powershell
node "C:/Users/Aris Widiyanto/OpenBot/Shared/agentic-web/skills/agentify-website/scripts/serve_site.mjs" "C:/Users/Aris Widiyanto/OpenBot/Shared/pasar-terbuka/mitra" --host localhost --port 8091
```

Buka `http://localhost:8091/`. Untuk menguji dari toko-1 di mesin sendiri, pakai host
berbeda (`127.0.0.1`) untuk toko-1 dan `localhost` untuk mitra, lalu ganti URL mitra di
toko-1 ke `http://localhost:8091/antar_desa` sementara, dan build ulang.

## Berkas wajib (spesifikasi agentic-web)

| Berkas | Isi |
|--------|-----|
| `agent-manifest.json` | jaringan `antar_desa`, front man `asisten_antar_desa`, `allowed_peers: ["https://testwayweb3.github.io"]`, `peer_policy.mode: closed`, 2 `agentTools` |
| `antar_desa.network.json` | hasil build dari `antar_desa.hocon` (jangan diedit tangan) |
| `links.json` | ekspor jaringan sendiri; tidak mengimpor jaringan lain |
| `bridge/bridge-actions.js` | bacaan yang dibagikan ke toko-1: `get_site_state`, `quote_shipping` |

## Validasi

```powershell
node ".../scripts/build_network.mjs" antar_desa.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

`--check` keluar dengan 0 error dan **1 warning yang disengaja**: manifest mencantumkan
`https://testwayweb3.github.io` di `allowed_peers` (diminta kontrak lintas-origin), padahal
tidak ada agen di sini yang memanggil jaringan di origin itu. Warning itu tidak bisa hilang
tanpa menghapus `allowed_peers`, dan menghapusnya melanggar kontrak. Suite: 8 tes lulus.

## Dua aksi agen

| Aksi | Efek | Perilaku |
|------|------|----------|
| `get_site_state` | read | daftar kota + tarif per kg + estimasi hari, aturan kiriman, alamat gudang, telepon, jam buka, tautan toko mitra, hasil hitung terakhir di tab ini |
| `quote_shipping` | read | hitung ongkir satu kota + satu berat bulat; menolak kota di luar daftar dan berat di luar 1–25 kg |

Keduanya `read` dan tidak memesan apa pun. Tidak ada aksi yang tidak bisa dibatalkan, jadi
`site.js` tidak punya dialog konfirmasi sendiri; kalau runtime tetap meminta konfirmasi,
kartu bawaan runtime yang dipakai.

Jembatan aksi membagikan **kedua** aksi itu ke origin persis
`https://testwayweb3.github.io` (`BridgeActions.CALLERS`), bukan `*`.

## BYOK

Tidak ada kunci API di berkas mana pun. Runtime membaca kunci dari kolom
**Pengaturan model AI** di browser pengunjung. Router default:
`https://api.otari.ai/api/v1`. Tanpa kunci, halaman tetap bisa dipakai langsung (tabel
tarif, penghitung ongkir, kontak).

## Data

Semua kota, tarif, estimasi hari, aturan, alamat, dan nomor telepon di sini **fiktif**.
Data contoh untuk demo hackathon, bukan tarif pengiriman sungguhan, dan tidak ada
pengiriman nyata. Halaman juga menyatakannya di bagian atas.

## Struktur

```
index.html
favicon.svg
agent-manifest.json
antar_desa.network.json
antar_desa.hocon
links.json
agent-mcp.json
.well-known/nsdeploy.json
.well-known/nsdeploy-agent.json
runtime/        (salinan tak berubah dari skills/agentify-website/runtime)
bridge/         (dibuat oleh build, kecuali bridge-actions.js)
script.js  site-actions.js  site.js  styles.css
tests/
```
