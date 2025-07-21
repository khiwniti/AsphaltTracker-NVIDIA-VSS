// Video Analytics Service
// NVIDIA VILA VLM and VSS integration for construction safety monitoring

import { EventEmitter } from 'events';
import axios from 'axios';
import * as FormData from 'form-data';
import { 
  SafetyAlert, 
  SafetyViolationType, 
  AlertSeverity,
  VideoSearchRequest,
  VideoSearchResult,
  AnalyticsMetrics,
  AIAnalysisError 
} from '../models/video-analytics.js';

interface FrameAnalysisRequest {
  cameraId: string;
  frame: Buffer;
  timestamp: Date;
  metadata?: any;
}

interface FrameAnalysisResult {
  cameraId: string;
  timestamp: Date;
  detections: Detection[];
  safetyViolations: SafetyViolation[];
  metrics: AnalyticsMetrics['metrics'];
  confidence: number;
}

interface Detection {
  type: 'person' | 'vehicle' | 'equipment' | 'ppe';
  bbox: [number, number, number, number]; // x, y, width, height
  confidence: number;
  attributes?: Record<string, any>;
}

interface SafetyViolation {
  type: SafetyViolationType;
  confidence: number;
  bbox: [number, number, number, number];
  description: string;
  severity: AlertSeverity;
}

export class VideoAnalyticsService extends EventEmitter {
  private isRunning: boolean = false;
  private vilaEndpoint: string;
  private vssEndpoint: string;
  private processingQueue: Map<string, FrameAnalysisRequest[]> = new Map();
  private processingInterval?: NodeJS.Timeout;
  private analyticsCache: Map<string, FrameAnalysisResult> = new Map();

  constructor() {
    super();
    
    // NVIDIA API endpoints
    this.vilaEndpoint = process.env.NVIDIA_VILA_ENDPOINT || 'https://api.nvcf.nvidia.com/v2/nvcf/pexec/functions/nvidia/vila';
    this.vssEndpoint = process.env.NVIDIA_VSS_ENDPOINT || 'https://api.nvcf.nvidia.com/v2/nvcf/pexec/functions/nvidia/video-search-and-summarization';
    
    this.startProcessing();
  }

  /**
   * Process a frame for safety analysis
   */
  async processFrame(request: FrameAnalysisRequest): Promise<void> {
    // Add to processing queue
    if (!this.processingQueue.has(request.cameraId)) {
      this.processingQueue.set(request.cameraId, []);
    }
    
    const queue = this.processingQueue.get(request.cameraId)!;
    queue.push(request);
    
    // Keep only latest 5 frames per camera to prevent memory issues
    if (queue.length > 5) {
      queue.splice(0, queue.length - 5);
    }
  }

  /**
   * Start frame processing loop
   */
  private startProcessing(): void {
    this.processingInterval = setInterval(async () => {
      for (const [cameraId, queue] of this.processingQueue) {
        if (queue.length > 0) {
          const request = queue.shift()!;
          try {
            await this.analyzeFrame(request);
          } catch (error) {
            console.error(`Frame analysis failed for camera ${cameraId}:`, error);
            this.emit('analysis_error', { cameraId, error });
          }
        }
      }
    }, 100); // Process every 100ms
  }

  /**
   * Analyze a single frame using NVIDIA VILA
   */
  private async analyzeFrame(request: FrameAnalysisRequest): Promise<void> {
    try {
      // Convert frame to base64 for API
      const frameBase64 = request.frame.toString('base64');
      
      // Prepare VILA request
      const vilaRequest = {
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this construction site image for safety violations. Look for: 1) Workers without hard hats, 2) Workers without safety vests, 3) Unsafe behavior near equipment, 4) Restricted area violations, 5) Equipment misuse. Provide detailed analysis with confidence scores."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${frameBase64}`
                }
              }
            ]
          }
        ],
        max_tokens: 1024,
        temperature: 0.1,
        stream: false
      };

      // Call NVIDIA VILA API
      const vilaResponse = await this.callVilaAPI(vilaRequest);
      
      // Parse VILA response and extract detections
      const analysisResult = await this.parseVilaResponse(vilaResponse, request);
      
      // Cache result
      this.analyticsCache.set(`${request.cameraId}_${request.timestamp.getTime()}`, analysisResult);
      
      // Emit analytics update
      this.emit('analytics_update', {
        camera_id: request.cameraId,
        timestamp: request.timestamp,
        metrics: analysisResult.metrics
      });
      
      // Process safety violations
      for (const violation of analysisResult.safetyViolations) {
        const alert: SafetyAlert = {
          camera_id: request.cameraId,
          violation_type: violation.type,
          confidence: violation.confidence,
          timestamp: request.timestamp,
          location: { lat: 0, lng: 0 }, // Would be populated from camera config
          description: violation.description,
          severity: violation.severity,
          acknowledged: false,
          resolved: false
        };
        
        this.emit('safety_alert', alert);
      }
      
    } catch (error) {
      throw new AIAnalysisError(
        `VILA analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'vila_analysis'
      );
    }
  }

  /**
   * Call NVIDIA VILA API
   */
  private async callVilaAPI(request: any): Promise<any> {
    try {
      const response = await axios.post(this.vilaEndpoint, request, {
        headers: {
          'Authorization': `Bearer ${process.env.NVIDIA_API_KEY}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      });
      
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`VILA API error: ${error.response?.status} ${error.response?.statusText}`);
      }
      throw error;
    }
  }

  /**
   * Parse VILA API response
   */
  private async parseVilaResponse(response: any, request: FrameAnalysisRequest): Promise<FrameAnalysisResult> {
    // Mock parsing implementation - in production would parse actual VILA response
    const mockDetections: Detection[] = [
      {
        type: 'person',
        bbox: [100, 100, 50, 150],
        confidence: 0.92,
        attributes: { wearing_hard_hat: false, wearing_safety_vest: true }
      },
      {
        type: 'equipment',
        bbox: [300, 200, 100, 80],
        confidence: 0.88,
        attributes: { type: 'excavator', operational: true }
      }
    ];

    const mockViolations: SafetyViolation[] = [
      {
        type: SafetyViolationType.NO_HARD_HAT,
        confidence: 0.89,
        bbox: [100, 100, 50, 150],
        description: 'Worker detected without hard hat near operating equipment',
        severity: AlertSeverity.HIGH
      }
    ];

    const mockMetrics = {
      people_count: 3,
      vehicle_count: 1,
      equipment_count: 2,
      safety_violations: mockViolations.length,
      activity_level: 0.75,
      quality_score: 92
    };

    return {
      cameraId: request.cameraId,
      timestamp: request.timestamp,
      detections: mockDetections,
      safetyViolations: mockViolations,
      metrics: mockMetrics,
      confidence: 0.87
    };
  }

  /**
   * Search videos using NVIDIA VSS
   */
  async searchVideos(searchRequest: VideoSearchRequest): Promise<VideoSearchResult[]> {
    try {
      // Prepare VSS search request
      const vssRequest = {
        query: searchRequest.query,
        max_results: searchRequest.max_results,
        confidence_threshold: searchRequest.confidence_threshold,
        sort_by: searchRequest.sort_by,
        filters: {
          camera_ids: searchRequest.camera_ids,
          date_range: searchRequest.date_range
        }
      };

      // Call NVIDIA VSS API
      const vssResponse = await this.callVSSAPI('/search', vssRequest);
      
      // Parse and return results
      return this.parseVSSSearchResults(vssResponse);
      
    } catch (error) {
      throw new AIAnalysisError(
        `VSS search failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'vss_search'
      );
    }
  }

  /**
   * Summarize video using NVIDIA VSS
   */
  async summarizeVideo(videoUrl: string, query?: string): Promise<string> {
    try {
      const vssRequest = {
        video_url: videoUrl,
        query: query || 'Summarize the key activities and safety events in this construction video'
      };

      const vssResponse = await this.callVSSAPI('/summarize', vssRequest);
      
      return vssResponse.summary || 'No summary available';
      
    } catch (error) {
      throw new AIAnalysisError(
        `VSS summarization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'vss_summarization'
      );
    }
  }

  /**
   * Call NVIDIA VSS API
   */
  private async callVSSAPI(endpoint: string, request: any): Promise<any> {
    try {
      const response = await axios.post(`${this.vssEndpoint}${endpoint}`, request, {
        headers: {
          'Authorization': `Bearer ${process.env.NVIDIA_API_KEY}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 60000 // 60 second timeout for video processing
      });
      
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`VSS API error: ${error.response?.status} ${error.response?.statusText}`);
      }
      throw error;
    }
  }

  /**
   * Parse VSS search results
   */
  private parseVSSSearchResults(response: any): VideoSearchResult[] {
    // Mock implementation - in production would parse actual VSS response
    return [
      {
        id: 'video_1',
        filename: 'construction_safety_violation.mp4',
        thumbnail_url: '/api/thumbnails/video_1.jpg',
        video_url: '/api/videos/video_1.mp4',
        duration: 300,
        timestamp: new Date('2024-01-15T14:30:00'),
        camera_id: 'cam_001',
        location: 'Construction Site A - Section 1',
        summary: 'Safety violation detected: Worker without hard hat operating near heavy equipment',
        tags: ['safety_violation', 'ppe_missing', 'heavy_equipment'],
        confidence: 0.91,
        activities: ['equipment_operation', 'worker_movement'],
        safety_events: ['ppe_violation', 'proximity_alert'],
        progress_metrics: {
          completion_percentage: 45.2,
          quality_score: 88
        }
      }
    ];
  }

  /**
   * Get analytics metrics for a camera
   */
  getAnalyticsMetrics(cameraId: string, timeRange?: { start: Date; end: Date }): AnalyticsMetrics[] {
    const results: AnalyticsMetrics[] = [];
    
    for (const [key, result] of this.analyticsCache) {
      if (key.startsWith(cameraId)) {
        if (!timeRange || (result.timestamp >= timeRange.start && result.timestamp <= timeRange.end)) {
          results.push({
            camera_id: cameraId,
            timestamp: result.timestamp,
            metrics: result.metrics
          });
        }
      }
    }
    
    return results.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get safety alerts for a camera
   */
  getSafetyAlerts(cameraId: string, timeRange?: { start: Date; end: Date }): SafetyAlert[] {
    // In production, this would query the database
    // For now, return mock data
    return [
      {
        id: 'alert_1',
        camera_id: cameraId,
        violation_type: SafetyViolationType.NO_HARD_HAT,
        confidence: 0.89,
        timestamp: new Date(),
        location: { lat: 40.7128, lng: -74.0060 },
        description: 'Worker detected without hard hat',
        severity: AlertSeverity.HIGH,
        acknowledged: false,
        resolved: false
      }
    ];
  }

  /**
   * Clean up old cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    for (const [key, result] of this.analyticsCache) {
      if (now - result.timestamp.getTime() > maxAge) {
        this.analyticsCache.delete(key);
      }
    }
  }

  /**
   * Check if service is healthy
   */
  isHealthy(): boolean {
    return this.isRunning;
  }

  /**
   * Start the video analytics service
   */
  async start(): Promise<void> {
    this.isRunning = true;
    
    // Start cache cleanup interval
    setInterval(() => this.cleanupCache(), 60 * 60 * 1000); // Every hour
    
    console.log('Video Analytics Service started');
  }

  /**
   * Shutdown the video analytics service
   */
  async shutdown(): Promise<void> {
    this.isRunning = false;
    
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }
    
    // Clear processing queues
    this.processingQueue.clear();
    this.analyticsCache.clear();
    
    console.log('Video Analytics Service shutdown complete');
  }
}