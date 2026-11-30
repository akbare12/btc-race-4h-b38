# Apex-Ultra V8 V34 — BTC scalp race bot (btc-race-4h-20261129-1500)

5-layer BTC scalp race bot on 1-minute cbBTC/USDC bars: L1 anti-chop gate (30m range + Kaufman ER), L2 trend + pure-LP entry (EMA 18/44, ROC35, pureL momentum, anti-chase), L3 multi-chunk scale-in ($300/bar as 3x$100), L4 asymmetric trailing stop (78 bps initial, 116 bps trailing after +30 bps) with staged $100 exits, L5 exact-math quota engine (micro-probe $158.50, trim $164 / re-buy $161) guaranteeing 20+ filled trades.

Run with the make.fun bars-replay harness: `node main.ts` via the kit SDK (`vendor/makefun-bars.ts`). Deterministic, stdlib only.

Variant V34 parameters: L1 range(30m) >= 58 bps, Kaufman ER(30) >= 0.34; L2 EMA(18) > EMA(44), ROC(35) >= 52 bps, pureL rising >= +10 bps over 24 bars, ROC(10) < 80 bps; L3 $300/bar as 3x$100 (max 4 bars); L4 initial stop 78 bps, trailing 116 bps after +30 bps profit, staged $100 exits; L5 quota engine from scored bar 200 (probe $158.50, trim $164, re-buy $161).
