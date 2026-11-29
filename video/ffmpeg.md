# Perintah ffmpeg — video demo Pasar Terbuka

Anggap input dua berkas: `rekaman.mp4` (layar) dan `suara.wav` (narasi).
Semua perintah dijalankan di folder ini. Ganti nama berkas sesuai punyamu.

## 0. Cek dulu punyamu apa

```bash
ffmpeg -i rekaman.mp4
ffmpeg -i suara.wav
```

## 1. Potong bagian yang tidak dipakai

```bash
ffmpeg -ss 00:00:02 -to 00:01:42 -i rekaman.mp4 -c copy rekaman-potong.mp4
```

`-ss` sebelum `-i` = cepat dan akurat untuk potong di keyframe.

## 2. Ganti audio rekaman dengan narasi

```bash
ffmpeg -i rekaman-potong.mp4 -i suara.wav \
  -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -shortest \
  gabung.mp4
```

## 3. Tempel subtitle sebagai softsub (bisa dimatikan penonton)

```bash
ffmpeg -i gabung.mp4 -i pasar-terbuka.srt \
  -map 0 -map 1 -c copy -c:s mov_text \
  -metadata:s:s:0 language=ind \
  bersubtitle.mp4
```

## 4. Normalisasi audio ke standar platform

```bash
ffmpeg -i bersubtitle.mp4 \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
  -c:v copy -c:a aac -b:a 192k \
  final.mp4
```

## 5. Perkecil kalau kebesaran (opsional)

```bash
ffmpeg -i final.mp4 -c:v libx264 -crf 23 -preset slow \
  -c:a aac -b:a 128k -movflags +faststart \
  submission.mp4
```

## 6. Verifikasi sebelum unggah

```bash
ffmpeg -i submission.mp4          # cek durasi di bawah 120 detik, resolusi 1920x1080
ffprobe -v error -show_entries format=duration -of csv=p=0 submission.mp4
```

Syarat panitia: **di bawah 2 menit**. Kalau `ffprobe` keluar di atas 120, potong lagi.

## Catatan

- Perintah di atas tidak memakai filter subtitle hardcoded. Softsub lebih aman: tidak
  menutupi dialog konfirmasi yang justru ingin diperlihatkan.
- Kalau rekamanmu sudah 1080p dan audionya bagus, lewati langkah 5.
- `loudnorm` dua kali (langkah 4 lalu 5) bisa menggeser tingkat suara. Jalankan langkah 4
  sekali saja, dan cek hasilnya dengan telinga sebelum lanjut.
