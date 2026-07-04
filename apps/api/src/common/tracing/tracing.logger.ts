import { Injectable, LoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { trace } from '@opentelemetry/api';

@Injectable()
export class TracingLogger implements LoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: { service: 'safetrack-api' },
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          maxsize: 5242880,
          maxFiles: 5,
        }),
        new winston.transports.File({
          filename: 'logs/combined.log',
          maxsize: 5242880,
          maxFiles: 10,
        }),
      ],
    });
  }

  private getTraceContext(): Record<string, string | undefined> {
    const span = trace.getActiveSpan();
    if (!span) {
      return {};
    }
    const spanContext = span.spanContext();
    return {
      trace_id: spanContext.traceId,
      span_id: spanContext.spanId,
      trace_flags: spanContext.traceFlags.toString(),
    };
  }

  log(message: string, context?: string) {
    this.logger.info(message, {
      context,
      ...this.getTraceContext(),
    });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, {
      trace,
      context,
      ...this.getTraceContext(),
    });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, {
      context,
      ...this.getTraceContext(),
    });
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, {
      context,
      ...this.getTraceContext(),
    });
  }

  verbose(message: string, context?: string) {
    this.logger.verbose(message, {
      context,
      ...this.getTraceContext(),
    });
  }
}
