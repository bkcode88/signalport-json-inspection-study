# SignalPort JSON inspection study

An offline JSON inspector and a reproducible study of **32 deliberately synthetic webhook examples** from [SignalPort AI](https://signalportai.com/), operated by Capital Catalyst Consulting LLC. It checks object syntax and a few bounded hints. It does **not** validate an execution contract, deliver a webhook, connect an account or place an order.

[![Offline checks](https://github.com/bkcode88/signalport-json-inspection-study/actions/workflows/checks.yml/badge.svg)](https://github.com/bkcode88/signalport-json-inspection-study/actions/workflows/checks.yml)

The unchanged checker and study snapshot are already published with the [SignalPort research method](https://signalportai.com/resources/research/json-syntax-and-execution/). This repository adds a small local CLI, reproducibility checks and contribution guidance. No private SignalPort application code is included.

## Run locally

Use a currently supported Node.js LTS release, version 22 or newer. No package installation, API key or account is required.

The [offline-check workflow](https://github.com/bkcode88/signalport-json-inspection-study/actions/workflows/checks.yml) runs the same tests on Node.js 22, 24 and 26 across Linux, Windows and macOS. Each job records its actual runtime and checks the original study hashes, exact fixture reproduction and CLI behavior. See the linked run for the current results. These checks establish the documented local inspection behavior; they do not test webhook delivery or broker execution.

```sh
node --test
node inspect.cjs --file examples/informational.json
node inspect.cjs --file examples/needs-review.txt
```

The second inspection intentionally returns exit 1. You can also pipe a scrubbed example:

```sh
printf '%s' '{"event":"inspect_example","chart_symbol":"{{ticker}}"}' | node inspect.cjs
```

The CLI reads only the selected local file or standard input. It makes no network requests, loads no `.env` file and prints inspection messages rather than the original input values. The input transport is bounded at 64 KiB; the published checker separately limits trimmed text to 12,000 JavaScript characters.

| Exit | JSON `inspection` | Meaning |
| --- | --- | --- |
| 0 | `checked` | The checker completed its inspection. Delivery, supported semantics and broker readiness remain unverified. |
| 1 | `needs_review` | Syntax, object shape, a credential-like field or another inspected condition requires review. |
| 2 | No inspection result | Usage, input size or local input-read error. |

An unknown broker symbol can receive `checked`. That is a documented example of the boundary, not permission to trade.

## Reproduce the published study

```sh
node run-fixtures.cjs
```

The runner rewrites `fixture-results.json` beside itself. It should reproduce the committed file byte for byte, with 32 cases, 20 inspection-checked results and 12 needs-review results. `node --test` performs this reproduction in a temporary directory so it does not rewrite the repository snapshot.

| Synthetic group | Cases | Checked | Needs review |
| --- | ---: | ---: | ---: |
| Malformed syntax | 4 | 0 | 4 |
| JSON shape | 4 | 0 | 4 |
| Credential-like examples | 4 | 0 | 4 |
| Template placeholders | 4 | 4 | 0 |
| Object inspection | 4 | 4 | 0 |
| Execution not established | 4 | 4 | 0 |
| Numeric-review boundaries | 4 | 4 | 0 |
| Documented detection limits | 4 | 4 | 0 |
| **Total** | **32** | **20** | **12** |

The fixture set is purposively constructed. It is not random, representative of customers or a measurement of a provider's error rate. Its counts are not successful trades, broker acceptance, profitability, latency or reliability measurements.

## Known limits

- JSON syntax does not establish receiver-specific field names, supported commands, chart/broker symbol mapping, account permissions, risk calculations, market availability or a broker result.
- Template placeholders are not expanded or verified against TradingView here.
- Numeric hints are not a trading-risk engine. Zero distances, negative values or missing protections can remain syntactically acceptable.
- Credential hints are incomplete. Deep properties, nested arrays, unfamiliar keys and other URL shapes can evade them. This is not a secret scanner or sanitization guarantee.
- Examples are generic inspection inputs, not a production SignalPort or broker payload specification. Do not turn them into live alerts without separately validating the actual receiver and account workflow.

Use only synthetic or manually scrubbed examples. See [security guidance](SECURITY.md). The tests include a documented missed-credential case and a syntactically accepted but nonexistent broker symbol so these limits remain visible.

## Inspect from Node code

```js
const {inspectMessage} = require('./webhook-validator.js');
const result = inspectMessage('{"event":"inspect_example"}');
console.log(result.summary, result.details);
```

The original function's `valid` property means accepted by this limited inspector. It does not mean a valid order. The CLI uses the less ambiguous `inspection` label instead.

## Provenance and citation

The original study snapshot was prepared December 6, 2026. Its four exact files and SHA-256 hashes are recorded in [PROVENANCE.json](PROVENANCE.json) and [SHA256SUMS](SHA256SUMS). On a system with `sha256sum`, run `sha256sum -c SHA256SUMS` to verify them.

The original checker hash is:

```text
5e375bd14eb318c3c54bf0a9f0d505bd9ffd83799e50555fbceebff29c4c0304
```

Compare it with the [public checker source](https://signalportai.com/site-assets/webhook-validator.js) or download the [original four-file study package](https://signalportai.com/site-assets/research/json-inspection-study.zip). The checker and fixture files have not been changed to improve the published counts.

Suggested citation: Capital Catalyst Consulting LLC, *SignalPort JSON inspection study*, fixed synthetic snapshot, December 6, 2026. Link the [method and limitations](https://signalportai.com/resources/research/json-syntax-and-execution/), and identify the repository commit/version you used. Machine-readable metadata is in [CITATION.cff](CITATION.cff).

## About the publisher

[SignalPort AI](https://signalportai.com/) is operated by Capital Catalyst Consulting LLC. The service connects compatible TradingView alerts to an eligible MT4 or MT5 account using the trading plans and risk rules customers choose. Broker-server access, supported instruments and account permissions must be checked on a separate demo account before live use. This repository is a separate offline inspection utility and synthetic study; it has no connection to customer accounts, broker APIs or execution workers.

Read the official [product/company facts](https://signalportai.com/about/), [current connection explanation](https://signalportai.com/security/), or use the [browser JSON inspector](https://signalportai.com/resources/webhook-validator/). Browser practice, modeled plan comparisons, broker-confirmed demo fills and live fills are different evidence.

SignalPort is independent of TradingView, MetaQuotes, brokers and signal providers. This repository does not imply their endorsement. Contributions must use synthetic examples; see [CONTRIBUTING.md](CONTRIBUTING.md). Code and included study artifacts are provided under the [MIT License](LICENSE).
