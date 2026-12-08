第0部：リポジトリ常駐ルール（AGENTS.md／CLAUDE.md 用）
以下のコードブロックの内容を、両リポジトリのルートに同じ内容で AGENTS.md（Codex用）／ CLAUDE.md（Claude Code用）として配置してください。配置先は、フロントエンド側が hackathon-frontend のルート、バックエンド側が curriculum_10_oki_hashimoto（cd ブランチ）のルートです。片方だけに置くのではなく、両方に置いてください。
# プロジェクトルール

## プロダクト

- 趣味道具のフリマアプリ。ハッカソン（AIコース、ソロ参加、2026-12-13）向けに開発する。
- コンセプト見出し：「まだ知らない趣味に、気軽に出会える。」
- サブコピー：「趣味道具のフリマアプリ。試して合わなければ、また売れる。」
- アプリ名は（未定）。コード・画面・文案ではプレースホルダのままにし、勝手に名前を付けない。
- 見出し・マーケティングコピーに「中古」という語を使わない。商品の状態を示す事実表示のラベル（状態の選択肢など）はこの限りではない。

## 核となる体験

- おすすめの核は「その人が好きそうな商品」ではなく、「その人がまだ触れていない、近い趣味（趣味クラスタ）」の提案である。提案には必ず理由を表示する（理由チップ）。
- 趣味クラスタは4つ：楽器／アウトドア／スポーツ／クラフト。「その他」は受け皿で推薦対象外。カメラの既存マスタは無効化し、推薦や選択肢へ戻さない。
- 試して合わなければ、購入履歴からワンタップで再出品できるループを用意する（再出品時にGeminiが説明文を再生成する）。
- この3点（未体験クラスタの提案＋理由表示＋再出品ループ）が既存フリマアプリとの差別化なので、後回しにしたり省略したりしない。

## 技術構成

- リポジトリは2つに分かれている（モノレポではない）。フロントエンド（React）：GitHub リポジトリ `hackathon-frontend`、リポジトリ直下がアプリルート。バックエンド（FastAPI）：GitHub リポジトリ `curriculum_10_oki_hashimoto` の `cd` ブランチ、コードは `cd/` 配下、入口は `cd/api/main.py`。
- フロントエンド：React
- バックエンド：FastAPI（Python）
- DB：Cloud SQL（PostgreSQL）
- 認証：JWT
- 全テーブルの主キーは BIGINT 自動採番で統一する。UUIDなど他の型にしない。
- 秘密情報（APIキー、DB接続情報、JWTシークレット等）は環境変数で渡し、コードに直書きしない。リポジトリにコミットしない。

## デプロイ

- フロントエンド：リポジトリ `hackathon-frontend` から Cloudflare へデプロイし、現在稼働中。ただし提出時は要件どおり Vercel にもデプロイする（Vercelはアカウント回復手続き中）。
- バックエンド：リポジトリ `curriculum_10_oki_hashimoto`（`cd` ブランチ、`cd/` 配下のコード）から Cloud Run へデプロイ済み。
- DB：Cloud SQL（PostgreSQL）
- フロントエンドの接続先URLなど環境依存の値は、環境変数で切り替えられるようにしておく。デプロイ先ごとにコードを分岐させない。

## デザイン（Bベース「すっきりモダン」で確定）

- 白とグレーを基調とする。プライマリはインディゴ（#4F46E5）、背景は #F8FAFC 系、ティールを補助色に使う。
- 角丸は小さめ（カード・ボタンとも 8px 目安）。シャープでテック寄りの空気感にする。
- コーラルはアクセント色であり、「まだ知らない趣味」の目玉カードの CTA・チップ・上部ラインだけに使う。通常のボタン・価格表示・ナビゲーションには使わない。
- 色・角丸・余白はデザイントークン（CSS変数／テーマ定義）として共通化する。全画面でトークン経由で描画し、画面ごとに勝手な色や角丸を増やさない。直書きの色指定は残さない。

## スコープ境界（Phase 1）

- 競り（オークション）は Phase 1 では実装しない。発展トラック（第7部）にも入れない。リアルタイム入札も同様に対象外とする。
- ただし後付けを安くするため、items テーブルに sale_type（デフォルト 'fixed'）と、nullable の current_price / end_at を最初から持たせる。このフックだけは維持する。
- bids テーブルや入札APIは作らない。入札まわりのバリデーションやUIも作らない。
- 購入は単一の作成パスに統一する（将来、競りの落札が同じパスに合流できるようにするため）。
- DM、実決済API、管理画面の本格実装、ライブ配信は対象外。
- 発展トラック（第7部）は、第4週末のゲート（必須要件がすべて本番で稼働していること）を通過した後にのみ着手する。ゲート未通過なら発展トラックは実施しない。

## ディレクトリ構成

コードは2リポジトリに分かれている（モノレポではない）。第0部（この常駐ルール）は両リポジトリのルートに同じ内容を置く。

### リポジトリA：フロントエンド `hackathon-frontend`

- GitHub リポジトリ `hackathon-frontend`。リポジトリ直下がアプリルートであり、Cloudflare へデプロイする。
- ルートに置くもの：`AGENTS.md` / `CLAUDE.md`（この常駐ルール）、`README.md`、`.env.example`（秘密情報の実値は書かず、変数名だけを書く）、`.gitignore`（`.env`、`node_modules` 等を除外する）
- 現状、画面は `src/App.jsx` にある。ステップ1以降で、この `src/App.jsx` を出発点として画面を分割していく。
- `src/` 配下に作っていく構成：
  - `src/App.jsx`（現状の入口。分割後はルーティングと全体の束ねに寄せる）
  - `src/components/`（共通部品：Button、ItemCard、Header、BottomNav、状態バッジ等）
  - `src/pages/`（画面単位：Home、ItemDetail、ListingForm、Login、PurchaseHistory 等）
  - `src/api/`（バックエンドAPIクライアント）
  - `src/theme/`（デザイントークン定義）
  - `src/hooks/`、`src/utils/`

### リポジトリB：バックエンド `curriculum_10_oki_hashimoto`（`cd` ブランチ）

- GitHub リポジトリ `curriculum_10_oki_hashimoto` の `cd` ブランチ。`cd/` ディレクトリをバックエンドのルートとし、Cloud Run へデプロイする。入口は `cd/api/main.py`。
- ルート（リポジトリルート）に置くもの：`AGENTS.md` / `CLAUDE.md`（この常駐ルール。フロント側と同内容）
- `cd/` 配下：
  - `cd/.env.example`（秘密情報の実値は書かず、変数名だけを書く）、`cd/.gitignore` 相当の除外設定（`.env`、MerRecの生データ、学習済みモデルの大きなファイル、`__pycache__` 等。既存の設定があればそれに従う）
  - `cd/api/main.py`（既存の入口。アプリを起動しルーターを束ねる）
  - `cd/api/`（既存構成をまず確認する。`routers` / `models` / `schemas` / `services` / `core` の置き場所は、既存構成との対応表を作ってから寄せる。無理に作り直さない。タスクカードに書かれた `cd/api/routers/` 等のパスは想定であり、対応表で確定するまでは既存構成確認待ちとする）
    - 想定：`cd/api/routers/`（auth、items、purchases、recommendations、ml 等）、`cd/api/models/`（SQLAlchemyモデル）、`cd/api/schemas/`（リクエスト／レスポンスの型）、`cd/api/services/`（業務ロジック、Geminiクライアント、ML推論の呼び出し）、`cd/api/core/`（設定、DB接続、セキュリティ／JWT）
  - `cd/tests/`（pytest。認証と購入フローのテストは必須。既存のテスト配置があればそれに従う）
  - `cd/requirements.txt`（既存の依存定義の置き場があればそれに従う）
  - `cd/docs/`（設計資料・確認結果の置き場。既存の置き場があればそれに従う）
  - `cd/ml/`（機械学習。学習はここで行い、推論の呼び出しは `cd/api/` 側から行う）：`extract_sample.py`（MerRecの1シャードから必要列を抽出）、`train_price_model.py`（教師あり：価格予測）、`train_clustering.py`（教師なし：クラスタリング）、`data/`（抽出したサンプル。小さいサンプルのみGit管理し、生シャードは入れない）、`artifacts/`（学習済みモデル等の成果物。大きいものはGit外）
  - `cd/seed/`（自前シードデータ：5趣味クラスタ分の商品データと投入スクリプト）

運用ルール：

- 新しいファイルを作るときは、対象リポジトリ内のこの構成の該当場所に置く。置き場に迷う場合は、新しいトップレベルディレクトリを作らず、最も近い既存の場所に置いて理由を残す。
- 責務を跨ぐ置き方をしない。例：フロントエンドに業務ロジックを書かない、`routers` に直接SQLの長文を書かない（モデル／サービス層に寄せる）。
- MerRecの生データと大きなモデルファイルは Git に入れない。除外設定で除外し、小さいサンプルとスクリプトだけを管理する。
- バックエンド側は、既存の `cd/api/` の構成がこの指定と異なる場合は、無理に作り直さない。まず現行構成と指定構成の対応表を作り、差分を確認してから移行する。フロント側も、既存の `src/App.jsx` を一度に作り替えず、分割しながら移行する。

## 作業ルール

- 1ステップずつ小さく実装し、各ステップで動作確認とテストを行う。複数ステップをまとめて実装しない。
- 不明点は推測で進めない。決定事項に書かれていないことは、既存の決定と矛盾しない最小の解釈を取り、それでも判断できない場合は実装を止めて確認する。
- 決定事項に反する変更はしない。必要だと思う場合も、勝手に変えずに理由を添えて提案する。
- テストは特に出品フロー・購入フローについて用意する。購入の二重実行防止など、サーバー側バリデーションには必ずテストを付ける。
- 既存のAPI形状を壊す変更はしない（エンドポイントやフィールドの追加は可、変更・削除は不可）。
- 実装が進んで新しいファイルが増えたら、「ファイル役割一覧」にそのファイルの行を追加してから次へ進む。
- タスクカードにない大きな変更を勝手にしない。必要だと思う場合は、理由を添えて提案してから行う。
- 実装はタスクカード単位で進める（1タスク＝1セッション／1コミットが目安）。複数カードをまとめて実装しない。

ファイル役割一覧（説明用）
第0部のディレクトリ構成で指定した全ファイル・全ディレクトリの役割を、リポジトリごとに1行ずつ説明します。バックエンド側の cd/api/ 配下の詳細パスは想定であり、既存構成との対応表で確定するまでは既存構成確認待ちです。「このファイルは何ですか」と聞かれたときに、自分の言葉で答えるための資料です。実装が進んで新しいファイルが増えたら、この表に行を追加してから次へ進んでください（第0部の作業ルール）。
リポジトリ
パス
役割（何をする場所か）
入れるもの／入れてはいけないもの
主な依存関係
両リポジトリ
AGENTS.md／CLAUDE.md
コーディングAIへの常駐の指示書。第0部のルールを置く
入れる：プロジェクトルール。入れない：実装メモや作業ログ
全セッションの前提として読まれる。どこからも呼ばれない。両リポジトリのルートに同じ内容を置く
両リポジトリ
README.md
人間向けの入口。起動方法と概要を書く
入れる：セットアップ手順、概要。入れない：秘密情報
新規参加者が最初に読む。各リポジトリに置く
hackathon-frontend
.env.example
必要な環境変数の名前の一覧（見本）
入れる：変数名だけ。入れない：APIキー等の実値
各環境の .env の元になる
curriculum_10_oki_hashimoto（cdブランチ）
cd/.env.example
必要な環境変数の名前の一覧（見本）
入れる：変数名だけ。入れない：APIキー等の実値
各環境の .env の元になる。既存の置き場があればそれに従う
両リポジトリ
.gitignore（各リポジトリ／cd/ 配下の設定を含む）
Gitに含めないファイルの指定
入れる：除外パターン。入れない：コード
Gitが参照する
curriculum_10_oki_hashimoto（cdブランチ）
cd/docs/
設計資料の置き場
入れる：設計資料、確認結果のメモ。入れない：実行コード
実装の判断材料として参照される。既存の置き場があればそれに従う
hackathon-frontend
リポジトリ直下（アプリルート）
画面側のコード全体（React）。直下がアプリルート
入れる：画面と画面の部品。入れない：業務ロジック、DBへの直接アクセス
API経由でバックエンドを呼ぶ。Cloudflareへデプロイする
hackathon-frontend
src/App.jsx
現状の画面の入口。画面分割の出発点
入れる：現状は画面全体。分割後はルーティングと全体の束ね。入れない：分割済み画面の実装を戻さない
src/pages/ と src/components/ を束ねる
hackathon-frontend
src/components/
共通部品（ボタンのような使い回す画面部品）
入れる：Button、ItemCard、Header、BottomNav、状態バッジ等。入れない：画面固有の処理
pages/ から使われる。theme/ を参照する
hackathon-frontend
src/pages/
画面単位のコード（1画面1ファイルが目安）。src/App.jsx から分割して作る
入れる：Home、ItemDetail、ListingForm、Login、PurchaseHistory等。入れない：共通部品の定義
components/ と api/ を呼ぶ
hackathon-frontend
src/api/
バックエンドAPIの呼び出しをまとめる場所
入れる：APIクライアント関数。入れない：画面の表示処理
pages/ から呼ばれ、バックエンドのAPIを叩く
hackathon-frontend
src/theme/
デザイントークン（色・角丸・余白の定義）
入れる：トークンの値だけ。入れない：部品や画面
components/ と pages/ の全描画が参照する
hackathon-frontend
src/hooks/
画面で使い回す小さな処理（Reactのフック）
入れる：再利用する状態処理。入れない：画面固有の一度きりの処理
pages/ と components/ から使われる
hackathon-frontend
src/utils/
画面側の汎用関数（日付整形など）
入れる：どこからでも使える純粋な関数。入れない：API呼び出し
各所から使われる
hackathon-frontend
src/utils/format.js
価格（formatPrice：￥12,345 形式）と日付（formatDate：2026/11/16 形式）の整形関数
入れる：純粋関数のみ。入れない：API呼び出し、画面表示
pages/・components/・utils/itemPresentation.js から使われる
hackathon-frontend
src/components/DiscoveryCard.jsx
ホームの目玉カード「まだ知らない趣味」。購入・出品した趣味から未体験の近い趣味の道具を理由チップ付きで提案し、ゲスト／確認中／エラー／履歴なし／提案なしの各状態を表示する
入れる：提案カードの表示。入れない：推薦の業務ロジック。コーラルを使える唯一のカード
Home.jsx から直接 import される。スタイルは pages/Home.css
hackathon-frontend
src/components/HobbyClusterChips.jsx
APIから取得した推薦対象の趣味（その他と recommendation_enabled=false を除く）を `#/?category=…` へのカテゴリ絞り込みリンクのチップとして並べる部品
入れる：趣味チップの表示。入れない：商品取得処理
Home.jsx から使われる
hackathon-frontend
src/components/HobbyMap.jsx
マイページの「あなたの趣味マップ」。APIから取得した趣味を、購入した趣味とこれから出会う趣味に分けて `#/?category=…` へのリンクのタイルで並べる表示部品
入れる：趣味タイルの表示。入れない：購入履歴の取得処理、コーラルの使用
MyPage.jsx から import される。スタイルは pages/MyPage.css
hackathon-frontend
src/components/RecentPurchases.jsx
マイページの「最近の購入」。新しい購入数件を価格・購入日・状態バッジ付きで並べ、未再出品は再出品導線、再出品済みは再出品先へのリンクを表示する部品
入れる：購入行の表示と再出品への導線。入れない：購入の作成処理
MyPage.jsx から import される。スタイルは pages/MyPage.css
hackathon-frontend
src/hooks/usePurchaseSummary.js
マイページの集計用に本人の購入履歴をすべて読むフック（100件×20ページが上限。上限到達時は complete=false）
入れる：購入履歴の取得状態。入れない：画面表示
api/purchases.js の listPurchasesBatch を使い、MyPage.jsx から使われる
hackathon-frontend
src/components/ImageLightbox.jsx
写真の全画面表示（ライトボックス）。ネイティブの <dialog> と showModal() で、フォーカス閉じ込め・Escで閉じる・背景クリックで閉じる・右上の閉じるボタンを備える。開いている間だけマウントする
入れる：全画面表示の部品。入れない：画像の取得処理、トリガーのボタン
ItemDetail.jsx の主画像ボタンから使われる。スタイルは components/components.css、色は theme/tokens.css のオーバーレイ系トークン
hackathon-frontend
src/pages/ItemDetail.css
商品詳細ページ専用スタイル（2カラム／モバイル縦積み、価格・事実表示、趣味紹介カード）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
pages/ItemDetail.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/Purchase.css
購入確認・購入完了・購入履歴ページ専用スタイル（`.purchase-*`）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
購入系の pages/ から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/ListingForm.css
出品フォーム・再出品ヘッダ・再出品準備画面の専用スタイル（AIパネル、AIバッジ、元商品カード、3ステップ進行表示、エラー表示）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
ListingForm.jsx・RelistingForm.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/Login.css
ログイン画面専用スタイル（エラー枠、パスワード表示切替、モード切替）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
pages/Login.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/MyPage.css
マイページ専用スタイル（プロフィール帯、集計タイル、趣味マップ、最近の購入、いいね見出し）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
pages/MyPage.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/Home.css
ホーム画面専用スタイル（目玉カード、趣味チップ、商品一覧）
入れる：トークン経由のスタイルのみ。入れない：直書きの色指定
pages/Home.jsx と DiscoveryCard.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/pages/pages.css
画面（pages/）共通のスタイル
入れる：画面間で共通のレイアウト。入れない：画面固有のスタイル、直書きの色指定
pages/ 全体から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/components/components.css
共通部品（components/）のスタイル
入れる：部品のスタイル。入れない：画面固有のスタイル、直書きの色指定
components/ 全体から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/theme/tokens.css
デザイントークン（色・角丸・余白）のCSS変数定義
入れる：トークンの値だけ。入れない：部品や画面のスタイル
全CSSが参照する
hackathon-frontend
src/App.css
アプリ全体の枠組みのスタイル
入れる：全体レイアウト。入れない：画面固有のスタイル、直書きの色指定
App.jsx から読まれ、theme/tokens.css を参照する
hackathon-frontend
src/index.css
グローバルのベーススタイル（リセット、基本のフォント・背景）
入れる：全体共通のベース設定。入れない：部品や画面のスタイル
エントリから読まれ、theme/tokens.css を参照する
curriculum_10_oki_hashimoto（cdブランチ）
cd/（バックエンドルート）
サーバー側のコード全体（FastAPI）
入れる：APIと業務ロジック。入れない：画面のコード
フロントエンドから呼ばれ、DBと外部APIにつなぐ。Cloud Runへデプロイする
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/main.py
バックエンドの入口。アプリを起動しルーターを束ねる（既存）
入れる：起動設定とルーター登録。入れない：業務ロジック
全ルーターを登録する
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/routers/（想定・既存構成確認待ち）
APIの窓口。URLごとにリクエストを受けて返す
入れる：エンドポイント定義。入れない：SQLの長文、業務ロジック本体
フロントエンドから呼ばれ、services/ と models/ を使う。置き場所は既存の cd/api/ 構成との対応表で確定する
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/models/（想定・既存構成確認待ち）
DBの表の形を定義する場所（SQLAlchemyモデル）
入れる：テーブル定義。入れない：画面向けの整形
routers/ と services/ が読み書きする
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/schemas/（想定・既存構成確認待ち）
APIのリクエスト／レスポンスの型定義
入れる：入出力の形の定義。入れない：DBの定義
routers/ が入出力の検証に使う
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/services/（想定・既存構成確認待ち）
業務ロジック本体（GeminiやML推論の呼び出しを含む）
入れる：処理の実体、外部APIのクライアント。入れない：URL定義
routers/ から呼ばれ、models/ と外部APIを使う
curriculum_10_oki_hashimoto（cdブランチ）
cd/api/core/（想定・既存構成確認待ち）
設定、DB接続、セキュリティ／JWTなどの土台
入れる：設定値の読み込み、認証の仕組み。入れない：個別機能の処理
全体から参照される。環境変数をここで読む
curriculum_10_oki_hashimoto（cdブランチ）
cd/tests/
pytestのテスト置き場
入れる：テストコード。入れない：本番コード
CIと手元の実行で cd/api/ を検証する。既存のテスト配置があればそれに従う
curriculum_10_oki_hashimoto（cdブランチ）
cd/requirements.txt
Pythonの依存ライブラリの一覧
入れる：ライブラリ名とバージョン。入れない：コード
デプロイとローカル環境が参照する。既存の置き場があればそれに従う
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/
機械学習の学習側のコード置き場
入れる：抽出と学習のスクリプト。入れない：画面やAPIのコード
成果物を cd/api/ 側の推論呼び出しが使う
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/extract_sample.py
MerRecの1シャードから必要列だけを抜くスクリプト
入れる：抽出処理。入れない：学習処理
学習スクリプトの前段。cd/ml/data/ に出力する
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/train_price_model.py
教師あり学習（表示価格の予測）の学習スクリプト
入れる：特徴量づくりと学習、評価の記録。入れない：推論のAPI
cd/ml/data/ を読み、cd/ml/artifacts/ にモデルを出す
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/train_clustering.py
教師なし学習（クラスタリング）の学習スクリプト
入れる：クラスタ作成と近さの算出。入れない：画面表示
cd/ml/data/ を読み、結果を cd/ml/artifacts/ に出す
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/data/
抽出した小さいサンプルの置き場
入れる：小さいサンプルのみ。入れない：MerRecの生シャード
学習スクリプトが読む
curriculum_10_oki_hashimoto（cdブランチ）
cd/ml/artifacts/
学習済みモデル等の成果物の置き場
入れる：モデルとクラスタ結果。入れない：生データ（大きいものはGit外）
cd/api/services/（想定）の推論呼び出しが読む
curriculum_10_oki_hashimoto（cdブランチ）
cd/seed/
自前シードデータ（デモ用商品）と投入スクリプト
入れる：5趣味クラスタ分の商品データと投入処理。入れない：MerRecの実データ
投入するとDBに入り、画面のデモ表示の元になる
hackathon-frontend
tests/home.e2e.cjs
分離DBと実推薦APIを使った、目玉カード・趣味チップ・URL絞り込み・画面幅の接続確認
入れる：ローカル専用ブラウザテスト。入れない：本番へのデータ投入
READMEのtest:home手順で実行する

hackathon-frontend
src/api/errors.js
APIエラーを安全な表示文・入力検証エラー・既知コードへ変換する
入れる：エラー型と変換。入れない：通信、トークン、サーバー本文の表示
api/client.js が利用する。ApiError は従来どおり client.js からも参照できる
hackathon-frontend
src/hooks/useRecord.js
商品・購入の単一レコード取得と再試行・中断を共通化する
入れる：取得状態。入れない：画面表示、認証や購入の業務処理
useItem.js・usePurchase.js が利用する
hackathon-frontend
tests/api-errors.test.mjs
APIの失敗を安全に表示するための回帰テスト
入れる：通信なしのNode.jsテスト。入れない：本番へのリクエスト
npm run test:api で実行する

2026-12-04の分類改訂：クラスタ・固定カテゴリは必須、タグは任意。カテゴリ選択肢はAPIから取得し、出品者の自由入力で追加しない。


## TX-3 ファイル役割一覧

| パス | 役割 |
| --- | --- |
| `src/api/itemCatalog.js` | APIから固定カテゴリと対象レベル・タグ制約を取得・検証する |
| `src/hooks/useItemCatalog.js` | クラスタとカテゴリ・入力選択肢をまとめて取得し、再取得・中断を管理する |
| `src/utils/itemTags.js` | カンマ・読点・改行で区切った任意タグを整形する純粋関数 |
| `tests/itemFixtures.cjs` | 分離環境のe2eでマスタIDを取得し、カテゴリ選択を補助する |
| `tests/classification.e2e.cjs` | 実DBの連動選択・タグと対象レベル保存・AND検索・再読み込み・再出品を確認する |
| `docs/listing-categories.md` | 分類入力・検索の使い方とバックエンド移行を含む反映順 |

## 出品取消のファイル役割

| リポジトリ | パス | 役割 |
| --- | --- | --- |
| backend | `cd/scripts/migrate_item_cancellations.py` | 行を保持して販売状態の制約に取消済みを追加する再実行可能な移行 |
| backend | `cd/tests/test_item_cancellation.py` | 本人認証・取消と購入の排他・履歴保持・移行を分離DBで確認 |
| frontend | `src/components/OwnListings.jsx` | 本人の出品一覧と販売・取消状態をマイページで表示 |
| frontend | `tests/cancellation.e2e.cjs` | ローカル専用の取消確認・再読み込み・購入拒否を確認 |
