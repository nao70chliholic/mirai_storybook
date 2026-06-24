import { GoogleGenerativeAI, Schema } from '@google/generative-ai';

// LLMProviderインターフェース: 将来OpenAI等に差し替え可能なように設計
export interface LLMProvider {
  /**
   * テキストを生成します
   * @param prompt プロンプト
   * @param systemInstruction システムプロンプト（オプション）
   * @param responseSchema JSON Schema（オプション）
   */
  generateText(prompt: string, systemInstruction?: string, responseSchema?: Schema): Promise<string>;
}

export class GeminiProvider implements LLMProvider {
  private genAI: GoogleGenerativeAI;
  // 推奨モデル: コストパフォーマンスと速度に優れるFlashをデフォルトとする
  private modelName = 'gemini-1.5-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
      throw new Error("GEMINI_API_KEY is not configured properly.");
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  public async generateText(prompt: string, systemInstruction?: string, responseSchema?: Schema): Promise<string> {
    const modelOptions: any = {
      model: this.modelName,
    };
    
    if (systemInstruction) {
      modelOptions.systemInstruction = systemInstruction;
    }
    
    const model = this.genAI.getGenerativeModel(modelOptions);
    
    const generationConfig: any = {};
    if (responseSchema) {
      generationConfig.responseMimeType = "application/json";
      generationConfig.responseSchema = responseSchema;
    }

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    });

    return result.response.text();
  }
}

// シングルトンインスタンスとしてエクスポート
export const llmProvider: LLMProvider = new GeminiProvider();
