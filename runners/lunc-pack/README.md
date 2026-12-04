# Pack runner — patched review copy (NOT deployed)

This is a copy of the Studio's live pack runner source
(`pack-runner.mjs`, pre-fix SHA-256
`5c164222adcdb6973b973916c177bc8cd7a94866f9bda024096f275d5f634415`,
identical to the copy in the Dec 4, 2026 evidence packs) with ONE
change, for review alongside the router fix on this branch:

- `verifyBscPayment` now takes the payment reference from the
  SERVER-computed quote stored on the order (`usdtServerQuoted`,
  written by the router at order creation) instead of the stored
  `usdtQuoted` alone. The client's submitted claim (`usdtClaimed`) is
  never used as a price. Orders created before the router fix carry no
  `usdtServerQuoted`; for those legacy orders the stored `usdtQuoted`
  remains the fallback reference (documented in the code).

Nothing here is deployed, scheduled, or running. The live runner on
the operator server is untouched; this copy exists so the receiving
side can review and test the exact runner change that pairs with the
router fix before any cutover decision.
