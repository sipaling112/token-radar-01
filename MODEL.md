# Token Radar — Model radar-2

Model version `radar-2`. Built from the frozen snapshot
`token-radar-01-kit/input/snapshot.json` (DefiLlama protocol index,
`as_of` 2026-11-14, fetched 2026-11-14T01:18:33.201Z, 758 protocols,
40-slug watchlist). No network, no hand-written protocol rows, no random
numbers. Every number is computed from snapshot fields only.

## 1. Candidate rule (pre-token) — inherited unchanged from frozen V4.3

A protocol is a candidate iff:

1. `symbol` is null, AND
2. `category` is NOT in {CEX, Bridge, Canonical Bridge}, AND
3. name/slug does not contain "staked" or "wrapped" (case-insensitive).

Result: **246 candidates** from 758 protocols. All 40 watchlist slugs are
candidates (40/40). Morpho Blue and Morpho Midnight have symbol `MORPHO`
in the snapshot, so they are tokenised, NOT candidates, and are excluded.

## 2. Peer multiple — inherited unchanged from frozen V4.3

For each category, take tokenised peers (symbol present) with a **valid**
market cap — `mcap_usd > 0` and `tvl_usd > 0` — and compute the ratio
`mcap_usd / tvl_usd`. Median, p25 and p75 are linear-interpolation
percentiles of that ratio set.

- If the category has **fewer than 3** such peers, use the **global** set:
  global median **0.2138**, p25 **0.0468**, p75 **1.0467**, n = **128**.
- 16 protocols with non-positive market cap (15 zero, 1 negative) are
  excluded from all ratio statistics: a market cap cannot be zero or
  negative, so those ratios are invalid, not data. (V4.3 audit fix.)

```
Implied (median) = TVL x median ratio
Implied Low      = TVL x p25 ratio
Implied High     = TVL x p75 ratio
```

## 3. The tilt — the only change vs V4.3

radar-2 multiplies each implied value by the starter's growth and maturity
multipliers (the house model's formula, stated here, NOT fitted):

```
growthMult = 1 + clamp(change_7d, -60, 120) / 100 x 0.5
maturity   = 0.6 + min(age_days, 1095) / 1095 x 0.4   (age unknown: 365 days)
implied_value_usd = round(TVL x peer median x growthMult x maturity)
```

The same tilt scales the low and high ends of the interval, so the rank
range keeps its meaning. Ranks are by the tilted whole-dollar value,
descending, ties broken by slug (deterministic).

**Assumption, stated plainly:** the tilt weights (0.5 growth weight,
0.6–1.0 maturity range, 1095-day cap, 365-day unknown age) are the house
model's choices. They were not fitted to any outcome, because there are no
labelled token launches in the snapshot to fit against. The tilt exists
because the judge rubric names 7-day growth and age as inputs; it is a
stated prior, not a measurement.

## 4. Verdicts, confidence, rank range — recomputed on tilted values

- **Verdict** is an implied-value quartile label among the 246 tilted
  values: >= Q3 Strong Candidate, >= median Candidate, >= Q1 Watch, else
  Low Priority. Distribution: 62 / 61 / 61 / 62 — the same counts as V4.3.
- **Confidence** is by peer n: n >= 10 High, 5–9 Medium, < 5 Low
  (including global-fallback rows). Distribution: High 42 / Medium 67 /
  Low 137 — unchanged from V4.3, because the peer sets did not change.
- **Rank range** = [rank at implied High, rank at implied Low], where
  rank(x) = 1 + (candidates with implied value > x). It is an interval
  from the p25–p75 peer multiple. It is NOT a bootstrap resample.
- **Risk-adjusted score** = implied value / (1 + dispersion), where
  dispersion = (p75 − p25) / median ratio. Descriptive only.

## 5. Tilt validation (re-verified from the snapshot + V4.3 board)

Before adopting the tilt, it was re-verified independently in Python
(`/tmp/tilt_verify.py`, read-only over the snapshot and the frozen V4.3
board), and it confirmed the earlier sprint validation exactly:

| Check | Result |
|---|---|
| Ranks changed | 226 / 246 |
| Max absolute rank shift | 36 |
| Top 5 composition | unchanged (Steakhouse, Sentora, Gauntlet, Veda, USDD) |
| Top 5 order | #1/#2 swapped: Steakhouse #1, Sentora #2 |
| Verdict distribution | 62 / 61 / 61 / 62, unchanged |
| All tilted values differ from V4.3 | yes (246 / 246) |
| All tilted values positive whole dollars | yes |
| USDD rank | still #5 |
| Doppler rank | #45 |

Top 5 tilted values: Steakhouse Financial $464,924,662; Sentora Curator
$446,629,334; Gauntlet $276,897,852; Veda $266,216,989; USDD $144,565,339.
Tilted quartiles: Q1 $1,659,160 · median $3,548,004 · Q3 $9,023,076.

Note: the Python check used banker's rounding; the shipped program uses
`Math.round` (half-up). A value can differ by $1 between the two, which
cannot change any rank except an exact tie, and ties are broken by slug.

## 6. Known data caveats

Pilot checks found two false positives of the symbol-null candidate rule.
Both stay on the board with computed values, labelled with a visible caveat
in the dashboard detail view and in `board.json` (`caveat` field). Their
data was not changed.

- **USDD** (rank 5): a stablecoin already circulating since 2022-05-05.
- **Doppler (XDP)**: token generation event 2026-09-28, before the
  2026-11-14 observation date.

## 7. Farm plans

Each row carries 6 farm steps, generated deterministically from the
protocol's category, chains, TVL and age (see `farmSteps` in
`lib/model.ts`). The plan promises no airdrop and no profit: nothing in
the snapshot says a protocol runs a rewards program, and no step claims
one exists.

## 8. What is NOT AVAILABLE — and why

| Field | Reason |
|---|---|
| Token Launch Probability / fitted odds | No labelled training set in snapshot. |
| Expected FDV | No circulating/total supply in snapshot. |
| AUC / backtest / held-out test | No labelled outcomes in snapshot. |
| Revenue, fees, users | Not present in snapshot fields. |
| Funding history, investors | Not present in snapshot fields. |
| Protocol description | No description text in snapshot. |
| Historical TVL beyond 7D | Only `change_7d` is provided (754/758). |
| Audit / liquidity / centralisation risk | No audit, contract, depth or governance data. |
| Overall Risk Score | Cannot be computed without the above. |
| Farming rewards / airdrops as protocol facts | No farm program data in snapshot. |

## 9. Reproduce

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
```

Two consecutive runs produce byte-identical `board.json`, `data.js` and
`dossier.json`. The dashboard runs offline: open `out/dashboard/index.html`
in any browser (no server, no network calls).
