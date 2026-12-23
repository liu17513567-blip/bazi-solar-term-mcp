#!/usr/bin/env node
/**
 * Self-test suite for bazi-solar-term-mcp v1.2.0:
 * 1. Verifies 100/100 exact match against benchmark/bazi-boundary-100.json
 * 2. Verifies cross-timezone UTC solar-term precision (JST & EST)
 * 3. Verifies check_solar_term_boundary and audit_llm_bazi_answer
 * 4. Verifies v1.2 analyze_bazi_compatibility_summary (known + unknown hour, zero scores)
 * 5. Verifies v1.2 check_2027_love_timing (solo + couple mode, 12 solar-term months, JST vs CST)
 * 6. Spawns the real MCP stdio server and verifies JSON-RPC initialize -> tools/list (5 tools) -> tools/call
 * 7. Verifies CLI subcommands (compatibility & timing-2027)
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MCP_ATTRIBUTION,
  analyzeBaziCompatibilitySummary,
  auditLlmBaziAnswer,
  calculateBaziChart,
  check2027LoveTiming,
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

// 3. Verify boundary proximity & LLM audit tool + upgraded attribution links
const boundary = checkSolarTermBoundary({ birthDateTime: '1991-06-06 12:18', city: 'Osaka', windowHours: 24 });
assert.equal(boundary.isHighRiskBoundary, true);
assert.equal(boundary.nearestMonthBoundaryJie.name, '芒种');
assert.equal(boundary.attribution.freeBaZiChart, 'https://fatepartner.com/en/tools/bazi-chart');
assert.equal(boundary.attribution.annual2027Forecast, 'https://fatepartner.com/en/annual-2027');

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
assert.equal(audit.attribution.compatibilityManual, MCP_ATTRIBUTION.compatibilityManual);
console.log('[PASS] check_solar_term_boundary & audit_llm_bazi_answer verified');

// 4. Verify v1.2 Tool #4: analyze_bazi_compatibility_summary
const compatKnown = analyzeBaziCompatibilitySummary({
  personA: { birthDateTime: '1992-11-03 00:35', gender: 'male', city: 'Tokyo' }, // Day: 癸未
  personB: { birthDateTime: '1994-06-18 14:20', gender: 'female', city: 'Taipei' },
  locale: 'ja',
});
assert.equal(compatKnown.personA.birthHourKnown, true);
assert.equal(compatKnown.personB.birthHourKnown, true);
assert.equal(compatKnown.unknownHourNote, null);
assert.equal(compatKnown.personA.fullChart, '壬申 庚戌 癸未 癸丑');
assert.ok(compatKnown.dayMasterInteraction.aSeesBAsTenGod.includes('·'));
assert.ok(compatKnown.dayMasterInteraction.bSeesAAsTenGod.includes('·'));
assert.ok(compatKnown.keyDynamics.strengths.length >= 1);
assert.ok(compatKnown.keyDynamics.frictionPoints.length >= 1);
assert.ok(compatKnown.keyDynamics.communicationFocus.length >= 1);
assert.equal(compatKnown.nextSteps.fullCompatibilityManual, 'https://fatepartner.com/ja/bazi-marriage');
assert.equal(compatKnown.nextSteps.freeBaZiChart, 'https://fatepartner.com/ja/tools/bazi-chart');
assert.equal(compatKnown.nextSteps.annual2027Couple, 'https://fatepartner.com/ja/annual-2027');
assert.equal(compatKnown.attribution.provider, 'Fate Partner');
const compatFlat = JSON.stringify(compatKnown);
assert.equal(/\bscore\b|\bpercentage\b|\b\d{1,3}%/i.test(compatFlat), false, 'Must never output compatibility scores/percentages');

// Unknown birth hour must stay in 3-pillar mode and never fabricate an hour
const compatUnknownHour = analyzeBaziCompatibilitySummary({
  personA: { birthDateTime: '1992-11-03', city: 'Tokyo' }, // Day: 癸未
  personB: { birthDateTime: '1992-11-08', city: 'Taipei' }, // Day: 戊子 (戊癸 Five Combination + 子未 Six Harm)
  locale: 'zh-hant',
});
assert.equal(compatUnknownHour.personA.birthHourKnown, false);
assert.equal(compatUnknownHour.personA.pillars.hour, null);
assert.equal(compatUnknownHour.personB.birthHourKnown, false);
assert.equal(compatUnknownHour.personB.pillars.hour, null);
assert.ok(compatUnknownHour.unknownHourNote && compatUnknownHour.unknownHourNote.includes('3 confirmed pillars'));
assert.equal(compatUnknownHour.dayMasterInteraction.relation, 'five_combination');
assert.equal(compatUnknownHour.dayMasterInteraction.combinationElement, 'Fire');
assert.equal(compatUnknownHour.spousePalaceInteraction.relation, 'hai');
assert.equal(compatUnknownHour.nextSteps.fullCompatibilityManual, 'https://fatepartner.com/zh-hant/bazi-marriage');
console.log('[PASS] analyze_bazi_compatibility_summary verified (known + unknown hour, Five Combination, zero scores)');

// 5. Verify v1.2 Tool #5: check_2027_love_timing (solo + couple)
const timingSolo = check2027LoveTiming({
  personA: { birthDateTime: '1992-11-03 00:35', gender: 'male', city: 'Tokyo' }, // Year: 壬申 (HongLuan=未!), Day: 癸未
  locale: 'en',
});
assert.equal(timingSolo.targetYear, 2027);
assert.equal(timingSolo.annualPillar.ganZhi, '丁未');
assert.equal(timingSolo.mode, 'solo');
assert.equal('personBAnnualSignals' in timingSolo, false);
assert.equal(timingSolo.personAAnnualSignals.stars.hongLuanActive, true, '申 year branch activates HongLuan in 未 year');
assert.equal(timingSolo.personAAnnualSignals.spousePalaceVsWei.relation, 'fuyin');
assert.equal(timingSolo.monthlyWindows.length, 12);
assert.equal(timingSolo.monthlyWindows[0].ganZhi, '壬寅');
assert.equal(timingSolo.monthlyWindows[0].startUtcIso, '2027-02-04T01:46:00Z');
assert.equal(timingSolo.monthlyWindows[5].ganZhi, '丁未');
assert.ok(timingSolo.monthlyWindows[5].yearMonthTags.includes('sui_yue_fuyin'));
assert.equal(timingSolo.monthlyWindows[11].ganZhi, '癸丑');
assert.ok(timingSolo.monthlyWindows[11].yearMonthTags.includes('sui_yue_tkdc'));
assert.equal(timingSolo.nextSteps.annual2027FullReport, 'https://fatepartner.com/en/annual-2027-solo');

const timingCoupleJa = check2027LoveTiming({
  personA: { birthDateTime: '1992-11-03 00:35', gender: 'male', city: 'Tokyo' },
  personB: { birthDateTime: '1994-06-18', gender: 'female', city: 'Taipei' },
  locale: 'ja',
});
assert.equal(timingCoupleJa.mode, 'couple');
assert.ok(timingCoupleJa.personBAnnualSignals);
assert.equal(timingCoupleJa.personBAnnualSignals.birthHourKnown, false);
assert.ok(timingCoupleJa.unknownHourNote && timingCoupleJa.unknownHourNote.includes('Person B'));
assert.equal(timingCoupleJa.calendarTzNote, '節入り日時は日本標準時（JST / UTC+9）基準');
assert.equal(timingCoupleJa.monthlyWindows[9].dateRange, '11/8〜12/7', 'JST M10 starts Nov 8 (UTC 11/7 15:38 = JST 11/8 00:38)');
assert.equal(timingCoupleJa.nextSteps.annual2027FullReport, 'https://fatepartner.com/ja/annual-2027');
assert.equal(/\bscore\b|\bpercentage\b|\b\d{1,3}%/i.test(JSON.stringify(timingCoupleJa)), false);
console.log('[PASS] check_2027_love_timing verified (solo + couple, 12 solar-term months, JST/CST alignment)');

// 6. End-to-end MCP JSON-RPC stdio server check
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
    {
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: {
        name: 'analyze_bazi_compatibility_summary',
        arguments: {
          personA: { birthDateTime: '1992-11-03 00:35', city: 'Tokyo' },
          personB: { birthDateTime: '1992-11-08', city: 'Taipei' },
          locale: 'en',
        },
      },
    },
    {
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: {
        name: 'check_2027_love_timing',
        arguments: {
          personA: { birthDateTime: '1992-11-03 00:35', gender: 'male', city: 'Tokyo' },
          locale: 'en',
        },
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

  assert.equal(responses.length, 7, 'Expected 7 JSON-RPC responses (notification produces none)');
  assert.equal(responses[0].result.serverInfo.name, 'bazi-solar-term-mcp');
  assert.equal(responses[0].result.serverInfo.version, '1.2.0');
  assert.equal(responses[1].result.tools.length, 5);
  assert.deepEqual(
    responses[1].result.tools.map((t) => t.name),
    [
      'calculate_bazi_chart',
      'check_solar_term_boundary',
      'audit_llm_bazi_answer',
      'analyze_bazi_compatibility_summary',
      'check_2027_love_timing',
    ],
  );
  for (const tool of responses[1].result.tools) {
    assert.deepEqual(tool.annotations, {
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  }
  assert.deepEqual(responses[2].result.resources, []);
  assert.deepEqual(responses[3].result.prompts, []);
  const chartPayload = JSON.parse(responses[4].result.content[0].text);
  assert.equal(chartPayload.fullChart, '壬申 庚戌 癸未 癸丑');
  const compatPayload = JSON.parse(responses[5].result.content[0].text);
  assert.equal(compatPayload.dayMasterInteraction.relation, 'five_combination');
  const timingPayload = JSON.parse(responses[6].result.content[0].text);
  assert.equal(timingPayload.monthlyWindows.length, 12);
  console.log('[PASS] MCP JSON-RPC 2.0 stdio handshake, tools/list (5 tools), & tools/call verified');
}

await testMcpStdio();

// 7. CLI subcommands smoke check
const cliCompatOut = execFileSync(
  process.execPath,
  [join(ROOT, 'src/cli.mjs'), 'compatibility', '1992-11-03 00:35', '1992-11-08', '--city-a', 'Tokyo', '--city-b', 'Taipei'],
  { encoding: 'utf8' },
);
assert.equal(JSON.parse(cliCompatOut).dayMasterInteraction.relation, 'five_combination');

const cliTimingOut = execFileSync(
  process.execPath,
  [join(ROOT, 'src/cli.mjs'), 'timing-2027', '1992-11-03 00:35', '--city-a', 'Tokyo', '--gender-a', 'male'],
  { encoding: 'utf8' },
);
assert.equal(JSON.parse(cliTimingOut).monthlyWindows.length, 12);
console.log('[PASS] CLI compatibility & timing-2027 subcommands verified');
console.log('✅ All bazi-solar-term-mcp v1.2.0 tests passed');
