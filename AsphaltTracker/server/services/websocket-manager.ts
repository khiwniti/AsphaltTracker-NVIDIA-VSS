// WebSocket Manager Service
// Handles real-time communication for video analytics updates

import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { 
  WebSocketMessage, 
  CameraStatusMessage, 
  SafetyAlertMessage, 
  AnalyticsUpdateMessage,
  StreamUpdateMessage 
} from '../models/video-analytics.js';

interface ClientConnection {
  ws: WebSocket;
  id: string;
  subscriptions: Set<string>;
  lastPing: Date;
  metadata?: any;
}

export class WebSocketManager {
  private clients: Map<string, ClientConnection> = new Map();
  private wss: WebSocketServer;
  private pingInterval?: NodeJS.Timeout;
  private isRunning: boolean = false;

  constructor(wss: WebSocketServer) {
    this.wss = wss;
    this.startPingInterval();
    this.isRunning = true;
  }

  /**
   * Handle new WebSocket connection
   */
  handleConnection(ws: WebSocket, req: IncomingMessage): void {
    const clientId = this.generateClientId();
    
    const client: ClientConnection = {
      ws,
      id: clientId,
      subscriptions: new Set(),
      lastPing: new Date()
    };

    this.clients.set(clientId, client);
    
    console.log(`WebSocket client connected: ${clientId}`);

    // Set up message handlers
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleClientMessage(clientId, message);
      } catch (error) {
        console.error(`Invalid message from client ${clientId}:`, error);
        this.sendError(clientId, 'Invalid message format');
      }
    });

    // Handle client disconnect
    ws.on('close', () => {
      console.log(`WebSocket client disconnected: ${clientId}`);
      this.clients.delete(clientId);
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error(`WebSocket error for client ${clientId}:`, error);
      this.clients.delete(clientId);
    });

    // Send welcome message
    this.sendToClient(clientId, {
      type: 'connection_established',
      data: {
        clientId,
        timestamp: new Date(),
        availableChannels: [
          'camera_status',
          'safety_alerts',
          'analytics_updates',
          'stream_updates',
          'system_status'
        ]
      },
      timestamp: new Date()
    });
  }

  /**
   * Handle message from client
   */
  private handleClientMessage(clientId: string, message: any): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        this.handleSubscription(clientId, message.channels || []);
        break;
        
      case 'unsubscribe':
        this.handleUnsubscription(clientId, message.channels || []);
        break;
        
      case 'ping':
        client.lastPing = new Date();
        this.sendToClient(clientId, {
          type: 'pong',
          data: { timestamp: new Date() },
          timestamp: new Date()
        });
        break;
        
      case 'get_camera_status':
        this.handleCameraStatusRequest(clientId, message.camera_id);
        break;
        
      case 'acknowledge_alert':
        this.handleAlertAcknowledgment(clientId, message.alert_id);
        break;
        
      default:
        this.sendError(clientId, `Unknown message type: ${message.type}`);
    }
  }

  /**
   * Handle subscription request
   */
  private handleSubscription(clientId: string, channels: string[]): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    for (const channel of channels) {
      client.subscriptions.add(channel);
    }

    this.sendToClient(clientId, {
      type: 'subscription_confirmed',
      data: {
        subscribed_channels: Array.from(client.subscriptions),
        timestamp: new Date()
      },
      timestamp: new Date()
    });

    console.log(`Client ${clientId} subscribed to channels:`, channels);
  }

  /**
   * Handle unsubscription request
   */
  private handleUnsubscription(clientId: string, channels: string[]): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    for (const channel of channels) {
      client.subscriptions.delete(channel);
    }

    this.sendToClient(clientId, {
      type: 'unsubscription_confirmed',
      data: {
        subscribed_channels: Array.from(client.subscriptions),
        timestamp: new Date()
      },
      timestamp: new Date()
    });

    console.log(`Client ${clientId} unsubscribed from channels:`, channels);
  }

  /**
   * Handle camera status request
   */
  private handleCameraStatusRequest(clientId: string, cameraId?: string): void {
    // This would typically fetch from camera manager
    const mockStatus = {
      camera_id: cameraId || 'all',
      status: 'online',
      last_frame_time: new Date(),
      fps: 25,
      resolution: '1920x1080',
      bitrate: 2000
    };

    this.sendToClient(clientId, {
      type: 'camera_status_response',
      data: mockStatus,
      timestamp: new Date()
    });
  }

  /**
   * Handle alert acknowledgment
   */
  private handleAlertAcknowledgment(clientId: string, alertId: string): void {
    // This would typically update the database
    console.log(`Alert ${alertId} acknowledged by client ${clientId}`);
    
    this.sendToClient(clientId, {
      type: 'alert_acknowledged',
      data: {
        alert_id: alertId,
        acknowledged_at: new Date(),
        acknowledged_by: clientId
      },
      timestamp: new Date()
    });
  }

  /**
   * Broadcast camera status update
   */
  broadcastCameraStatus(status: CameraStatusMessage['data']): void {
    const message: CameraStatusMessage = {
      type: 'camera_status',
      data: status,
      timestamp: new Date(),
      camera_id: status.camera_id
    };

    this.broadcast('camera_status', message);
  }

  /**
   * Broadcast safety alert
   */
  broadcastSafetyAlert(alert: SafetyAlertMessage['data']): void {
    const message: SafetyAlertMessage = {
      type: 'safety_alert',
      data: alert,
      timestamp: new Date(),
      camera_id: alert.camera_id
    };

    this.broadcast('safety_alerts', message);
  }

  /**
   * Broadcast analytics update
   */
  broadcastAnalyticsUpdate(metrics: AnalyticsUpdateMessage['data']): void {
    const message: AnalyticsUpdateMessage = {
      type: 'analytics_update',
      data: metrics,
      timestamp: new Date(),
      camera_id: metrics.camera_id
    };

    this.broadcast('analytics_updates', message);
  }

  /**
   * Broadcast stream update
   */
  broadcastStreamUpdate(update: StreamUpdateMessage['data']): void {
    const message: StreamUpdateMessage = {
      type: 'stream_update',
      data: update,
      timestamp: new Date(),
      camera_id: update.camera_id
    };

    this.broadcast('stream_updates', message);
  }

  /**
   * Broadcast system status
   */
  broadcastSystemStatus(status: any): void {
    const message: WebSocketMessage = {
      type: 'system_status',
      data: status,
      timestamp: new Date()
    };

    this.broadcast('system_status', message);
  }

  /**
   * Broadcast message to subscribed clients
   */
  private broadcast(channel: string, message: WebSocketMessage): void {
    let sentCount = 0;
    
    for (const [clientId, client] of this.clients) {
      if (client.subscriptions.has(channel) && client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(JSON.stringify(message));
          sentCount++;
        } catch (error) {
          console.error(`Failed to send message to client ${clientId}:`, error);
          this.clients.delete(clientId);
        }
      }
    }

    if (sentCount > 0) {
      console.log(`Broadcasted ${message.type} to ${sentCount} clients`);
    }
  }

  /**
   * Send message to specific client
   */
  private sendToClient(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      client.ws.send(JSON.stringify(message));
    } catch (error) {
      console.error(`Failed to send message to client ${clientId}:`, error);
      this.clients.delete(clientId);
    }
  }

  /**
   * Send error message to client
   */
  private sendError(clientId: string, error: string): void {
    this.sendToClient(clientId, {
      type: 'error',
      data: { error, timestamp: new Date() },
      timestamp: new Date()
    });
  }

  /**
   * Start ping interval to check client connections
   */
  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      const now = new Date();
      const timeout = 60000; // 60 seconds

      for (const [clientId, client] of this.clients) {
        const timeSinceLastPing = now.getTime() - client.lastPing.getTime();
        
        if (timeSinceLastPing > timeout) {
          console.log(`Client ${clientId} timed out, removing connection`);
          client.ws.terminate();
          this.clients.delete(clientId);
        } else if (client.ws.readyState === WebSocket.OPEN) {
          // Send ping
          try {
            client.ws.ping();
          } catch (error) {
            console.error(`Failed to ping client ${clientId}:`, error);
            this.clients.delete(clientId);
          }
        }
      }
    }, 30000); // Check every 30 seconds
  }

  /**
   * Generate unique client ID
   */
  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get connected clients count
   */
  getConnectedClientsCount(): number {
    return this.clients.size;
  }

  /**
   * Get client subscriptions
   */
  getClientSubscriptions(): Record<string, string[]> {
    const subscriptions: Record<string, string[]> = {};
    
    for (const [clientId, client] of this.clients) {
      subscriptions[clientId] = Array.from(client.subscriptions);
    }
    
    return subscriptions;
  }

  /**
   * Check if service is healthy
   */
  isHealthy(): boolean {
    return this.isRunning && this.wss !== null;
  }

  /**
   * Shutdown WebSocket manager
   */
  shutdown(): void {
    this.isRunning = false;
    
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }

    // Close all client connections
    for (const [clientId, client] of this.clients) {
      try {
        client.ws.close(1000, 'Server shutting down');
      } catch (error) {
        console.error(`Error closing connection for client ${clientId}:`, error);
      }
    }

    this.clients.clear();
    console.log('WebSocket Manager shutdown complete');
  }
}