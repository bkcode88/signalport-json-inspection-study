# Security and private information

This tool reads a local file or standard input and performs no network requests.
It does not load `.env` files or connect to SignalPort accounts or brokers.
The CLI returns inspection messages, not the original input values.

Use only synthetic or manually scrubbed examples. The original checker's
credential hints are deliberately incomplete: nested arrays, deeper object
properties, unfamiliar names and unrecognized URL shapes can evade them.
It is not a secret scanner or sanitization guarantee.

Do not put credentials, private URLs, account information or customer logs in a
public issue. For a private report, use the official SignalPort contact page:
https://signalportai.com/contact/

If real credentials have been exposed, follow the relevant provider's revocation
process; deleting a public example is not evidence that a secret remains private.
