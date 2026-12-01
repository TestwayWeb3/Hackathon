# Pasar Terbuka — Toko 1: Sambal Ibu Tini

Situs agenifikasi pertama untuk rencana **Pasar Terbuka** (hackathon agentic-web).
Satu toko lokal berjalan penuh di localhost, dengan asisten yang bisa membaca menu,
menulis keranjang, dan membuat pesanan (dengan konfirmasi pengunjung).

## Jalankan

```powershell
node "C:/Users/Aris Widiyanto/OpenBot/Shared/agentic-web/skills/agentify-website/scripts/serve_site.mjs" "C:/Users/Aris Widiyanto/OpenBot/Shared/pasar-terbuka/toko-1" --host 127.0.0.1 --port 8082
```

Lalu buka `http://127.0.0.1:8082/`.

## Berkas wajib (spesifikasi agentic-web)

| Berkas | Isi |
|--------|-----|
| `agent-manifest.json` | jaringan `toko_sambal_tini`, front man `asisten_sambal_tini`, `allowed_peers: ["https://testwayweb-mitra.github.io"]` (origin mitra), `peer_policy.mode: closed`, 3 `agentTools` |
| `toko_sambal_tini.network.json` | hasil build dari `toko_sambal_tini.hocon` (jangan diedit tangan) |
| `links.json` | ekspor jaringan sendiri + impor `antar_desa` di `https://testwayweb-mitra.github.io/antar_desa` |

## Validasi

```powershell
node ".../scripts/build_network.mjs" toko_sambal_tini.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

`--check` bersih (0 warning, 0 error). Suite 18 tes lulus.

## Tiga aksi agen

| Aksi | Efek | Perilaku |
|------|------|----------|
| `get_store_state` | read | menu, keranjang + versi, pesanan terakhir, tanggal/jam, fakta halaman |
| `add_to_cart` | write | hanya saat pengunjung minta; memakai `enum` id menu |
| `place_order` | irreversible | dialog konfirmasi halaman + `expectedVersion` anti-basi |

## BYOK

Tidak ada kunci API di berkas mana pun. Runtime membaca kunci dari kolom
**Pengaturan model AI** di browser pengunjung, disimpan di browser itu.
Router default: `https://api.otari.ai/api/v1`. Tanpa kunci, halaman tetap bisa dipakai
langsung (tombol, formulir, keranjang).

## Struktur untuk submission Devpost (belum dipublikasikan)

Folder ini siap dipindah ke repo GitHub publik milik user, akar repo berisi:

```
index.html
agent-manifest.json
<network>.network.json
links.json
agent-mcp.json
.well-known/nsdeploy.json
.well-known/nsdeploy-agent.json
runtime/        (salinan tak berubah dari skills/agentify-website/runtime)
bridge/         (dibuat oleh build)
script.js  site-actions.js  site.js  styles.css
tests/
```

Belum ada `git init`, belum ada push. Itu langkah user nanti.

## Catatan

- Mitra `antar_desa` adalah situs terpisah: folder ini di repo ini, tapi mitra live di origin
  kedua (`https://testwayweb-mitra.github.io/antar_desa`, sumbernya `../partner.json`).
  Asisten toko memanggil tool `antar_desa` setelah pengunjung setuju di kartu izin; tidak ada
  panggilan lintas-origin sebelum itu.
- `runtime/` tidak diubah sama sekali (diverifikasi hash per berkas).
