# アツラエ Figma × Claude Code 勉強会メモ

- **日時**: 2026-03-25 18:00頃〜
- **主催**: アツラエ（atsurae）
- **形式**: オンラインウェビナー
- **テーマ**: Figma MCP × Claude Code によるデザイン→実装の自動化

---

## 1. 構成図

アツラエさんが構築しているフローの全体像：

```
┌─────────────────── Figma ───────────────────┐
│                                              │
│  [Design] ←→ [DesignSystem]                  │
│      ↕              ↕                        │
│  Code Connect    Code Connect                │
│      ↕              ↕                        │
│         Figma API                            │
└──────────┬───────────────────────────────────┘
           │
   FigmaMCPServer（デザインデータの取得）
           │
┌──────────┴──────── Claude Code ──────────────┐
│                                              │
│  [Skills]  [Agent]  [CLAUDE.md Rules]        │
│                                              │
└──────────┬───────────────────────────────────┘
           │
     ソースコード生成
```

### ポイント
- **Design と DesignSystem を分離管理** — 部品定義と画面設計を独立させている
- **Code Connect** — Figmaコンポーネントとコード実装を紐付ける機能
- **Skills / CLAUDE.md** — コード生成時のルールと手順を定義

---

## 2. デモ内容

### デモ1: Figmaデザイン → Reactコンポーネント生成

- **対象画面**: GIT管理システムの「メンティ情報入力」フォーム
- **プロンプト**: FigmaリンクからReactの page.tsx を実装してと指示

#### 自動実行されたステップ
1. **スキル判定** → `figma-to-react` スキルが自動選択
2. **スケール判定** → URL数・バリエーションから「大規模」と判定
3. **MCPデータ取得** → URLから file_key / node_id を抽出し、Figma APIからデータ取得
4. **コンポーネント生成** → 7ファイルに分割して実装
5. **Lint実行** → エラーなしでパス

#### 生成されたファイル
| ファイル | 内容 |
|---------|------|
| page.tsx | Server Component（薄いラッパー） |
| EmployeeRegistrationPage.tsx | ページ全体の構成 |
| CommonHeader.tsx | ヘッダーバー |
| Sidemenu.tsx | サイドバーナビゲーション |
| FlowHeader.tsx | 3ステップフローインジケータ |
| FormArea.tsx | フォームカード（10項目） |
| PageFooter.tsx | アクションボタン群 |

### デモ2: 既存画面への部分修正

- 「住所の下に部署入力フィールドを追加してください」→ FormArea.tsx に10行追加
- `frontend-design` スキルを使用

---

## 3. Skills の実態

### フォルダ構成（デモで確認できたもの）
```
.claude/
  skills/
    figma-to-react/        ← Figma→React変換
    figma-code-connect/    ← Code Connect関連
    frontend-design/       ← フロントエンドデザイン生成
    agent-browser/
    create-memory/
    git-create-commit/
    implement-plan/
    skill-creator/         ← Skillを作るためのSkill（メタ）
    ui-component-builder/
```

### Skillの中身（frontend-design の例）
- 実体は **SKILL.md というMarkdownファイル**
- frontmatter に name / description を定義
- **Design Thinking** セクション: Purpose, Tone, Constraints, Differentiation
- 「ただのプロンプト」だが、構造化されて再利用可能にしている点が価値

---

## 4. デザインシステム

### アツラエのデザインシステム構成
- **ボタンコンポーネント**: Size(Small/Medium/Large/XLarge) × Style(Fill/Outline/NoBorder) × State(Default/Hover/Press/Disable) × Color(Primary/Secondary/Support/Important)
- **テキストスタイル**: Title / Body それぞれに xxsmall〜xlarge、line-height違いのバリエーション
- **Variables**: カラー、スペーシング、角丸等を変数として一元管理
- **tokens.json** + generate系スクリプトでコードとの連携

---

## 5. 参加者の質問と議論

| 質問者 | 質問内容 | 備考 |
|--------|---------|------|
| TY | デザインシステムの変数で角丸なども変数化するのか？ | → Yes。徹底的に変数化する |
| Ryota | Figma修正後にClaudeで実装に反映できるか？ | → 理論上可能。差分管理が課題 |
| TY | Figma Canvas への書き込み機能が発表された | → Code to Canvas（後述） |
| AI | Claude Codeで実装したものをFigmaに起こせるか？ | → Code to Canvas で実現へ |
| Ryota | 複数画面の画面遷移はClaudeが実装するか？ | → 遷移情報はFigmaに薄いため追加指示が必要 |
| navenave | Skillsにはどのような内容が記載されているか？ | → デモで公開された |
| KK | デバイス間のカラーマネジメント機能はあるか？ | デザイナー視点の質問 |
| TI | Claude側で追加実装するとFigma側が古くなる。双方向同期できるか？ | → Code to Canvas が解決策 |
| 自分 | Code Connectの設定は手動か？運用コストは？ | → 持ち帰り |
| 自分 | scriptsの generate 系をCI/CDで一括実行しているか？ | → 持ち帰り |
| TY | 画面遷移はFigmaで管理すべきか、コード側か？ | 本質的な責任境界の問い |

---

## 6. 注目トピック: Figma Code to Canvas

勉強会中に話題になった、Figmaの新機能。

### 概要
- Figma MCPサーバーに `use_figma` ツールが追加
- Claude Code / Codex / Cursor 等からFigma Canvasに**直接書き込み**が可能に
- 既存のデザインシステムに準拠した形で生成

### 実現できるフロー
```
テキスト/要件  → Claude Code → Figma Canvas（デザイン生成）
既存コード     → Claude Code → Figma Canvas（デザイン逆生成）
Figmaデザイン → Claude Code → ソースコード（従来通り）
```

### 料金
- 将来的には有料API
- ベータ期間中は無料

### 参考リンク
- [Agents, Meet the Figma Canvas | Figma Blog](https://www.figma.com/blog/the-figma-canvas-is-now-open-to-agents/)
- [Code to canvas | Developer Docs](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/)

---

## 7. 所感・学び

- **Skillsは「構造化されたプロンプト」** — 技術的に特別なものではないが、チームで再利用・共有できる点に運用上の価値がある
- **デザインシステムへの投資がAI活用の土台** — しっかり定義されたデザインシステムがあるからこそ、MCP経由のコード生成が実用的になる
- **双方向連携が現実に** — Code to Canvas により、デザイン↔コードの双方向フローが実現しつつある
- **デザイナーとエンジニアの境界が曖昧に** — デザイナー寄りの方がClaude Codeでデモしていた点が象徴的
- **未解決の課題** — 手動ロジック追加後の再同期、画面遷移の管理、Code Connectの運用コスト
