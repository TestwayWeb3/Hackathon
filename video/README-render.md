# Pitch motion video — render guide

## Deliverables (in `video/`)

| File | 1920x1080 | 30 fps | Codec | Duration | Size | Audio |
|---|---|---|---|---|---|---|
| `pitch-motion.mp4` | yes | yes | H.264 yuv420p | 100.000 s | 2,090,497 B | AAC stereo, silent |
| `pitch-motion-nosound.mp4` | yes | yes | H.264 yuv420p | 100.000 s | 1,987,313 B | none |
| `pitch-en.srt` | — | — | — | 11 blocks, 0–01:40 | 1,101 B | — |

The on-screen text is burned in and matches `pitch-en.srt` exactly. Do not upload
`pitch-en.srt` as a caption track on top of the burned text — pick one. Burned-in is
recommended: the challenge requires English material, and burned text survives
autoplay-muted viewing.

## Re-render

```powershell
cd "C:\Users\Aris Widiyanto\OpenBot\Shared\pasar-terbuka\video\build"
powershell -NoProfile -ExecutionPolicy Bypass -File .\render2.ps1
```

Writes `video/build2/final.mp4` (silent AAC) and `build2/video.mp4` (no audio).
Copy `build2/final.mp4` to `pitch-motion.mp4`, then strip audio for the nosound copy:

```powershell
ffmpeg -y -i build2/final.mp4 -an -c:v copy ../pitch-motion-nosound.mp4
```

**Windows-only.** The pipeline is PowerShell on purpose; Git Bash mangles the
`drawtext` filter chain and WSL bash is not installed on this machine.

Two traps that silently produced text-less video earlier:

- A UTF-8 BOM in the `textfile=` input makes `drawtext` drop the whole overlay with
  a zero exit code. Files are written with `UTF8Encoding $false`.
- Paths with spaces break `-vf` when quoted inside the filter string. Everything
  runs with `Push-Location` into the build folder and uses relative names
  (`f.ttf`, `t1.txt`).

## Scenes (100 s, 11 edits)

| # | Source | Dur | On-screen text |
|---|---|---|---|
| 1 | `shots/01-toko-hero.png` | 4 s | This shop is not built for you. / It is built to be operated by an agent. |
| 2 | `shots/02b-menu.png` | 9 s | Sambal Ibu Tini, Cikarang. / Four variants. Prices and allergens spelled out. |
| 3 | `shots/02b-menu.png` | 9 s | Every action has a declared type: / read, write, or irreversible. |
| 4 | `shots/02c-tanya.png` | 8 s | Your AI key stays in your browser. / The shop server keeps nothing. |
| 5 | `shots/03-mitra-json.png` | 10 s | The shop is not alone. / A partner agent serves the next town. |
| 6 | `shots/04-network-json.png` | 12 s | Two read-only actions, nothing else. / get_site_state and quote_shipping. |
| 7 | `shots/05-toko-manifest.png` | 11 s | Closed by default. / Only the named partner, after you allow it. |
| 8 | `shots/07-bridge.png` | 9 s | Two origins. One conversation. / The visitor approves every crossing. |
| 9 | `shots/02c-tanya.png` | 10 s | Order by chat. / The basket follows the conversation. |
| 10 | `shots/02b-menu.png` | 10 s | Irreversible means it asks first. / expectedVersion: a double click is not a double order. |
| 11 | solid `#1b1b1b` | 8 s | github.com/TestwayWeb3/Hackathon / Open Agentic Web Challenge |

`02b-menu.png` (crop y=380) and `02c-tanya.png` (crop y=1300) are cut from
`02-toko-full.png` (1920x2400). Crops keep the page text legible; the full-page
shot shrank the menu to unreadable size.

Motion: Ken Burns zoom 1.00 to 1.12 over the whole scene, 30 fps, `zoompan` with
`d=1` so it animates per input frame instead of holding a 1-frame clip.

Caption band: opaque `black@0.72` bar, 280 px tall, anchored to the bottom, text
centered with an Arial Bold copy (`build2/f.ttf`).

## Truth constraints honored

- No API key is shown; the key panel is captured empty.
- No store #2 or #3 appears; only toko-1 and the `antar_desa` partner.
- No claim that the cross-origin click-through was tested end to end. Scene 7 and 8
  describe the policy and the consent requirement, which are what the repo proves.
- No third-party music. Audio is `anullsrc` so a narrator track can be laid over it.
- "Demo pengembang — pesanan disimulasikan" stays legible in the source captures.
- `toko-1/` and `mitra/` were not modified.

## Known limit

The video is 100 s of screen captures with captions. It does not show a live agent
conversation, because the browser-level cross-origin call still needs a real visitor
API key. Devpost also asks the entrant to explain the project themselves; the silent
track is there so a voiceover can be dropped in without re-rendering.
