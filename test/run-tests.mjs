#!/usr/bin/env node
/**
 * Self-test suite for @fatepartner/bazi-solar-term-mcp:
 * 1. Verifies 100/100 exact match against benchmark/bazi-boundary-100.json
 * 2. Verifies check_solar_term_boundary and audit_llm_bazi_answer
 * 3. Spawns the real MCP stdio server and verifies JSON-RPC initialize -> tools/list -> tools/call
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditLlmBaziAnswer,
  calculateBaziChart,
  checkSolarTermBoundary,
} from '../src/engine.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// 1. Validate all 100 boundary cases
const dataset = JSON.parse(readFileSync(join(ROOT, 'benchmark/bazi-boundary-100.json'), 'utf8'));
assert.equal(dataset.cases.length, 100, 'Expected 100 benchmark cases');

let passedCases = 0;
for (const c of dataset.cases) {
  const result = calculateBaziChart({
    birthDateTime: c.wallClock,
    timeZone: c.city.iana,
    longitude: c.city.longitude,
    useTrueSolarTime: c.useTrueSolarTime,
  });
  assert.equal(
    result.fullChart,
    c.expected.fullChart,
    `Case ${c.id} (${c.wallClock} ${c.city.nameEn}): got "${result.fullChart}", expected "${c.expected.fullChart}"`,
  );
  passedCases += 1;
}
console.log(`[PASS] 100/100 astronomical boundary cases matched exactly (${passedCases}/100)`);

// 2. Verify cross-timezone UTC solar-term precision (JST UTC+9 & EST UTC-5)
const tokyoPreLichun = calculateBaziChart({
  birthDateTime: '1985-02-04 05:46',
  city: 'Tokyo',
  useTrueSolarTime: false,
});
assert.equal(tokyoPreLichun.pillars.year.ganZhi, '甲子', '1985-02-04 05:46 JST is 25m BEFORE LiChun (06:11 JST / 05:11 UTC+8)');
assert.equal(tokyoPreLichun.pillars.month.ganZhi, '丁丑');

const nyPreLichun = calculateBaziChart({
  birthDateTime: '2020-02-04 03:30',
  city: 'New York',
  useTrueSolarTime: false,
});
assert.equal(nyPreLichun.pillars.year.ganZhi, '己亥', '2020-02-04 03:30 EST is 33m BEFORE LiChun (04:03 EST / 17:03 UTC+8)');
assert.equal(nyPreLichun.pillars.month.ganZhi, '丁丑');
console.log('[PASS] Cross-timezone UTC solar-term alignment verified (Tokyo JST & New York EST)');

// 3. Verify boundary proximity & LLM audit tool
const boundary = checkSolarTermBoundary({ birthDateTime: '1991-06-06 12:18', city: 'Osaka', windowHours: 24 });
assert.equal(boundary.isHighRiskBoundary, true);
assert.equal(boundary.nearestMonthBoundaryJie.name, '芒种');

const audit = auditLlmBaziAnswer({
  birthDateTime: '1992-11-03 00:35',
  city: 'Tokyo',
  claimedYear: '壬申',
  claimedMonth: '庚戌',
  claimedDay: '癸未',
  claimedHour: '壬子', // Wrong hour pillar (ignores Tokyo +35m True Solar Time)
});
assert.equal(audit.exactMatch, false);
assert.equal(audit.checks.hour.correct, false);
assert.equal(audit.checks.hour.expected, '癸丑');
console.log('[PASS] check_solar_term_boundary & audit_llm_bazi_answer verified');

// 3. End-to-end MCP JSON-RPC stdio server check
async function testMcpStdio() {
  const child = spawn(process.execPath, [join(ROOT, 'src/cli.mjs')], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const responses = [];
  let buf = '';
  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let nl;
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) responses.push(JSON.parse(line));
    }
  });

  const requests = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', clientInfo: { name: 'test', version: '1.0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'resources/list', params: {} },
    { jsonrpc: '2.0', id: 4, method: 'prompts/list', params: {} },
    {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'calculate_bazi_chart',
        arguments: { birthDateTime: '1992-11-03 00:35', city: 'Tokyo', useTrueSolarTime: true },
      },
    },
  ];

  for (const req of requests) {
    child.stdin.write(`${JSON.stringify(req)}\n`);
  }
  child.stdin.end();

  await new Promise((resolve, reject) => {
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`MCP exited ${code}`))));
    child.on('error', reject);
  });

  assert.equal(responses.length, 5, 'Expected 5 JSON-RPC responses (notification produces none)');
  assert.equal(responses[0].result.serverInfo.name, 'bazi-solar-term-mcp');
  assert.equal(responses[1].result.tools.length, 3);
  assert.deepEqual(responses[2].result.resources, []);
  assert.deepEqual(responses[3].result.prompts, []);
  const toolPayload = JSON.parse(responses[4].result.content[0].text);
  assert.equal(toolPayload.fullChart, '壬申 庚戌 癸未 癸丑');
  console.log('[PASS] MCP JSON-RPC 2.0 stdio handshake, tools/list (3 tools), resources/list, prompts/list & tools/call verified');
}

await testMcpStdio();
console.log('✅ All @fatepartner/bazi-solar-term-mcp tests passed');
