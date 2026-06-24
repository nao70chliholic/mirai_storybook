// discord.js クライアントを使用せず、標準のREST APIを使用することで
// Next.jsのServer Action環境でのタイムアウトやWebSocket切断の問題を回避します。

export class DiscordService {
  /**
   * 指定したチャンネルの情報を取得します
   * @param channelId チャンネルID
   */
  public async fetchChannelInfo(channelId: string): Promise<{ id: string, name: string } | null> {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return null;

    try {
      const response = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bot ${token}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      if (!response.ok) return null;
      const data = await response.json();
      return { id: data.id, name: data.name };
    } catch (err) {
      console.error(`Error fetching channel info for ${channelId}:`, err);
      return null;
    }
  }

  /**
   * 指定したチャンネルのメッセージを取得します
   * @param channelId チャンネルID
   * @param limit 取得件数 (最大100)
   * @param before 指定したメッセージIDより前のメッセージを取得する場合に指定
   */
  public async fetchMessages(channelId: string, limit: number = 100, before?: string): Promise<any[]> {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token || token === "YOUR_DISCORD_BOT_TOKEN_HERE") {
      throw new Error("Discord Bot Token is not configured properly.");
    }
    
    console.log(`Fetching channel ${channelId} via REST API...`);
    
    let url = `https://discord.com/api/v10/channels/${channelId}/messages?limit=${limit}`;
    if (before) {
      url += `&before=${before}`;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bot ${token}`,
          'Content-Type': 'application/json',
        },
        // Next.jsのキャッシュを無効化
        cache: 'no-store',
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Discord API Error (${response.status}):`, errorText);
        // エラーでも全体を止めないために空配列を返す
        return [];
      }

      const messages = await response.json();
      console.log(`Fetched ${messages.length} messages from channel ${channelId}`);
      return messages;
      
    } catch (err: any) {
      console.error(`Error fetching channel ${channelId}:`, err.message);
      return [];
    }
  }

  // 後方互換性のためのダミーメソッド
  public async disconnect(): Promise<void> {
    // REST APIなので切断処理は不要
  }

  /**
   * 指定したチャンネルにメッセージを投稿します
   * @param channelId チャンネルID
   * @param content 投稿するテキスト内容
   */
  public async postMessage(channelId: string, content: string): Promise<boolean> {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) throw new Error("Discord Bot Token is not configured.");

    try {
      const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Discord Post API Error (${response.status}):`, errorText);
        throw new Error(`Discord API Error: ${response.status} ${errorText}`);
      }
      return true;
    } catch (err: any) {
      console.error(`Error posting to channel ${channelId}:`, err.message);
      throw err;
    }
  }
}

// シングルトンインスタンスとしてエクスポート
export const discordService = new DiscordService();
