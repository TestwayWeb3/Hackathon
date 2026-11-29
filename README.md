# Pasar Terbuka

Situs agenifikasi untuk hackathon [Cognizant Agentic Web](https://cognizant-agenticweb.devpost.com/).
Toko lokal berjalan penuh di browser, dengan asisten yang bisa membaca menu, menulis
keranjang, dan membuat pesanan setelah pengunjung menyetujui.

Submission idenya: **ekonomi nyata antar situs** — toko UMKM yang bisa ditemukan dan
dipesan oleh agent mana pun tanpa platform perantara, dengan konsen eksplisit di setiap
tindakan yang tidak bisa dibatalkan.

## Status

| Bagian | Status |
|---|---|
| Toko #1 (Sambal Ibu Tini), `toko-1/` | validator bersih, 18 tes lulus |
| Mitra `antar_desa`, `mitra/` | validator bersih, 8 tes lulus |
| Toko #2 dan #3 | belum dibuat |
| Delivery desk lintas origin | jalan: toko-1 memanggil `antar_desa` di GitHub Pages setelah pengunjung setuju |
| Deploy publik | ya — `https://testwayweb3.github.io/Hackathon/toko-1/` dan `https://testwayweb3.github.io/Hackathon/mitra/antar_desa` |
| Video demo (wajib manusia) | belum direkam |

## Jalankan

Butuh Node.js 18+. Runtime browser disalin dari skill resmi `agentify-website`, jadi
tidak perlu instalasi paket.

```powershell
# toko-1
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs toko-1 --host 127.0.0.1 --port 8090
# mitra, host lain supaya origin-nya berbeda
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs mitra --host localhost --port 8091
```

Buka `http://127.0.0.1:8090/`.

Untuk menguji panggilan lintas origin di mesin sendiri, ubah dulu `allowed_peers` di
`toko-1/agent-manifest.json` ke `["http://localhost:8091"]`, `tools` +
`link_labels` di `toko_sambal_tini.hocon` ke `http://localhost:8091/antar_desa`, dan
`links.json` ke URL yang sama, lalu build ulang. Kembalikan ke URL GitHub Pages sebelum
commit.

Atau, kalau hanya ingin melihat satu halaman tanpa runtime agen, layani folder itu dengan
server statis apa pun:

```powershell
npx --yes serve toko-1 -l 8090
```

Buka `http://127.0.0.1:8090/`.

## Berkas wajib spesifikasi

| Berkas | Isi |
|---|---|
| `toko-1/agent-manifest.json` | jaringan `toko_sambal_tini`, front man `asisten_sambal_tini`, `allowed_peers: ["https://testwayweb3.github.io"]`, `peer_policy.mode: closed` |
| `toko-1/toko_sambal_tini.network.json` | hasil build dari `toko_sambal_tini.hocon` — jangan diedit tangan |
| `toko-1/links.json` | ekspor jaringan sendiri + impor mitra `antar_desa` |
| `mitra/agent-manifest.json` | jaringan `antar_desa`, front man `asisten_antar_desa`, `allowed_peers: ["https://testwayweb3.github.io"]`, `peer_policy.mode: closed` |
| `mitra/antar_desa.network.json` | hasil build dari `antar_desa.hocon` — jangan diedit tangan |
| `mitra/bridge/bridge-actions.js` | bacaan yang dibagikan ke toko-1: `get_site_state`, `quote_shipping` |

## Validasi

```powershell
cd toko-1
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_sambal_tini.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"

cd ../mitra
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  antar_desa.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

toko-1 keluar dengan 0 warning dan 0 error; mitra 0 error dan 1 warning sengaja
(`allowed_peers` memuat origin pemanggil yang tidak dipanggil agennya sendiri — itu
kontrak lintas-origin, bukan kesalahan). Suite tes: toko-1 18 lulus, mitra 8 lulus.

## Aksi agen

toko-1, jaringan `toko_sambal_tini`:

| Aksi | Jenis | Perilaku |
|---|---|---|
| `get_store_state` | baca | menu, keranjang + versi, pesanan terakhir, jam buka |
| `add_to_cart` | tulis | hanya saat pengunjung meminta; id menu dibatasi `enum` |
| `place_order` | tidak bisa dibatalkan | dialog konfirmasi di halaman + `expectedVersion` anti-basi |

mitra, jaringan `antar_desa`:

| Aksi | Jenis | Perilaku |
|---|---|---|
| `get_site_state` | baca | daftar kota + tarif per kg + estimasi hari, aturan kiriman, gudang, kontak |
| `quote_shipping` | baca | hitung ongkir satu kota satu berat; menolak kota/berat di luar aturan |

`place_order` menolak `expectedVersion` yang sudah kedaluwarsa, sehingga pesanan tidak
bisa terduplikasi saat percakapan berjalan lama.

## BYOK

Repo ini **tidak berisi kunci API apa pun**. Runtime membaca kunci penyedia model dari
kolom *Pengaturan model AI* di browser pengunjung dan menyimpannya di browser itu.

Router default: `https://api.otari.ai/api/v1`. Tanpa kunci, halaman tetap berfungsi
penuh lewat tombol, formulir, dan keranjang — hanya bagian percakapan agen yang mati.

## Struktur

```
index.html            pengalih ke toko-1/
toko-1/               Toko Sambal Ibu Tini (jaringan toko_sambal_tini)
  agent-manifest.json  toko_sambal_tini.network.json  toko_sambal_tini.hocon
  links.json  agent-mcp.json  .well-known/       (dibuat oleh build)
  runtime/            salinan tak berubah dari skills/agentify-website/runtime
  bridge/             dibuat oleh build
  script.js  site-actions.js  site.js  styles.css  index.html
  tests/
mitra/                Antar Desa (jaringan antar_desa), situs mitra lintas origin
  agent-manifest.json  antar_desa.network.json  antar_desa.hocon
  links.json  agent-mcp.json  .well-known/       (dibuat oleh build)
  runtime/  bridge/  script.js  site-actions.js  site.js  styles.css  index.html
  tests/
video/                naskah video demo
```

`runtime/` **jangan diedit tangan** — salin ulang dari skill kalau perlu diperbarui.

## Sebelum deploy

Mitra `antar_desa` sekarang publik di
`https://testwayweb3.github.io/Hackathon/mitra/antar_desa` (folder `mitra/` di repo ini).
toko-1 sudah memakai URL itu di `agent-manifest.json` (`allowed_peers`), `links.json`, dan
`toko_sambal_tini.hocon` (`tools` + `link_labels`).

1. Build ulang setiap kali `.hocon` atau manifest berubah:
   - `build_network.mjs toko_sambal_tini.hocon --manifest agent-manifest.json` di `toko-1/`
   - `build_network.mjs antar_desa.hocon --manifest agent-manifest.json` di `mitra/`
2. Host sebagai statis (GitHub Pages, Netlify, atau Vercel). Berkas publik sudah membawa
   header CORS yang dibutuhkan.
3. Jalankan `check_partner.mjs` pada URL mitra, dengan `--origin` situs pemanggil, setelah
   keduanya online.
4. Jalankan skrip validasi compliance resmi hackathon begitu repo panitia merilisnya.

## Batas yang belum tertutup

Panggilan lintas-origin **belum diuji end-to-end lewat klik nyata di browser** dengan
kunci API milik pengunjung. Yang sudah terbukti hanya lapisan-lapisan di bawahnya:

| Sudah terbukti | Belum terbukti |
|---|---|
| Runtime policy lolos (`bridge-actions.js` hanya melayani `allowed_peers`) | Percakapan agen nyata dari `toko-1` ke `mitra/antar_desa` di dua origin berbeda |
| `build_network.mjs --check` bersih di kedua situs | Model membaca `quote_shipping` lalu menjawab pengunjung |
| Tes: toko-1 18/18, mitra 8/8 | Konsen pengunjung dan hasil panggilan lewat UI runtime |
| `check_partner.mjs --origin https://testwayweb3.github.io` → `OK: can be called` | — |
| Berkas publik 200 (manifest, network, links, bridge) | — |

Artinya: kontrak, build, dan penyajian publiknya sudah diuji; percakapan penuh
agen-ke-agen di browser belum. Uji itu butuh kunci API pengunjung dan satu sesi manusia
di depan layar.

## Data

Semua toko, menu, harga, alamat, dan nomor telepon di sini **fiktif**. Pesanan
disimulasikan: tidak ada pembayaran dan tidak ada pengiriman nyata.
