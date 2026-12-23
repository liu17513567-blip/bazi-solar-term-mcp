# bazi-solar-term-mcp

[![bazi-solar-term-mcp MCP server](https://glama.ai/mcp/servers/liu17513567-blip/bazi-solar-term-mcp/badges/card.svg)](https://glama.ai/mcp/servers/liu17513567-blip/bazi-solar-term-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/liu17513567-blip/bazi-solar-term-mcp)
[![BaZi Solar Term MCP server](https://mcprush.com/badge/bazi-solar-term-mcp/card.svg)](https://mcprush.com/to/bazi-solar-term-mcp?ref=badge)

> **Deterministic BaZi (Four Pillars of Destiny / 四柱推命 / 八字) MCP Server (v1.2.0), CLI, Agent Skill & 100-Case Solar-Term Boundary Benchmark (MIT)**

[日本語 README](./README.ja.md) · [繁體中文 README](./README.zh-Hant.md) · [Hosted Remote MCP Guide](https://fatepartner.com/en/mcp) · [Agent Skill (`SKILL.md`)](./SKILL.md) · [npm (`bazi-solar-term-mcp`)](https://www.npmjs.com/package/bazi-solar-term-mcp) · [LobeHub MCP](https://lobehub.com/mcp/liu17513567-blip-bazi-solar-term-mcp)

**Try Fate Partner's Web Tools (No Login or Credit Card Required):**
[Free BaZi Chart & Luck Pillars](https://fatepartner.com/en/tools/bazi-chart) · [Dual BaZi Relationship Manual](https://fatepartner.com/en/bazi-marriage) · [2027 Couple Relationship Forecast](https://fatepartner.com/en/annual-2027) · [Official Methodology](https://fatepartner.com/en/facts)

---

## What's New in v1.2.0

Two new stateless, read-only, zero-LLM-cost deterministic tools join the core astronomical chart engine (available via both the hosted Remote HTTP MCP at `https://fatepartner.com/api/mcp` and local `npx bazi-solar-term-mcp`):

- **`analyze_bazi_compatibility_summary`** — Deterministic dual BaZi synastry summary covering Day Master interaction (Five Combination / Five-Element flow / Ten Gods), Spouse Palace (Day Branch) dynamics, cross-pillar Year/Month/Day branch harmonies & friction, and Five Elements complementarity. Cleanly handles unknown birth hours in 3-pillar mode and **never** outputs arbitrary compatibility scores or fatalistic verdicts.
- **`check_2027_love_timing`** — Deterministic 2027 Ding-Wei (`丁未`, Yin Fire Goat) relationship timing for an individual (**solo mode**) or a couple (**couple mode**), listing all **12 exact UTC solar-term monthly windows** with Tai Sui tags, Spouse Palace vs `未` signals, Ten Gods, and HongLuan / TianXi / Peach Blossom flags.

---

## Why This Exists: 5-Model 100-Case Astronomical Boundary Benchmark (v1.1)

General-purpose LLMs generate tokens probabilistically without an astronomical ephemeris. When asked to compute BaZi / Four Pillars directly from a birthday, fast and non-reasoning models routinely miscalculate Year, Month, Day Master, or Hour Pillars around **Start of Spring (立春)**, the **24 Solar Terms**, **True Solar Time**, **Late Zi hour (23:00–23:59)**, and **historical Daylight Saving Time** — while frontier reasoning models burn tens of thousands of thinking tokens (~5–18 minutes per 100 charts) and still make minute-level solar-term mistakes.

Using this repository's open-source 100-case universal-UTC boundary benchmark ([`benchmark/bazi-boundary-100.json`](./benchmark/bazi-boundary-100.json), v1.1.0), we audited **5 zero-tool LLMs** on 2026-11-22 ([full multi-model results](./benchmark/multimodel-v1.1-2026-11-22.json)):

| Model / Engine | Protocol & Reasoning Budget | Exact 4-Pillar | Any-Pillar Error | LiChun Err (25) | 12-Jie Err (25) | True Solar Time Err (20) | Late Zi Err (15) | Historical DST Err (15) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DeepSeek-Chat** | Non-reasoning REST API (`temp=0`, 1/call) | **22.0%** | **78.0%** | 72.0% | 48.0% | **100.0%** | 86.7% | **100.0%** |
| **Gemini 3.8 Flash** (`Medium`) | Zero-tool blind 50×2 (~53k thinking tokens) | **56.0%** | **44.0%** | 12.0% | **48.0%** | **95.0%** | 33.3% | 33.3% |
| **Claude Sonnet 5.5** (`Medium`) | Zero-tool blind 50×2 (~49k thinking tokens) | **84.0%** | **16.0%** | 16.0% | **32.0%** | 10.0% | 6.7% | 6.7% |
| **Claude Opus 5.5** (`Medium`) | Zero-tool blind 50×2 (~38k thinking tokens) | **96.0%** | **4.0%** | 0.0% | **12.0%** | 0.0% | 6.7% | 0.0% |
| **Gemini 4 Carbon** (`Medium`) | Zero-tool blind 50×2 (**~105k thinking tokens / ~18m**) | **100.0%** | **0.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| **`bazi-solar-term-mcp` (MIT)** | Deterministic ephemeris (**<2 ms / 0 tokens**) | **100.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** |

> **Methodological transparency notes**:
> - **Upper-bound condition**: Every test prompt explicitly supplied city longitude, IANA time zone, `TST=YES/NO` flag, and DST/Late-Zi rules. Casual consumer chat prompts without longitude or DST reminders exhibit even higher error rates.
> - **Excluded model**: `GPT-OSS 120B (Medium)` refused zero-tool computation on Attempt 1 and collapsed into repeated placeholder strings (`甲子|甲子|甲子|甲子`) under 50-case batching on Attempt 2; excluded to avoid strawmanning.
> - **v1.1.0 Changelog (Open-Source Audit Win)**: Cross-model disagreement auditing caught a 1-hour cross-timezone solar-term bug in v1.0.0 affecting 10 Japan (`Asia/Tokyo`, UTC+9) boundary cases (`lunar-javascript` returns solar terms in UTC+8). v1.1.0 aligns all Year/Month solar-term comparisons to universal UTC instants (`birthUtcMs >= solarTermUtcMs`), verified across JST (UTC+9), CST (UTC+8), and EST (UTC-5).

Plug **`bazi-solar-term-mcp`** into Claude, Cursor, Codex, or any MCP-compatible agent to replace probabilistic guessing and 1,000-token mental arithmetic with **<2 ms, 0-token deterministic astronomical chart math**.

---

## MCP Tools Included (5 Read-Only Tools)

1. **`calculate_bazi_chart`** — Computes Year, Month, Day, and Hour Pillars, Day Master polarity/element, surface Five Elements, governing Solar Term instant, historical DST rollback, and True Solar Time offset.
   → Interactive web version: [Free BaZi Chart & Luck Pillars](https://fatepartner.com/en/tools/bazi-chart)
2. **`check_solar_term_boundary`** — Returns all 24 astronomical Solar Terms for the birth year and flags whether the birthday falls within a high-hallucination boundary window.
   → Methodology & calendar audit: [Fate Partner Facts & Calendar Verification](https://fatepartner.com/en/facts)
3. **`audit_llm_bazi_answer`** — Grades any chatbot's claimed Four Pillars against the astronomical ground truth and pinpoints exact mismatches.
   → Full chart calculator: [Free BaZi Chart Calculator](https://fatepartner.com/en/tools/bazi-chart)
4. **`analyze_bazi_compatibility_summary`** *(New in v1.2)* — Computes a calm, non-fatalistic dual BaZi synastry summary (Day Master relation & Ten Gods, Spouse Palace interaction, Year/Month/Day cross-branch harmonies & friction, surface Five Elements complementarity, and plain-English strengths/friction/communication focus — with 3-pillar support for unknown birth hours and zero numeric scores).
   → Full plain-English manual + 1-on-1 chart-grounded AI follow-up: [Dual BaZi Relationship Manual](https://fatepartner.com/en/bazi-marriage)
5. **`check_2027_love_timing`** *(New in v1.2)* — Computes 2027 Ding-Wei (`丁未`) annual signals and all 12 exact solar-term monthly pacing windows in solo or couple mode, distinguishing supportive windows from mindful-communication months.
   → Full 2027 relationship timing guide: [2027 Couple Relationship Forecast](https://fatepartner.com/en/annual-2027)

---

## Quick Start (MCP Server)

### Option 1: Hosted Remote MCP (`https://fatepartner.com/api/mcp`, zero install)

No Node.js or local package installation required. Connect Claude Web/Code, Cursor, Windsurf, Codex, or ChatGPT directly to our stateless, zero-auth, read-only Streamable-HTTP MCP server:

- **Remote MCP Endpoint**: `https://fatepartner.com/api/mcp`
- **Multi-Client Setup Guide (Claude / Cursor / Codex / ChatGPT)**: [https://fatepartner.com/en/mcp](https://fatepartner.com/en/mcp)
- **OpenAPI 3.1 Schema (ChatGPT Custom GPT Actions & REST)**: `https://fatepartner.com/api/mcp/openapi.json`

```json
{
  "mcpServers": {
    "bazi-solar-term": {
      "url": "https://fatepartner.com/api/mcp"
    }
  }
}
```

### Option 2: Local `npx` / stdio (Claude Desktop / Cursor / Windsurf)

```json
{
  "mcpServers": {
    "bazi-solar-term": {
      "command": "npx",
      "args": ["-y", "bazi-solar-term-mcp"]
    }
  }
}
```

---

## v1.2 Usage Examples (CLI & JSON-RPC)

### CLI Usage

```bash
# 1. Exact 4-pillar chart with True Solar Time (Tokyo)
npx -y bazi-solar-term-mcp calculate "1992-11-03 00:35" --city Tokyo

# 2. Check nearest 24 Solar Term boundary
npx -y bazi-solar-term-mcp solar-terms "1991-06-06 12:18" --city Osaka

# 3. Audit a chatbot's claimed pillars
npx -y bazi-solar-term-mcp audit "1992-11-03 00:35" 壬申 庚戌 癸未 壬子 --city Tokyo

# 4. Dual BaZi compatibility synastry summary (supports unknown birth hour as YYYY-MM-DD)
npx -y bazi-solar-term-mcp compatibility "1992-11-03 00:35" "1994-06-18" --city-a Tokyo --city-b Taipei --locale en

# 5. 2027 Ding-Wei love timing (solo or couple mode)
npx -y bazi-solar-term-mcp timing-2027 "1992-11-03 00:35" --city-a Tokyo --gender-a male --locale en
npx -y bazi-solar-term-mcp timing-2027 "1992-11-03 00:35" "1994-06-18 14:20" --city-a Tokyo --city-b Taipei --locale en

# Or run from a local clone
npm install && npm test
```

### MCP Tool Call JSON Examples

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "analyze_bazi_compatibility_summary",
    "arguments": {
      "personA": { "birthDateTime": "1992-11-03 00:35", "gender": "male", "city": "Tokyo" },
      "personB": { "birthDateTime": "1994-06-18", "gender": "female", "city": "Taipei" },
      "locale": "en"
    }
  }
}
```

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "check_2027_love_timing",
    "arguments": {
      "personA": { "birthDateTime": "1992-11-03 00:35", "gender": "male", "city": "Tokyo" },
      "personB": { "birthDateTime": "1994-06-18 14:20", "gender": "female", "city": "Taipei" },
      "locale": "en"
    }
  }
}
```

---

## Scope & Attribution

- **Open-Source (MIT)**: Deterministic astronomical calendar engine, True Solar Time & IANA DST normalizer, 5-tool MCP server, Agent Skill (`SKILL.md`), and the 100-case public boundary benchmark.
- **Full Modern BaZi Relationship Manual**: Maintained by **[Fate Partner](https://fatepartner.com/en)** — a modern BaZi relationship manual offering plain-English clarity on how two people actually relate, plus 1-on-1 chart-grounded AI follow-up Q&A and full PDF delivery. No login or credit card required to preview relationship type, Relationship Reading & dual chart:
  - [Free BaZi Chart & Luck Pillars](https://fatepartner.com/en/tools/bazi-chart)
  - [Dual BaZi Relationship Manual](https://fatepartner.com/en/bazi-marriage)
  - [2027 Couple Relationship Forecast](https://fatepartner.com/en/annual-2027)
  - [Official Facts & Methodology](https://fatepartner.com/en/facts)
