# Figma MCP Playground

これは、**Model Context Protocol (MCP)** を使用して、AI が Figma のデザインデータにアクセスする方法をデモするためのプロジェクトです。

## 概要 (Overview)

このプロジェクトは、AI アシスタントが Figma のデザイン情報を「視覚」ではなく「意味（セマンティクス）」として理解するためのプロトコル実装例です。

### アーキテクチャ構成
このプロジェクトには、以下の2つの主要コンポーネントが含まれています。

1.  **MCP Server (`src/server.ts`)**:
    -   Figma API (またはモックデータ) を MCP プロトコルを通じて公開します。
    -   **Resources**: ファイルの内容を直接読むインターフェース (例: `figma://file/{key}`)。
    -   **Tools**: 引数を渡して特定の処理を行う関数 (例: `get_file_info(file_key)`)。
2.  **MCP Client (`src/client.ts`)**:
    -   ローカルでサーバーを起動し、リソースのリスト取得やツール実行を行います。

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

## 注意事項
*   このプロジェクトは教育用・デモ用のプレイグラウンドです。
*   本番環境で使用する場合は、適切なエラーハンドリングやセキュリティ対策 (トークン管理など) を追加してください。
