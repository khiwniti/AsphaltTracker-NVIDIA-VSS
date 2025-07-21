// Camera Manager Service
// Handles RTSP/WebRTC camera connections and stream management

import { EventEmitter } from 'events';
import { 
  CameraConfig, 
  StreamStatus, 
  StreamProtocol,
  CameraConnectionError,
  StreamProcessingError 
} from '../models/video-analytics.js';

interface CameraConnection {
  config: CameraConfig;
  status: StreamStatus;
  lastFrame?: Buffer;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  reconnectTimer?: NodeJS.Timeout;
}

export class CameraManager extends EventEmitter {
  private connections: Map<string, CameraConnection> = new Map();
  private isRunning: boolean = false;
  private healthCheckInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.startHealthCheck();
  }

  /**
   * Add a new camera configuration
   */
  async addCamera(config: CameraConfig): Promise<void> {
    const cameraId = config.id || this.generateCameraId();
    
    if (this.connections.has(cameraId)) {
      throw new Error(`Camera ${cameraId} already exists`);
    }

    const connection: CameraConnection = {
      config: { ...config, id: cameraId },
      status: {
        camera_id: cameraId,
        status: 'offline',
        last_frame_time: undefined,
        fps: undefined,
        resolution: config.resolution,
        bitrate: undefined,
        error_message: undefined
      },
      reconnectAttempts: 0,
      maxReconnectAttempts: 5
    };

    this.connections.set(cameraId, connection);
    
    // Attempt to connect
    await this.connectCamera(cameraId);
    
    this.emit('camera_added', { cameraId, config });
  }

  /**
   * Remove a camera
   */
  async removeCamera(cameraId: string): Promise<void> {
    const connection = this.connections.get(cameraId);
    if (!connection) {
      throw new Error(`Camera ${cameraId} not found`);
    }

    await this.disconnectCamera(cameraId);
    this.connections.delete(cameraId);
    
    this.emit('camera_removed', { cameraId });
  }

  /**
   * Connect to a camera stream
   */
  private async connectCamera(cameraId: string): Promise<void> {
    const connection = this.connections.get(cameraId);
    if (!connection) {
      throw new Error(`Camera ${cameraId} not found`);
    }

    try {
      connection.status.status = 'connecting';
      this.emit('camera_status_changed', connection.status);

      switch (connection.config.protocol) {
        case StreamProtocol.RTSP:
          await this.connectRTSP(connection);
          break;
        case StreamProtocol.WEBRTC:
          await this.connectWebRTC(connection);
          break;
        case StreamProtocol.HTTP_MJPEG:
          await this.connectHTTPMJPEG(connection);
          break;
        default:
          throw new Error(`Unsupported protocol: ${connection.config.protocol}`);
      }

      connection.status.status = 'online';
      connection.status.last_frame_time = new Date();
      connection.reconnectAttempts = 0;
      
      this.emit('camera_connected', { cameraId, config: connection.config });
      this.emit('camera_status_changed', connection.status);

    } catch (error) {
      connection.status.status = 'error';
      connection.status.error_message = error instanceof Error ? error.message : 'Unknown error';
      
      this.emit('camera_error', { cameraId, error: error instanceof Error ? error.message : 'Unknown error' });
      this.emit('camera_status_changed', connection.status);
      
      // Schedule reconnection
      this.scheduleReconnection(cameraId);
    }
  }

  /**
   * Connect to RTSP stream
   */
  private async connectRTSP(connection: CameraConnection): Promise<void> {
    // Mock RTSP connection implementation
    // In production, this would use ffmpeg or similar library
    
    console.log(`Connecting to RTSP stream: ${connection.config.stream_url}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Mock successful connection
    connection.status.fps = connection.config.fps;
    connection.status.resolution = connection.config.resolution;
    connection.status.bitrate = 2000; // 2 Mbps
    
    // Start frame processing simulation
    this.startFrameProcessing(connection);
  }

  /**
   * Connect to WebRTC stream
   */
  private async connectWebRTC(connection: CameraConnection): Promise<void> {
    // Mock WebRTC connection implementation
    // In production, this would use aiortc or similar library
    
    console.log(`Connecting to WebRTC stream: ${connection.config.stream_url}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Mock successful connection
    connection.status.fps = connection.config.fps;
    connection.status.resolution = connection.config.resolution;
    connection.status.bitrate = 1500; // 1.5 Mbps
    
    // Start frame processing simulation
    this.startFrameProcessing(connection);
  }

  /**
   * Connect to HTTP MJPEG stream
   */
  private async connectHTTPMJPEG(connection: CameraConnection): Promise<void> {
    // Mock HTTP MJPEG connection implementation
    
    console.log(`Connecting to HTTP MJPEG stream: ${connection.config.stream_url}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Mock successful connection
    connection.status.fps = connection.config.fps;
    connection.status.resolution = connection.config.resolution;
    connection.status.bitrate = 1000; // 1 Mbps
    
    // Start frame processing simulation
    this.startFrameProcessing(connection);
  }

  /**
   * Start frame processing for a camera
   */
  private startFrameProcessing(connection: CameraConnection): void {
    const frameInterval = 1000 / (connection.config.fps || 25);
    
    const processFrame = () => {
      if (connection.status.status !== 'online') {
        return;
      }

      // Mock frame processing
      connection.status.last_frame_time = new Date();
      
      // Generate mock frame data
      const mockFrame = Buffer.from('mock_frame_data');
      connection.lastFrame = mockFrame;
      
      // Emit frame event for video analytics processing
      this.emit('frame_received', {
        cameraId: connection.config.id,
        frame: mockFrame,
        timestamp: new Date(),
        metadata: {
          fps: connection.status.fps,
          resolution: connection.status.resolution
        }
      });
      
      // Schedule next frame
      setTimeout(processFrame, frameInterval);
    };
    
    processFrame();
  }

  /**
   * Disconnect from a camera
   */
  private async disconnectCamera(cameraId: string): Promise<void> {
    const connection = this.connections.get(cameraId);
    if (!connection) {
      return;
    }

    connection.status.status = 'offline';
    
    if (connection.reconnectTimer) {
      clearTimeout(connection.reconnectTimer);
      connection.reconnectTimer = undefined;
    }
    
    this.emit('camera_disconnected', { cameraId });
    this.emit('camera_status_changed', connection.status);
  }

  /**
   * Schedule reconnection for a camera
   */
  private scheduleReconnection(cameraId: string): void {
    const connection = this.connections.get(cameraId);
    if (!connection || connection.reconnectAttempts >= connection.maxReconnectAttempts) {
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, connection.reconnectAttempts), 30000); // Exponential backoff, max 30s
    
    connection.reconnectTimer = setTimeout(async () => {
      connection.reconnectAttempts++;
      console.log(`Reconnecting to camera ${cameraId}, attempt ${connection.reconnectAttempts}`);
      await this.connectCamera(cameraId);
    }, delay);
  }

  /**
   * Get camera status
   */
  getCameraStatus(cameraId: string): StreamStatus | undefined {
    const connection = this.connections.get(cameraId);
    return connection?.status;
  }

  /**
   * Get all camera statuses
   */
  getAllCameraStatuses(): StreamStatus[] {
    return Array.from(this.connections.values()).map(conn => conn.status);
  }

  /**
   * Get camera configuration
   */
  getCameraConfig(cameraId: string): CameraConfig | undefined {
    const connection = this.connections.get(cameraId);
    return connection?.config;
  }

  /**
   * Get all camera configurations
   */
  getAllCameraConfigs(): CameraConfig[] {
    return Array.from(this.connections.values()).map(conn => conn.config);
  }

  /**
   * Update camera configuration
   */
  async updateCamera(cameraId: string, updates: Partial<CameraConfig>): Promise<void> {
    const connection = this.connections.get(cameraId);
    if (!connection) {
      throw new Error(`Camera ${cameraId} not found`);
    }

    // Update configuration
    connection.config = { ...connection.config, ...updates };
    
    // Reconnect if stream URL or protocol changed
    if (updates.stream_url || updates.protocol) {
      await this.disconnectCamera(cameraId);
      await this.connectCamera(cameraId);
    }
    
    this.emit('camera_updated', { cameraId, config: connection.config });
  }

  /**
   * Start health check monitoring
   */
  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(() => {
      const now = new Date();
      
      for (const [cameraId, connection] of this.connections) {
        if (connection.status.status === 'online' && connection.status.last_frame_time) {
          const timeSinceLastFrame = now.getTime() - connection.status.last_frame_time.getTime();
          
          // If no frame received in 10 seconds, mark as error
          if (timeSinceLastFrame > 10000) {
            connection.status.status = 'error';
            connection.status.error_message = 'No frames received';
            this.emit('camera_status_changed', connection.status);
            this.scheduleReconnection(cameraId);
          }
        }
      }
    }, 5000); // Check every 5 seconds
  }

  /**
   * Generate unique camera ID
   */
  private generateCameraId(): string {
    return `cam_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if service is healthy
   */
  isHealthy(): boolean {
    return this.isRunning;
  }

  /**
   * Start the camera manager
   */
  async start(): Promise<void> {
    this.isRunning = true;
    console.log('Camera Manager started');
  }

  /**
   * Shutdown the camera manager
   */
  async shutdown(): Promise<void> {
    this.isRunning = false;
    
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    
    // Disconnect all cameras
    const disconnectPromises = Array.from(this.connections.keys()).map(cameraId => 
      this.disconnectCamera(cameraId)
    );
    
    await Promise.all(disconnectPromises);
    
    console.log('Camera Manager shutdown complete');
  }
}