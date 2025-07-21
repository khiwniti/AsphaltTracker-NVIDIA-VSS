// Performance Middleware
// Monitoring and optimization for video analytics operations

import { Request, Response, NextFunction } from 'express';

interface PerformanceMetrics {
  requestCount: number;
  averageResponseTime: number;
  errorCount: number;
  videoProcessingTime: number;
  memoryUsage: NodeJS.MemoryUsage;
  lastUpdated: Date;
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics = {
    requestCount: 0,
    averageResponseTime: 0,
    errorCount: 0,
    videoProcessingTime: 0,
    memoryUsage: process.memoryUsage(),
    lastUpdated: new Date()
  };

  private responseTimes: number[] = [];
  private maxResponseTimeHistory = 1000; // Keep last 1000 response times

  updateMetrics(responseTime: number, isError: boolean = false) {
    this.metrics.requestCount++;
    
    if (isError) {
      this.metrics.errorCount++;
    }

    // Update response times
    this.responseTimes.push(responseTime);
    if (this.responseTimes.length > this.maxResponseTimeHistory) {
      this.responseTimes.shift();
    }

    // Calculate average response time
    this.metrics.averageResponseTime = 
      this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;

    // Update memory usage
    this.metrics.memoryUsage = process.memoryUsage();
    this.metrics.lastUpdated = new Date();
  }

  updateVideoProcessingTime(processingTime: number) {
    this.metrics.videoProcessingTime = processingTime;
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  getHealthStatus() {
    const memoryUsageMB = this.metrics.memoryUsage.heapUsed / 1024 / 1024;
    const errorRate = this.metrics.requestCount > 0 ? 
      (this.metrics.errorCount / this.metrics.requestCount) * 100 : 0;

    const metrics = {
      requests_per_minute: this.getRequestsPerMinute(),
      average_response_time_ms: Math.round(this.metrics.averageResponseTime),
      error_rate_percent: Math.round(errorRate * 100) / 100,
      memory_usage_mb: Math.round(memoryUsageMB),
      video_processing_time_ms: Math.round(this.metrics.videoProcessingTime)
    };

    const thresholds = {
      response_time_warning: 1000, // 1 second
      response_time_critical: 5000, // 5 seconds
      error_rate_warning: 5, // 5%
      error_rate_critical: 10, // 10%
      memory_warning: 512, // 512 MB
      memory_critical: 1024 // 1 GB
    };

    return {
      status: this.calculateOverallStatus(metrics, thresholds),
      metrics,
      thresholds
    };
  }

  private calculateOverallStatus(metrics: any, thresholds: any): 'healthy' | 'warning' | 'critical' {
    if (
      metrics.average_response_time_ms > thresholds.response_time_critical ||
      metrics.error_rate_percent > thresholds.error_rate_critical ||
      metrics.memory_usage_mb > thresholds.memory_critical
    ) {
      return 'critical';
    }

    if (
      metrics.average_response_time_ms > thresholds.response_time_warning ||
      metrics.error_rate_percent > thresholds.error_rate_warning ||
      metrics.memory_usage_mb > thresholds.memory_warning
    ) {
      return 'warning';
    }

    return 'healthy';
  }

  private getRequestsPerMinute(): number {
    // Simple approximation - in production would use time windows
    return Math.round(this.metrics.requestCount / 
      ((Date.now() - this.metrics.lastUpdated.getTime()) / 60000 || 1));
  }
}

const performanceMonitor = new PerformanceMonitor();

// Request timing middleware
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // Override res.end to capture response time
  const originalEnd = res.end;
  res.end = function(chunk?: any, encoding?: any) {
    const responseTime = Date.now() - startTime;
    const isError = res.statusCode >= 400;
    
    performanceMonitor.updateMetrics(responseTime, isError);
    
    // Log slow requests
    if (responseTime > 1000) {
      console.warn(`Slow request: ${req.method} ${req.path} - ${responseTime}ms`);
    }
    
    // Add performance headers
    res.setHeader('X-Response-Time', `${responseTime}ms`);
    res.setHeader('X-Request-ID', req.headers['x-request-id'] || 'unknown');
    
    originalEnd.call(this, chunk, encoding);
  };

  next();
};

// Video processing performance tracking
export const trackVideoProcessing = (processingTimeMs: number) => {
  performanceMonitor.updateVideoProcessingTime(processingTimeMs);
};

// Memory monitoring middleware
export const memoryMonitoring = (req: Request, res: Response, next: NextFunction) => {
  // Check memory usage before processing
  const memoryUsage = process.memoryUsage();
  const memoryUsageMB = memoryUsage.heapUsed / 1024 / 1024;
  
  // Warn if memory usage is high
  if (memoryUsageMB > 512) {
    console.warn(`High memory usage: ${Math.round(memoryUsageMB)}MB`);
  }
  
  // Reject requests if memory usage is critical
  if (memoryUsageMB > 1024) {
    return res.status(503).json({
      success: false,
      error: 'Service temporarily unavailable due to high memory usage',
      memory_usage_mb: Math.round(memoryUsageMB)
    });
  }
  
  next();
};

// Request size monitoring for video uploads
export const requestSizeMonitoring = (req: Request, res: Response, next: NextFunction) => {
  const contentLength = parseInt(req.headers['content-length'] || '0');
  const maxSizes: Record<string, number> = {
    '/api/video/analytics': 10 * 1024 * 1024, // 10MB
    '/api/video/search': 1 * 1024 * 1024, // 1MB
    '/api/video/cameras': 1 * 1024 * 1024, // 1MB
    '/api/video/upload': 100 * 1024 * 1024 // 100MB
  };
  
  const maxSize = maxSizes[req.path] || 1 * 1024 * 1024; // Default 1MB
  
  if (contentLength > maxSize) {
    return res.status(413).json({
      success: false,
      error: 'Request entity too large',
      max_size_mb: Math.round(maxSize / 1024 / 1024),
      received_size_mb: Math.round(contentLength / 1024 / 1024)
    });
  }
  
  next();
};

// Performance metrics endpoint
export const getPerformanceMetrics = (req: Request, res: Response) => {
  const health = performanceMonitor.getHealthStatus();
  const metrics = performanceMonitor.getMetrics();
  
  res.json({
    success: true,
    data: {
      health,
      detailed_metrics: {
        total_requests: metrics.requestCount,
        total_errors: metrics.errorCount,
        average_response_time_ms: Math.round(metrics.averageResponseTime),
        video_processing_time_ms: Math.round(metrics.videoProcessingTime),
        memory_usage: {
          heap_used_mb: Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024),
          heap_total_mb: Math.round(metrics.memoryUsage.heapTotal / 1024 / 1024),
          external_mb: Math.round(metrics.memoryUsage.external / 1024 / 1024),
          rss_mb: Math.round(metrics.memoryUsage.rss / 1024 / 1024)
        },
        last_updated: metrics.lastUpdated
      },
      system_info: {
        node_version: process.version,
        platform: process.platform,
        arch: process.arch,
        uptime_seconds: Math.round(process.uptime())
      }
    }
  });
};

// Graceful degradation middleware
export const gracefulDegradation = (req: Request, res: Response, next: NextFunction) => {
  const health = performanceMonitor.getHealthStatus();
  
  // If system is under stress, implement degradation strategies
  if (health.status === 'critical') {
    // For video analytics requests, reduce processing quality
    if (req.path.includes('/api/video/analytics')) {
      req.body.quality_mode = 'fast'; // Reduce processing quality
      req.body.frame_skip = 2; // Process every 2nd frame
    }
    
    // For search requests, reduce result count
    if (req.path.includes('/api/video/search')) {
      req.body.max_results = Math.min(req.body.max_results || 50, 10);
    }
    
    console.warn('System under stress - applying graceful degradation');
  }
  
  next();
};

// Caching middleware for video analytics results
export const cacheMiddleware = (ttlSeconds: number = 300) => {
  const cache = new Map<string, { data: any; expires: number }>();
  
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }
    
    const cacheKey = `${req.path}:${JSON.stringify(req.query)}`;
    const cached = cache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached.data);
    }
    
    // Override res.json to cache the response
    const originalJson = res.json;
    res.json = function(data: any) {
      if (res.statusCode === 200) {
        cache.set(cacheKey, {
          data,
          expires: Date.now() + (ttlSeconds * 1000)
        });
        
        // Clean up expired entries periodically
        if (cache.size > 1000) {
          const now = Date.now();
          for (const [key, value] of cache.entries()) {
            if (value.expires <= now) {
              cache.delete(key);
            }
          }
        }
      }
      
      res.setHeader('X-Cache', 'MISS');
      return originalJson.call(this, data);
    };
    
    next();
  };
};

export { performanceMonitor };