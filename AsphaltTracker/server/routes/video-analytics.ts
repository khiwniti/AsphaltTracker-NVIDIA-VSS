// Video Analytics API Routes
// RESTful endpoints for camera management and video analytics

import { Router, Request, Response, NextFunction } from 'express';
import { 
  CameraConfigSchema,
  VideoAnalyticsRequestSchema,
  VideoSearchRequestSchema,
  SafetyAlertSchema,
  CameraConfig,
  VideoAnalyticsRequest,
  VideoSearchRequest,
  SafetyAlert
} from '../models/video-analytics.js';
import { CameraManager } from '../services/camera-manager.js';
import { VideoAnalyticsService } from '../services/video-analytics.js';
import { WebSocketManager } from '../services/websocket-manager.js';

const router = Router();

// Initialize services (these would be injected in production)
let cameraManager: CameraManager;
let videoAnalytics: VideoAnalyticsService;
let wsManager: WebSocketManager;

// Middleware to inject services
export function initializeServices(
  cm: CameraManager,
  va: VideoAnalyticsService,
  ws: WebSocketManager
) {
  cameraManager = cm;
  videoAnalytics = va;
  wsManager = ws;
}

// Validation middleware
const validateRequest = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      res.status(400).json({
        error: 'Validation failed',
        details: error
      });
    }
  };
};

// Rate limiting middleware for video endpoints
const videoRateLimit = (req: Request, res: Response, next: NextFunction) => {
  // Implement rate limiting logic here
  // For now, just pass through
  next();
};

/**
 * Camera Management Endpoints
 */

// GET /api/video/cameras - Get all cameras
router.get('/cameras', async (req: Request, res: Response) => {
  try {
    const cameras = cameraManager.getAllCameraConfigs();
    const statuses = cameraManager.getAllCameraStatuses();
    
    const camerasWithStatus = cameras.map(camera => ({
      ...camera,
      status: statuses.find(s => s.camera_id === camera.id)
    }));
    
    res.json({
      success: true,
      data: camerasWithStatus,
      count: camerasWithStatus.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cameras',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/video/cameras/:id - Get specific camera
router.get('/cameras/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const camera = cameraManager.getCameraConfig(id);
    const status = cameraManager.getCameraStatus(id);
    
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        ...camera,
        status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch camera',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/video/cameras - Add new camera
router.post('/cameras', 
  videoRateLimit,
  validateRequest(CameraConfigSchema),
  async (req: Request, res: Response) => {
    try {
      const cameraConfig: CameraConfig = req.body;
      
      await cameraManager.addCamera(cameraConfig);
      
      res.status(201).json({
        success: true,
        message: 'Camera added successfully',
        data: cameraConfig
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: 'Failed to add camera',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// PUT /api/video/cameras/:id - Update camera
router.put('/cameras/:id',
  videoRateLimit,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      await cameraManager.updateCamera(id, updates);
      
      const updatedCamera = cameraManager.getCameraConfig(id);
      
      res.json({
        success: true,
        message: 'Camera updated successfully',
        data: updatedCamera
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: 'Failed to update camera',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// DELETE /api/video/cameras/:id - Remove camera
router.delete('/cameras/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    await cameraManager.removeCamera(id);
    
    res.json({
      success: true,
      message: 'Camera removed successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: 'Failed to remove camera',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Video Analytics Endpoints
 */

// POST /api/video/analytics - Start video analytics
router.post('/analytics',
  videoRateLimit,
  validateRequest(VideoAnalyticsRequestSchema),
  async (req: Request, res: Response) => {
    try {
      const request: VideoAnalyticsRequest = req.body;
      
      // Validate that all cameras exist
      for (const cameraId of request.camera_ids) {
        const camera = cameraManager.getCameraConfig(cameraId);
        if (!camera) {
          return res.status(400).json({
            success: false,
            error: `Camera ${cameraId} not found`
          });
        }
      }
      
      // Start analytics processing
      // This would typically create a job or session
      const analyticsId = `analytics_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      res.status(202).json({
        success: true,
        message: 'Video analytics started',
        data: {
          analytics_id: analyticsId,
          request,
          status: 'processing',
          started_at: new Date()
        }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: 'Failed to start video analytics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// GET /api/video/analytics/:id - Get analytics results
router.get('/analytics/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Mock analytics results
    const results = {
      analytics_id: id,
      status: 'completed',
      started_at: new Date(Date.now() - 300000), // 5 minutes ago
      completed_at: new Date(),
      results: {
        total_frames_processed: 7500,
        safety_violations_detected: 3,
        average_confidence: 0.87,
        processing_time_ms: 285000
      }
    };
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics results',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/video/metrics/:cameraId - Get analytics metrics for camera
router.get('/metrics/:cameraId', async (req: Request, res: Response) => {
  try {
    const { cameraId } = req.params;
    const { start, end } = req.query;
    
    let timeRange;
    if (start && end) {
      timeRange = {
        start: new Date(start as string),
        end: new Date(end as string)
      };
    }
    
    const metrics = videoAnalytics.getAnalyticsMetrics(cameraId, timeRange);
    
    res.json({
      success: true,
      data: metrics,
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch metrics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Safety Alert Endpoints
 */

// GET /api/video/alerts - Get safety alerts
router.get('/alerts', async (req: Request, res: Response) => {
  try {
    const { camera_id, severity, acknowledged, limit = '50' } = req.query;
    
    // Mock alerts data
    const alerts: SafetyAlert[] = [
      {
        id: 'alert_1',
        camera_id: camera_id as string || 'cam_001',
        violation_type: 'no_hard_hat' as any,
        confidence: 0.89,
        timestamp: new Date(),
        location: { lat: 40.7128, lng: -74.0060 },
        description: 'Worker detected without hard hat near operating equipment',
        severity: 'high' as any,
        acknowledged: false,
        resolved: false
      }
    ];
    
    res.json({
      success: true,
      data: alerts,
      count: alerts.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alerts',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/video/alerts/:id/acknowledge - Acknowledge alert
router.put('/alerts/:id/acknowledge', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { acknowledged_by } = req.body;
    
    // Update alert in database
    const updatedAlert = {
      id,
      acknowledged: true,
      acknowledged_by,
      acknowledged_at: new Date()
    };
    
    // Broadcast update via WebSocket
    wsManager.broadcastSafetyAlert(updatedAlert as any);
    
    res.json({
      success: true,
      message: 'Alert acknowledged',
      data: updatedAlert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to acknowledge alert',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Video Search Endpoints (NVIDIA VSS Integration)
 */

// POST /api/video/search - Search videos using natural language
router.post('/search',
  videoRateLimit,
  validateRequest(VideoSearchRequestSchema),
  async (req: Request, res: Response) => {
    try {
      const searchRequest: VideoSearchRequest = req.body;
      
      const results = await videoAnalytics.searchVideos(searchRequest);
      
      res.json({
        success: true,
        data: results,
        count: results.length,
        query: searchRequest.query
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Video search failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// POST /api/video/summarize - Summarize video content
router.post('/summarize', async (req: Request, res: Response) => {
  try {
    const { video_url, query } = req.body;
    
    if (!video_url) {
      return res.status(400).json({
        success: false,
        error: 'video_url is required'
      });
    }
    
    const summary = await videoAnalytics.summarizeVideo(video_url, query);
    
    res.json({
      success: true,
      data: {
        video_url,
        query,
        summary,
        generated_at: new Date()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Video summarization failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Stream Status Endpoints
 */

// GET /api/video/streams/status - Get all stream statuses
router.get('/streams/status', async (req: Request, res: Response) => {
  try {
    const statuses = cameraManager.getAllCameraStatuses();
    
    res.json({
      success: true,
      data: statuses,
      count: statuses.length,
      summary: {
        online: statuses.filter(s => s.status === 'online').length,
        offline: statuses.filter(s => s.status === 'offline').length,
        error: statuses.filter(s => s.status === 'error').length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stream statuses',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/video/streams/:cameraId/status - Get specific stream status
router.get('/streams/:cameraId/status', async (req: Request, res: Response) => {
  try {
    const { cameraId } = req.params;
    const status = cameraManager.getCameraStatus(cameraId);
    
    if (!status) {
      return res.status(404).json({
        success: false,
        error: 'Stream not found'
      });
    }
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stream status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Health Check Endpoint
 */

// GET /api/video/health - Video analytics health check
router.get('/health', async (req: Request, res: Response) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date(),
      services: {
        camera_manager: cameraManager.isHealthy(),
        video_analytics: videoAnalytics.isHealthy(),
        websocket_manager: wsManager.isHealthy()
      },
      metrics: {
        connected_cameras: cameraManager.getAllCameraConfigs().length,
        online_cameras: cameraManager.getAllCameraStatuses().filter(s => s.status === 'online').length,
        websocket_clients: wsManager.getConnectedClientsCount()
      }
    };
    
    const isHealthy = Object.values(health.services).every(service => service);
    
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      data: health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;