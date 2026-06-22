export interface TranslationRequest {
  text: string;
  direction: 'ja2zh' | 'zh2ja';
}

export interface TranslationResponse {
  translation: string;
  reading: string | null;
}

export interface TranslationProvider {
  name: string;
  translate(request: TranslationRequest): Promise<TranslationResponse>;
  translateStream(request: TranslationRequest): AsyncGenerator<string>;
}

export enum TranslationErrorType {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  RATE_LIMITED = 'RATE_LIMITED',
  SERVER_ERROR = 'SERVER_ERROR',
  TIMEOUT = 'TIMEOUT',
  PARSE_ERROR = 'PARSE_ERROR',
  UNKNOWN = 'UNKNOWN',
}

export class TranslationError extends Error {
  constructor(
    public type: TranslationErrorType,
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'TranslationError';
  }
}