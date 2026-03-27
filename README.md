# Figma MCP Playground

これは、**Model Context Protocol (MCP)** を使用して、AI が Figma のデザインデータにアクセスする方法をデモするためのプロジェクトです。

## 概要 (Overview)

このプロジェクトは、AI アシスタントが Figma のデザイン情報を「視覚」ではなく「意味（セマンティクス）」として理解するためのプロトコル実装例です。

---

## MCP (Model Context Protocol) とは

MCP は、AI アシスタントと外部ツール/データソースを接続するためのプロトコルです。

### MCP の基本構成

```
┌─────────────────┐         ┌─────────────────┐
│   MCP Client    │  ←───→  │   MCP Server    │
│  (AIツール側)    │   MCP   │ (データ提供側)   │
└─────────────────┘         └─────────────────┘
```

| コンポーネント | 役割 | 例 |
|--------------|------|-----|
| **MCP Client** | MCPサーバーに接続してツールを利用する | Claude Code, Cursor, VS Code |
| **MCP Server** | データやツールをMCPプロトコルで公開する | Figma Desktop, このプロジェクトの `server.ts` |

---

## Figma MCP の利用方法

### 前提条件

| 項目 | 要件 |
|-----|------|
| **Figmaプラン** | Professional / Organization / Enterprise（**無料プランでは Dev Mode 不可**） |
| **シート種別** | Full seat または Dev seat（Collab seat は Dev Mode 不可） |
| **ファイル種別** | Figma Design ファイル（**Figma Make で作成されたファイルは Dev Mode 不可**） |
| **MCPクライアント** | Claude Code, Claude Desktop, Cursor, VS Code など |

> **注意**: Figma Make（AI生成ツール）で作成されたファイルは Dev Mode に切り替えられません。
> Figma Design ファイルを新規作成するか、Make のデザインを Design ファイルにコピーしてください。

---

### 方法1: Figma Desktop MCP (公式・推奨)

Figma デスクトップアプリが MCP サーバーとして動作し、**Claude Code / Claude Desktop が MCP クライアント**として接続します。

```
┌─────────────────┐         ┌─────────────────┐
│   Claude Code   │  ←───→  │  Figma Desktop  │
│  (MCP Client)   │  HTTP   │  (MCP Server)   │
│                 │         │  :3845/mcp      │
└─────────────────┘         └─────────────────┘
```

#### セットアップ手順

1. **Figma Desktop でMCPを有効化**
   - Figma デスクトップアプリを開く
   - デザインファイルを開き、**Dev Mode** に切り替え (`Shift+D`)
   - 右パネルの「MCP server」セクションで **Enable desktop MCP server** をクリック
   - `http://127.0.0.1:3845/mcp が有効になりました` と表示されればOK

2. **MCPクライアントにサーバーを登録**

   #### Claude Code の場合
   ```bash
   claude mcp add --transport http figma-desktop http://127.0.0.1:3845/mcp
   ```

   Claude Code を再起動後、`/mcp` コマンドで接続を確認。

   #### Claude Desktop の場合

   設定ファイル `~/Library/Application Support/Claude/claude_desktop_config.json` を編集:
   ```json
   {
     "mcpServers": {
       "figma-desktop": {
         "url": "http://127.0.0.1:3845/mcp"
       }
     }
   }
   ```

   Claude Desktop を再起動。

3. **接続確認**
   - Claude Code: `/mcp` コマンドで `figma-desktop` が接続済みと表示されればOK
   - Claude Desktop: Figmaツール（`get_file_info` など）が利用可能になればOK

#### トラブルシューティング

**Claude Code で接続に失敗する場合:**
```bash
# 設定を削除して再登録
claude mcp remove figma-desktop
claude mcp add --transport http figma-desktop http://127.0.0.1:3845/mcp
```

**注意**: `--transport http` が重要です。`sse` ではなく `http` を使用してください。

**Claude Desktop でモックデータが返される場合:**
- Figma Desktop で Dev Mode MCP Server が有効になっているか確認
- Claude Desktop を完全に再起動（終了→起動）

---

### 方法2: Figma Remote MCP (デスクトップアプリ不要)

Figma のクラウドサーバーに直接接続する方法です。

```bash
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

認証が必要になるため、`/mcp` コマンドで認証を行ってください。

---

## Figma MCP で利用可能なツール

| ツール名 | 機能 | 備考 |
|---------|------|------|
| `get_file_info` | 特定の file_key からファイル情報を取得 | file_key は Figma URL から取得 |
| `get_design_context` | 選択中のノードから UI コードを生成 | Desktop MCP 必須、ノード選択が必要 |
| `get_screenshot` | 選択中のノードのスクリーンショットを取得 | Desktop MCP 必須 |
| `get_metadata` | ノードのメタデータを XML 形式で取得 | |
| `get_variable_defs` | 変数定義を取得 | |
| `get_code_connect_map` | Code Connect マッピングを取得 | |

> **注意**: `get_design_context` や `get_screenshot` は Figma Desktop アプリでノードを選択した状態で使用します。
> ファイル一覧を取得するツールは現時点では提供されていません。

---

## このプロジェクトについて

このプロジェクトは **MCP の学習・デモ用**のサンプル実装です。上記の Figma Desktop MCP とは別物です。

### アーキテクチャ構成

```
┌─────────────────┐         ┌─────────────────┐
│   client.ts     │  ←───→  │   server.ts     │
│  (MCP Client)   │  Stdio  │  (MCP Server)   │
│  サンプル実装    │         │  サンプル実装    │
└─────────────────┘         └─────────────────┘
```

1.  **MCP Server (`src/server.ts`)**:
    -   Figma API (またはモックデータ) を MCP プロトコルを通じて公開します。
    -   **Resources**: ファイルの内容を直接読むインターフェース (例: `figma://file/{key}`)。
    -   **Tools**: 引数を渡して特定の処理を行う関数 (例: `get_file_info(file_key)`)。
2.  **MCP Client (`src/client.ts`)**:
    -   ローカルでサーバーを起動し、リソースのリスト取得やツール実行を行います。

### 用途の違い

| 項目 | Figma Desktop MCP | このプロジェクト |
|-----|------------------|----------------|
| 目的 | 実際のFigmaファイル操作 | MCPの学習・理解 |
| MCPクライアント | Claude Code | `client.ts` |
| MCPサーバー | Figma Desktop | `server.ts` |
| データ | 実際のFigmaファイル | モックデータ |

---

## 開発計画 (Implementation Plan)

### プロジェクトの目的
Figma MCP を実際に動作・実験できるローカル環境を構築し、AI が Figma データとどのようにやり取りするかを理解可能にすること。

### 実装された機能
*   **Project Setup**:
    *   `package.json`: `@modelcontextprotocol/sdk`, `axios`, `dotenv`, `zod` などの依存関係管理。
    *   `tsconfig.json`: TypeScript 実行環境の設定。
*   **MCP Server**:
    *   `get_file_info`: Figma ファイルのメタデータを取得するツール。
    *   **Mock Mode**: トークンがない場合、ダミー構造データを返却して動作確認が可能。
    *   **Real Mode**: Figma Personal Access Token がある場合、実際の API からデータを取得。
*   **MCP Client**:
    *   サーバープロセスを spawn し、Stdio 経由で接続。
    *   利用可能なリソース・ツールを列挙し、実行結果をコンソールに出力。

---

## セットアップと実行手順 (Setup & Usage)

### 1. インストール

```bash
npm install
```

### 2. 実行方法 (モックモード)

認証トークンなしでも、モックデータを使って動作を確認でき、プロトコルの挙動を理解できます。

```bash
npm start
```

### 3. 実行方法 (リアルモード)

実際の Figma ファイルにアクセスするには、Personal Access Token が必要です。

1.  Figma で **Settings** -> **Account** -> **Personal access tokens** からトークンを生成します。
    *   **Scope (スコープ)**: `File content: Read-only` (または `files:read`) を選択してください。
2.  プロジェクトのルートに `.env` ファイルを作成し、トークンを設定します。
    ```env
    FIGMA_ACCESS_TOKEN=your_token_here
    ```
3.  必要に応じて `src/client.ts` を編集し、実際の `file_key` (Figma URLのキー部分) を指定してください。

---

## 検証結果と動作ログ (Walkthrough & Verification)

ローカル環境での動作検証 (`npm start`) の結果およびログです。

### 実行プロセス
クライアントがサーバーに接続し、以下の操作を自動的に行います。
1.  サーバーへの接続 (Stdio Transport)
2.  利用可能なリソース (`resources`) のリスト表示
3.  利用可能なツール (`tools`) のリスト表示
4.  デザイン情報を取得するツール (`get_file_info`) の実行

### 実行ログ (Mock Mode)

```json
✅ MCP Client connected to Server

📦 Listing Resources...
[
  {
    "uri": "figma://mock-file/design.json",
    "name": "Mock Design JSON",
    "mimeType": "application/json",
    "description": "A mock Figma design file for demonstration"
  }
]

🛠️  Listing Tools...
[
  {
    "name": "get_file_info",
    "description": "Get information about a Figma file (Real API or Mock)",
    "inputSchema": {
      "type": "object",
      "properties": {
        "file_key": {
          "type": "string",
          "description": "The file key of the Figma file (optional in mock mode)"
        }
      }
    }
  }
]

🚀 Calling Tool 'get_file_info' (Mock Mode)...
Result: {
  "content": [
    {
      "type": "text",
      "text": "[MOCK MODE] Returning mock data. Set FIGMA_ACCESS_TOKEN to use real API.\n\n{\n  \"document\": {\n    \"id\": \"0:0\",\n    \"name\": \"Fortune Consultant LP\",\n    \"type\": \"DOCUMENT\",\n    \"children\": [\n      {\n        \"id\": \"1:1\",\n        \"name\": \"Landing Page\",\n        \"type\": \"FRAME\",\n        ...\n      }\n    ]\n  }\n}"
    }
  ]
}
```

---

## ドキュメント

- `docs/` — 勉強会メモ（アツラエ Figma × Claude Code 勉強会 2026-03-25）
- `tmp/` — 勉強会スクリーンショット

## 注意事項
*   このプロジェクトは教育用・デモ用のプレイグラウンドです。
*   本番環境で使用する場合は、適切なエラーハンドリングやセキュリティ対策 (トークン管理など) を追加してください。
