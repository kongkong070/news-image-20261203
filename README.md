# The World in One Page — 3 December 2026

[![news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/kongkong070/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/kongkong070/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203)

A newspaper front page summing up Thursday 3 December 2026, drawn in pure
Node 22 (standard library only) as a 1024×1024 PNG. The program encodes the
PNG from scratch — raw RGB scanlines, zlib, and hand-rolled CRC32 — with a
built-in 5×7 bitmap font. No assets, no network, deterministic: two runs
write byte-identical files.

## The day's six stories

1. **Kim arrives in Beijing** — first state visit to China in 15 years;
   Xi welcomes Kim; leaders pledge closer economic and diplomatic ties.
2. **Lok Sabha passes the Delimitation Bill** — 363 votes; seats rise 790
   to 850, with a 33% women's quota.
3. **Trump seeks a $1.5T defence budget** — urges Congress to pass it,
   citing China's record military spending.
4. **Hundreds feared dead at sea** — boat capsizes off Mauritania; at
   least 50 dead, dozens missing.
5. **Epstein files bill heads to Trump** — Senate passes bill to force
   release of more files.
6. **Gukesh draws Game 7** — Sindarov keeps a two-point lead at the
   World Chess Championship. Plus: Oxford's Word of 2026, "slopaganda".

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (16,361 bytes, 1024×1024).
