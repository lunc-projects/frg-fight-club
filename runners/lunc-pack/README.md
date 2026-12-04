# Pack runner — patched review copy (NOT deployed)

This is a copy of the Studio's live pack runner source
(`pack-runner.mjs`, pre-fix SHA-256
`5c164222adcdb6973b973916c177bc8cd7a94866f9bda024096f275d5f634415`,
identical to the copy in the Dec 4, 2026 evidence packs) with the
pack price-of-record changes, for review alongside the router fix on
this branch:

- **v1 (commit 2fb3fc9):** `verifyBscPayment` takes the payment
  reference from the SERVER-computed quote stored on the order
  (`usdtServerQuoted`, written by the router at order creation)
  instead of the stored `usdtQuoted` alone. The client's submitted
  claim (`usdtClaimed`) is never used as a price.
- **v2 (this revision):** the v1 legacy fallback is REMOVED. An order
  with no `usdtServerQuoted` (created before the router fix) now
  FAILS CLOSED in `verifyBscPayment` with a `legacyHold` verdict,
  before any chain work: the pass records the hold in its state file
  (`legacyHold`) and marks the order failed on the API with the
  explicit legacy reason (`LEGACY_HOLD_ERROR`). A legacy order is
  never settled against the stored client-submitted quote; each one
  is resolved only by a separate explicit owner decision, outside
  this runner.
- **v2:** a reconciliation sweep (`runReconSweep`, ridden on the
  normal pass) handles payments sent BEFORE the router rejected the
  order submission: the router stores an auditable rejection record
  for every quote-mismatch / no-price rejection, and the sweep
  verifies the actual BSC payment (`inspectBscPayment`) and parks the
  verified facts on the record via the API
  (`awaiting-owner-decision` | `no-payment-found`). The sweep never
  delivers LUNC, never creates an order, and never refunds anything.

Nothing here is deployed, scheduled, or running. The live runner on
the operator server is untouched; this copy exists so the receiving
side can review and test the exact runner change that pairs with the
router fix before any cutover decision.
