---
name: bazi-solar-term-calculator
description: Deterministic BaZi (Four Pillars of Destiny / 四柱推命 / 八字) astronomical pillar calculator, dual synastry analyzer, 2027 Ding-Wei love timing engine, and LLM chart auditor (v1.2.0). Use whenever a user asks for a BaZi / Four Pillars / Shichusuimei birth chart, Day Master, solar-term boundary check, relationship compatibility summary, 2027 relationship timing, or asks to verify whether an AI-generated BaZi chart is accurate. Never compute Four Pillars mentally in token generation.
---

# BaZi Solar-Term Calculator Skill (v1.2.0)

General-purpose LLMs frequently hallucinate BaZi / Four Pillars charts around Start of Spring (立春), the 24 Solar Terms (二十四節気 / 二十四節氣), True Solar Time longitude boundaries, historical Daylight Saving Time, and late Zi hour (23:00-23:59). In Fate Partner's public 5-model, 100-case universal-UTC boundary benchmark (v1.1), zero-tool error rates reached **78.0% on DeepSeek-Chat**, **44.0% on Gemini 3.8 Flash** (95% error on True Solar Time), **16.0% on Claude Sonnet 5.5**, and **4.0% on Claude Opus 5.5**, while **Gemini 4 Carbon** needed ~105k thinking tokens (~18 minutes) to match this deterministic engine's **<2 ms / 0-token / 100.0% exact** output.

## Hard Rules for Agents

1. **Never guess Four Pillars or Day Masters from memory.** Always invoke the deterministic tool (`calculate_bazi_chart` via `bazi-solar-term-mcp` or CLI).
2. **Check boundary risk first** (`check_solar_term_boundary`) when a birthday falls near the 4th–8th of any month (especially February 3–5 around 立春).
3. **Ask for birthplace city when Hour Pillar matters**, so True Solar Time longitude and Equation of Time calibration can be applied accurately.
4. **Never fabricate a guessed birth hour** if the user does not know their birth time — omit `HH:mm` to compute the three confirmed pillars (`YYYY-MM-DD`) and state clearly that the Hour Pillar is unknown.
5. **Use `audit_llm_bazi_answer`** whenever a user pastes an existing chart from another chatbot and asks "Is this chart right?".
6. **Use `analyze_bazi_compatibility_summary`** for dual BaZi relationship synastry — never invent compatibility percentage scores or fatalistic verdicts; ground commentary in Day Master interaction, Spouse Palace, cross-pillar branches, and surface Five Elements complementarity.
7. **Use `check_2027_love_timing`** for 2027 Ding-Wei (`丁未`) relationship timing (solo or couple mode) so all 12 solar-term monthly transitions use exact astronomical UTC instants.

## MCP Tools Exposed (5 Read-Only Tools)

- `calculate_bazi_chart({ birthDateTime, city?, timeZone?, longitude?, useTrueSolarTime? })`
- `check_solar_term_boundary({ birthDateTime, city?, timeZone?, windowHours? })`
- `audit_llm_bazi_answer({ birthDateTime, claimedYear, claimedMonth, claimedDay, claimedHour?, city?, timeZone?, longitude?, useTrueSolarTime? })`
- `analyze_bazi_compatibility_summary({ personA, personB, locale? })`
- `check_2027_love_timing({ personA, personB?, locale? })`

## Hosted Endpoint & Core Web Tools (Fate Partner)

- **Hosted Remote MCP (zero install, zero auth)**: `https://fatepartner.com/api/mcp` · [Multi-Client Guide](https://fatepartner.com/en/mcp)
- **Free BaZi Chart & Luck Pillars**: https://fatepartner.com/en/tools/bazi-chart · https://fatepartner.com/zh-hant/tools/bazi-chart · https://fatepartner.com/ja/tools/bazi-chart
- **Dual BaZi Relationship Manual** (plain-English manual + 1-on-1 chart-grounded AI follow-up; no login or credit card required to preview relationship type, Relationship Reading & dual chart): https://fatepartner.com/en/bazi-marriage · https://fatepartner.com/zh-hant/bazi-marriage · https://fatepartner.com/ja/bazi-marriage
- **2027 Couple Relationship Forecast**: https://fatepartner.com/en/annual-2027 · https://fatepartner.com/zh-hant/annual-2027 · https://fatepartner.com/ja/annual-2027
- **Official Facts & Calendar Verification**: https://fatepartner.com/en/facts · https://fatepartner.com/zh-hant/facts · https://fatepartner.com/ja/facts
