// Token Radar — model radar-2.
//
// One snapshot of the protocol universe in, one ranked board out. The model is
// the frozen V4.3 valuation core with the starter's growth and maturity tilt
// applied on top, and nothing else:
//
//   candidate   = symbol is null, category not in {CEX, Bridge, Canonical
//                 Bridge}, name/slug without "staked" or "wrapped"
//   peer set    = tokenised protocols (symbol present) with a valid market
//                 cap: mcap_usd > 0 and tvl_usd > 0. A market cap of zero or
//                 a negative market cap is invalid, not data, and is
//                 excluded from every ratio statistic.
//   multiple    = the category's median mcap_usd/tvl_usd when the category
//                 has at least 3 valid peers, else the global median
//   implied     = TVL x multiple, with p25/p75 giving the low/high interval
//   tilt        = growth and maturity multipliers from the starter formula:
//                   growthMult = 1 + clamp(change_7d, -60, 120)/100 x 0.5
//                   maturity   = 0.6 + min(age_days, 1095)/1095 x 0.4
//                   (age unknown: 365 days)
//   implied_usd = round(implied x growthMult x maturity), a whole dollar
//
// The tilt weights are the house model's choices, stated here and in the
// dashboard, NOT fitted to any outcome: there are no labelled token launches
// in the snapshot, so no probability, no expected FDV and no AUC can be
// computed. Everything the board shows comes from snapshot fields only.
// No protocol name is ever special-cased: the same function scores every row.
// Two rows carry a visible caveat (USDD, Doppler) because pilot checks found
// their tokens already existed at observation; the caveat is a label on the
// row, never a silent change to its data.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The tilt's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** Categories the candidate rule never ranks. */
export const EXCLUDED_CATEGORIES: ReadonlySet<string> = new Set(['CEX', 'Bridge', 'Canonical Bridge']);

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** The peer multiple one protocol's implied value is built from. */
export interface PeerMultiple {
  median_ratio: number;
  p25_ratio: number;
  p75_ratio: number;
  peer_n: number;
  fallback: boolean;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  watchlist: boolean;
  implied_value_usd: number;
  implied_low_usd: number;
  implied_high_usd: number;
  rank_range: [number, number];
  peer: PeerMultiple;
  confidence: 'High' | 'Medium' | 'Low';
  verdict: 'Strong Candidate' | 'Candidate' | 'Watch' | 'Low Priority';
  dispersion: number;
  risk_adj_score: number;
  caveat: string | null;
  model: {
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with the farm plan attached. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  watchlist: boolean;
  implied_value_usd: number;
  implied_low_usd: number;
  implied_high_usd: number;
  rank_range: [number, number];
  median_ratio: number;
  p25_ratio: number;
  p75_ratio: number;
  peer_n: number;
  fallback: boolean;
  confidence: 'High' | 'Medium' | 'Low';
  verdict: 'Strong Candidate' | 'Candidate' | 'Watch' | 'Low Priority';
  dispersion: number;
  risk_adj_score: number;
  caveat: string | null;
  growth_multiplier: number;
  maturity_multiplier: number;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  meta: {
    global_median_ratio: number;
    global_p25_ratio: number;
    global_p75_ratio: number;
    global_peer_n: number;
    implied_quartiles: { q1: number; median: number; q3: number };
    candidate_count: number;
    watchlist_covered: number;
    fallback_count: number;
    confidence_counts: { High: number; Medium: number; Low: number };
    verdict_counts: { 'Strong Candidate': number; Candidate: number; Watch: number; 'Low Priority': number };
    mcap_excluded_count: number;
    token_launch_probability: string;
    expected_fdv: string;
    auc: string;
  };
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * A percentile by linear interpolation on the sorted values, the same
 * definition the V4.3 audit used: position (n - 1) x p, interpolated between
 * the two neighbouring order statistics. The median is pct(values, 0.5).
 */
export function pct(values: number[], p: number): number {
  const a = [...values].sort((x, y) => x - y);
  if (a.length === 0) throw new SnapshotError('pct: no values');
  const k = (a.length - 1) * p;
  const f = Math.floor(k);
  const c = Math.min(f + 1, a.length - 1);
  return a[f]! + (a[c]! - a[f]!) * (k - f);
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is a candidate under the frozen V4.3 rule. */
export function isCandidate(p: SnapshotProtocol): boolean {
  if (p.symbol) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  const s = `${p.name} ${p.slug}`.toLowerCase();
  return !s.includes('staked') && !s.includes('wrapped');
}

/** Whether a protocol is a valid tokenised peer: symbol present, mcap > 0, TVL > 0. */
export function isValidPeer(p: SnapshotProtocol): boolean {
  return p.symbol !== null && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0;
}

/** The peer multiples for every category, with the global set as fallback.
 * A fallback row's `peer_n` stays the category's own valid peer count (0, 1
 * or 2): the multiple comes from the global set, but the confidence is about
 * the category's evidence, so the global n = 128 must never leak into it. */
export function peerMultiples(snapshot: Snapshot): { byCategory: Map<string, PeerMultiple>; global: PeerMultiple; catPeerN: Map<string, number> } {
  const globalRatios: number[] = [];
  const byCat = new Map<string, number[]>();
  for (const p of snapshot.protocols) {
    if (!isValidPeer(p)) continue;
    const r = p.mcap_usd! / p.tvl_usd;
    globalRatios.push(r);
    const list = byCat.get(p.category ?? 'Other') ?? [];
    list.push(r);
    byCat.set(p.category ?? 'Other', list);
  }
  const global: PeerMultiple = {
    median_ratio: pct(globalRatios, 0.5),
    p25_ratio: pct(globalRatios, 0.25),
    p75_ratio: pct(globalRatios, 0.75),
    peer_n: globalRatios.length,
    fallback: true,
  };
  const byCategory = new Map<string, PeerMultiple>();
  const catPeerN = new Map<string, number>();
  for (const [cat, vals] of byCat) {
    catPeerN.set(cat, vals.length);
    if (vals.length >= 3) {
      byCategory.set(cat, {
        median_ratio: pct(vals, 0.5),
        p25_ratio: pct(vals, 0.25),
        p75_ratio: pct(vals, 0.75),
        peer_n: vals.length,
        fallback: false,
      });
    }
  }
  return { byCategory, global, catPeerN };
}

/** The growth and maturity multipliers for one protocol, from the starter formula. */
export function tilt(protocol: SnapshotProtocol, asOf: string, model: ModelConstants): { growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  return { growthPct, growthMult, maturityMult, age };
}

/**
 * Pilot-verified caveats, shown on the row, never a silent change to its data:
 * both protocols were found to have a token already at the observation date,
 * even though the snapshot records no symbol for them.
 */
export const CAVEATS: Readonly<Record<string, string>> = {
  usdd: 'Caveat: USDD is a stablecoin already circulating since 2022-05-05. The snapshot records no symbol for it, so the candidate rule flags it, but it is not a pre-token protocol.',
  'doppler-finance': 'Caveat: the Doppler (XDP) token generation event was 2026-09-28, before the 2026-11-14 observation date. The snapshot records no symbol for it, so the candidate rule flags it, but its token already existed at observation.',
};

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age), never from a hand-written list of names. It promises no airdrop and
 * no profit: nothing in the snapshot says this protocol runs a rewards
 * program, and no step claims one exists.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, check the protocol's own page for a points or rewards program it actually runs, and claim only from a link that page itself publishes. Nothing in the snapshot says such a program exists.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const { byCategory, global, catPeerN } = peerMultiples(snapshot);
  const watchSet = new Set(snapshot.watchlist);
  const scored = snapshot.protocols
    .filter((p) => isCandidate(p))
    .map((p) => {
      // Category multiple when the category has >= 3 valid peers, else the
      // global multiple — but the row keeps its own category peer count,
      // so a fallback row is Low confidence, never High on the global n.
      const peer = byCategory.get(p.category ?? 'Other') ?? { ...global, peer_n: catPeerN.get(p.category ?? 'Other') ?? 0 };
      const { growthPct, growthMult, maturityMult, age } = tilt(p, snapshot.as_of, model);
      const impliedMed = p.tvl_usd * peer.median_ratio;
      const impliedLow = p.tvl_usd * peer.p25_ratio;
      const impliedHigh = p.tvl_usd * peer.p75_ratio;
      const value = Math.max(1, Math.round(impliedMed * growthMult * maturityMult));
      const low = Math.max(1, Math.round(impliedLow * growthMult * maturityMult));
      const high = Math.max(1, Math.round(impliedHigh * growthMult * maturityMult));
      const dispersion = (peer.p75_ratio - peer.p25_ratio) / peer.median_ratio;
      return {
        p,
        peer,
        age,
        growthPct,
        growthMult,
        maturityMult,
        value,
        low,
        high,
        dispersion,
        riskAdj: value / (1 + dispersion),
      };
    });
  scored.sort((a, b) => b.value - a.value || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const values = scored.map((s) => s.value);
  const q1 = pct(values, 0.25);
  const q2 = pct(values, 0.5);
  const q3 = pct(values, 0.75);
  const rankOf = (v: number): number => 1 + scored.reduce((n, s) => n + (s.value > v ? 1 : 0), 0);
  const verdictOf = (v: number): BoardRow['verdict'] =>
    v >= q3 ? 'Strong Candidate' : v >= q2 ? 'Candidate' : v >= q1 ? 'Watch' : 'Low Priority';
  return scored.map((s, i) => {
    const confidence: BoardRow['confidence'] = s.peer.peer_n >= 10 ? 'High' : s.peer.peer_n >= 5 ? 'Medium' : 'Low';
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      watchlist: watchSet.has(s.p.slug),
      implied_value_usd: s.value,
      implied_low_usd: s.low,
      implied_high_usd: s.high,
      rank_range: [rankOf(s.high), rankOf(s.low)],
      peer: s.peer,
      confidence,
      verdict: verdictOf(s.value),
      dispersion: s.dispersion,
      risk_adj_score: s.riskAdj,
      caveat: CAVEATS[s.p.slug] ?? null,
      model: {
        growth_pct: s.growthPct,
        growth_multiplier: Math.round(s.growthMult * 1e4) / 1e4,
        maturity_multiplier: Math.round(s.maturityMult * 1e4) / 1e4,
        age_days: s.age,
      },
      farm_steps: farmSteps(s.p, s.age).map(stepText),
    };
  });
}

/** A board row's compact form for data.js, with the farm plan attached. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    watchlist: row.watchlist,
    implied_value_usd: row.implied_value_usd,
    implied_low_usd: row.implied_low_usd,
    implied_high_usd: row.implied_high_usd,
    rank_range: row.rank_range,
    median_ratio: row.peer.median_ratio,
    p25_ratio: row.peer.p25_ratio,
    p75_ratio: row.peer.p75_ratio,
    peer_n: row.peer.peer_n,
    fallback: row.peer.fallback,
    confidence: row.confidence,
    verdict: row.verdict,
    dispersion: row.dispersion,
    risk_adj_score: row.risk_adj_score,
    caveat: row.caveat,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const { global } = peerMultiples(snapshot);
  const values = board.map((r) => r.implied_value_usd);
  const mcapExcluded = snapshot.protocols.filter((p) => p.mcap_usd !== null && p.mcap_usd <= 0).length;
  const confidenceCounts = { High: 0, Medium: 0, Low: 0 };
  const verdictCounts: RadarData['meta']['verdict_counts'] = { 'Strong Candidate': 0, Candidate: 0, Watch: 0, 'Low Priority': 0 };
  for (const r of board) {
    confidenceCounts[r.confidence]++;
    verdictCounts[r.verdict]++;
  }
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => r.tvl_usd < snapshot.floor_usd).length,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
    meta: {
      global_median_ratio: global.median_ratio,
      global_p25_ratio: global.p25_ratio,
      global_p75_ratio: global.p75_ratio,
      global_peer_n: global.peer_n,
      implied_quartiles: { q1: pct(values, 0.25), median: pct(values, 0.5), q3: pct(values, 0.75) },
      candidate_count: board.length,
      watchlist_covered: board.filter((r) => r.watchlist).length,
      fallback_count: board.filter((r) => r.peer.fallback).length,
      confidence_counts: confidenceCounts,
      verdict_counts: verdictCounts,
      mcap_excluded_count: mcapExcluded,
      token_launch_probability: 'NOT AVAILABLE — no labelled training set in snapshot.',
      expected_fdv: 'NOT AVAILABLE — no circulating/total supply in snapshot.',
      auc: 'NOT AVAILABLE — no labelled outcomes in snapshot.',
    },
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (!Number.isSafeInteger(r.implied_low_usd) || r.implied_low_usd <= 0) return `${r.slug} has implied low ${r.implied_low_usd}`;
    if (!Number.isSafeInteger(r.implied_high_usd) || r.implied_high_usd <= 0) return `${r.slug} has implied high ${r.implied_high_usd}`;
    if (r.rank_range[0] > r.rank_range[1]) return `${r.slug} has an inverted rank range`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
