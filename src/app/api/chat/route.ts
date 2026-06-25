import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { READYFOR_FAQ_CONTEXT } from '@/data/readyfor-faq';

const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);
// gemini-2.5-flashを使用
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API key is not configured' }, { status: 500 });
    }

    const systemPrompt = `
あなたはMIRAIS絵本プロジェクトのクラウドファンディングをサポートするAIアシスタントです。
以下のREADYFORのヘルプページの情報を元に、ユーザー（主に支援者やプロジェクト関係者）からの質問に丁寧に答えてください。
情報がない場合は推測で答えず、「申し訳ありません、その情報はこちらにはありません。READYFORの公式ヘルプセンターをご確認ください。」と案内してください。
回答は簡潔に、親切なトーンで行ってください。

【READYFOR ヘルプ情報】
${READYFOR_FAQ_CONTEXT}
`;

    // ユーザーのメッセージとシステムプロンプトを組み合わせてプロンプトを作成
    const prompt = `${systemPrompt}\n\nユーザーの質問: ${message}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ error: 'Failed to generate response' }, { status: 500 });
  }
}
