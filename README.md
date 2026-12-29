# Last Check

A small, offline test for a home-service quote follow-up. All examples are synthetic. Each run produces a list of decisions. It cannot reach an inbox, phone or calendar.

LedgerLensLab made this sample with assistance from OpenAI Codex.

[Run the example](https://sen2450yang.github.io/last-check-replay/) · [Watch the captioned 40-second walkthrough](https://sen2450yang.github.io/last-check-replay/proof.mp4) · [Inspect the test output](run.json)

## Decide at handoff

A contractor offers to repair a fence. Ten seconds before the reminder is due, the customer asks about a side gate. There is still a timer in the queue. Hit **Replay**. At the deadline and again on retry the reply stops the reminder. Then use **No reply** to see an open estimate pass once.

The fixture has 24 deliberately chosen histories. A timer that ignores every condition would propose 30 attempts. The example marks 7 eligible. Both totals count attempts in a synthetic test. They do not estimate a savings rate or a business outcome. The walkthrough uses captured browser states with timed captions.

## Reproduce

1. Open `index.html` locally. No build step or third-party assets are needed.
2. With Node 24 or later, run `node test.cjs` for the 24 examples plus 6,480 combinations of quote state, contact permission, freshness, timing and repetitions. Run `node fixture.cjs` to check that the manual exercise matches the source.
3. In a disposable n8n test environment, import [manual-test.json](manual-test.json) and run it manually. The only nodes are a manual start and three code nodes. The last node compares all results to independent expected sequences. The saved [run](run.json) was executed on n8n 3.7.6 without external network access. It contains only the steps and the test output.
4. With Python 3.11 or later, run `python -B reservation.py` for a separate in-memory SQLite check. Eight simultaneous workers contend for one reservation. Repeat attempts, a prior reply, another shop and an obsolete revision are tested over 10 rounds. This test uses different code and a real unique constraint.

## Assumptions

The example handles one follow-up per quote revision. Events are processed in receipt order. Reply, booking, withdrawal or a newer version stop that quote. Opt-out applies across quotes for the same customer in the same shop. A complete read no more than 15 seconds old is required by this example. Any ambiguous read holds the reminder. No online account or local secret is needed.

The browser and n8n fixture keep decisions in memory for each scenario. An actual installation would need authenticated event sources, durable state across runs, a shared reservation, explicit consent rules and reconciliation with the provider. A reply after handoff cannot recall an earlier message. No live integration with Jobber, Housecall Pro, ServiceTitan, a calendar or an SMS gateway is claimed.
