# 仮想学級シミュレーター（OS-ICEM+搭載版） ベータ版Ver3.0

教育心理学、応用行動分析学（ABA）、計算社会科学に基づく「OS-ICEM+」理論をゲームエンジンに統合した、教員の「認める指導」を養成するための画期的な仮想学級シミュレーターです。（旧バージョンとは独立した完全新規のアーキテクチャ・ベータVer3.0となります）

## 特徴
- **デュアルLLMエンジン**: 高速なクラウドLLM（Gemini API等）と、機密情報を守るローカルLLM（Ollama等）のハイブリッド構成。
- **完全MVC分離設計**:
  - **フロントエンド (Game Engine)**: Unity (C#) または Webフロント。SAOM（確率的アクター指向モデル）による物理距離や同類選好などの物理演算処理。
  - **バックエンド (通信レイヤー)**: 厳密な `JSON Schema` を用いてLLMの自然言語推論を「State Deltas（状態差分）」という決定論的パラメータへ変換。
- **因果推論エクスポート**: シミュレーション終了時、UIアクションと各エージェントの心理的パラメータ変動（ストレス、自己効力感など）を関連付けたレポートをローカルファイルとして出力可能。
- **6種のAIペルソナ**: 経験豊富な学年主任や養護教諭、スクールカウンセラーなど、ユーザー（教員）のバーンアウト状況に応じて適格な助言を返すサポートAIモジュール搭載。

## ディレクトリ構成
- `src/`: (Option) TypeScriptベースのフロントエンド基盤設計モックアップ。
- `UnityProject/`: Unity (C#) のMVCアーキテクチャ準拠の実装コード群。
  - `Assets/Scripts/Model/`
  - `Assets/Scripts/View/`
  - `Assets/Scripts/Controller/`
  - `Assets/Scripts/API/`

## セットアップ手順（Unityの場合）
1. Unityプロジェクトを開く。
2. ルートディレクトリ（`UnityProject/` の直下）に `.env` ファイルを作成し、以下を記述してください。
```env
LLM_MODE=cloud
GEMINI_API_KEY=あなたのキー
LOCAL_LLM_URL=http://localhost:11434/api/generate
```
3. `UIManager` の各View（`MainView`, `StatusLogView`, `ActionSuggestView`, `SettingsView`）にインスペクタから各UIパーツをアタッチします。
4. `SimulationManager` のようなエンプティオブジェクトに対し、`LLMBridge.cs`、`CoreEngine.cs`、`UIManager.cs` をアタッチし、相互リンクを設定してください。

## 著作権・ライセンス
石黒康夫氏の「認める指導」メソッド等に基づく教育用シミュレーションです。
