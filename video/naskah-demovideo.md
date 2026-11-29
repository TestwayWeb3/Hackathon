# Naskah Video Demo — Pasar Terbuka

Target 100 detik. Rekaman manusia, bukan AI. Demo produk yang benar-benar jalan di
<https://testwayweb3.github.io/Hackathon/toko-1/>

## Hook (dipilih)

> "Toko ini tidak dirancang untuk kamu. Dia dirancang untuk agent."

Alasan: langsung menyatakan tesis produk, tidak menjanjikan apa pun yang belum ada, dan
memancing pertanyaan "maksudnya apa?" di tiga detik pertama.

Dua opsi cadangan, jangan dipakai bersamaan:
- "Website yang bisa dipesan tanpa kamu buka websitenya."
- "UMKM tidak perlu punya aplikasi. Cukup bisa dibaca agent."

## Naskah per adegan

| Detik | Visual di layar | Narasi lisan | Teks di layar |
|---|---|---|---|
| 0-4 | Halaman toko, kursor diam | "Toko ini tidak dirancang untuk kamu. Dia dirancang untuk agent." | Pasar Terbuka |
| 4-14 | Scroll pelan daftar menu: Sambal Bawang, Terasi, Ijo, Setan | "Sambal Ibu Tini, Cikarang. Empat varian, harga dan alergen tertulis jelas." | Sambal Ibu Tini, Cikarang |
| 14-26 | Klik **Tambah** pada Sambal Bawang, lalu Sambal Setan | "Sekarang bagian yang penting: setiap tindakan di halaman ini punya nama." | Tiga aksi: baca, tulis, tidak bisa dibatalkan |
| 26-36 | Panel Tanya dibuka, kolom "Pengaturan model AI" diklik | "Agent memakai kunci AI milik pengunjung sendiri. Server kami tidak menyimpan apa pun." | **Blur kolom kunci** |
| 36-50 | Chat: "Tambahkan dua Sambal Bawang" → keranjang berubah | "Minta lewat chat. Keranjang ikut berubah." | Aksi tulis |
| 50-62 | Ketik nama, pilih Ambil di toko | "Isi nama. Ambil sendiri." | Nama + Ambil di toko |
| 62-80 | Klik **Buat pesanan demo** → dialog konfirmasi → klik setuju | "Pesan tidak bisa dibatalkan. Jadi halaman ini minta kamu setuju dulu, bukan percaya begitu saja." | Dialog konfirmasi |
| 80-92 | Pesanan `DEMO-…` muncul dengan rincian dan total | "Pesanan terbit, lengkap dengan nomor. Sekali klik dobel pun tidak jadi dua pesanan." | Anti-basi: expectedVersion |
| 92-100 | Kembali ke halaman penuh, kursor diam | "Satu toko. Tiga aksi. Pintunya sudah terbuka." | github.com/TestwayWeb3/Hackathon |

## Naskah pitching (60-90 detik, direkam terpisah, tanpa layar)

> UMKM di Indonesia tidak kurang produk. Yang kurang adalah cara ditemukan.
>
> Hari ini, kalau kamu mau beli sambal dari Cikarang, kamu harus tahu namanya dulu, cari di
> marketplace, dan bersaing dengan ribuan penjual lain di satu halaman.
>
> Agent mengubah jalur itu. Kalau sebuah toko bisa dibaca dan dipesan oleh agent, maka agent
> siapa pun — punya siapa pun — bisa menemukannya. Tidak perlu platform perantara, tidak perlu
> aplikasi sendiri.
>
> Pasar Terbuka adalah buktinya, dalam skala kecil. Satu toko sambal, tiga aksi: baca menu,
> ubah keranjang, buat pesanan. Setiap aksi punya izin sendiri. Yang tidak bisa dibatalkan
> selalu minta konfirmasi dulu, dan halaman menolak pesanan kedua dari klik yang sama.
>
> Ini bukan soal UI. Ini soal akses. Toko yang bisa dilalui agent adalah toko yang bisa
> ditemukan ketika tidak ada manusia yang mencarinya.
>
> Yang belum selesai jujur saya sebut: baru satu toko, dan jaringan lintas-toko masih rencana.
> Tapi pintunya sudah berdiri, dan pintunya bisa diuji sekarang.

## Checklist rekaman

1. Tutup semua tab lain. Rekaman hanya jendela browser.
2. **Isi kunci AI lebih dulu, lalu blur** saat merekam — atau rekam setelah kunci tersimpan
   dan jangan buka panel pengaturan saat merekam.
3. Zoom browser ke 100 persen, resolusi rekaman 1920×1080.
4. Gerakkan kursor pelan dan lurus. Berhenti sesaat sebelum klik.
5. Jeda 1 detik setelah setiap aksi sebelum lanjut — beri ruang untuk potongan edit.
6. Rekam dialog konfirmasi **utuh**, jangan dipotong di tengah.
7. Rekam layar dan suara terpisah kalau bisa, supaya audio bisa dinormalisasi.
8. Cek ulang: tidak ada kunci API, tidak ada notifikasi pribadi, tidak ada nama folder lokal.

## Kesalahan yang harus dihindari

- Kunci API atau email terlihat di layar
- Membuka DevTools saat merekam
- Menyebut fitur yang belum ada sebagai sudah jalan
- Klaim angka: jumlah pengguna, omzet, pertumbuhan — tidak ada sumbernya
- Kursor goyang atau klik terlalu cepat
- Loading kosong lebih dari 2 detik tanpa dipotong

## Catatan jujur untuk submission

Toko #2, #3, dan mitra lintas-origin **belum dibuat**. Kalau ditanya juri, jawab: satu toko
lulus validator dan berjalan publik; jaringan lintas-toko adalah rencana minggu 2-3.
