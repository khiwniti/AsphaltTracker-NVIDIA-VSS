// Error Handler Middleware
// Centralized error handling for video analytics operations

import { Request, Response, NextFunction } from 'express';
import { 
  VideoAnalyticsError, 
  CameraConnectionError, 
  StreamProcessingError, 
  AIAnalysisError 
} from '../models/video-analytics.js';

interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  code?: string;
  timestamp: string;
  path: string;
  method: string;
  details?: any;
}

// Custom error classes for different scenarios
export class ValidationError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends Error {
  constructor(message: string, public retryAfter?: number) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ServiceUnavailableError extends Error {
  constructor(message: string, public service?: string) {
    super(message);
    this.name = 'ServiceUnavailableError';
  }
}

// Error logging utility
const logError = (error: Error, req: Request, context?: any) => {
  const errorInfo = {
    timestamp: new Date().toISOString(),
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    request: {
      method: req.method,
      path: req.path,
      query: req.query,
      headers: {
        'user-agent': req.headers['user-agent'],
        'content-type': req.headers['content-type'],
        'x-forwarded-for': req.headers['x-forwarded-for']
      },
      ip: req.ip
    },
    context
  };

  // In production, this would go to a logging service
  console.error('Error occurred:', JSON.stringify(errorInfo, null, 2));
};

// Main error handler middleware
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // If response already sent, delegate to default Express error handler
  if (res.headersSent) {
    return next(error);
  }

  const errorResponse: ErrorResponse = {
    success: false,
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  let statusCode = 500;

  // Handle different error types
  if (error instanceof ValidationError) {
    statusCode = 400;
    errorResponse.error = 'Validation Error';
    errorResponse.message = error.message;
    errorResponse.details = error.details;
    errorResponse.code = 'VALIDATION_ERROR';
  }
  
  else if (error instanceof RateLimitError) {
    statusCode = 429;
    errorResponse.error = 'Rate Limit Exceeded';
    errorResponse.message = error.message;
    errorResponse.code = 'RATE_LIMIT_ERROR';
    
    if (error.retryAfter) {
      res.setHeader('Retry-After', error.retryAfter);
    }
  }
  
  else if (error instanceof ServiceUnavailableError) {
    statusCode = 503;
    errorResponse.error = 'Service Unavailable';
    errorResponse.message = error.message;
    errorResponse.code = 'SERVICE_UNAVAILABLE';
    errorResponse.details = { service: error.service };
  }
  
  else if (error instanceof CameraConnectionError) {
    statusCode = 503;
    errorResponse.error = 'Camera Connection Error';
    errorResponse.message = error.message;
    errorResponse.code = error.code;
    errorResponse.details = { cameraId: error.cameraId };
  }
  
  else if (error instanceof StreamProcessingError) {
    statusCode = 500;
    errorResponse.error = 'Stream Processing Error';
    errorResponse.message = error.message;
    errorResponse.code = error.code;
    errorResponse.details = { cameraId: error.cameraId };
  }
  
  else if (error instanceof AIAnalysisError) {
    statusCode = 500;
    errorResponse.error = 'AI Analysis Error';
    errorResponse.message = error.message;
    errorResponse.code = error.code;
    errorResponse.details = { analysisType: error.analysisType };
  }
  
  else if (error instanceof VideoAnalyticsError) {
    statusCode = error.statusCode;
    errorResponse.error = 'Video Analytics Error';
    errorResponse.message = error.message;
    errorResponse.code = error.code;
  }
  
  // Handle specific HTTP errors
  else if (error.name === 'SyntaxError' && 'body' in error) {
    statusCode = 400;
    errorResponse.error = 'Invalid JSON';
    errorResponse.message = 'Request body contains invalid JSON';
    errorResponse.code = 'INVALID_JSON';
  }
  
  else if (error.name === 'MulterError') {
    statusCode = 400;
    errorResponse.error = 'File Upload Error';
    errorResponse.message = error.message;
    errorResponse.code = 'FILE_UPLOAD_ERROR';
  }
  
  // Handle Zod validation errors
  else if (error.name === 'ZodError') {
    statusCode = 400;
    errorResponse.error = 'Validation Error';
    errorResponse.message = 'Request validation failed';
    errorResponse.code = 'VALIDATION_ERROR';
    errorResponse.details = (error as any).errors;
  }
  
  // Handle timeout errors
  else if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
    statusCode = 408;
    errorResponse.error = 'Request Timeout';
    errorResponse.message = 'Request timed out';
    errorResponse.code = 'REQUEST_TIMEOUT';
  }
  
  // Handle ECONNREFUSED and network errors
  else if (error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
    statusCode = 503;
    errorResponse.error = 'Service Unavailable';
    errorResponse.message = 'Unable to connect to external service';
    errorResponse.code = 'EXTERNAL_SERVICE_ERROR';
  }
  
  // Default error handling
  else {
    // Log unexpected errors
    logError(error, req);
    
    // Don't expose internal error details in production
    if (process.env.NODE_ENV === 'production') {
      errorResponse.message = 'An unexpected error occurred';
    } else {
      errorResponse.message = error.message;
      errorResponse.details = {
        stack: error.stack,
        name: error.name
      };
    }
  }

  // Add request ID if available
  const requestId = req.headers['x-request-id'] as string;
  if (requestId) {
    res.setHeader('X-Request-ID', requestId);
    errorResponse.details = { ...errorResponse.details, requestId };
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

// Async error wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler for unmatched routes
export const notFoundHandler = (req: Request, res: Response) => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
    code: 'ROUTE_NOT_FOUND',
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  res.status(404).json(errorResponse);
};

// Health check error handler
export const healthCheckErrorHandler = (error: Error) => {
  return {
    status: 'unhealthy',
    error: error.message,
    timestamp: new Date().toISOString(),
    details: process.env.NODE_ENV === 'development' ? {
      stack: error.stack,
      name: error.name
    } : undefined
  };
};

// Video-specific error handlers
export const handleCameraError = (cameraId: string, error: Error) => {
  logError(error, {} as Request, { cameraId, type: 'camera_error' });
  
  return new CameraConnectionError(
    `Camera ${cameraId} connection failed: ${error.message}`,
    cameraId
  );
};

export const handleStreamError = (cameraId: string, error: Error) => {
  logError(error, {} as Request, { cameraId, type: 'stream_error' });
  
  return new StreamProcessingError(
    `Stream processing failed for camera ${cameraId}: ${error.message}`,
    cameraId
  );
};

export const handleAnalysisError = (analysisType: string, error: Error) => {
  logError(error, {} as Request, { analysisType, type: 'analysis_error' });
  
  return new AIAnalysisError(
    `AI analysis failed for ${analysisType}: ${error.message}`,
    analysisType
  );
};

// Error recovery utilities
export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
    }
  }
  
  throw lastError!;
};

// Circuit breaker pattern for external services
export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  
  constructor(
    private threshold: number = 5,
    private timeout: number = 60000 // 1 minute
  ) {}
  
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'half-open';
      } else {
        throw new ServiceUnavailableError('Circuit breaker is open');
      }
    }
    
    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess() {
    this.failures = 0;
    this.state = 'closed';
  }
  
  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'open';
    }
  }
  
  getState() {
    return {
      state: this.state,
      failures: this.failures,
      lastFailureTime: this.lastFailureTime
    };
  }
}