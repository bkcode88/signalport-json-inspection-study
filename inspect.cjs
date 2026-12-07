#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const {inspectMessage} = require('./webhook-validator.js');
const MAX_INPUT_BYTES = 64 * 1024;

function usage() {
  console.log('Usage: node inspect.cjs --file example.json');
  console.log('       cat example.json | node inspect.cjs');
  console.log('Use only synthetic or scrubbed JSON. Input stays on this computer.');
  console.log('Exit 0: inspection checked; 1: needs review; 2: usage or input error.');
  console.log('A checked result is not delivery, receiver compatibility or broker readiness.');
}

async function boundedText(stream) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > MAX_INPUT_BYTES) {
      const error = new Error('input_limit');
      error.code = 'INPUT_LIMIT';
      throw error;
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    usage();
    return;
  }
  if (!(args.length === 0 || (args.length === 2 && args[0] === '--file' && args[1]))) {
    console.error(JSON.stringify({error: 'Use --file PATH or pipe JSON on standard input.'}));
    process.exitCode = 2;
    return;
  }
  if (!args.length && process.stdin.isTTY) {
    usage();
    process.exitCode = 2;
    return;
  }
  try {
    const raw = await boundedText(args.length ? fs.createReadStream(args[1]) : process.stdin);
    const result = inspectMessage(raw);
    console.log(JSON.stringify({
      scope: 'local_json_inspection_only',
      inspection: result.valid ? 'checked' : 'needs_review',
      summary: result.summary,
      details: result.details,
    }, null, 2));
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    console.error(JSON.stringify({error: error.code === 'INPUT_LIMIT'
      ? 'Input exceeds 64 KiB. Use a scrubbed example under 12,000 characters.'
      : 'Unable to read or inspect this input. Use a readable synthetic JSON example.'}));
    process.exitCode = 2;
  }
}

main();
