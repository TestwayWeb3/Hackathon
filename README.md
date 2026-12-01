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
| Toko #2 (Laundry Kilat), `toko-2/` | jaringan `toko_laundry`, validator bersih, 9 tes lulus |
| Toko #3 (Kios Digital), `toko-3/` | jaringan `toko_digital`, validator bersih, 9 tes lulus |
| Mitra `antar_desa`, `mitra/` | validator bersih, 8 tes lulus |
| Delivery desk lintas origin | jalan: toko-1 memanggil mitra di origin kedua yang sudah live |
| Deploy publik | toko-1: `https://testwayweb3.github.io/Hackathon/toko-1/` · mitra: `https://testwayweb-mitra.github.io/` (origin terpisah) |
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

Untuk menguji panggilan lintas origin di mesin sendiri, ubah `mitra_url` di `partner.json`
menjadi `http://localhost:8091/antar_desa`, jalankan `node scripts/sync-partner-url.mjs`,
lalu build ulang toko-1 dan mitra. Setelah selesai, kembalikan nilai aslinya dan jalankan
script + build sekali lagi — jangan commit nilai localhost.

Atau, kalau hanya ingin melihat satu halaman tanpa runtime agen, layani folder itu dengan
server statis apa pun:

```powershell
npx --yes serve toko-1 -l 8090
```

Buka `http://127.0.0.1:8090/`.

## Berkas wajib spesifikasi

| Berkas | Isi |
|---|---|
| `toko-1/agent-manifest.json` | jaringan `toko_sambal_tini`, front man `asisten_sambal_tini`, `allowed_peers: ["https://testwayweb-mitra.github.io"]` (origin mitra), `peer_policy.mode: closed` |
| `toko-1/toko_sambal_tini.network.json` | hasil build dari `toko_sambal_tini.hocon` — jangan diedit tangan |
| `toko-1/links.json` | ekspor jaringan sendiri + impor mitra `antar_desa` |
| `mitra/agent-manifest.json` | jaringan `antar_desa`, front man `asisten_antar_desa`, `allowed_peers: ["https://testwayweb3.github.io"]`, `peer_policy.mode: closed` |
| `mitra/antar_desa.network.json` | hasil build dari `antar_desa.hocon` — jangan diedit tangan |
| `mitra/bridge/bridge-actions.js` | bacaan yang dibagikan ke toko-1: `get_site_state`, `quote_shipping` |

## Validasi

```powershell
cd toko-1
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_sambal_tini.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"

cd ../toko-2
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_laundry.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"

cd ../toko-3
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_digital.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"

cd ../mitra
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  antar_desa.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

toko-1, toko-2 dan toko-3 keluar dengan 0 warning dan 0 error; mitra 0 error dan 1 warning
sengaja (`allowed_peers` memuat origin pemanggil yang tidak dipanggil agennya sendiri — itu
kontrak lintas-origin, bukan kesalahan). Suite tes: toko-1 18, toko-2 9, toko-3 9,
mitra 8 — semuanya lulus.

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
index.html            pemilih situs: toko-1, toko-2, toko-3, dan mitra
toko-1/               Toko Sambal Ibu Tini (jaringan toko_sambal_tini)
  agent-manifest.json  toko_sambal_tini.network.json  toko_sambal_tini.hocon
  links.json  agent-mcp.json  .well-known/       (dibuat oleh build)
  runtime/            salinan tak berubah dari skills/agentify-website/runtime
  bridge/             dibuat oleh build
  script.js  site-actions.js  site.js  styles.css  index.html
  tests/
toko-2/               Laundry Kilat (jaringan toko_laundry), pola berkas sama dengan toko-1
  agent-manifest.json  toko_laundry.network.json  toko_laundry.hocon
  links.json  bridge/  runtime/  tests/  script.js  site-actions.js  site.js  styles.css  index.html
toko-3/               Kios Digital (jaringan toko_digital), produk berlisensi
  agent-manifest.json  toko_digital.network.json  toko_digital.hocon
  links.json  bridge/  runtime/  tests/  script.js  site-actions.js  site.js  styles.css  index.html
mitra/                Antar Desa (jaringan antar_desa); saat deploy jadi repo + origin sendiri
  agent-manifest.json  antar_desa.network.json  antar_desa.hocon
  links.json  agent-mcp.json  .well-known/       (dibuat oleh build)
  runtime/  bridge/  script.js  site-actions.js  site.js  styles.css  index.html
  tests/
  .nojekyll           ikut pindah jadi .nojekyll di akar repo mitra
video/                naskah video demo
partner.json          satu-satunya tempat URL mitra ditulis
scripts/
  sync-partner-url.mjs  salin partner.json ke links.json, hocon, manifest, halaman mitra
.nojekyll             Jekyll mati di repo ini (toko-1 + .well-known)
```

`runtime/` **jangan diedit tangan** — salin ulang dari skill kalau perlu diperbarui.

## Sebelum deploy

Mitra `antar_desa` sudah dipindah ke **origin kedua** (repo GitHub terpisah), bukan subfolder
di `testwayweb3.github.io`. Origin itu live: `https://testwayweb-mitra.github.io/`
(manifest, network, bridge, `.well-known`, `.nojekyll` semua 200, CORS `*`).
Alamatnya ada di **satu tempat**:

```json
partner.json -> "mitra_url": "https://testwayweb-mitra.github.io/antar_desa"
```

Kalau origin itu berubah lagi, ubah nilai di atas, lalu:

```powershell
node scripts/sync-partner-url.mjs
cd toko-1
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_sambal_tini.hocon --manifest agent-manifest.json
```

Script itu menyalin nilai tersebut ke `toko-1/links.json`, `toko-1/toko_sambal_tini.hocon`
(`tools`, `link_labels`, dan nama tool di baris "Cara kerja"),
`toko-1/agent-manifest.json` (`allowed_peers`), `mitra/script.js`, dan `mitra/tests`.
`--check` melaporkan drift tanpa menulis. Build tidak punya variabel untuk `tools` dan
`link_labels`, jadi ini cara satu tempat yang tersedia tanpa abstraksi baru.

Kenapa bukan subfolder: dua repo di akun GitHub yang sama tetap satu origin
(`testwayweb3.github.io`), jadi origin kedua butuh akun GitHub lain dengan repo
`<akun>.github.io`, atau host lain (Netlify/Vercel/Cloudflare Pages).

Bentuk URL mengikuti spesifikasi agentic-web (`references/linking.md`,
`references/bundle_and_hosting.md`): **folder yang memegang `agent-manifest.json`, lalu nama
jaringan**. Repo mitra di-deploy sebagai situs akar, jadi manifest ada di
`https://testwayweb-mitra.github.io/agent-manifest.json` dan halaman di `/`. Jangan pindahkan
isi mitra ke `mitra/antar_desa/`: runtime memotong segmen terakhir sebagai nama jaringan
(`runtime/engine.js` `resolveRemote`, `scripts/check_partner.mjs`), sehingga pemanggil mencari
manifest di folder induknya dan mendapat 404.

`.nojekyll` wajib di **dua repo**: `.nojekyll` di akar repo ini, dan `mitra/.nojekyll` yang
ikut menjadi `.nojekyll` akar repo mitra. Tanpa itu GitHub Pages menjalankan Jekyll dan
membuang direktori bertitik, sehingga `.well-known/nsdeploy-agent.json` jadi 404.

Langkah deploy:
1. Repo origin kedua sudah ada dan live (`testwayweb-mitra/testwayweb-mitra.github.io`,
   isi `mitra/` di akarnya). Kalau `mitra/` berubah, salin lagi ke akar repo itu.
2. `toko-1` sudah diarahkan ke URL itu lewat `partner.json` + `scripts/sync-partner-url.mjs`
   dan `toko_sambal_tini.network.json` sudah dibangun ulang.
3. `node check_partner.mjs https://testwayweb-mitra.github.io/antar_desa --origin
   https://testwayweb3.github.io` → `OK: can be called`.
4. Push repo ini setelah approval owner, supaya toko-1 publik memakai URL origin kedua.

## Batas yang belum tertutup

Panggilan lintas-origin **belum diuji end-to-end lewat klik nyata di browser** dengan
kunci API milik pengunjung. Yang sudah terbukti hanya lapisan-lapisan di bawahnya:

| Sudah terbukti | Belum terbukti |
|---|---|
| Runtime policy lolos (`bridge-actions.js` hanya melayani `allowed_peers`) | Percakapan agen nyata dari `toko-1` ke mitra di origin kedua |
| `build_network.mjs --check` bersih di kedua situs; `node --test` 18/18 dan 8/8 | Model membaca `quote_shipping` lalu menjawab pengunjung |
| `check_partner.mjs` → `OK: can be called` (diuji lokal, `localhost` vs `127.0.0.1`) | `check_partner.mjs` pada origin mitra yang sebenarnya |
| Berkas publik di disk lolos `--check`; `.well-known` 200 lewat `serve_site` | Berkas publik 200 di GitHub Pages (butuh push) |

Artinya: kontrak, build, dan penyajian publiknya sudah diuji; percakapan penuh
agen-ke-agen di browser belum. Uji itu butuh kunci API pengunjung dan satu sesi manusia
di depan layar.

## Data

Semua toko, menu, harga, alamat, dan nomor telepon di sini **fiktif**. Pesanan
disimulasikan: tidak ada pembayaran dan tidak ada pengiriman nyata.
