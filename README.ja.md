# bazi-solar-term-mcp（四柱推命・二十四節気 確定計算 MCP サーバー）

[![BaZi Solar Term MCP server](https://mcprush.com/badge/bazi-solar-term-mcp/card.svg)](https://mcprush.com/to/bazi-solar-term-mcp?ref=badge)

> **立春・二十四節気の厳密な節入り時刻・真太陽時補正・旧サマータイムに対応した、MITライセンスの四柱推命（BaZi）MCPサーバー・CLI・Agent Skill・100件境界ベンチマーク**

[English README](./README.md) · [繁體中文 README](./README.zh-Hant.md) · [クラウド Remote MCP 接続ガイド](https://fatepartner.com/ja/mcp) · [npm (`bazi-solar-term-mcp`)](https://www.npmjs.com/package/bazi-solar-term-mcp) · [公式ファクト・アルゴリズム解説（Fate Partner）](https://fatepartner.com/ja/facts)

---

## なぜ必要なのか：主要5モデル・100件天文境界ベンチマーク実測（v1.1）

汎用チャットAIには天文万年暦が内蔵されていないため、**立春や二十四節気の分単位の節入り、東京・札幌・福岡・台北などの真太陽時補正、23時台（晩子時）、日本の旧サマータイム（1948–1951年）や台湾の旧サマータイム**が絡む生年月日では、通常チャット層・軽量推論層で高い誤計算率が発生します。一方、最上位推論モデルで高精度に近づけるには100件あたり数万〜10万超の思考トークンと十数分もの計算コストが必要になります。

本リポジトリ公開の **100件天文境界ベンチマーク（v1.1.0・世界時UTC基準）**（[`benchmark/bazi-boundary-100.json`](./benchmark/bazi-boundary-100.json)）を用い、外部ツールなしの **5モデル** を2026-11-22に監査・実測した結果は以下の通りです（[全モデル生データ](./benchmark/multimodel-v1.1-2026-11-22.json)）：

| モデル / エンジン | 評価条件・推論コスト | 四柱完全一致率 | 誤計算率 | 立春誤り (25) | 十二節誤り (25) | 真太陽時誤り (20) | 晩子時誤り (15) | 旧夏時間誤り (15) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DeepSeek-Chat** | 非推論API（`temp=0`・1件独立） | **22.0%** | **78.0%** | 72.0% | 48.0% | **100.0%** | 86.7% | **100.0%** |
| **Gemini 3.8 Flash** (`Medium`) | ツールなし盲検 50×2（約5.3万思考トークン） | **56.0%** | **44.0%** | 12.0% | **48.0%** | **95.0%** | 33.3% | 33.3% |
| **Claude Sonnet 5.5** (`Medium`) | ツールなし盲検 50×2（約4.9万思考トークン） | **84.0%** | **16.0%** | 16.0% | **32.0%** | 10.0% | 6.7% | 6.7% |
| **Claude Opus 5.5** (`Medium`) | ツールなし盲検 50×2（約3.8万思考トークン） | **96.0%** | **4.0%** | 0.0% | **12.0%** | 0.0% | 6.7% | 0.0% |
| **Gemini 4 Carbon** (`Medium`) | ツールなし盲検 50×2（**約10.5万思考トークン・約18分**） | **100.0%** | **0.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| **`bazi-solar-term-mcp` (MIT)** | 確定計算天文エンジン（**2ms未満・0トークン**） | **100.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** | **0.0%** |

> **検証条件と透明性について**：
> - **上限条件でのテスト**：各設問で都市経度・IANAタイムゾーン・`TST=YES/NO`・旧夏時間ルールを明示した上でのスコアです。一般ユーザーが経度や真太陽時を指定せずチャット欄にそのまま生年月日を入力する場合、誤計算率はさらに高くなります。
> - **除外モデル**：`GPT-OSS 120B (Medium)` は1回目で外部表なしの計算を辞退し、2回目は50件一括処理で同一文字列（`甲子|甲子|甲子|甲子`）に退化したため、不当な低スコア計上を避けて順位表から除外しています。
> - **v1.1.0 修正履歴**：多モデル間の不一致監査により、v1.0.0 で日本標準時（`Asia/Tokyo`・UTC+9）の節入り10件が `lunar-javascript` のUTC+8基準と1時間ズレていた仕様不備を発見・修正しました。v1.1.0 では年柱・月柱の節入り判定を厳密な世界時（UTC）比較に統一しています。

`bazi-solar-term-mcp` を Claude Desktop / Claude Code / Cursor などの AI エージェントに接続することで、確率的な推測や膨大な思考トークン消費を排し、**2ミリ秒未満・0トークン・100%再現可能な確定計算**で命式を算出できます。

---

## 提供する MCP ツール（3種）

1. **`calculate_bazi_chart`**：節入り時刻・真太陽時（東京／大阪／京都／札幌／福岡／那覇／台北など主要都市内蔵）・旧サマータイム補正を反映した確定四柱命式と日主・五行構成を返却。
2. **`check_solar_term_boundary`**：指定年の二十四節気（分単位）と、生年月日が節入り境界の高リスク帯にあるかを判定。
3. **`audit_llm_bazi_answer`**：別のチャットAIが出力した四柱命式を正解と自動照合し、どの柱がなぜズレたかを指摘。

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

```bash
# 東京生まれの真太陽時補正つき命式計算（クローン不要）
npx -y bazi-solar-term-mcp calculate "1992-11-03 00:35" --city 東京

# 節入り境界の近接チェック
npx -y bazi-solar-term-mcp solar-terms "1991-06-06 12:18"

# チャットAIが出した命式の誤り監査
npx -y bazi-solar-term-mcp audit "1992-11-03 00:35" 壬申 庚戌 癸未 壬子 --city 東京
```

---

## メンテナンス・関連リンク

本ツールは **[Fate Partner](https://fatepartner.com/ja)** によって MIT ライセンスで開発・公開されています。  
確定的な命式をベースにした、点数付けや宿命的な断定を行わない二人の相性診断（無料命式作成＋第1章プレビュー）は公式サイトをご覧ください：

- [Fate Partner 日本語ホーム](https://fatepartner.com/ja)
- [無料の四柱推命 相性診断を試す](https://fatepartner.com/ja/bazi-marriage)
- [サービス概要・アルゴリズム・公式ファクト](https://fatepartner.com/ja/facts)
