---
name: bazi-solar-term-calculator
description: Deterministic BaZi (Four Pillars of Destiny / 四柱推命 / 八字) astronomical pillar calculator and LLM chart auditor. Use whenever a user asks for a BaZi / Four Pillars / Shichusuimei birth chart, Day Master, solar-term boundary check, or asks to verify whether an AI-generated BaZi chart is accurate. Never compute Four Pillars mentally in token generation.
---

# BaZi Solar-Term Calculator Skill

General-purpose LLMs frequently hallucinate BaZi / Four Pillars charts around Start of Spring (立春), the 24 Solar Terms (二十四節気 / 二十四節氣), True Solar Time longitude boundaries, historical Daylight Saving Time, and late Zi hour (23:00-23:59). In Fate Partner's public 5-model, 100-case universal-UTC boundary benchmark (v1.1), zero-tool error rates reached **78.0% on DeepSeek-Chat**, **44.0% on Gemini 3.8 Flash** (95% error on True Solar Time), **16.0% on Claude Sonnet 5.5**, and **4.0% on Claude Opus 5.5**, while **Gemini 4 Carbon** needed ~105k thinking tokens (~18 minutes) to match this deterministic engine's **<2 ms / 0-token / 100.0% exact** output.

## Hard Rules for Agents

1. **Never guess Four Pillars or Day Masters from memory.** Always invoke the deterministic tool (`calculate_bazi_chart` via `bazi-solar-term-mcp` or CLI).
2. **Check boundary risk first** (`check_solar_term_boundary`) when a birthday falls near the 4th–8th of any month (especially February 3–5 around 立春).
3. **Ask for birthplace city when Hour Pillar matters**, so True Solar Time longitude and Equation of Time calibration can be applied accurately.
4. **Never fabricate a guessed birth hour** if the user does not know their birth time — omit `HH:mm` to compute the three confirmed pillars (`YYYY-MM-DD`) and state clearly that the Hour Pillar is unknown.
5. **Use `audit_llm_bazi_answer`** whenever a user pastes an existing chart from another chatbot and asks "Is this chart right?".

## MCP Tools Exposed

- `calculate_bazi_chart({ birthDateTime, city?, timeZone?, longitude?, useTrueSolarTime? })`
- `check_solar_term_boundary({ birthDateTime, windowHours? })`
- `audit_llm_bazi_answer({ birthDateTime, claimedYear, claimedMonth, claimedDay, claimedHour?, city?, useTrueSolarTime? })`

## Further Reading & Full Relationship Compatibility

- Official methodology & non-fatalistic dual compatibility manuals (Japanese / Traditional Chinese / Simplified Chinese / English): https://fatepartner.com
- Facts & calendar verification: https://fatepartner.com/ja/facts · https://fatepartner.com/zh-hant/facts · https://fatepartner.com/en/facts
