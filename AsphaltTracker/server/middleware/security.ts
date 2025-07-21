// Security Middleware
// Enhanced security for video analytics endpoints

import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// Rate limiting configuration for different endpoint types
export const createRateLimit = (windowMs: number, max: number, message: string) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: 'Rate limit exceeded',
      message,
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Custom key generator for video endpoints
    keyGenerator: (req: Request) => {
      return req.ip + ':' + req.path;
    }
  });
};

// Different rate limits for different operations
export const videoAnalyticsRateLimit = createRateLimit(
  60 * 1000, // 1 minute
  10, // 10 requests per minute
  'Too many video analytics requests'
);

export const videoSearchRateLimit = createRateLimit(
  60 * 1000, // 1 minute
  20, // 20 searches per minute
  'Too many video search requests'
);

export const cameraManagementRateLimit = createRateLimit(
  60 * 1000, // 1 minute
  30, // 30 requests per minute
  'Too many camera management requests'
);

export const streamingRateLimit = createRateLimit(
  10 * 1000, // 10 seconds
  100, // 100 requests per 10 seconds
  'Too many streaming requests'
);

// Input validation and sanitization
export const validateInput = (req: Request, res: Response, next: NextFunction) => {
  // Sanitize common injection patterns
  const sanitizeString = (str: string): string => {
    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  };

  // Recursively sanitize object
  const sanitizeObject = (obj: any): any => {
    if (typeof obj === 'string') {
      return sanitizeString(obj);
    }
    if (typeof obj === 'object' && obj !== null) {
      const sanitized: any = Array.isArray(obj) ? [] : {};
      for (const key in obj) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
      return sanitized;
    }
    return obj;
  };

  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
};

// Video-specific security checks
export const videoSecurityCheck = (req: Request, res: Response, next: NextFunction) => {
  // Check for suspicious video URLs
  if (req.body.stream_url || req.body.video_url) {
    const url = req.body.stream_url || req.body.video_url;
    
    // Block potentially malicious URLs
    const suspiciousPatterns = [
      /javascript:/i,
      /data:/i,
      /file:/i,
      /ftp:/i,
      /<script/i,
      /\.\./,
      /localhost(?!:5000)/i, // Allow only our dev server
      /127\.0\.0\.1(?!:5000)/i
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(url)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or potentially malicious URL detected'
        });
      }
    }
  }

  // Validate camera IDs format
  if (req.body.camera_ids) {
    const cameraIds = req.body.camera_ids;
    if (!Array.isArray(cameraIds)) {
      return res.status(400).json({
        success: false,
        error: 'camera_ids must be an array'
      });
    }

    for (const id of cameraIds) {
      if (typeof id !== 'string' || id.length > 100) {
        return res.status(400).json({
          success: false,
          error: 'Invalid camera ID format'
        });
      }
    }
  }

  next();
};

// CORS configuration for video endpoints
export const videoCorsConfig = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5000',
      process.env.FRONTEND_URL
    ].filter(Boolean);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  maxAge: 86400 // 24 hours
};

// Request size limits for video data
export const videoUploadLimits = {
  // Limit for video analytics requests
  analytics: '10mb',
  // Limit for video search requests
  search: '1mb',
  // Limit for camera configuration
  config: '1mb',
  // Limit for video uploads
  upload: '100mb'
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // CSP for video content
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "connect-src 'self' ws: wss:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'"
  ].join('; '));

  next();
};

// Main security middleware
export const securityMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Apply security headers
  securityHeaders(req, res, () => {
    // Apply input validation
    validateInput(req, res, () => {
      // Apply video-specific security checks for video endpoints
      if (req.path.startsWith('/api/video')) {
        videoSecurityCheck(req, res, next);
      } else {
        next();
      }
    });
  });
};

// Authentication middleware (placeholder)
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  // In production, implement JWT or session-based authentication
  const authHeader = req.headers.authorization;
  
  if (!authHeader && process.env.NODE_ENV === 'production') {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }

  // For development, allow all requests
  next();
};

// Authorization middleware for video operations
export const authorizeVideoAccess = (req: Request, res: Response, next: NextFunction) => {
  // In production, check user permissions for video operations
  // For now, allow all authenticated requests
  next();
};