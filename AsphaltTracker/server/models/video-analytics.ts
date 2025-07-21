// Video Analytics Data Models
// Extends existing data models with video-specific types

import { z } from 'zod';

// Enums for video analytics
export enum CameraType {
  CONSTRUCTION_SITE = 'construction_site',
  VEHICLE_MOUNTED = 'vehicle_mounted',
  ENTRY_EXIT = 'entry_exit',
  SAFETY_ZONE = 'safety_zone',
  EQUIPMENT_MONITORING = 'equipment_monitoring'
}

export enum StreamProtocol {
  RTSP = 'rtsp',
  WEBRTC = 'webrtc',
  HTTP_MJPEG = 'http_mjpeg'
}

export enum SafetyViolationType {
  NO_HARD_HAT = 'no_hard_hat',
  NO_SAFETY_VEST = 'no_safety_vest',
  UNSAFE_BEHAVIOR = 'unsafe_behavior',
  RESTRICTED_AREA = 'restricted_area',
  EQUIPMENT_MISUSE = 'equipment_misuse',
  PROXIMITY_ALERT = 'proximity_alert',
  PPE_VIOLATION = 'ppe_violation'
}

export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Zod schemas for validation
export const CameraConfigSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, 'Camera name is required'),
  camera_type: z.nativeEnum(CameraType),
  stream_url: z.string().url('Invalid stream URL'),
  protocol: z.nativeEnum(StreamProtocol),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z.string().optional()
  }),
  resolution: z.string().default('1920x1080'),
  fps: z.number().int().min(1).max(30).default(25),
  enabled: z.boolean().default(true),
  truck_id: z.number().optional(),
  created_at: z.date().optional(),
  updated_at: z.date().optional()
});

export const VideoAnalyticsRequestSchema = z.object({
  id: z.string().uuid().optional(),
  camera_ids: z.array(z.string().uuid()).min(1, 'At least one camera required'),
  analysis_types: z.array(z.string()).min(1, 'At least one analysis type required'),
  duration_minutes: z.number().int().positive().optional(),
  alert_threshold: z.number().min(0).max(1).default(0.8),
  real_time: z.boolean().default(true),
  save_results: z.boolean().default(true)
});

export const SafetyAlertSchema = z.object({
  id: z.string().uuid().optional(),
  camera_id: z.string().uuid(),
  truck_id: z.number().optional(),
  violation_type: z.nativeEnum(SafetyViolationType),
  confidence: z.number().min(0).max(1),
  timestamp: z.date().default(() => new Date()),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
    address: z.string().optional()
  }),
  description: z.string(),
  image_url: z.string().url().optional(),
  video_clip_url: z.string().url().optional(),
  severity: z.nativeEnum(AlertSeverity).default(AlertSeverity.MEDIUM),
  acknowledged: z.boolean().default(false),
  acknowledged_by: z.string().optional(),
  acknowledged_at: z.date().optional(),
  resolved: z.boolean().default(false),
  resolved_at: z.date().optional()
});

export const VideoSearchRequestSchema = z.object({
  query: z.string().min(1, 'Search query is required'),
  camera_ids: z.array(z.string().uuid()).optional(),
  date_range: z.object({
    start: z.date(),
    end: z.date()
  }).optional(),
  confidence_threshold: z.number().min(0).max(1).default(0.7),
  max_results: z.number().int().positive().default(50),
  sort_by: z.enum(['relevance', 'date', 'duration', 'quality']).default('relevance')
});

export const VideoSearchResultSchema = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  thumbnail_url: z.string().url(),
  video_url: z.string().url(),
  duration: z.number().positive(),
  timestamp: z.date(),
  camera_id: z.string().uuid(),
  location: z.string(),
  summary: z.string(),
  tags: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  activities: z.array(z.string()),
  safety_events: z.array(z.string()),
  progress_metrics: z.object({
    completion_percentage: z.number().min(0).max(100),
    quality_score: z.number().min(0).max(100)
  })
});

export const StreamStatusSchema = z.object({
  camera_id: z.string().uuid(),
  status: z.enum(['online', 'offline', 'error', 'connecting']),
  last_frame_time: z.date().optional(),
  fps: z.number().optional(),
  resolution: z.string().optional(),
  bitrate: z.number().optional(),
  error_message: z.string().optional()
});

export const AnalyticsMetricsSchema = z.object({
  camera_id: z.string().uuid(),
  timestamp: z.date(),
  metrics: z.object({
    people_count: z.number().int().min(0),
    vehicle_count: z.number().int().min(0),
    equipment_count: z.number().int().min(0),
    safety_violations: z.number().int().min(0),
    activity_level: z.number().min(0).max(1),
    quality_score: z.number().min(0).max(100)
  })
});

// TypeScript types derived from schemas
export type CameraConfig = z.infer<typeof CameraConfigSchema>;
export type VideoAnalyticsRequest = z.infer<typeof VideoAnalyticsRequestSchema>;
export type SafetyAlert = z.infer<typeof SafetyAlertSchema>;
export type VideoSearchRequest = z.infer<typeof VideoSearchRequestSchema>;
export type VideoSearchResult = z.infer<typeof VideoSearchResultSchema>;
export type StreamStatus = z.infer<typeof StreamStatusSchema>;
export type AnalyticsMetrics = z.infer<typeof AnalyticsMetricsSchema>;

// WebSocket message types for real-time updates
export interface WebSocketMessage {
  type: 'camera_status' | 'safety_alert' | 'analytics_update' | 'stream_update' | 'system_status' | 
        'connection_established' | 'pong' | 'subscription_confirmed' | 'unsubscription_confirmed' | 
        'camera_status_response' | 'alert_acknowledged' | 'error';
  data: any;
  timestamp: Date;
  camera_id?: string;
}

export interface CameraStatusMessage extends WebSocketMessage {
  type: 'camera_status';
  data: StreamStatus;
}

export interface SafetyAlertMessage extends WebSocketMessage {
  type: 'safety_alert';
  data: SafetyAlert;
}

export interface AnalyticsUpdateMessage extends WebSocketMessage {
  type: 'analytics_update';
  data: AnalyticsMetrics;
}

export interface StreamUpdateMessage extends WebSocketMessage {
  type: 'stream_update';
  data: {
    camera_id: string;
    frame_data?: string; // Base64 encoded frame for preview
    analytics_results?: any;
  };
}

// Error types
export class VideoAnalyticsError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'VideoAnalyticsError';
  }
}

export class CameraConnectionError extends VideoAnalyticsError {
  constructor(message: string, public cameraId: string) {
    super(message, 'CAMERA_CONNECTION_ERROR', 503);
  }
}

export class StreamProcessingError extends VideoAnalyticsError {
  constructor(message: string, public cameraId: string) {
    super(message, 'STREAM_PROCESSING_ERROR', 500);
  }
}

export class AIAnalysisError extends VideoAnalyticsError {
  constructor(message: string, public analysisType: string) {
    super(message, 'AI_ANALYSIS_ERROR', 500);
  }
}