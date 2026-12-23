#!/usr/bin/env node
/**
 * Dual-mode CLI & MCP stdio entrypoint for @fatepartner/bazi-solar-term-mcp.
 *
 * Usage:
 *   bazi-solar-term-mcp                                           # Run stdio MCP server (default)
 *   bazi-solar-term-mcp calculate "1996-02-04 20:43" --city Taipei
 *   bazi-solar-term-mcp solar-terms "1996-02-04 20:43"
 *   bazi-solar-term-mcp audit "1996-02-04 20:43" 丙子 庚寅 戊午 壬戌
 *   bazi-solar-term-mcp compatibility "1992-11-03 00:35" "1994-06-18 14:20" --city-a Tokyo --city-b Taipei
 *   bazi-solar-term-mcp timing-2027 "1992-11-03 00:35" ["1994-06-18 14:20"] --city-a Tokyo --gender-a male
 */
import {
  analyzeBaziCompatibilitySummary,
  auditLlmBaziAnswer,
  calculateBaziChart,
  check2027LoveTiming,
  checkSolarTermBoundary,
} from './engine.mjs';
import { startMcpStdioServer } from './mcp-server.mjs';

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === '--mcp' || cmd === 'serve') {
  startMcpStdioServer();
} else if (cmd === '--help' || cmd === '-h') {
  console.log(`bazi-solar-term-mcp v1.2.0 — Deterministic BaZi / Four Pillars MCP Server & CLI

Usage:
  bazi-solar-term-mcp                                              Start MCP JSON-RPC stdio server
  bazi-solar-term-mcp calculate "YYYY-MM-DD HH:mm" [--city NAME] [--tz IANA] [--lon DEG] [--no-tst]
  bazi-solar-term-mcp solar-terms "YYYY-MM-DD HH:mm" [--city NAME] [--tz IANA]
  bazi-solar-term-mcp audit "YYYY-MM-DD HH:mm" <Year> <Month> <Day> [Hour] [--city NAME] [--no-tst]
  bazi-solar-term-mcp compatibility "<PersonA>" "<PersonB>" [--city-a NAME] [--city-b NAME] [--gender-a male|female] [--gender-b male|female] [--locale en|zh-hant|zh-hans|ja] [--no-tst]
  bazi-solar-term-mcp timing-2027 "<PersonA>" ["<PersonB>"] [--city-a NAME] [--city-b NAME] [--gender-a male|female] [--gender-b male|female] [--locale en|zh-hant|zh-hans|ja] [--no-tst]

Maintained by Fate Partner (https://fatepartner.com/en/tools/bazi-chart)`);
} else if (cmd === 'calculate') {
  const birthDateTime = args[1];
  const city = parseFlag(args, '--city');
  const timeZone = parseFlag(args, '--tz');
  const lonRaw = parseFlag(args, '--lon');
  const useTrueSolarTime = !args.includes('--no-tst');
  const result = calculateBaziChart({
    birthDateTime,
    city,
    timeZone,
    longitude: lonRaw !== undefined ? Number(lonRaw) : undefined,
    useTrueSolarTime,
  });
  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'solar-terms') {
  const birthDateTime = args[1];
  const city = parseFlag(args, '--city');
  const timeZone = parseFlag(args, '--tz');
  console.log(JSON.stringify(checkSolarTermBoundary({ birthDateTime, city, timeZone }), null, 2));
} else if (cmd === 'audit') {
  const [, birthDateTime, claimedYear, claimedMonth, claimedDay, claimedHour] = args;
  const city = parseFlag(args, '--city');
  const useTrueSolarTime = !args.includes('--no-tst');
  console.log(
    JSON.stringify(
      auditLlmBaziAnswer({
        birthDateTime,
        claimedYear,
        claimedMonth,
        claimedDay,
        claimedHour: claimedHour && !claimedHour.startsWith('--') ? claimedHour : undefined,
        city,
        useTrueSolarTime,
      }),
      null,
      2,
    ),
  );
} else if (cmd === 'compatibility') {
  const personABirth = args[1];
  const personBBirth = args[2];
  const useTrueSolarTime = !args.includes('--no-tst');
  const result = analyzeBaziCompatibilitySummary({
    personA: {
      birthDateTime: personABirth,
      city: parseFlag(args, '--city-a') ?? parseFlag(args, '--city'),
      timeZone: parseFlag(args, '--tz-a'),
      gender: parseFlag(args, '--gender-a'),
      useTrueSolarTime,
    },
    personB: {
      birthDateTime: personBBirth,
      city: parseFlag(args, '--city-b'),
      timeZone: parseFlag(args, '--tz-b'),
      gender: parseFlag(args, '--gender-b'),
      useTrueSolarTime,
    },
    locale: parseFlag(args, '--locale'),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'timing-2027') {
  const personABirth = args[1];
  const maybeSecond = args[2] && !args[2].startsWith('--') ? args[2] : undefined;
  const useTrueSolarTime = !args.includes('--no-tst');
  const result = check2027LoveTiming({
    personA: {
      birthDateTime: personABirth,
      city: parseFlag(args, '--city-a') ?? parseFlag(args, '--city'),
      timeZone: parseFlag(args, '--tz-a') ?? parseFlag(args, '--tz'),
      gender: parseFlag(args, '--gender-a') ?? parseFlag(args, '--gender'),
      useTrueSolarTime,
    },
    ...(maybeSecond
      ? {
          personB: {
            birthDateTime: maybeSecond,
            city: parseFlag(args, '--city-b'),
            timeZone: parseFlag(args, '--tz-b'),
            gender: parseFlag(args, '--gender-b'),
            useTrueSolarTime,
          },
        }
      : {}),
    locale: parseFlag(args, '--locale'),
  });
  console.log(JSON.stringify(result, null, 2));
} else {
  console.error(`Unknown command: ${cmd}. Run with --help for usage.`);
  process.exit(1);
}
