# 公式 Google Cloud TTS（Cloudflare R2 事前MP3配信）最優先 音声標準仕様書

## 1. 概要
本アプリ（Japanese Learning App）におけるすべての日本語音声再生（フラッシュカード・単語・例文・教科書・JLPT問題・聴解・模試・敬語・辞書等）は、**「Cloudflare R2 上の公式 Google Cloud TTS（`ja-JP-Neural2`）事前生成MP3 最優先」** を絶対標準とします。

## 2. 目的
- **GitHubリポジトリの容量肥大化（1GB上限）の完全解消**: 大容量MP3をGitリポジトリ内（`audio/`・`public/audio/`）に置かず、通信料（Egress）永久0円の Cloudflare R2（`japanse-audio`）から直接配信する。
- **非公式TTSエンドポイントのレート制限（429/403）回避と再生の瞬時化**: 公式 Google Cloud TTS（Neural2）で1回だけMP3を生成して R2 に保管することで、何万回再生されてもAPI課金0円・0.05秒での即時再生を実現する。
- **機械的・不気味な内蔵ボイスの完全排除**: オフライン時の最終フォールバック（Web Speech API）でも macOS の不気味ボイス（Albert / Bad News / Eddy / Jester / Whisper 等）を完全除外し、英語表面カードの外国語読み上げも無効化する。

## 3. 3段階再生優先アーキテクチャ
1. **第1優先：Cloudflare R2 公式 Neural2 MP3（`https://pub-95dd142a51f242c2916c8214162da494.r2.dev`）**
   - 聴解・模試音声：`.../audio/listening/*.mp3` および `.../audio/mock_n{1..5}/*.mp3`
   - 単語・例文・テキスト音声：`window.R2_TTS_SET`（`database/r2_tts_manifest.js`）にハッシュ（64-bit FNV-1a + UTF-8 byte length）が存在する場合、`.../tts/<hash>.mp3` をチャンク分割なしでシームレス即再生。
2. **第2優先：オンライン Google TTS チャンク連続再生（未公開・動的テキスト用）**
   - 新規入力テキスト等で R2 に未登録のチャンクのみ、160〜170文字句読点分割で Google TTS を再生（`<meta name="referrer" content="no-referrer">` 必須）。
3. **第3優先：安全な Web Speech API フォールバック（オフライン時等のセーフティネット）**
   - `<rt>`・`<rp>` タグ除去済みの日本語テキストを、安全な日本語音声（Google / Kyoko / Siri / Nanami 等）のみで発話する。

## 4. 新規コンテンツ追加時の標準手順（スキル `tts-r2-publisher`）
新しい単語カード・例文・テキスト・ニュースを追加した際は、MP3をGitに入れず必ず以下のコマンドで R2 へ公開＆マニフェスト更新を行うこと：

```bash
python3 scripts/publish_tts_to_r2.py --scan-flashcards
# または任意のJSON配列・単発文:
python3 scripts/publish_tts_to_r2.py --text "新しい日本語の例文です。"
```
