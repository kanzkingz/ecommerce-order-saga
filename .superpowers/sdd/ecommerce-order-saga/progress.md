# SDD ledger — plan: /Users/hellmac/Desktop/portfolio-projects/ecommerce-order-saga/docs/superpowers/plans/2026-12-18-ecommerce-order-saga.md
Setup: Ruling: no git repo, no branch/commits — user commits only when asked — cost: no per-task commit ranges.
Setup: Ruling: per-task gate = tsc --noEmit + Task 7 integration scripts (no unit-test framework in reference repo) — cost: less granular RED/GREEN.
Pre-flight: Tasks 3-6 consume Task 2 contracts; names fixed in Task 2.
Ledger:
Task 3: Ruling: stock edit = compare-and-set $inc (not absolute $set) — an absolute set could overwrite a concurrent reservation and oversell — cost if wrong: admin edit retried up to 5x, 409 under heavy churn.
Task 3: Ruling: release with no reservation stores a RELEASED tombstone — a late reserve after a timeout must not take stock for a cancelled order — cost: one tiny doc per such order.
Task 5: Ruling: DB names prefixed shop_ (shop_auth_db …) — mini-event uses auth_db on the same local Mongo — cost: none.
Task 5: Ruling: Redis only in order-service (inventory/payment have no events to consume) — cost: none.
Task 5: Ruling: sweeper checks payment-service before timing out an order and applies an existing payment instead — avoids cancelling a just-paid order.
Task 6: Ruling: gateway on 5050 — macOS ControlCenter (AirPlay Receiver) listens on 5000 — cost: none.
