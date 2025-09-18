import winston from 'winston';
import path from 'path';

// Define log levels
const logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each log level
const logColors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

// Tell winston that we want to link the colors
winston.addColors(logColors);

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`,
  ),
);

// Define which transports the logger must use
const transports = [
  // Console transport
  new winston.transports.Console({
    format: logFormat,
  }),
  // File transport for errors
  new winston.transports.File({
    filename: path.join('logs', 'error.log'),
    level: 'error',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
  }),
  // File transport for all logs
  new winston.transports.File({
    filename: path.join('logs', 'combined.log'),
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
  }),
];

// Create the logger
const Logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'development' ? 'debug' : 'info'),
  levels: logLevels,
  transports,
  // Don't exit on handled exceptions
  exitOnError: false,
});

// Stream object for HTTP logging (if needed for future use)
export const httpStream = {
  write: (message: string) => {
    Logger.http(message.substring(0, message.lastIndexOf('\n')));
  },
};

// Enhanced logger with context
class EnhancedLogger {
  private context?: string;

  constructor(context?: string) {
    this.context = context;
  }

  private formatMessage(message: string, meta?: any): string {
    const contextStr = this.context ? `[${this.context}] ` : '';
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `${contextStr}${message}${metaStr}`;
  }

  error(message: string, meta?: any) {
    Logger.error(this.formatMessage(message, meta));
  }

  warn(message: string, meta?: any) {
    Logger.warn(this.formatMessage(message, meta));
  }

  info(message: string, meta?: any) {
    Logger.info(this.formatMessage(message, meta));
  }

  http(message: string, meta?: any) {
    Logger.http(this.formatMessage(message, meta));
  }

  debug(message: string, meta?: any) {
    Logger.debug(this.formatMessage(message, meta));
  }

  // Request logging helper
  logRequest(req: any, message?: string) {
    const logData = {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      requestId: req.get('X-Request-ID'),
      userId: req.user?.uid,
    };
    this.info(message || 'Request received', logData);
  }

  // Error logging helper
  logError(error: Error, context?: any) {
    const errorData = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...context,
    };
    this.error('Error occurred', errorData);
  }

  // Performance logging helper
  logPerformance(operation: string, duration: number, meta?: any) {
    this.info(`Performance: ${operation} completed in ${duration}ms`, meta);
  }

  // API response logging helper
  logResponse(req: any, res: any, duration: number) {
    const logData = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      requestId: req.get('X-Request-ID'),
      userId: req.user?.uid,
    };
    
    if (res.statusCode >= 400) {
      this.warn('Request failed', logData);
    } else {
      this.info('Request completed', logData);
    }
  }
}

// Create logger instances for different modules
export const createLogger = (context?: string) => new EnhancedLogger(context);

// Default logger instance
export const logger = new EnhancedLogger();

// Export the base winston logger for advanced use cases
export { Logger as winstonLogger };

// Middleware to log requests and responses
export const requestLogger = (context?: string) => {
  const moduleLogger = createLogger(context);
  
  return (req: any, res: any, next: any) => {
    const start = Date.now();
    
    // Log incoming request
    moduleLogger.logRequest(req);
    
    // Capture the end of the response
    const originalEnd = res.end;
    res.end = function(chunk: any, encoding: any) {
      const duration = Date.now() - start;
      moduleLogger.logResponse(req, res, duration);
      originalEnd.call(res, chunk, encoding);
    };
    
    next();
  };
};

// Graceful shutdown logging
export const gracefulShutdown = (signal: string) => {
  logger.info(`Received ${signal}, shutting down gracefully`);
  
  // Close winston logger
  Logger.end(() => {
    logger.info('Logger closed');
    process.exit(0);
  });
};

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  logger.error('Unhandled Rejection', { reason, promise });
});

// Handle graceful shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
