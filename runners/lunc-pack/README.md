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
  verifies the actual BSC payment (`inspectBscPayment`) and parks
  the verified facts on the record via the API
  (`awaiting-owner-decision` | `no-payment-found`). The sweep never
  delivers LUNC, never creates an order, and never refunds anything.
- **v3 (this revision — independent review of v2):**
  - The 0.01 rounding slack in `verifyBscPayment` is REMOVED: the
    payment must reach the server quote exactly, in base units. The
    review's repro (quote 0.6064, paid 0.6003) settled under v2; it
    is rejected now, as is any payment even 0.0001 under the quote.
  - A null BSC receipt in the sweep is INDETERMINATE, not an
    absence: the record is parked as pending (`reconPending` on the
    record + `reconPending` in this runner's state file) and
    retried on later passes; only a receipt still invisible after
    24 h (`reconPendingMaxAgeMs`) concludes `no-payment-found`. An
    indeterminate state never delivers and never concludes early.
  - Router side (same branch): rejection-record writes have a
    durable recovery path (retry → degraded fallback writes incl. a
    deadletter list the sweep reads → a loud
    `PACK_REJECTION_RECORD_LOST` log line carrying the full record
    JSON as the re-drive artifact); `packReconList` paginates the
    full rejected list (500, not 200); and "first reconciliation
    wins" is claimed atomically in the router (SET NX), so two
    racing sweeps produce exactly one writer — the loser adopts the
    stored outcome.

Nothing here is deployed, scheduled, or running. The live runner on
the operator server is untouched; this copy exists so the receiving
side can review and test the exact runner change that pairs with the
router fix before any cutover decision.
