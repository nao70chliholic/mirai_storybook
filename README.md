# MIRAISえほん プロジェクト管理ツール

Discordの「MIRAISえほん」プロジェクト用チャンネルから情報を取得し、要約・タスク化・工程管理を行うためのNext.jsベースの社内用ツールです。

## セットアップ手順

非エンジニアの方でも以下の手順に沿ってセットアップが可能です。

### 1. Discord Botの作成とトークン取得
1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセスし、右上の「New Application」をクリックしてアプリを作成します。
2. 左メニューの「Bot」を選択し、「Add Bot」をクリックしてBotを作成します。
3. **Token** の「Reset Token」をクリックして表示される **Botトークン** をコピーします。（※誰にも教えないでください）
4. 同じ画面の下にある **Privileged Gateway Intents** の以下の3つをONにして「Save Changes」を押します。
   - PRESENCE INTENT
   - SERVER MEMBERS INTENT
   - MESSAGE CONTENT INTENT

### 2. Botをサーバーに招待する
1. 左メニューの「OAuth2」>「URL Generator」を選択します。
2. **SCOPES** で `bot` と `applications.commands` にチェックを入れます。
3. **BOT PERMISSIONS** で以下にチェックを入れます。
   - View Channels
   - Read Message History
   - Send Messages
4. 下に表示された **Generated URL** をコピーし、ブラウザで開いてMIRAISサーバーにBotを招待します。

### 3. 各種IDの取得
- **サーバーID**: Discordの「ユーザー設定」>「詳細設定」で「開発者モード」をONにします。サーバーのアイコンを右クリックし、「サーバーIDをコピー」します。
- **チャンネルID**: 情報収集したいチャンネルを右クリックし、「チャンネルIDをコピー」します。

### 4. 環境変数の設定
プロジェクト直下にある `.env` ファイルを開き、取得した情報を貼り付けます。
（※ファイルがない場合は `.env.example` をコピーして `.env` を作成してください）

```env
# Discord Bot
DISCORD_BOT_TOKEN="手順1で取得したBotトークン"
DISCORD_CLIENT_ID="Discord Developer PortalのGeneral InformationにあるApplication ID"
DISCORD_SERVER_ID="手順3で取得したサーバーID"
DISCORD_TARGET_CHANNEL_ID="手順3で取得したチャンネルID"

# LLM API
GEMINI_API_KEY="Gemini APIキー"
```

### 5. アプリの起動
ターミナルを開き、以下のコマンドを実行します。

```bash
npm run dev
```

ブラウザで `http://localhost:3000` にアクセスすると、ダッシュボードが表示されます。「Discordから最新を取得」ボタンを押して同期をテストしてください。
