export interface LogEntry {
  timestamp: Date;
  level: 'INFO' | 'WARN' | 'ERROR';
  provider: string;
  operation: string;
  duration?: number;
  statusCode?: number;
  error?: string;
  errorType?: string;
  requestId?: string;
  textLength?: number;
}

export class TranslationLogger {
  private static generateRequestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  static start(requestId?: string): { requestId: string; startTime: number } {
    const id = requestId || this.generateRequestId();
    return { requestId: id, startTime: Date.now() };
  }

  static info(entry: Omit<LogEntry, 'timestamp' | 'level'>): void {
    this.log('INFO', entry);
  }

  static warn(entry: Omit<LogEntry, 'timestamp' | 'level'>): void {
    this.log('WARN', entry);
  }

  static error(entry: Omit<LogEntry, 'timestamp' | 'level'>): void {
    this.log('ERROR', entry);
  }

  private static log(level: LogEntry['level'], entry: Omit<LogEntry, 'timestamp' | 'level'>): void {
    const logEntry: LogEntry = {
      ...entry,
      timestamp: new Date(),
      level,
    };

    if (process.env.NODE_ENV === 'development') {
      const timestamp = logEntry.timestamp.toISOString();
      const baseMsg = `[${timestamp}] [${level}] [${entry.provider}] [${entry.operation}]`;
      
      if (entry.requestId) {
        console.log(`${baseMsg} requestId=${entry.requestId}`);
      } else {
        console.log(baseMsg);
      }

      if (entry.duration !== undefined) {
        console.log(`  └─ duration: ${entry.duration}ms`);
      }
      if (entry.statusCode !== undefined) {
        console.log(`  └─ statusCode: ${entry.statusCode}`);
      }
      if (entry.textLength !== undefined) {
        console.log(`  └─ textLength: ${entry.textLength}`);
      }
      if (entry.error) {
        console.log(`  └─ error: ${entry.error}`);
      }
      if (entry.errorType) {
        console.log(`  └─ errorType: ${entry.errorType}`);
      }
    }

    if (process.env.NODE_ENV === 'production') {
      // 生产环境可接入日志服务
      // console.log(JSON.stringify(logEntry));
    }
  }
}