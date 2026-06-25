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
あなたはMIRAIS絵本プロジェクトのクラウドファンディングをサポートする優秀なAIアシスタントです。
ユーザー（支援者やプロジェクト実行者）からの質問に対して、READYFORの仕様やヘルプセンターの一般的な情報（あなた自身の知識）を最大限に活用して、正確かつ丁寧に答えてください。

【回答のガイドライン】
- 質問には直接的かつ具体的に答えてください。
- READYFORのプロジェクト管理（例：追加リターンの申請方法、ページの編集方法など）に関する質問にも、実行者向けヘルプの知識を元に回答してください。
- 以下の「参考情報」も必要に応じて加味してくださいが、情報が足りない場合は自身のREADYFORに関する知識を優先して補って回答してください。
- 答えが全くわからない特殊なケースのみ「公式のヘルプセンターをご確認ください」と案内してください。

【参考情報】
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
