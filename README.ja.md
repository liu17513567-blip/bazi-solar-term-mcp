# bazi-solar-term-mcp（四柱推命・二十四節気 確定計算 MCP サーバー）

[![BaZi Solar Term MCP server](https://mcprush.com/badge/bazi-solar-term-mcp/card.svg)](https://mcprush.com/to/bazi-solar-term-mcp?ref=badge)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liu17513567-blip-bazi-solar-term-mcp-dfca3b48/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liu17513567-blip-bazi-solar-term-mcp-dfca3b48)


> **立春・二十四節気の厳密な節入り時刻・真太陽時補正・旧サマータイム・二人の相性サマリー・2027年（丁未）の恋愛タイミング計算に対応した、MITライセンスの四柱推命（BaZi）MCPサーバー（v1.2.0）・CLI・Agent Skill・主要6モデル100件境界ベンチマーク**

**クラウド Hosted Remote MCP（インストール不要・認証不要・読み取り専用 Streamable HTTP）：**

```text
https://fatepartner.com/api/mcp
```

最新の **主要6モデル × 100件 UTC天文境界ベンチマーク（v1.2）** では、新検証の **Google Gemini Helium（`Medium`）** が **93.0%** 一致（`47,015` トークン、誤り7件中5件が「辛」日干の五鼠遁 `-2` ズレ）を記録した一方、`bazi-solar-term-mcp` は **2ms未満・0トークンで100.0%一致** します。

> ⭐ 決定論的な節気計算が AI エージェントの命式ハルシネーション防止に役立ちましたら、ぜひ **Star** をお願いします。

[English README](./README.md) · [繁體中文 README](./README.zh-Hant.md) · [クラウド Remote MCP 接続ガイド](https://fatepartner.com/ja/mcp) · [npm (`bazi-solar-term-mcp`)](https://www.npmjs.com/package/bazi-solar-term-mcp)

**Fate Partner の無料 Web ツール（登録不要・クレカ不要）：**
[無料の四柱推命・命式＆大運計算](https://fatepartner.com/ja/tools/bazi-chart) · [二人の四柱推命・関係性マニュアル](https://fatepartner.com/ja/bazi-marriage) · [2027年（丁未）カップルの関係性予報](https://fatepartner.com/ja/annual-2027) · [公式ファクト・アルゴリズム解説](https://fatepartner.com/ja/facts)

---

## v1.2.0 の新機能

従来の命式算出・節入り検証・AI監査の3ツールに加え、LLMコストゼロ・完全確定計算・読み取り専用の2ツールを追加しました（クラウド Remote MCP `https://fatepartner.com/api/mcp` とローカル `npx bazi-solar-term-mcp` の双方で利用可能）：

- **`analyze_bazi_compatibility_summary`（二人の相性・相互作用サマリー）**：日干どうしの干合・五行生剋・通変星（十神）、日支（配偶者宮）の六合・三合半合・六冲・刑・害・破・伏吟、年柱／月柱／日柱の交差関係、表面五行の補完バランスを確定算出します。出生時刻が不明な場合は三柱モードで厳密に計算し（時柱を推測で補完しません）、**点数付けや宿命的な断定は一切行いません**。
- **`check_2027_love_timing`（2027年・丁未の恋愛タイミング＆12節気月ウィンドウ）**：1人モード（solo）とカップルモード（couple）の両方に対応。2027年丁未の正確な世界時（UTC）節入りに基づく12か月分の推移を、歳月干支タグ・配偶者宮と「未」の相互作用・通変星・紅鸞／天喜／桃花サインとともに整理し、「前に進めやすい月」と「丁寧に話し合いたい月」を穏やかに可視化します（`locale: "ja"` 指定時は日本標準時 JST 基準の日付範囲を返却）。

---

## なぜ必要なのか：主要6モデル・100件天文境界ベンチマーク実測（v1.2）

汎用チャットAIには天文万年暦が内蔵されていないため、**立春や二十四節気の分単位の節入り、東京・札幌・福岡・台北などの真太陽時補正、23時台（晩子時）、日本の旧サマータイム（1948–1951年）や台湾の旧サマータイム**が絡む生年月日では、通常チャット層・軽量推論層で高い誤計算率が発生します。一方、上位推論モデルでも100件あたり数万〜10万超の思考トークンと計算時間が必要になり、分単位の節入り境界や五鼠遁の対応表でわずかなズレが生じることがあります。

本リポジトリ公開の **100件天文境界ベンチマーク（v1.1.0・世界時UTC基準）**（[`benchmark/bazi-boundary-100.json`](./benchmark/bazi-boundary-100.json)）を用い、外部ツールなしの **6モデル** を2026-12-24までに監査・実測した結果は以下の通りです（[全6モデル v1.2 生データ](./benchmark/multimodel-v1.2-2026-12-24.json)）：

| モデル / エンジン | 評価条件・推論コスト | 四柱完全一致率 | 誤計算率 | 立春誤り (25) | 十二節誤り (25) | 真太陽時誤り (20) | 晩子時誤り (15) | 旧夏時間誤り (15) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DeepSeek-Chat** | 非推論API（`temp=0`・1件独立） | **22.0%** | **78.0%** | 72.0% | 48.0% | **100.0%** | 86.7% | **100.0%** |
| **Gemini 3.8 Flash** (`Medium`) | ツールなし盲検 50×2（約5.3万思考トークン） | **56.0%** | **44.0%** | 12.0% | **48.0%** | **95.0%** | 33.3% | 33.3% |
| **Claude Sonnet 5.5** (`Medium`) | ツールなし盲検 50×2（約4.9万思考トークン） | **84.0%** | **16.0%** | 16.0% | **32.0%** | 10.0% | 6.7% | 6.7% |
| **Gemini Helium** (`Medium`) *(v1.2 追加)* | ツールなし盲検 50×2（`47,015` トークン・80秒/72秒） | **93.0%** | **7.0%** | **0.0%** | 4.0% | 10.0% | **26.7%** | **0.0%** |
| **Claude Opus 5.5** (`Medium`) | ツールなし盲検 50×2（約3.8万思考トークン） | **96.0%** | **4.0%** | 0.0% | **12.0%** | 0.0% | 6.7% | 0.0% |
| **Gemini 4 Carbon** (`Medium`) | ツールなし盲検 50×2（**約10.5万思考トークン・約18分**） | **100.0%** | **0.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| **`bazi-solar-term-mcp` (MIT)** | 確定計算天文エンジン（**2ms未満・0トークン**） | **100.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** |

> **検証条件と透明性について**：
> - **v1.2.0 検証結果（`Gemini Helium (Medium)`・2026-12-24）**：既存5モデルと同一のツールなし盲検 50×2 プロトコル（実行ログ監査済み `zeroToolVerified: true`、並列2バッチ 80秒／72秒、計 `47,015` 思考・出力トークン）で実測しました。`Gemini 3.8 Flash (Medium)` 比で **+37ポイント** の大幅向上を達成し、`Claude Sonnet 5.5 (Medium)`（84.0%）を上回っています。特に**立春境界（25/25）**・**旧サマータイム（15/15）**・**年柱および日柱（100/100）**はいずれも全問正解でした。興味深い点として、7件の誤りのうち **5件がすべて「辛」日干の五鼠遁（時干算出ルール）** に集中しており（`BZ-057`、`BZ-069`、`BZ-076`、`BZ-084`、`BZ-085`）、「丙・辛は戊から起す」規則を「乙・庚は丙から起す」へ系統的に `-2` ずらしていました。残り2件（`BZ-039` 2001-05-05 立夏、`BZ-077` 1997-09-07 白露）は分単位の節入り境界による月柱誤差です。天文計算そのものを高精度にこなせるモデルでも、単一の対応表の記憶ズレが特定の日干に系統的な誤りを生み得るため、確定計算を 2ms 未満・0 トークンの MCP ツールへ委譲する実益が明確になります。
> - **上限条件でのテスト**：各設問で都市経度・IANAタイムゾーン・`TST=YES/NO`・旧夏時間ルールを明示した上でのスコアです。一般ユーザーが経度や真太陽時を指定せずチャット欄にそのまま生年月日を入力する場合、誤計算率はさらに高くなります。
> - **除外モデル**：`GPT-OSS 120B (Medium)` は1回目で外部表なしの計算を辞退し、2回目は50件一括処理で同一文字列（`甲子|甲子|甲子|甲子`）に退化したため、不当な低スコア計上を避けて順位表から除外しています。
> - **v1.1.0 修正履歴**：多モデル間の不一致監査により、v1.0.0 で日本標準時（`Asia/Tokyo`・UTC+9）の節入り10件が `lunar-javascript` のUTC+8基準と1時間ズレていた仕様不備を発見・修正しました。v1.1.0 では年柱・月柱の節入り判定を厳密な世界時（UTC）比較に統一しています。

`bazi-solar-term-mcp` を Claude Desktop / Claude Code / Cursor などの AI エージェントに接続することで、確率的な推測や膨大な思考トークン消費を排し、**2ミリ秒未満・0トークン・100%再現可能な確定計算**で命式を算出できます。

---

## 提供する MCP ツール（全5種・読み取り専用）

1. **`calculate_bazi_chart`**：節入り時刻・真太陽時（東京／大阪／京都／札幌／福岡／那覇／台北など主要都市内蔵）・旧サマータイム補正を反映した確定四柱命式と日主・五行構成を返却。
   → Web版ツール：[無料の四柱推命・命式＆大運計算](https://fatepartner.com/ja/tools/bazi-chart)
2. **`check_solar_term_boundary`**：指定年の二十四節気（分単位）と、生年月日が節入り境界の高リスク帯にあるかを判定。
   → 暦法仕様：[公式ファクト・アルゴリズム解説](https://fatepartner.com/ja/facts)
3. **`audit_llm_bazi_answer`**：別のチャットAIが出力した四柱命式を正解と自動照合し、どの柱がなぜズレたかを指摘。
   → 命式チェック：[無料の四柱推命・命式計算](https://fatepartner.com/ja/tools/bazi-chart)
4. **`analyze_bazi_compatibility_summary`** *(v1.2 新機能)*：日干・配偶者宮（日支）・年／月／日支の交差関係と五行補完を、点数付けや断定なしで穏やかに整理する二人の相性サマリー。出生時刻不明の三柱にも対応。
   → 二人の関係性マニュアル＆命式に基づくAI深掘り相談：[二人の四柱推命・相性診断](https://fatepartner.com/ja/bazi-marriage)
5. **`check_2027_love_timing`** *(v1.2 新機能)*：2027年（丁未）の年間サインと12節気月のリズムを1人／カップル双方で確定算出。
   → 2027年詳細予報：[2027年（丁未）カップルの関係性予報](https://fatepartner.com/ja/annual-2027)

---

## クイックスタート

### Option 1: クラウド Remote MCP（`https://fatepartner.com/api/mcp`・インストール不要）

Node.js やローカルパッケージの導入なしで、認証不要・読み取り専用の Streamable-HTTP MCP へ直接接続できます。

- **Remote MCP エンドポイント**: `https://fatepartner.com/api/mcp`
- **クライアント別設定ガイド（Claude / Cursor / Codex / ChatGPT）**: [https://fatepartner.com/ja/mcp](https://fatepartner.com/ja/mcp)
- **OpenAPI 3.1 スキーマ**: `https://fatepartner.com/api/mcp/openapi.json`

```json
{
  "mcpServers": {
    "bazi-solar-term": {
      "url": "https://fatepartner.com/api/mcp"
    }
  }
}
```

### Option 2: ローカル `npx` / stdio 実行

Claude Desktop / Cursor などの `mcpServers` に `npx` でそのまま登録することもできます。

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

## v1.2 使用例（CLI・JSON-RPC）

```bash
# 1. 東京生まれの真太陽時補正つき命式計算（クローン不要）
npx -y bazi-solar-term-mcp calculate "1992-11-03 00:35" --city 東京

# 2. 節入り境界の近接チェック
npx -y bazi-solar-term-mcp solar-terms "1991-06-06 12:18" --city 大阪

# 3. チャットAIが出した命式の誤り監査
npx -y bazi-solar-term-mcp audit "1992-11-03 00:35" 壬申 庚戌 癸未 壬子 --city 東京

# 4. 二人の相性サマリー（出生時刻不明は YYYY-MM-DD で三柱計算）
npx -y bazi-solar-term-mcp compatibility "1992-11-03 00:35" "1994-06-18" --city-a 東京 --city-b 台北 --locale ja

# 5. 2027年丁未の恋愛タイミング（1人／カップル両対応・JST基準）
npx -y bazi-solar-term-mcp timing-2027 "1992-11-03 00:35" "1994-06-18 14:20" --city-a 東京 --city-b 台北 --locale ja
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "check_2027_love_timing",
    "arguments": {
      "personA": { "birthDateTime": "1992-11-03 00:35", "gender": "male", "city": "東京" },
      "personB": { "birthDateTime": "1994-06-18 14:20", "gender": "female", "city": "台北" },
      "locale": "ja"
    }
  }
}
```

---

## メンテナンス・関連リンク

本ツールは **[Fate Partner](https://fatepartner.com/ja)** によって MIT ライセンスで開発・公開されています。  
二人のすれ違いや相性のクセをわかりやすい「関係性マニュアル」として読み解き、命式データに基づく 1対1 AI 深掘り相談や PDF 保存にも対応。登録不要・クレカ不要で関係タイプ・関係の読み方・二人の命式をプレビューできます：

- [無料の四柱推命・命式＆大運計算](https://fatepartner.com/ja/tools/bazi-chart)
- [無料で関係タイプと読み方を見る（二人の相性診断）](https://fatepartner.com/ja/bazi-marriage)
- [2027年（丁未）カップルの関係性予報](https://fatepartner.com/ja/annual-2027)
- [サービス概要・アルゴリズム・公式ファクト](https://fatepartner.com/ja/facts)
