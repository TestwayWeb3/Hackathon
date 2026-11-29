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
| Toko #1 (Sambal Ibu Tini) | jalan di localhost, validator bersih, 18 tes lulus |
| Toko #2 dan #3 | belum dibuat |
| Delivery desk lintas origin | belum dibuat |
| Deploy publik | belum — mitra masih `localhost` |
| Video demo (wajib manusia) | belum direkam |

## Jalankan

Butuh Node.js 18+. Runtime browser disalin dari skill resmi `agentify-website`, jadi
tidak perlu instalasi paket.

```powershell
git clone <url-repo-ini>
cd pasar-terbuka
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs . --host 127.0.0.1 --port 8082
```

Atau, kalau hanya ingin melihat halaman tanpa runtime agen, layani folder ini dengan
server statis apa pun:

```powershell
npx --yes serve . -l 8082
```

Buka `http://127.0.0.1:8082/`.

## Berkas wajib spesifikasi

| Berkas | Isi |
|---|---|
| `agent-manifest.json` | jaringan `toko_sambal_tini`, front man `asisten_sambal_tini`, `allowed_peers`, `peer_policy` |
| `toko_sambal_tini.network.json` | hasil build dari `toko_sambal_tini.hocon` — jangan diedit tangan |
| `links.json` | ekspor jaringan sendiri + impor mitra `antar_desa` |

## Validasi

```powershell
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs `
  toko_sambal_tini.hocon --manifest agent-manifest.json --check

node --test "tests/"
```

`--check` keluar dengan 0 warning dan 0 error. Suite tes: 18 lulus, 0 gagal.

## Tiga aksi agen

| Aksi | Jenis | Perilaku |
|---|---|---|
| `get_store_state` | baca | menu, keranjang + versi, pesanan terakhir, jam buka |
| `add_to_cart` | tulis | hanya saat pengunjung meminta; id menu dibatasi `enum` |
| `place_order` | tidak bisa dibatalkan | dialog konfirmasi di halaman + `expectedVersion` anti-basi |

`place_order` menolak `expectedVersion` yang sudah kedaluwarsa, sehingga pesanan tidak
bisa terduplikasi saat percakapan berjalan lama.

## BYOK

Repo ini **tidak berisi kunci API apa pun**. Runtime membaca kunci penyedia model dari
kolom *Pengaturan model AI* di browser pengunjung dan menyimpannya di browser itu.

Router default: `https://api.otari.ai/api/v1`. Tanpa kunci, halaman tetap berfungsi
penuh lewat tombol, formulir, dan keranjang — hanya bagian percakapan agen yang mati.

## Struktur

```
index.html
agent-manifest.json
toko_sambal_tini.network.json
toko_sambal_tini.hocon
links.json
agent-mcp.json
.well-known/          nsdeploy.json, nsdeploy-agent.json (dibuat oleh build)
runtime/              salinan tak berubah dari skills/agentify-website/runtime
bridge/               dibuat oleh build
script.js  site-actions.js  site.js  styles.css
tests/
```

`runtime/` **jangan diedit tangan** — salin ulang dari skill kalau perlu diperbarui.

## Sebelum deploy

1. Ganti `http://localhost:8081` di `agent-manifest.json` (`allowed_peers`), `links.json`,
   dan `toko_sambal_tini.hocon` dengan URL https mitra sungguhan.
2. Build ulang: `build_network.mjs toko_sambal_tini.hocon --manifest agent-manifest.json`.
3. Host sebagai statis (GitHub Pages, Netlify, atau Vercel). Berkas publik sudah membawa
   header CORS yang dibutuhkan.
4. Jalankan skrip validasi compliance resmi hackathon begitu repo panitia merilisnya.

## Data

Semua toko, menu, harga, alamat, dan nomor telepon di sini **fiktif**. Pesanan
disimulasikan: tidak ada pembayaran dan tidak ada pengiriman nyata.
