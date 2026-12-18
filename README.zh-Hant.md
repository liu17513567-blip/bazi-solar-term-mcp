# bazi-solar-term-mcp（確定性八字節氣排盤 MCP 伺服器）

[![BaZi Solar Term MCP server](https://mcprush.com/badge/bazi-solar-term-mcp/card.svg)](https://mcprush.com/to/bazi-solar-term-mcp?ref=badge)

> **支援立春與二十四節氣分鐘級交節、台灣／日本真太陽時校正、歷史夏令時回撥的 MIT 開源八字 MCP 伺服器、CLI、Agent Skill 與 100 組天文邊界基準測試集**

[English README](./README.md) · [日本語 README](./README.ja.md) · [雲端 Remote MCP 接入指南](https://fatepartner.com/zh-hant/mcp) · [npm (`bazi-solar-term-mcp`)](https://www.npmjs.com/package/bazi-solar-term-mcp) · [Fate Partner 官方事實與方法論](https://fatepartner.com/zh-hant/facts)

---

## 為什麼需要它：5 大模型 × 100 組天文邊界實測基準（v1.1）

通用聊天 AI 並未內建天文萬年曆。面對**立春交節前後、十二節換月、台北／高雄／東京等城市真太陽時校正、23:00 晚子時換日，以及台灣（1946–1979）／日本（1948–1951）歷史夏令時間**時，非推理聊天檔與輕量推論檔的錯盤率高達 **44%–78%**；即便開啟旗艦長思考模式，也需耗費數萬至超過十萬個思考 token（100 題耗時約 5–18 分鐘）且仍可能於分鐘級節氣分界出錯。

我們以本倉庫公開的 **100 組天文邊界測試集（v1.1.0，統一世界時 UTC 交節基準）**（[`benchmark/bazi-boundary-100.json`](./benchmark/bazi-boundary-100.json)），於 2026-11-22 在零工具（Zero-Tool）審計下完整實測 **5 款主流模型**（[完整多模型紀錄](./benchmark/multimodel-v1.1-2026-11-22.json)）：

| 模型 / 引擎 | 評測條件與推理開銷 | 四柱完全正確率 | 至少一柱錯盤率 | 立春誤率 (25) | 十二節誤率 (25) | 真太陽時誤率 (20) | 晚子時誤率 (15) | 歷史夏令時誤率 (15) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DeepSeek-Chat** | 非推理 REST API（`temp=0`、單題獨立） | **22.0%** | **78.0%** | 72.0% | 48.0% | **100.0%** | 86.7% | **100.0%** |
| **Gemini 3.8 Flash** (`Medium`) | 零工具盲測 50×2（約 5.3 萬思考 token） | **56.0%** | **44.0%** | 12.0% | **48.0%** | **95.0%** | 33.3% | 33.3% |
| **Claude Sonnet 5.5** (`Medium`) | 零工具盲測 50×2（約 4.9 萬思考 token） | **84.0%** | **16.0%** | 16.0% | **32.0%** | 10.0% | 6.7% | 6.7% |
| **Claude Opus 5.5** (`Medium`) | 零工具盲測 50×2（約 3.8 萬思考 token） | **96.0%** | **4.0%** | 0.0% | **12.0%** | 0.0% | 6.7% | 0.0% |
| **Gemini 4 Carbon** (`Medium`) | 零工具盲測 50×2（**約 10.5 萬思考 token／約 18 分鐘**） | **100.0%** | **0.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| **`bazi-solar-term-mcp` (MIT)** | 確定性天文萬年曆引擎（**<2 毫秒／0 token**） | **100.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** |

> **評測方法透明聲明**：
> - **上限友善條件**：本次測試在每一題中皆明確提供了城市經度、IANA 時區、`TST=YES/NO` 與夏令時規則；現實中一般使用者直接把公曆生日丟進聊天框時，實際錯盤率往往比上表更高。
> - **未計入模型說明**：`GPT-OSS 120B (Medium)` 在第一次測試中拒絕無外部資料計算，第二次於 50 題批量下退化為重複輸出佔位符（`甲子|甲子|甲子|甲子`），為維持評測嚴謹度未計入排行榜。
> - **v1.1.0 修正紀要**：透過多模型交叉盲測比對分歧案例，我們發現並修正了 v1.0.0 中 10 例日本時區（`Asia/Tokyo` UTC+9 對比 `lunar-javascript` UTC+8 節氣表）的 1 小時跨時區偏差；v1.1.0 已將年柱／月柱交節判定全面改為嚴格世界時（UTC）比對。

將 `bazi-solar-term-mcp` 接入 Claude Desktop、Claude Code、Cursor 或 Codex，即可用 **<2 毫秒、0 token、100% 可複現的確定性萬年曆**取代機率猜測與昂貴的長思考手算。

---

## 內建 3 個 MCP 工具

1. **`calculate_bazi_chart`**：依精確節氣時刻、全球城市經度真太陽時（內建台北／台中／台南／高雄／東京／大阪等）與歷史夏令時算出精確四柱、日主與五行分佈。
2. **`check_solar_term_boundary`**：查詢指定年份二十四節氣交接分鐘，標示生辰是否落入高幻覺交節邊界。
3. **`audit_llm_bazi_answer`**：將聊天 AI 給出的八字與確定性正解自動比對，精準指出哪幾柱排錯。

---

## 快速開始

### Option 1：雲端 Remote MCP（`https://fatepartner.com/api/mcp`・免安裝零鑑權）

無需在本機安裝 Node.js 或套件，即可將 Claude、Cursor、Windsurf、Codex 或 ChatGPT 直接連接至唯讀、無狀態的 Streamable-HTTP 端點：

- **雲端 Remote MCP 端點**: `https://fatepartner.com/api/mcp`
- **多客戶端設定指南（Claude / Cursor / Codex / ChatGPT）**: [https://fatepartner.com/zh-hant/mcp](https://fatepartner.com/zh-hant/mcp)
- **OpenAPI 3.1 Schema**: `https://fatepartner.com/api/mcp/openapi.json`

```json
{
  "mcpServers": {
    "bazi-solar-term": {
      "url": "https://fatepartner.com/api/mcp"
    }
  }
}
```

### Option 2：本地 `npx` / stdio 執行

在 Claude Desktop / Cursor 的 `mcpServers` 中透過 `npx` 掛載：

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

```bash
# 免下載直接以 npx 計算台北／東京真太陽時精確四柱
npx -y bazi-solar-term-mcp calculate "1991-11-05 04:45" --city 台北市
npx -y bazi-solar-term-mcp calculate "1992-11-03 00:35" --city 東京

# 驗證聊天 AI 給出的四柱是否排錯
npx -y bazi-solar-term-mcp audit "1992-11-03 00:35" 壬申 庚戌 癸未 壬子 --city 東京
```

---

## 維護與延伸資源

本開源引擎由 **[Fate Partner](https://fatepartner.com/zh-hant)** 以 MIT 授權維護（僅開源底層確定性曆法工具與公開評測集）。  
若需要不打分、非宿命、適合雙方共讀的深度雙人八字合盤（免費排盤＋第 01 章試閱），歡迎造訪官網：

- [Fate Partner 繁體中文首頁](https://fatepartner.com/zh-hant)
- [免費體驗雙人八字合盤](https://fatepartner.com/zh-hant/bazi-marriage)
- [官方事實與方法論](https://fatepartner.com/zh-hant/facts)
