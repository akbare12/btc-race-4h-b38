// Apex-Ultra V8 V34 — BTC scalp race bot (btc-race-4h-20261129-1500). 5-layer: L1 anti-chop gate, L2 trend + pure-LP entry, L3 multi-chunk scale-in, L4 asymmetric trailing stop + staged exit, L5 exact-math quota engine. Varian V34: L1 range 58 / ER 0.34, L2 EMA 18/44 + ROC35 52 + pureL +10 win24 + anti-chase 80, L3 $300/bar 3x$100, L4 stop 78 / trailing 116, L5 probe $158.50 trim $164 re-buy $161. Deterministic, stdlib only, no clock/env/random.
import { runBars } from './vendor/makefun-bars.ts';
const SYM = 'CBBTC';
const U = 1000000n; // USDC raw units per $1 (quote_scale 6)
const C100 = 100n * U, C1000 = 1000n * U, PROBE = 158500000n, TRIM = 164000000n, REBUY = 161000000n;
const closes: bigint[] = []; const pureLs: bigint[] = [];
let emaF = 0n, emaS = 0n, filled = 0, scaleBars = 0, inScale = false, exiting = false, probeOut = false, trimOut = false, rebuyPend = false, peakGain = -1000000n;
function isqrt(n: bigint): bigint { if (n < 2n) return n; let x = n, y = (x + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; }
function ema(p: bigint, c: bigint, n: number): bigint { return p + (c - p) * 2n / BigInt(n + 1); }
function rocB(a: bigint, b: bigint): bigint { return b === 0n ? 0n : (a - b) * 10000n / b; }
function absB(x: bigint): bigint { return x >= 0n ? x : -x; }
function sellQty(state: any, usd: bigint, c: bigint, qty: bigint): bigint { const s = state.symbols.get(SYM)!; const q = usd * 10n ** BigInt(s.qty_scale + s.price_scale) / (c * 10n ** BigInt(state.hello.capital.quote_scale)); return q > qty ? qty : q; }
await runBars({ onBatch(state: any, batch: any) {
  for (const f of batch.fills) if (f.status === 'filled') filled++;
  const c = state.close(SYM); if (c === null) return [];
  const dep = state.depthAt(SYM); const d0 = dep ? dep[0] : 0n;
  closes.push(c); pureLs.push(d0 === 0n ? 0n : d0 * 1000000n / isqrt(c));
  if (emaF === 0n) { emaF = c; emaS = c; } else { emaF = ema(emaF, c, 18); emaS = ema(emaS, c, 44); }
  const held = state.positions.get(SYM); const qty: bigint = held ? held.qty : 0n; const cost: bigint = held ? held.cost : 0n;
  const val = state.value(SYM, qty); const i = state.seq - state.warmupBars;
  if (state.warmingUp || closes.length < 46) return [];
  const gain = cost > 0n ? (val - cost) * 10000n / cost : 0n; const gainUsd = cost > 0n ? val - cost : 0n;
  if (qty > 0n && gain > peakGain) peakGain = gain; if (qty === 0n) { peakGain = -1000000n; inScale = false; scaleBars = 0; exiting = false; }
  const orders: any[] = [];
  const buy = (amt: bigint) => { if (amt >= C100 && state.cash >= amt) orders.push({ side: 'buy', symbol: SYM, notional_quote_units: amt, max_slippage_bps: 12 }); };
  const sell = (usd: bigint) => { const q = sellQty(state, usd, c, qty); if (q > 0n) orders.push({ side: 'sell', symbol: SYM, qty: q, max_slippage_bps: 100 }); };
  if (exiting && qty > 0n) { sell(C100); return orders; }
  if (probeOut && qty > 0n) { probeOut = false; sell(val); return orders; }
  if (probeOut && qty === 0n) probeOut = false;
  if (rebuyPend) { rebuyPend = false; trimOut = false; if (qty > 0n) buy(REBUY); return orders; }
  if (qty > 0n) {
    if (gain <= -78n || (peakGain >= 30n && gain <= peakGain - 116n)) { exiting = true; sell(C100); return orders; }
    if (!trimOut && gainUsd >= 300n * U && val >= 500n * U) { trimOut = true; rebuyPend = true; sell(TRIM); return orders; }
    if (i >= 220 && filled < 20 && gain <= 0n) { exiting = true; sell(C100); return orders; }
    return orders;
  }
  const n = closes.length;
  let hi = closes[n - 1], lo = closes[n - 1]; for (let k = 1; k < 30 && k < n; k++) { const x = closes[n - 1 - k]; if (x > hi) hi = x; if (x < lo) lo = x; }
  const rangeBps = (hi - lo) * 10000n / lo;
  let sum = 0n; for (let k = 1; k <= 30 && k < n; k++) sum += absB(closes[n - k] - closes[n - k - 1]);
  const erBps = sum === 0n ? 10000n : absB(closes[n - 1] - closes[n - 31]) * 10000n / sum;
  const sig = rangeBps >= 58n && erBps >= 3400n && emaF > emaS && rocB(c, closes[n - 36]) >= 52n && rocB(pureLs[n - 1], pureLs[n - 25]) >= 7n && rocB(c, closes[n - 11]) < 80n;
  if (sig && inScale && scaleBars < 4) { const rem = C1000 - val; let cnt = rem <= 0n ? 0n : rem / C100; if (cnt > 3n) cnt = 3n; for (let k = 0; k < Number(cnt); k++) buy(C100); scaleBars++; if (val + cnt * C100 >= C1000 || scaleBars >= 4) inScale = false; return orders; }
  if (sig && !inScale && val < C1000 - C100) { inScale = true; scaleBars = 0; for (let k = 0; k < 3; k++) buy(C100); scaleBars++; return orders; }
  if (!sig) inScale = false;
  if (i >= 200 && filled < 20 && !probeOut && state.cash >= PROBE) { probeOut = true; buy(PROBE); return orders; }
  return orders;
} });
