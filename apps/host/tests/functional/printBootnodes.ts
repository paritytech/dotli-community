// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Prints the light client's bootnodes build value from the address file at `WEBRTC_BOOTNODES`, on the network the
// functional suite runs against. A failure prints one line and exits non-zero, so the script that builds stops first.

import { readFileSync } from 'node:fs';
import { NETWORK } from '../env.js';
import { parseBootnodeFile } from './parseBootnodeFile.js';

try {
  process.stdout.write(`${JSON.stringify(readBootnodes())}\n`);
} catch (error) {
  process.stderr.write(`WEBRTC_BOOTNODES: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}

function readBootnodes() {
  const path = process.env['WEBRTC_BOOTNODES'];
  if (path === undefined || path === '') {
    throw new Error('no address file named');
  }
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    throw new Error(`cannot read the address file ${path}`, { cause: error });
  }
  try {
    return parseBootnodeFile(text, NETWORK);
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}
