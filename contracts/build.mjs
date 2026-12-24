// Compiles the contract with the npm package solc 0.8.30 (its folder in SOLC) and writes what the server needs to publish and verify it.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const solc = createRequire(import.meta.url)(process.env.SOLC ?? 'solc');
const here = new URL('.', import.meta.url).pathname, file = 'WorvaneReceipts.sol';
const input = { language: 'Solidity', sources: { [file]: { content: readFileSync(here + file, 'utf8') } }, settings: { optimizer: { enabled: true, runs: 10_000 }, evmVersion: 'paris', outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'metadata'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors?.length) { console.error(out.errors.map((e) => e.formattedMessage).join('\n')); if (out.errors.some((e) => e.severity === 'error')) process.exit(1); }
const c = out.contracts[file].WorvaneReceipts;
writeFileSync(here + 'WorvaneReceipts.json', JSON.stringify({ compiler: solc.version().replace(/\.Emscripten.*/, ''), input, code: '0x' + c.evm.bytecode.object, runs: '0x' + c.evm.deployedBytecode.object }) + '\n');
console.log(c.evm.deployedBytecode.object.length / 2, 'bytes');
