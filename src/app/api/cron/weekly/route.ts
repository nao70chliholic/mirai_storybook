import { NextResponse } from 'next/server';
import { fetchAndSaveMessages } from '@/app/actions/discord';
import { generateAllChannelSummaries, postSummariesToDiscord } from '@/app/actions/summary';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    console.log("Weekly Cron Job Started:", new Date().toISOString());

    // 1. 重複実行のチェック（過去12時間以内に実行されていないか確認）
    // 万が一7時に実行されず、8時や9時のバックアップスケジュールで実行された場合、
    // すでに成功していればスキップする。
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const recentSummary = await prisma.summary.findFirst({
      where: {
        created_at: {
          gte: twelveHoursAgo,
        },
      },
    });

    if (recentSummary) {
      console.log("Cron skipped: A summary was already generated within the last 12 hours.");
      return NextResponse.json({ success: true, message: "Already executed today. Skipped." });
    }

    // 2. Discordから最新メッセージを取得・保存
    console.log("Step 1: Fetching messages from Discord...");
    const syncResult = await fetchAndSaveMessages();
    if (!syncResult.success) {
      throw new Error(`Failed to fetch messages: ${syncResult.error}`);
    }

    // 3. 全チャンネルの要約を生成
    console.log("Step 2: Generating summaries...");
    const generateResult = await generateAllChannelSummaries();
    if (!generateResult.success) {
      throw new Error(`Failed to generate summaries: ${generateResult.error}`);
    }

    // 4. 今生成された要約データを取得（過去5分以内に作成されたもの）
    console.log("Step 3: Fetching newly generated summaries to post...");
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const newSummaries = await prisma.summary.findMany({
      where: {
        created_at: {
          gte: fiveMinutesAgo,
        },
      },
      orderBy: {
        created_at: 'asc', // 古い順に取得して投稿（チャンネルの並び順が安定する）
      },
    });

    if (newSummaries.length === 0) {
      console.log("No new summaries found to post.");
      return NextResponse.json({ success: true, message: "No summaries to post." });
    }

    // 5. Discordに自動投稿
    console.log(`Step 4: Posting ${newSummaries.length} summaries to Discord...`);
    const postResult = await postSummariesToDiscord(newSummaries);
    
    if (!postResult.success) {
      throw new Error(`Failed to post to Discord: ${postResult.error}`);
    }

    console.log("Weekly Cron Job Completed Successfully!");
    return NextResponse.json({ 
      success: true, 
      message: "Weekly cron job completed successfully.",
      stats: {
        fetched: syncResult.savedCount,
        summarized: generateResult.count,
        posted: postResult.count
      }
    });

  } catch (error: any) {
    console.error("Cron Job Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
