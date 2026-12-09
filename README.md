# Token Radar — Build the Best Token Launch Radar

> **DRAFT — OWNER FILL-IN REQUIRED BEFORE SUBMIT.** The three badges below
> use `<owner>` and `<repo>` placeholders because the GitHub repository does
> not exist yet. The Owner must replace them with the real GitHub owner and
> repository names before submitting: a submitted README must carry the three
> live make.fun badges with no template placeholder left in the URLs.

[![Token Radar 01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/<owner>/<repo>/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/<owner>/<repo>/reward.svg)](https://make.fun/bounty/token-radar-01)

Entry for the [Token Radar 01 bounty](https://make.fun/bounty/token-radar-01)
on make.fun: a web dashboard that ranks pre-token protocols by what their
launch would be worth, each with the steps to farm it.

## What it is

- **246 pre-token protocols** ranked by implied value, from a frozen
  DefiLlama snapshot of 2026-11-14 (758 protocols). The whole 40-protocol
  watchlist is covered (40/40).
- **Model radar-2** (see `MODEL.md`): the frozen V4.3 valuation core —
  category median market-cap / TVL multiple among tokenised peers, global
  median fallback — times the starter's growth and maturity tilt.
- **No invented data.** Token launch probability, expected FDV and AUC are
  NOT AVAILABLE: the snapshot has no labelled token launches, no supply
  data and no farm-program data. The dashboard says so, in the page and
  here, instead of showing a made-up number.
- **Offline dashboard.** `dashboard/` is a static page with no network:
  no fetch, no CDN, no web fonts. Open `dashboard/index.html` beside
  `data.js` in any browser.

## Run it

Requires Node.js 22.18 or later, nothing else (standard library only).

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
```

The program reads the snapshot, writes `out/board.json` (the ranked board),
`out/data.js` (the dashboard's data), copies `dashboard/` and `screenshots/`
into `out/`, and writes `out/dossier.json` with the vendored
`vendor/makefun-board.ts` library. Two runs produce byte-identical output.

## Files

| Path | What it is |
|---|---|
| `main.ts` | Entrypoint: reads the snapshot, writes the board, data and dossier. |
| `lib/model.ts` | Model radar-2: candidate rule, peer multiples, tilt, farm plans. |
| `vendor/makefun-board.ts` | make.fun's dossier library, copied verbatim from the kit. |
| `dashboard/` | The static page: `index.html`, `app.css`, `app.js`. |
| `board.json` | The ranked board (246 rows) produced by the last run. |
| `data.js` | The dashboard's data, produced by the last run. |
| `dossier.json` | The judge's dossier, produced by `buildDossier` from the last run. |
| `screenshots/` | Board, protocol detail, and filtered view of the final dashboard. |
| `MODEL.md` | The radar-2 model: formula, assumptions, validation, caveats. |
| `.makefun/owner.json` | Claim file naming the Owner's linked wallet (fallback ownership route). |

## The model in one paragraph

A protocol is a candidate when the snapshot records no symbol for it, its
category is not CEX, Bridge or Canonical Bridge, and its name/slug contains
neither "staked" nor "wrapped". Its implied value is its TVL times the
median market-cap / TVL ratio of tokenised peers in its category (at least 3
valid peers — symbol present, market cap > 0, TVL > 0 — else the global
median 0.2138, n = 128), times a growth multiplier from its 7-day TVL change
and a maturity multiplier from its age since listing. The p25–p75 peer
multiple gives the low–high interval and the rank range. Verdicts are
implied-value quartile labels only (Strong Candidate / Candidate / Watch /
Low Priority). The farm plan is a generic checklist derived from the
protocol's category, chains, TVL and age; it promises no airdrop and no
profit, because nothing in the snapshot says the protocol runs a rewards
program.

## Known data caveats (visible in the dashboard)

- **USDD** (rank 5) is a stablecoin already circulating since 2022-05-05.
  The snapshot records no symbol for it, so the candidate rule flags it,
  but it is not a pre-token protocol.
- **Doppler (XDP)** had its token generation event on 2026-09-28, before
  the 2026-11-14 observation date. The snapshot records no symbol for it,
  so the candidate rule flags it, but its token already existed.

Both stay on the board with their computed values, labelled with the caveat.
Their data was not changed: the caveat is a label, not a silent correction.

## What is NOT AVAILABLE

| Field | Reason |
|---|---|
| Token launch probability / fitted odds | No labelled training set in the snapshot. |
| Expected FDV | No circulating / total supply in the snapshot. |
| AUC / backtest | No labelled outcomes in the snapshot. |
| Revenue, fees, users, funding, investors, descriptions | Not in the snapshot fields. |
| Farming rewards / airdrops as protocol facts | No farm program data in the snapshot. |

## License

MIT — see `LICENSE`.
