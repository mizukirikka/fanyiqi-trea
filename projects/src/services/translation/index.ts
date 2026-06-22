import {
  TranslationRequest,
  TranslationResponse,
  TranslationProvider,
  TranslationError,
} from './providers/base';
import { ArkProvider } from './providers/ark';
import { TranslationLogger } from '@/utils/logger';

export class TranslationService {
  private provider: TranslationProvider;

  constructor() {
    const providerName = process.env.TRANSLATION_PROVIDER || 'ark';
    
    switch (providerName) {
      case 'ark':
      default:
        this.provider = new ArkProvider();
    }
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    const { requestId, startTime } = TranslationLogger.start();
    
    try {
      TranslationLogger.info({
        requestId,
        provider: this.provider.name,
        operation: 'translate_start',
        textLength: request.text.length,
      });

      const result = await this.provider.translate(request);
      const duration = Date.now() - startTime;

      TranslationLogger.info({
        requestId,
        provider: this.provider.name,
        operation: 'translate_end',
        duration,
        statusCode: 200,
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      if (error instanceof TranslationError) {
        TranslationLogger.error({
          requestId,
          provider: this.provider.name,
          operation: 'translate_error',
          duration,
          statusCode: error.statusCode,
          error: error.message,
          errorType: error.type,
        });
      } else {
        TranslationLogger.error({
          requestId,
          provider: this.provider.name,
          operation: 'translate_error',
          duration,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      throw error;
    }
  }

  async *translateStream(request: TranslationRequest): AsyncGenerator<string> {
    const { requestId, startTime } = TranslationLogger.start();

    try {
      TranslationLogger.info({
        requestId,
        provider: this.provider.name,
        operation: 'translate_stream_start',
        textLength: request.text.length,
      });

      const stream = this.provider.translateStream(request);
      let fullContent = '';

      for await (const chunk of stream) {
        fullContent += chunk;
        yield chunk;
      }

      const duration = Date.now() - startTime;
      TranslationLogger.info({
        requestId,
        provider: this.provider.name,
        operation: 'translate_stream_end',
        duration,
        statusCode: 200,
      });

    } catch (error) {
      const duration = Date.now() - startTime;
      
      if (error instanceof TranslationError) {
        TranslationLogger.error({
          requestId,
          provider: this.provider.name,
          operation: 'translate_stream_error',
          duration,
          statusCode: error.statusCode,
          error: error.message,
          errorType: error.type,
        });
      } else {
        TranslationLogger.error({
          requestId,
          provider: this.provider.name,
          operation: 'translate_stream_error',
          duration,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      throw error;
    }
  }
}