# Tabito Japanese (`tabitojapanese.com`) — Step 2〜Step 4 本番移行・設定ガイド

Step 1 で作成した **1万人規模・複数講師対応の基盤ファイル一式** を、本番環境（`tabitojapanese.com`）へ接続するためのチェックリスト手順書です。
※ レンタルサーバーは不要です。固定費は独自ドメイン代（年約1,500〜2,000円）のみ。

---

## 📦 Step 1 で完成済みの基盤ファイル一式

| ファイル | 役割 |
| :--- | :--- |
| `workers/tabito-api/src/index.js` | Cloudflare Workers 本番API（Firebase JWT検証・非公開R2画像ゲート・500KB/WebP制限・1日利用カウンター・削除時R2同時掃除・ワンタイム招待リンク・先生負担VIP席切替・既存生徒1タップ引き継ぎ・1ボタン完全退会） |
| `workers/tabito-api/wrangler.toml` | Cloudflare Workers デプロイ設定＆非公開R2バインディング |
| `firebase/firestore.rules` | Firestore 本ロックセキュリティルール（1回＝1ドキュメントサブコレクション・複数講師完全隔離・`entitlements` サーバー限定） |
| `firebase/firestore.indexes.json` | 最新10件差分読込・月別・単元タグ(`unitIds`)逆引き用の複合インデックス |
| `js/tabito_platform_v2.js` (`public/`同期済) | Google/メール本認証・ワンタイム招待・既存生徒引き継ぎ・1万人規模サブコレクション＆非公開R2クライアント＋確定ネイビーUIモーダル |
| `_headers` (`public/`同期済) | Cloudflare Pages 用 `no-referrer`・Googleポップアップ認証許可・辞書長期キャッシュヘッダー |

---

## 🛠️ Step 2：管理画面の初期設定（所要 約15〜20分）

### 1. Cloudflare でドメイン取得 ＆ 非公開R2バケット作成
1. [Cloudflareダッシュボード](https://dash.cloudflare.com) に事業用Googleアカウントでログイン（2FA ON必須）。
2. **ドメイン取得**：左メニュー `ドメイン登録（Domain Registration）` ➔ `ドメインの登録` ➔ **`tabitojapanese.com`** を購入（WHOISプライバシー保護は自動無料ON）。
3. **非公開R2バケット作成**：左メニュー `R2 Object Storage` ➔ `バケットを作成` ➔ 名前を **`tabito-private-media`** にして作成。
   * ⚠️ **重要**：公開アクセス（`r2.dev` / カスタムドメイン）は **OFF（無効）のまま** にすること！

### 2. Firebase コンソール設定（プロジェクト：`japanese-learning-e8a53`）
1. **Google / メール認証をON**：
   * `Authentication` ➔ `Sign-in method` ➔ **Google** と **メール/パスワード** を有効化。
   * `設定` ➔ `承認済みドメイン` に **`tabitojapanese.com`** と **`www.tabitojapanese.com`**（テスト用 `*.pages.dev`）を追加。
2. **サービスアカウント鍵の発行**（Workersがサーバー側でFirestore操作するため）：
   * `プロジェクトの設定` ➔ `サービスアカウント` ➔ `新しい秘密鍵の生成`（JSONをローカルの安全な場所へ保存・**絶対にGitへコミットしない**）。
3. **Firestoreルール＆インデックスの反映**：
   * `firebase/firestore.rules` の中身を Firebase コンソール `Firestore Database` ➔ `ルール` に貼って公開（または `firebase deploy --only firestore:rules,firestore:indexes`）。

### 3. Cloudflare Workers のデプロイ（コマンド1回）
ターミナルで `workers/tabito-api/` に移動し、5つのシークレットを登録してデプロイします：

```bash
cd workers/tabito-api
npx wrangler login
npx wrangler secret put FIREBASE_WEB_API_KEY
npx wrangler secret put FIREBASE_CLIENT_EMAIL
npx wrangler secret put FIREBASE_PRIVATE_KEY
npx wrangler secret put MEDIA_SIGNING_SECRET   # 例: openssl rand -hex 32 で生成
npx wrangler secret put OWNER_TEACHER_UID      # 先生ご自身のGoogleログイン後UID
npx wrangler deploy
```

※ `tabitojapanese.com` 取得後、`wrangler.toml` の `[[routes]]`（`api.tabitojapanese.com/*`）のコメントを外して再デプロイすると独自APIドメインが開通します。

---

## 🚀 Step 3：新規 Private リポジトリ ＆ Cloudflare Pages 接続 ➔ 先行テスト

1. GitHub で新しい **Private（非公開）リポジトリ**（例：`tabito-japanese-prod`）を作成し、現在のクリーン最新ファイルをプッシュ。
2. Cloudflare ダッシュボード `Workers & Pages` ➔ `Pages` ➔ `Gitに接続` ➔ 新規Privateリポを選択 ➔ デプロイ先ディレクトリ `/`（または `public`）を指定して公開。
3. カスタムドメインに **`tabitojapanese.com`** を追加（SSL証明書は1分で自動発行）。
4. **仲のいい生徒 2〜3名だけでベータテスト**：
   * Googleログイン ➔ 初回のみ旧生徒ID入力で1タップ自動引き継ぎ確認
   * 宿題提出・手書き写真日記・赤ペン添削（非公開R2保存＆削除時同時お掃除）確認
   * ワンタイム招待リンク（先生負担VIP枠 vs 生徒自腹）の動作確認

---

## 🔒 Step 4：全生徒切替 ➔ 旧 Public リポジトリ閉鎖（パクリ防止完了）

1. 先行テストOK後、既存生徒さん全員へ **`https://tabitojapanese.com`**（新URL＋Googleログイン＋1タップ引き継ぎ）を1回だけ案内。
2. 全生徒の移行完了後：
   * `firebase/firestore.rules` の `match /students/{studentId}` を `allow read, write: if false;` にロック。
   * 旧 Public リポジトリ（`japanese-learning`）を Private 化または削除してパクリ防止100%完了！
