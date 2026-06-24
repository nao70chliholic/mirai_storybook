'use server'

import { discordService } from '@/lib/discord'
import prisma from '@/lib/prisma'

export async function fetchAndSaveMessages() {
  try {
    const channelIdsStr = process.env.DISCORD_TARGET_CHANNEL_ID
    if (!channelIdsStr || channelIdsStr === "YOUR_DISCORD_TARGET_CHANNEL_ID_HERE") {
      return { success: false, error: "Discord Target Channel ID is not configured." }
    }

    // カンマ区切りで複数のチャンネルIDを処理できるようにする
    const channelIds = channelIdsStr.split(',').map(id => id.trim()).filter(id => id.length > 0)
    
    let savedCount = 0
    let updatedCount = 0
    let totalProcessed = 0

    console.log(`Starting to fetch messages for ${channelIds.length} channels...`);

    for (const channelId of channelIds) {
      console.log(`Processing channel: ${channelId}...`);
      
      // チャンネル名を取得（REST API経由）
      const channelInfo = await discordService.fetchChannelInfo(channelId)
      const channelName = channelInfo?.name || `Channel-${channelId}`
      
      // 最新のメッセージを100件取得する（MVPスコープ）
      const messages = await discordService.fetchMessages(channelId, 100)
      totalProcessed += messages.length
      
      // DBに保存
      for (const msg of messages) {
        // REST APIから取得した生データのマッピング
        const attachments = msg.attachments || [];
        const hasAttachment = attachments.length > 0;
        const attachmentNames = hasAttachment 
          ? JSON.stringify(attachments.map((a: any) => a.filename))
          : null;

        // スレッド情報 (REST APIでは直接取得できない場合があるため、一旦null)
        const threadId = null;
        const replyToId = msg.message_reference?.message_id || null;

        // リアクション数の集計
        const reactions = msg.reactions || [];
        const reactionCount = reactions.reduce((acc: number, curr: any) => acc + (curr.count || 0), 0);
        
        // 投稿者名（表示名があれば優先）
        const authorName = msg.author?.global_name || msg.author?.username || "unknown";

        const data = {
          discord_channel_id: channelId,
          channel_name: channelName,
          author_id: msg.author?.id || "unknown",
          author_name: authorName,
          content: msg.content || "",
          posted_at: new Date(msg.timestamp),
          thread_id: threadId,
          reply_to_message_id: replyToId,
          has_attachment: hasAttachment,
          attachment_names: attachmentNames,
          reaction_count: reactionCount,
          raw_json: JSON.stringify(msg),
        }

        const existing = await prisma.message.findUnique({
          where: { discord_message_id: msg.id }
        })

        if (existing) {
          await prisma.message.update({
            where: { discord_message_id: msg.id },
            data
          })
          updatedCount++
        } else {
          await prisma.message.create({
            data: {
              discord_message_id: msg.id,
              ...data
            }
          })
          savedCount++
        }
      }
      console.log(`Finished processing channel: ${channelId}`);
    }

    console.log(`Completed all channels. Total processed: ${totalProcessed}, Saved: ${savedCount}, Updated: ${updatedCount}`);

    // Botの接続を切断する
    await discordService.disconnect()

    return { 
      success: true, 
      savedCount, 
      updatedCount, 
      totalProcessed 
    }
  } catch (error: any) {
    console.error("Failed to fetch messages:", error)
    return { success: false, error: error.message }
  }
}
