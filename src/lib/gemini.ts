import { GoogleGenerativeAI } from '@google/generative-ai';

// APIキーの初期化
const apiKey = process.env.GEMINI_API_KEY || "YOUR_GEMINI_API_KEY_HERE";

// サーバーサイドでのみ初期化されるようにする
const genAI = new GoogleGenerativeAI(apiKey);

// 高度な文脈理解のためにgemini-2.5-proを使用
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export interface SummaryResult {
  title: string;
  body: string;
  decisions: string[];
  open_questions: string[];
  todos: string[];
  risks: string[];
}

export async function generateChannelSummary(channelName: string, messagesText: string): Promise<SummaryResult> {
  const prompt = `
以下のDiscordチャンネル「${channelName}」の直近の会話履歴を深く読み込み、以下のJSONフォーマットで正確な要約を作成してください。

【出力JSONフォーマット】
{
  "title": "チャンネルの主な話題（短いタイトル）",
  "body": "会話全体の要約（数段落程度で分かりやすく）",
  "decisions": ["決定事項1", "決定事項2"],
  "open_questions": ["未決事項・確認中事項1", "未決事項2"],
  "todos": ["【担当者名】タスク内容", "【担当者名】タスク内容"],
  "risks": ["懸念点・リスク1"]
}

【最重要ルール（必ず守ること）】
1. **主語と行動の正確な把握**: 「誰が」「誰に」「何を」依頼したのかを正確に読み取ってください。「自分がやる（行動）」なのか、「他人に依頼した（指示）」なのかのニュアンスを絶対に間違えないでください。
2. **ToDoの明確化**: todosには必ず「誰のタスクか（担当者）」がひと目で分かるように記載してください。依頼中の場合は「〇〇さんが××さんに△△を依頼中」のように正確に書いてください。
3. 該当するものがない配列項目は空配列 [] にしてください。
4. 出力はJSONのみとし、バッククォート( \`\`\` )などのマークダウン修飾は一切含めないでください。

【会話履歴】
${messagesText}
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // JSONのパース（万が一Markdownのバッククォートが付いている場合を取り除く安全策）
    const cleanText = text.replace(/^```json/i, '').replace(/^```/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleanText) as SummaryResult;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Geminiによる要約の生成に失敗しました。");
  }
}
