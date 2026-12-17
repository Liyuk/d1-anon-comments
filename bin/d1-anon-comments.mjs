#!/usr/bin/env node
import { existsSync } from 'node:fs';

const srcCli = new URL('../src/cli.ts', import.meta.url);
const distCli = new URL('../dist/src/cli.js', import.meta.url);
const { runCli } = await import(existsSync(srcCli) ? srcCli.href : distCli.href);

const exitCode = await runCli(process.argv.slice(2));
process.exitCode = exitCode;
