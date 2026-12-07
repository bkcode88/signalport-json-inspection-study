/* A local JSON inspection utility. It has no delivery or account connection. */
(() => {
  'use strict';
  function inspectMessage(raw) {
    const text = String(raw ?? '').trim();
    if (!text) return {valid: false, summary: 'Enter a non-sensitive JSON example.', details: []};
    if (text.length > 12000) return {valid: false, summary: 'Use an example shorter than 12,000 characters.', details: []};
    let value;
    try { value = JSON.parse(text); }
    catch { return {valid: false, summary: 'This is not valid JSON. Check quotation marks, commas and matching braces.', details: ['Some receivers also accept documented text formats. A JSON syntax error does not evaluate those formats.']}; }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {valid: false, summary: 'This is valid JSON, but this checker expects a JSON object.', details: ['Use an object with named fields for this inspection. Check the selected receiver’s actual format requirements.']};
    }
    const fields = new Map(), sensitive = [], seen = new Set();
    function walk(object, depth) {
      if (depth > 4 || !object || Array.isArray(object) || typeof object !== 'object') return;
      for (const [key, entry] of Object.entries(object)) {
        const normalized = key.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        if (/(^|_)(password|passwd|secret|token|api_key|apikey|webhook_url|login|account_number)($|_)/.test(normalized)) sensitive.push(key);
        if (entry && typeof entry === 'object') walk(entry, depth + 1);
        else if (!fields.has(normalized)) fields.set(normalized, entry);
      }
    }
    walk(value, 0);
    if (sensitive.length || /https?:\/\/[^\s"']+\/(?:hooks?|webhooks?)\//i.test(text)) {
      return {valid: false, summary: 'Remove credential-like fields or private webhook URLs from the example.', details: ['Sensitive values are not repeated here. Use a scrubbed sample. This check cannot detect every kind of secret.']};
    }
    const details = ['JSON object syntax is valid. This does not establish delivery, supported semantics or broker readiness.'];
    const placeholders = text.match(/\{\{[^{}]+\}\}/g) || [];
    if (placeholders.length) details.push('Template placeholders are present. Check their supported syntax and inspect the expanded values in an actual delivery.');
    const first = keys => keys.find(key => fields.has(key) && fields.get(key) !== '');
    const direction = first(['side', 'action', 'direction', 'order_action', 'signal']);
    const symbol = first(['ticker', 'symbol', 'instrument', 'chart_symbol']);
    if (direction) {
      const item = String(fields.get(direction));
      details.push(/^(buy|sell|long|short)$/i.test(item) ? 'A common direction value is present; verify its meaning for the intended receiver.' : 'A direction-like field is present. Its value needs receiver-specific review.');
    } else details.push('No common direction field was found. This may be an informational event rather than an entry instruction.');
    details.push(symbol ? 'An instrument-like field is present. Check the chart identity and exact broker mapping separately.' : 'No common instrument field was found. Check the intended receiver’s source-identity requirements.');
    for (const key of ['entry', 'entry_price', 'price', 'stop', 'stop_loss', 'sl', 'risk', 'distance']) {
      if (fields.has(key) && !/\{\{/.test(String(fields.get(key))) && (fields.get(key) === null || fields.get(key) === '' || !Number.isFinite(Number(fields.get(key))))) {
        if (!seen.has(key)) details.push('Review the numeric value in the ' + key + ' field.');
        seen.add(key);
      }
    }
    return {valid: true, summary: 'Syntax checked. Review the message’s meaning and the remaining setup separately.', details};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {inspectMessage};
  if (typeof document === 'undefined') return;
  const form = document.getElementById('webhook-validator');
  if (!form) return;
  const input = document.getElementById('validator-input'), result = document.getElementById('validator-result');
  function render(focus = false) {
    const checked = inspectMessage(input.value);
    document.getElementById('validator-summary').textContent = checked.summary;
    document.getElementById('validator-details').replaceChildren(...checked.details.map(text => {
      const item = document.createElement('li'); item.textContent = text; return item;
    }));
    result.dataset.syntax = checked.valid ? 'checked' : 'review';
    if (focus) result.focus();
  }
  form.addEventListener('submit', event => { event.preventDefault(); render(true); });
  document.getElementById('validator-clear').addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  render();
})();
