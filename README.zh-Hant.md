# bazi-solar-term-mcp（確定性八字節氣排盤 MCP 伺服器）

[![BaZi Solar Term MCP server](https://mcprush.com/badge/bazi-solar-term-mcp/card.svg)](https://mcprush.com/to/bazi-solar-term-mcp?ref=badge)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liu17513567-blip-bazi-solar-term-mcp-dfca3b48/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liu17513567-blip-bazi-solar-term-mcp-dfca3b48)


> **支援立春與二十四節氣分鐘級交節、台灣／日本真太陽時校正、歷史夏令時回撥、雙人八字合盤摘要與 2027 丁未年感情節奏查詢的 MIT 開源 MCP 伺服器（v1.2.0）、CLI、Agent Skill 與 6 大模型 100 組天文邊界基準測試集**

**雲端 Hosted Remote MCP（免安裝、免鑑權、唯讀 Streamable HTTP）：**

```text
https://fatepartner.com/api/mcp
```

在我們最新完成的 **6 大模型 × 100 組統一世界時天文邊界基準（v1.2）** 中，包含新實測的 **Google Gemini Helium（`Medium`）** 達 **93.0%** 完全正確（耗費 `47,015` token，7 處錯誤中有 5 處源自 `辛` 日主五鼠遁系統性 `-2` 偏移）；接入 `bazi-solar-term-mcp` 則可於 **`<2 毫秒`、`0 token`** 穩定達到 **100.0%** 精確四柱。

> ⭐ 如果這套確定性節氣萬年曆工具幫你的 AI Agent 避開了排盤幻覺，歡迎幫本倉庫點一顆 **Star**！

[English README](./README.md) · [日本語 README](./README.ja.md) · [雲端 Remote MCP 接入指南](https://fatepartner.com/zh-hant/mcp) · [npm (`bazi-solar-term-mcp`)](https://www.npmjs.com/package/bazi-solar-term-mcp)

**立即使用 Fate Partner 線上互動工具（免登入免綁卡）：**
[免費八字排盤與大運](https://fatepartner.com/zh-hant/tools/bazi-chart) · [雙人八字合盤《關係說明書》](https://fatepartner.com/zh-hant/bazi-marriage) · [2027 丁未年伴侶感情流年](https://fatepartner.com/zh-hant/annual-2027) · [官方事實與方法論](https://fatepartner.com/zh-hant/facts)

---

## v1.2.0 新功能亮點

在原有 3 個天文排盤與審計工具之上，v1.2.0 新增 2 個純確定性、唯讀、零 LLM 成本工具（雲端 Remote MCP `https://fatepartner.com/api/mcp` 與本機 `npx bazi-solar-term-mcp` 同步支援）：

- **`analyze_bazi_compatibility_summary`（雙人八字互動摘要）**：精確計算雙方日主互動（天干五合／生剋比和／互相十神）、夫妻宮日支互動（六合／半合／六沖／刑／害／破／伏吟）、年月日時跨柱互動與表層五行互補。未知時辰自動以三柱嚴謹運算、絕不編造時辰，**嚴格不打相合分數、不做宿命論斷**。
- **`check_2027_love_timing`（2027 丁未年感情節奏與 12 節氣月窗口）**：支援單人（solo）與雙人（couple）雙模式，依據 2027 丁未年精確世界時（UTC）12 節氣交節時刻，列出流年太歲訊號、日支夫妻宮與未土互動、十神與紅鸞／天喜／桃花標記，清楚區分「順勢推進月」與「放慢溝通月」。

---

## 為什麼需要它：6 大模型 × 100 組天文邊界實測基準（v1.2）

通用聊天 AI 並未內建天文萬年曆。面對**立春交節前後、十二節換月、台北／高雄／東京等城市真太陽時校正、23:00 晚子時換日，以及台灣（1946–1979）／日本（1948–1951）歷史夏令時間**時，非推理聊天檔與輕量推論檔的錯盤率高達 **44%–78%**；即便開啟中高階長思考模式，也需耗費數萬至超過十萬個思考 token（100 題耗時約 1–18 分鐘），且仍可能於分鐘級節氣分界或五鼠遁起時口訣出現隱蔽失誤。

我們以本倉庫公開的 **100 組天文邊界測試集（v1.1.0，統一世界時 UTC 交節基準）**（[`benchmark/bazi-boundary-100.json`](./benchmark/bazi-boundary-100.json)），截至 2026-12-24 在零工具（Zero-Tool）審計下完整實測 **6 款主流模型**（[完整 6 模型 v1.2 紀錄](./benchmark/multimodel-v1.2-2026-12-24.json)）：

| 模型 / 引擎 | 評測條件與推理開銷 | 四柱完全正確率 | 至少一柱錯盤率 | 立春誤率 (25) | 十二節誤率 (25) | 真太陽時誤率 (20) | 晚子時誤率 (15) | 歷史夏令時誤率 (15) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DeepSeek-Chat** | 非推理 REST API（`temp=0`、單題獨立） | **22.0%** | **78.0%** | 72.0% | 48.0% | **100.0%** | 86.7% | **100.0%** |
| **Gemini 3.8 Flash** (`Medium`) | 零工具盲測 50×2（約 5.3 萬思考 token） | **56.0%** | **44.0%** | 12.0% | **48.0%** | **95.0%** | 33.3% | 33.3% |
| **Claude Sonnet 5.5** (`Medium`) | 零工具盲測 50×2（約 4.9 萬思考 token） | **84.0%** | **16.0%** | 16.0% | **32.0%** | 10.0% | 6.7% | 6.7% |
| **Gemini Helium** (`Medium`) *(v1.2 新增)* | 零工具盲測 50×2（`47,015` token／雙批 80s & 72s） | **93.0%** | **7.0%** | **0.0%** | 4.0% | 10.0% | **26.7%** | **0.0%** |
| **Claude Opus 5.5** (`Medium`) | 零工具盲測 50×2（約 3.8 萬思考 token） | **96.0%** | **4.0%** | 0.0% | **12.0%** | 0.0% | 6.7% | 0.0% |
| **Gemini 4 Carbon** (`Medium`) | 零工具盲測 50×2（**約 10.5 萬思考 token／約 18 分鐘**） | **100.0%** | **0.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| **`bazi-solar-term-mcp` (MIT)** | 確定性天文萬年曆引擎（**<2 毫秒／0 token**） | **100.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** |

> **評測方法透明聲明**：
> - **v1.2.0 實測發現（`Gemini Helium (Medium)`，2026-12-24）**：採用與前 5 款模型完全一致的零工具盲測 50×2 協議（經執行紀錄審計確認 `zeroToolVerified: true`，雙批並行耗時 80 秒／72 秒，共輸出 `47,015` 思考與結果 token）。Gemini Helium 較 `Gemini 3.8 Flash (Medium)` 大幅躍升 **+37 個百分點**並超越 `Claude Sonnet 5.5 (Medium)`（84.0%），在**立春邊界（25/25）**、**歷史夏令時（15/15）**及**年柱／日柱（100/100）**全部拿滿分。值得注意的是，其 7 處錯誤中有 **5 處完全集中在 `辛` 日主**（`BZ-057`、`BZ-069`、`BZ-076`、`BZ-084`、`BZ-085`）：五鼠遁起時口訣把「丙辛從戊起」系統性套錯為「乙庚丙作初」，導致時干恆定偏移 `-2`；其餘 2 處（`BZ-039` 2001-05-05 立夏、`BZ-077` 1997-09-07 白露）為分鐘級交節月柱偏差。即便天文推算已接近滿分，單一查表口訣的細微記憶漂移仍會系統性影響特定日主，這正是應將排盤交由 `<2 毫秒`、`0 token` 確定性 MCP 工具的根本原因。
> - **上限友善條件**：本次測試在每一題中皆明確提供了城市經度、IANA 時區、`TST=YES/NO` 與夏令時規則；現實中一般使用者直接把公曆生日丟進聊天框時，實際錯盤率往往比上表更高。
> - **未計入模型說明**：`GPT-OSS 120B (Medium)` 在第一次測試中拒絕無外部資料計算，第二次於 50 題批量下退化為重複輸出佔位符（`甲子|甲子|甲子|甲子`），為維持評測嚴謹度未計入排行榜。
> - **v1.1.0 修正紀要**：透過多模型交叉盲測比對分歧案例，我們發現並修正了 v1.0.0 中 10 例日本時區（`Asia/Tokyo` UTC+9 對比 `lunar-javascript` UTC+8 節氣表）的 1 小時跨時區偏差；v1.1.0 已將年柱／月柱交節判定全面改為嚴格世界時（UTC）比對。

將 `bazi-solar-term-mcp` 接入 Claude Desktop、Claude Code、Cursor 或 Codex，即可用 **<2 毫秒、0 token、100% 可複現的確定性萬年曆**取代機率猜測與昂貴的長思考手算。

---

## 內建 5 個唯讀 MCP 工具

1. **`calculate_bazi_chart`**：依精確節氣時刻、全球城市經度真太陽時（內建台北／台中／台南／高雄／東京／大阪等）與歷史夏令時算出精確四柱、日主與五行分佈。
   → 網頁互動排盤：[免費八字排盤與大運](https://fatepartner.com/zh-hant/tools/bazi-chart)
2. **`check_solar_term_boundary`**：查詢指定年份二十四節氣交接分鐘，標示生辰是否落入高幻覺交節邊界。
   → 曆法與驗證說明：[官方事實與方法論](https://fatepartner.com/zh-hant/facts)
3. **`audit_llm_bazi_answer`**：將聊天 AI 給出的八字與確定性正解自動比對，精準指出哪幾柱排錯。
   → 線上排盤核對：[免費八字排盤](https://fatepartner.com/zh-hant/tools/bazi-chart)
4. **`analyze_bazi_compatibility_summary`** *(v1.2 新增)*：輸出非宿命、不打分的雙人八字合盤摘要（日主五合／十神互動、夫妻宮日支關係、年月日跨柱合沖刑害破與五行互補，完整相容未知時辰三柱分析）。
   → 完整白話《關係說明書》＋專屬 AI 一對一深度追問：[免費體驗雙人八字合盤](https://fatepartner.com/zh-hant/bazi-marriage)
5. **`check_2027_love_timing`** *(v1.2 新增)*：計算 2027 丁未年單人／雙人感情流年訊號與 12 節氣月節奏（精確 UTC 交節、歲月干支標籤、順勢月與放慢溝通月）。
   → 深入流年節奏解析：[2027 丁未年伴侶感情流年](https://fatepartner.com/zh-hant/annual-2027)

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

---

## v1.2 使用範例（CLI 與 JSON-RPC）

```bash
# 1. 免下載直接以 npx 計算台北／東京真太陽時精確四柱
npx -y bazi-solar-term-mcp calculate "1991-11-05 04:45" --city 台北市
npx -y bazi-solar-term-mcp calculate "1992-11-03 00:35" --city 東京

# 2. 驗證聊天 AI 給出的四柱是否排錯
npx -y bazi-solar-term-mcp audit "1992-11-03 00:35" 壬申 庚戌 癸未 壬子 --city 東京

# 3. 雙人八字互動摘要（支援未知時辰三柱輸入 YYYY-MM-DD）
npx -y bazi-solar-term-mcp compatibility "1992-11-03 00:35" "1994-06-18" --city-a 東京 --city-b 台北市 --locale zh-hant

# 4. 2027 丁未年感情流年節奏（單人或雙人模式）
npx -y bazi-solar-term-mcp timing-2027 "1992-11-03 00:35" "1994-06-18 14:20" --city-a 東京 --city-b 台北市 --locale zh-hant
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "analyze_bazi_compatibility_summary",
    "arguments": {
      "personA": { "birthDateTime": "1992-11-03 00:35", "gender": "male", "city": "東京" },
      "personB": { "birthDateTime": "1994-06-18", "gender": "female", "city": "台北市" },
      "locale": "zh-hant"
    }
  }
}
```

---

## 維護與延伸資源

本開源引擎由 **[Fate Partner](https://fatepartner.com/zh-hant)** 以 MIT 授權維護——專注情感的現代八字解讀，像《關係說明書》一樣把互動盲點講成人話，並提供專屬 AI 一對一深度追問與完整 PDF 留存。自主排盤免登入免綁卡即看關係類型、關係讀法與雙人盤面：

- [免費八字排盤與大運](https://fatepartner.com/zh-hant/tools/bazi-chart)
- [免費查看雙人關係讀法（八字合盤）](https://fatepartner.com/zh-hant/bazi-marriage)
- [2027 丁未年伴侶感情流年](https://fatepartner.com/zh-hant/annual-2027)
- [官方事實與方法論](https://fatepartner.com/zh-hant/facts)
