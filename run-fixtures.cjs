/* Public, deliberately synthetic examples. No credentials, accounts or network. */
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const utility=path.join(__dirname,'webhook-validator.js');
const {inspectMessage}=require(utility);
const cases=[
 ['syntax','trailing-comma','{"side":"buy",}'],['syntax','single-quotes',"{'side':'buy'}"],['syntax','missing-brace','{"side":"buy"'],['syntax','unquoted-text','buy EURUSD'],
 ['json-shape','array','[]'],['json-shape','string','"buy"'],['json-shape','null','null'],['json-shape','boolean','true'],
 ['credential-warning','password','{"password":"SYNTHETIC_VALUE_ONLY"}'],['credential-warning','nested-api-key','{"message":{"api_key":"SYNTHETIC_VALUE_ONLY"}}'],['credential-warning','private-url','{"url":"https://example.invalid/hooks/SYNTHETIC_VALUE_ONLY"}'],['credential-warning','account-login','{"login":"SYNTHETIC_VALUE_ONLY"}'],
 ['templates','ticker','{"symbol":"{{ticker}}"}'],['templates','bar-time','{"event":"inspect","time":"{{time}}"}'],['templates','numeric-price','{"entry":"{{close}}"}'],['templates','direction-template','{"action":"{{strategy.order.action}}","symbol":"{{ticker}}"}'],
 ['object-inspection','common-fields','{"side":"buy","symbol":"EURUSD","entry":1.1,"stop":1.09}'],['object-inspection','informational-event','{"event":"inspect","chart_symbol":"EURUSD"}'],['object-inspection','empty-object','{}'],['object-inspection','nested-fields','{"message":{"action":"sell","symbol":"EURUSD"}}'],
 ['execution-not-established','unknown-broker-symbol','{"side":"buy","symbol":"NOT_A_REAL_BROKER_SYMBOL"}'],['execution-not-established','no-stop','{"side":"buy","symbol":"EURUSD"}'],['execution-not-established','no-account-state','{"side":"buy","symbol":"EURUSD","entry":1.1}'],['execution-not-established','chart-symbol-not-mapping','{"side":"sell","symbol":"OANDA:EURUSD"}'],
 ['numeric-review','nonnumeric-price','{"entry":"not-a-number"}'],['numeric-review','null-stop','{"stop":null}'],['numeric-review','zero-distance','{"distance":0}'],['numeric-review','negative-risk','{"risk":-1}'],
 ['documented-limits','deep-key','{"a":{"b":{"c":{"d":{"e":{"password":"SYNTHETIC_VALUE_ONLY"}}}}}}'],['documented-limits','array-key','{"items":[{"password":"SYNTHETIC_VALUE_ONLY"}]}'],['documented-limits','unfamiliar-key','{"custom_private_value":"SYNTHETIC_VALUE_ONLY"}'],['documented-limits','unfamiliar-url','{"url":"https://example.invalid/private/SYNTHETIC_VALUE_ONLY"}']
].map(([group,id,input])=>({group,id,input,...inspectMessage(input)}));
const result={created_date_local:'2026-12-06 America/Vancouver',method:'Fixed, purposively constructed fixture set. No random sample, customer data, deliveries, broker connections or orders.',utility_sha256:crypto.createHash('sha256').update(fs.readFileSync(utility)).digest('hex'),cases:cases.length,syntax_or_inspection_checked:cases.filter(x=>x.valid).length,needs_review:cases.filter(x=>!x.valid).length,results:cases};
fs.writeFileSync(path.join(__dirname,'fixture-results.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({cases:result.cases,inspection_checked:result.syntax_or_inspection_checked,needs_review:result.needs_review,utility_sha256:result.utility_sha256}));
