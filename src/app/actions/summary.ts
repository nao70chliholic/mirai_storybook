'use server'

import prisma from '@/lib/prisma'
import { generateChannelSummary } from '@/lib/gemini'
import { discordService } from '@/lib/discord'
import { subDays } from 'date-fns'

export async function generateAllChannelSummaries() {
  try {
    // 1. 直近7日間のメッセージを取得
    const sevenDaysAgo = subDays(new Date(), 7)
    
    const recentMessages = await prisma.message.findMany({
      where: {
        posted_at: {
          gte: sevenDaysAgo,
        }
      },
      orderBy: {
        posted_at: 'asc'
      }
    })

    if (recentMessages.length === 0) {
      return { success: false, error: "要約対象のメッセージ（過去7日間）がありません。" }
    }

    // 2. チャンネルごとにグループ化
    const messagesByChannel: Record<string, typeof recentMessages> = {}
    for (const msg of recentMessages) {
      if (!messagesByChannel[msg.discord_channel_id]) {
        messagesByChannel[msg.discord_channel_id] = []
      }
      messagesByChannel[msg.discord_channel_id].push(msg)
    }

    let generatedCount = 0

    // 3. チャンネルごとにGeminiで要約を生成し、DBに保存
    for (const [channelId, messages] of Object.entries(messagesByChannel)) {
      const channelName = messages[0].channel_name || `Channel-${channelId}`
      
      // メッセージを時系列でテキスト化
      const messagesText = messages.map(m => {
        const time = new Date(m.posted_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
        return `[${time}] ${m.author_name}: ${m.content}`
      }).join('\n')

      // トークン節約のため長すぎる場合は削るなどの工夫が必要ですが、MVPなのでそのまま渡します
      console.log(`Generating summary for ${channelName} (${messages.length} messages)...`)
      
      try {
        const result = await generateChannelSummary(channelName, messagesText)

        // 4. Summaryテーブルに保存
        await prisma.summary.create({
          data: {
            period_start: sevenDaysAgo,
            period_end: new Date(),
            channel_id: channelId,
            summary_type: "weekly",
            title: `【${channelName}】${result.title}`,
            body: result.body,
            decisions: JSON.stringify(result.decisions),
            open_questions: JSON.stringify(result.open_questions),
            todos: JSON.stringify(result.todos),
            risks: JSON.stringify(result.risks),
          }
        })
        generatedCount++
      } catch (err: any) {
        console.error(`Failed to generate summary for channel ${channelName}:`, err)
        // エラーが出ても他のチャンネルの処理は続行する
      }
    }

    return { success: true, count: generatedCount }
  } catch (error: any) {
    console.error("Failed to generate summaries:", error)
    return { success: false, error: error.message }
  }
}

export async function getLatestSummaries() {
  try {
    const summaries = await prisma.summary.findMany({
      orderBy: {
        created_at: 'desc'
      },
      take: 20 // 最新20件
    })
    return summaries
  } catch (error) {
    console.error("Failed to fetch summaries:", error)
    return []
  }
}

export async function postSummariesToDiscord(batchItems: any[]) {
  try {
    // .envから読み込めない場合（サーバー再起動がうまくいっていない場合）のために直接IDもフォールバックとして指定
    const reportChannelId = process.env.DISCORD_REPORT_CHANNEL_ID || "1517284279632003243";
    
    if (!reportChannelId) {
      return { success: false, error: ".env に DISCORD_REPORT_CHANNEL_ID が設定されていません。" };
    }

    let successCount = 0;
    
    // 1回の投稿につき2000文字の制限があるため、各要約（チャンネル）ごとに順番に投稿する
    for (const summary of batchItems) {
      let textToCopy = `## ${summary.title}\n\n`;
      textToCopy += `${summary.body}\n\n`;
      
      const decisions = JSON.parse(summary.decisions || '[]');
      if (decisions.length > 0) {
        textToCopy += `**【決定事項】**\n`;
        decisions.forEach((d: string) => textToCopy += `- ${d}\n`);
        textToCopy += `\n`;
      }
      
      const todos = JSON.parse(summary.todos || '[]');
      if (todos.length > 0) {
        textToCopy += `**【ToDo】**\n`;
        todos.forEach((t: string) => textToCopy += `- ${t}\n`);
        textToCopy += `\n`;
      }

      const openQs = JSON.parse(summary.open_questions || '[]');
      if (openQs.length > 0) {
        textToCopy += `**【未決・確認事項】**\n`;
        openQs.forEach((q: string) => textToCopy += `- ${q}\n`);
        textToCopy += `\n`;
      }

      const risks = JSON.parse(summary.risks || '[]');
      if (risks.length > 0) {
        textToCopy += `**【懸念・リスク】**\n`;
        risks.forEach((r: string) => textToCopy += `- ${r}\n`);
        textToCopy += `\n`;
      }
      textToCopy += `---\n`;

      // Discordの文字数制限(2000文字)対策：1900文字ごとに分割して送信
      const MAX_LENGTH = 1900;
      let currentIndex = 0;
      
      while (currentIndex < textToCopy.length) {
        let chunk = textToCopy.substring(currentIndex, currentIndex + MAX_LENGTH);
        
        // 途中で切れる場合、キリの良い改行で分割を試みる
        if (currentIndex + MAX_LENGTH < textToCopy.length) {
          const lastNewline = chunk.lastIndexOf('\n');
          if (lastNewline > MAX_LENGTH * 0.8) {
            chunk = chunk.substring(0, lastNewline);
            currentIndex += lastNewline + 1;
          } else {
            currentIndex += MAX_LENGTH;
          }
        } else {
          currentIndex += MAX_LENGTH;
        }

        const result = await discordService.postMessage(reportChannelId, chunk);
        if (result && currentIndex >= textToCopy.length) {
          // 最後のチャンクが成功した場合のみカウント
          successCount++;
        }
        
        // DiscordのAPI制限を避けるために少し待つ
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    return { success: true, count: successCount, total: batchItems.length };
  } catch (error: any) {
    console.error("Failed to post summaries to Discord:", error);
    return { success: false, error: error.message };
  }
}
