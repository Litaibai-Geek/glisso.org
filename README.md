# Glisso — Free Daily Rhythm Sight Reading Game

> Glisso ([glisso.org](https://glisso.org/)) is a free, zero-login, zero-microphone daily rhythm sight reading game and Blind Tempo Test in the browser featuring a 60fps scrolling 5-line SVG staff, 7 classic 16-bar public-domain songs, a global UTC Daily Jam, and local Web Audio synthesis.

- **Live Site:** https://glisso.org/
- **Machine-Readable Summary:** https://glisso.org/llms.txt
- **Full Reference (Markdown):** https://glisso.org/llms-full.txt
- **Sitemap:** https://glisso.org/sitemap.xml
- **License:** MIT

## Core Play Modes

| Mode | Description | Tempo / Meter |
| --- | --- | --- |
| **Songs** *(default)* | 7 public-domain classics arranged as unbroken 16-bar scrolling tracks (*Ode to Joy*, *Jingle Bells*, *Happy Birthday to You*, *We Wish You a Merry Christmas*, *Auld Lang Syne*, *Greensleeves*, *Für Elise*). Share completed runs as playable Musical Greeting Cards (`#card=`). | `4/4`, `3/4`, `6/8` (`64–112` BPM) |
| **Daily Jam** | Global UTC-seeded 5-stage progressive set resetting daily at `00:00 UTC`, with 7-day Archive, `1080×1920` (`9:16`) & `1200×675` (`16:9`) PNG posters, emoji scorecards, one-tap X/Reddit/WhatsApp/TikTok sharing, and Ghost Duels (`#duel=`). | Mixed meters & difficulty ladder |
| **Endless** | Survival tempo ramp with 3 hearts (`70%` pass threshold per round). | Escalating BPM |
| **Echo Jam** | Call-and-response ear training — listen to a rhythmic phrase first, then tap it back by ear. | Adaptive phrases |
| **Blind Tempo Test** | 8 guided clicks + 8 silent blind beats to diagnose rushing vs. dragging, BPM drift, and mean absolute error. | `80`, `100`, or `120` BPM |
| **Unlimited Practice** | Procedural charts targeting `dotted`, `sixteenths`, `triplets`, `syncopation`, or `rests`, with **Pure Read** mode and `#challenge=` sharing. | `60–150` BPM; `4/4`, `3/4`, `6/8` |

Also includes **Focus Radio Studio** — 4 browser-synthesized ambient study loops (*Velvet Pocket* Neo-Soul 92 BPM, *Paper & Rain* Lo-Fi 84 BPM, *Pulse Grid* Synthwave 108 BPM, *Compound Sway* 6/8 66 BPM) that fade out automatically when gameplay begins.

## Controls, Timing Windows & Calibration

- **Controls:** Press `Space` or `Enter`, or click/tap the rhythm pad or staff as each notehead crosses the fixed golden hit-line.
- **Clock & Guard:** Evaluated against `AudioContext.currentTime` on a 12-tick-per-quarter-note integer engine with a `75ms` double-bounce guard and `0.5×` stray-tap accuracy weight.
- **Standard *(default)*:** Bullseye `±18ms` · Perfect `±70ms` · Good `±135ms` · Early/Late up to `±210ms`
- **Pro Strict:** Bullseye `±12ms` · Perfect `±42ms` · Good `±88ms` · Early/Late up to `±165ms`
- **Bluetooth Latency Calibration:** 5-second Studio tap test supporting `-180ms` to `+180ms` offset (`+ms` compensates for delayed wireless audio).
- **Privacy:** Zero accounts, zero paid subscription tiers, zero microphone permissions, and zero external audio downloads. Progress saves locally in `localStorage` (`glisso_profile_v2`). The optional global leaderboard stores only a display nickname, anonymous token, and score metrics in Cloudflare D1.

## Published Guides

- [How to Play Glisso Daily & All 6 Rhythm Modes](https://glisso.org/how-to-play/how-to-play-glisso-daily/)
- [Glisso Classic Songs & Playable Musical Greeting Cards Guide](https://glisso.org/how-to-play/classic-songs-musical-greeting-cards-guide/)
- [Rhythm Sight Reading Tips: Subdivide, Dotted Notes & BPM Drills](https://glisso.org/tips/rhythm-sight-reading-tips/)
- [Dotted Rhythms, Triplets & Syncopation: Exact Counting Guide](https://glisso.org/tips/dotted-rhythms-triplets-syncopation-guide/)
- [4/4, 3/4, and 6/8 Time Signatures Explained with Song Examples](https://glisso.org/tips/time-signatures-4-4-3-4-6-8-guide/)
- [How to Stop Rushing or Dragging: Blind Tempo Test & Drills](https://glisso.org/tips/fix-rushing-and-dragging-tempo-drills/)
- [Bluetooth Audio Latency Calibration Guide for Rhythm Games](https://glisso.org/how-to-play/bluetooth-audio-latency-calibration-guide/)
- [Best Free Online Rhythm Sight Reading Games & Daily Tempo Tools](https://glisso.org/tips/best-free-online-rhythm-sight-reading-games/)

## Architecture & Local Development

Built with Next.js (static export), TypeScript, Tailwind CSS v4, custom SVG notation engraving, Web Audio API synthesis, and Cloudflare Workers Static Assets (+ optional D1 leaderboard binding).

```bash
# Install dependencies and start local dev server
npm install
npm run dev

# Build and verify static export (out/)
npm run build:cloudflare-static
npm run verify:cloudflare-static

# Typecheck, lint, and tests
npm run check:types
npm run lint
npm test

# Deploy to Cloudflare Workers Static Assets
npm run deploy:cloudflare
```

## Contact & License

Feedback and corrections: `hello@glisso.org`. Released under the [MIT License](LICENSE).
