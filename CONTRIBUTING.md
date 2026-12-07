# Contributing

Use synthetic examples only. Do not submit customer payloads, account identifiers,
credentials, private webhook URLs or trading logs in issues or pull requests.

Run `node --test` before proposing a change. There is no package-install step.
The four original files listed in `PROVENANCE.json` preserve the published
December 6, 2026 study snapshot. Do not rewrite them to make a test pass. A changed
checker or corpus needs a separately identified snapshot with updated methods,
hashes and results; it must not silently replace the original evidence.

Useful contributions include clearer limitations, synthetic edge cases and
CLI usability. Broker connections, order delivery, trading credentials and live
execution are outside this repository's scope.

An inspection result must never be relabeled as a successful trade, compatibility
certificate, security clearance or representative customer error rate.
