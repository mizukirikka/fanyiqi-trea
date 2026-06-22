import {
  TranslationRequest,
  TranslationResponse,
  TranslationProvider,
  TranslationError,
  TranslationErrorType,
} from './base';

const SYSTEM_PROMPT_JA2ZH = `你是一个专业的日语翻译助手。

【任务】
将日文翻译成自然流畅的中文，并为日文提供假名注音（振り仮名），用括号标注在汉字后面，例如：日本語（にほんご）

【绝对规则 - 必须遵守】
1. 只输出纯JSON，不要任何解释、说明、前缀、后缀
2. 不要输出markdown代码块标记
3. 不要包含任何思考过程、分析、推理步骤
4. 输出必须是可以被JSON.parse直接解析的有效JSON

【输出格式】
{"translation":"中文翻译内容","reading":"假名注音版本"}

【示例】
输入：こんにちは
{"translation":"你好","reading":"こんにちは"}

输入：日本語を勉強しています
{"translation":"正在学习日语","reading":"日本語（にほんご）を勉強（べんきょう）しています"}`;

const SYSTEM_PROMPT_ZH2JA = `你是一个专业的中文到日语翻译助手。

【任务】
将中文翻译成自然流畅的日语，并为日语提供假名注音（振り仮名），用括号标注在汉字后面，例如：日本語（にほんご）

【绝对规则 - 必须遵守】
1. 只输出纯JSON，不要任何解释、说明、前缀、后缀
2. 不要输出markdown代码块标记
3. 不要包含任何思考过程、分析、推理步骤
4. 输出必须是可以被JSON.parse直接解析的有效JSON

【输出格式】
{"translation":"日语翻译内容","reading":"假名注音版本"}

【示例】
输入：你好
{"translation":"こんにちは","reading":"こんにちは"}

输入：正在学习日语
{"translation":"日本語を勉強しています","reading":"日本語（にほんご）を勉強（べんきょう）しています"}`;

interface ArkResponse {
  id: string;
  status: string;
  output: Array<{
    type: string;
    role?: string;
    content?: Array<{
      type: string;
      text?: string;
    }>;
    summary?: Array<{
      type: string;
      text?: string;
    }>;
  }>;
}

export class ArkProvider implements TranslationProvider {
  name = 'ark';

  private apiKey: string;
  private endpoint: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.ARK_API_KEY || '';
    this.endpoint = process.env.ARK_ENDPOINT || 'https://ark.cn-beijing.volces.com/api/v3';
    this.model = process.env.ARK_MODEL || 'doubao-seed-2-0-pro-260215';

    if (!this.apiKey) {
      throw new Error('ARK_API_KEY is not set in environment variables');
    }
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    const systemPrompt = request.direction === 'zh2ja' 
      ? SYSTEM_PROMPT_ZH2JA 
      : SYSTEM_PROMPT_JA2ZH;

    const messages = [
      {
        role: 'user',
        content: [
          {
            type: 'input_text' as const,
            text: `${systemPrompt}\n\n输入：${request.text.trim()}`,
          },
        ],
      },
    ];

    try {
      const response = await fetch(`${this.endpoint}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          input: messages,
        }),
      });

      return this.handleResponse(response);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async *translateStream(request: TranslationRequest): AsyncGenerator<string> {
    const systemPrompt = request.direction === 'zh2ja' 
      ? SYSTEM_PROMPT_ZH2JA 
      : SYSTEM_PROMPT_JA2ZH;

    const messages = [
      {
        role: 'user',
        content: [
          {
            type: 'input_text' as const,
            text: `${systemPrompt}\n\n输入：${request.text.trim()}`,
          },
        ],
      },
    ];

    try {
      const response = await fetch(`${this.endpoint}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          input: messages,
        }),
      });

      if (!response.ok) {
        throw this.handleResponseError(response);
      }

      const data = await response.json() as ArkResponse;
      const textContent = this.extractTextFromResponse(data);
      
      // 只提取 translation 字段的值作为流式输出
      const parsed = this.parseJsonResponse(textContent);
      const translationText = parsed.translation || textContent;
      
      for (let i = 0; i < translationText.length; i++) {
        yield translationText[i];
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  private async handleResponse(response: Response): Promise<TranslationResponse> {
    if (!response.ok) {
      throw this.handleResponseError(response);
    }

    const data: ArkResponse = await response.json();
    const textContent = this.extractTextFromResponse(data);
    return this.parseJsonResponse(textContent);
  }

  private extractTextFromResponse(response: ArkResponse): string {
    for (const output of response.output) {
      if (output.type === 'message' && output.content) {
        for (const content of output.content) {
          if (content.type === 'output_text' && content.text) {
            return content.text;
          }
        }
      }
    }
    return '';
  }

  private parseJsonResponse(text: string): TranslationResponse {
    if (!text) {
      return { translation: '', reading: null };
    }

    // 清理文本，移除 markdown 代码块标记
    let cleaned = text.trim();
    cleaned = cleaned.replace(/^```json\s*/i, '');
    cleaned = cleaned.replace(/^```\s*/i, '');
    cleaned = cleaned.replace(/\s*```$/, '');
    cleaned = cleaned.trim();

    // 尝试从文本中提取 JSON 对象
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }

    try {
      const parsed = JSON.parse(cleaned);
      return {
        translation: parsed.translation || cleaned,
        reading: parsed.reading || null,
      };
    } catch {
      // 如果解析失败，返回清理后的文本作为 translation
      return {
        translation: cleaned,
        reading: null,
      };
    }
  }

  private handleResponseError(response: Response): TranslationError {
    const statusCode = response.status;
    let type = TranslationErrorType.UNKNOWN;
    let message = `HTTP ${statusCode}`;

    switch (statusCode) {
      case 401:
        type = TranslationErrorType.UNAUTHORIZED;
        message = 'API 密钥无效，请检查配置';
        break;
      case 403:
        type = TranslationErrorType.FORBIDDEN;
        message = '无权限访问该资源';
        break;
      case 429:
        type = TranslationErrorType.RATE_LIMITED;
        message = '请求过于频繁，请稍后重试';
        break;
      case 408:
        type = TranslationErrorType.TIMEOUT;
        message = '请求超时';
        break;
      default:
        if (statusCode >= 500) {
          type = TranslationErrorType.SERVER_ERROR;
          message = '服务端错误，请稍后重试';
        }
    }

    return new TranslationError(type, message, statusCode);
  }

  private handleError(error: unknown): TranslationError {
    if (error instanceof TranslationError) {
      return error;
    }

    if (error instanceof Error) {
      if (error.message.includes('timeout') || error.message.includes('abort')) {
        return new TranslationError(TranslationErrorType.TIMEOUT, error.message);
      }
      if (error.message.includes('Failed to fetch')) {
        return new TranslationError(TranslationErrorType.SERVER_ERROR, '网络请求失败');
      }
      return new TranslationError(TranslationErrorType.UNKNOWN, error.message);
    }

    return new TranslationError(TranslationErrorType.UNKNOWN, 'Unknown error');
  }
}