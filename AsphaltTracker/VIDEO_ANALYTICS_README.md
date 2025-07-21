# AsphaltTracker CCTV Video Analytics Platform

## Overview

The AsphaltTracker CCTV Video Analytics Platform is a comprehensive AI-powered solution for construction and logistics monitoring that processes 400+ concurrent camera feeds with real-time AI analysis, safety monitoring, and fleet management capabilities.

## Features

### 🎥 Real-time Video Processing
- **400+ concurrent camera feeds** @ 25 FPS with <2s latency
- **Multiple protocols**: RTSP, WebRTC, HTTP MJPEG support
- **Adaptive streaming** with quality adjustment
- **Bufferless processing** to prevent frame accumulation

### 🤖 AI-Powered Analytics
- **NVIDIA VILA VLM integration** for object detection and scene understanding
- **NVIDIA VSS integration** for video search and summarization
- **Construction safety analysis** with PPE detection and behavioral analysis
- **Real-time violation detection** with confidence scoring

### 🚨 Safety Monitoring
- **PPE compliance checking** (hard hats, safety vests)
- **Behavioral analysis** for unsafe actions
- **Restricted area monitoring**
- **Equipment misuse detection**
- **Real-time alert system** with severity classification

### 🚛 Fleet Management
- **Vehicle tracking** and route monitoring
- **Driver behavior analysis**
- **GPS correlation** with video analysis
- **Predictive maintenance alerts**

### 🔍 Video Search & Analytics
- **Natural language search** through video content
- **Semantic video search** powered by AI embeddings
- **Video summarization** with key event extraction
- **Advanced filtering** by date, camera, activity type

### 📊 Real-time Dashboard
- **Multi-camera video grid** with live feeds
- **Safety alerts panel** with real-time notifications
- **Analytics metrics** and performance monitoring
- **WebSocket-based updates** for instant notifications

## Architecture

### Backend Services

```
server/
├── index.ts                    # Main server entry point
├── models/
│   └── video-analytics.ts      # Data models and validation schemas
├── services/
│   ├── camera-manager.ts       # RTSP/WebRTC camera management
│   ├── video-analytics.ts      # NVIDIA VILA/VSS integration
│   └── websocket-manager.ts    # Real-time communication
├── routes/
│   ├── api.ts                  # Core API endpoints
│   ├── video-analytics.ts      # Video analytics endpoints
│   └── streaming.ts            # Streaming API endpoints
└── middleware/
    ├── security.ts             # Security and rate limiting
    ├── performance.ts          # Performance monitoring
    └── error-handler.ts        # Error handling
```

### Frontend Components

```
client/src/components/
├── video-search/
│   └── VideoSearchInterface.tsx    # Natural language video search
├── dashboard/
│   ├── cctv-grid.tsx              # Multi-camera video grid
│   └── alerts-panel.tsx           # Real-time safety alerts
└── streaming/
    └── StreamingDashboard.tsx     # Live streaming interface
```

## API Endpoints

### Camera Management
- `GET /api/video/cameras` - Get all cameras
- `POST /api/video/cameras` - Add new camera
- `PUT /api/video/cameras/:id` - Update camera
- `DELETE /api/video/cameras/:id` - Remove camera

### Video Analytics
- `POST /api/video/analytics` - Start video analytics
- `GET /api/video/analytics/:id` - Get analytics results
- `GET /api/video/metrics/:cameraId` - Get analytics metrics

### Safety Alerts
- `GET /api/video/alerts` - Get safety alerts
- `PUT /api/video/alerts/:id/acknowledge` - Acknowledge alert

### Video Search (NVIDIA VSS)
- `POST /api/video/search` - Search videos using natural language
- `POST /api/video/summarize` - Summarize video content

### Streaming
- `POST /api/streams/start/:cameraId` - Start stream
- `POST /api/streams/stop/:cameraId` - Stop stream
- `GET /api/streams/status` - Get stream statuses

## WebSocket Events

### Real-time Updates
- `camera_status` - Camera connection status changes
- `safety_alert` - New safety violations detected
- `analytics_update` - Analytics metrics updates
- `stream_update` - Stream status and frame updates

### Client Commands
- `subscribe` - Subscribe to event channels
- `unsubscribe` - Unsubscribe from channels
- `acknowledge_alert` - Acknowledge safety alert

## Installation & Setup

### Prerequisites
- Node.js 18+
- NVIDIA GPU (for AI processing)
- NVIDIA API keys for VILA and VSS

### Environment Variables
```bash
# NVIDIA AI Services
NVIDIA_API_KEY=your_nvidia_api_key
NVIDIA_VILA_ENDPOINT=https://api.nvcf.nvidia.com/v2/nvcf/pexec/functions/nvidia/vila
NVIDIA_VSS_ENDPOINT=https://api.nvcf.nvidia.com/v2/nvcf/pexec/functions/nvidia/video-search-and-summarization

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Database (if using)
DATABASE_URL=postgresql://user:password@localhost:5432/asphalttracker
```

### Installation
```bash
# Install dependencies
npm install

# Build the application
npm run build

# Start development server
npm run dev

# Start production server
npm run start
```

### Development Mode
```bash
# Start both server and services
npm run dev:all

# Start server only
npm run dev

# Start services only
npm run services
```

## Usage Examples

### Adding a Camera
```javascript
const camera = {
  name: "Construction Site Cam 1",
  camera_type: "construction_site",
  stream_url: "rtsp://admin:password@192.168.1.100:554/stream1",
  protocol: "rtsp",
  location: {
    lat: 40.7128,
    lng: -74.0060,
    address: "Construction Site A"
  },
  resolution: "1920x1080",
  fps: 25
};

const response = await fetch('/api/video/cameras', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(camera)
});
```

### Starting Video Analytics
```javascript
const analyticsRequest = {
  camera_ids: ["cam_001", "cam_002"],
  analysis_types: ["safety_monitoring", "ppe_detection"],
  alert_threshold: 0.85,
  real_time: true
};

const response = await fetch('/api/video/analytics', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(analyticsRequest)
});
```

### Video Search
```javascript
const searchRequest = {
  query: "workers without hard hats near equipment",
  confidence_threshold: 0.8,
  max_results: 20,
  sort_by: "relevance"
};

const response = await fetch('/api/video/search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(searchRequest)
});
```

### WebSocket Connection
```javascript
const ws = new WebSocket('ws://localhost:5000/ws');

ws.onopen = () => {
  // Subscribe to safety alerts
  ws.send(JSON.stringify({
    type: 'subscribe',
    channels: ['safety_alerts', 'analytics_updates']
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  if (message.type === 'safety_alert') {
    console.log('Safety violation detected:', message.data);
  }
};
```

## Performance Specifications

### Capacity
- **400+ concurrent cameras** with real-time processing
- **<2 second end-to-end latency** for video analytics
- **10,000+ requests per second** for API endpoints
- **99.9% uptime** with automatic failover

### Accuracy
- **95%+ accuracy** for safety violation detection
- **90%+ accuracy** for PPE compliance checking
- **85%+ accuracy** for behavioral analysis

### Scalability
- **Horizontal scaling** with Kubernetes
- **Load balancing** for camera ingestion
- **Auto-scaling** based on processing load
- **Distributed processing** across multiple nodes

## Security Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control
- API key management for external services

### Rate Limiting
- Video analytics: 10 requests/minute
- Video search: 20 requests/minute
- Camera management: 30 requests/minute
- Streaming: 100 requests/10 seconds

### Input Validation
- Zod schema validation
- SQL injection prevention
- XSS protection
- CORS configuration

### Security Headers
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
- Referrer Policy

## Monitoring & Observability

### Performance Metrics
- Request/response times
- Memory usage monitoring
- GPU utilization tracking
- Error rate monitoring

### Health Checks
- Service health endpoints
- Database connectivity
- External API availability
- WebSocket connection status

### Logging
- Structured logging with timestamps
- Error tracking and alerting
- Performance bottleneck identification
- Security event monitoring

## Deployment

### Docker Deployment
```bash
# Build Docker image
docker build -t asphalttracker-video-analytics .

# Run container
docker run -p 5000:5000 -e NVIDIA_API_KEY=your_key asphalttracker-video-analytics
```

### Kubernetes Deployment
```bash
# Apply Kubernetes manifests
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -l app=asphalttracker
```

### Production Considerations
- Use HTTPS/WSS in production
- Configure proper CORS origins
- Set up database connection pooling
- Enable request logging
- Configure monitoring and alerting

## Troubleshooting

### Common Issues

#### Camera Connection Failures
- Check network connectivity
- Verify RTSP/WebRTC credentials
- Ensure firewall ports are open
- Check camera compatibility

#### High Memory Usage
- Monitor frame processing queue
- Adjust frame sampling rate
- Check for memory leaks
- Scale horizontally if needed

#### Slow Video Analytics
- Verify GPU availability
- Check NVIDIA API quotas
- Monitor processing queue depth
- Consider quality degradation

#### WebSocket Disconnections
- Check network stability
- Verify WebSocket endpoint
- Monitor connection timeouts
- Implement reconnection logic

### Debug Mode
```bash
# Enable debug logging
DEBUG=* npm run dev

# Check service health
curl http://localhost:5000/api/video/health

# Monitor WebSocket connections
curl http://localhost:5000/health
```

## Contributing

### Development Setup
1. Fork the repository
2. Create feature branch
3. Install dependencies: `npm install`
4. Start development server: `npm run dev`
5. Run tests: `npm test`
6. Submit pull request

### Code Standards
- TypeScript for type safety
- ESLint for code quality
- Prettier for formatting
- Jest for testing

## License

MIT License - see LICENSE file for details

## Support

For technical support and questions:
- GitHub Issues: [Create Issue](https://github.com/khiwniti/computer-vision-mlops/issues)
- Documentation: [Wiki](https://github.com/khiwniti/computer-vision-mlops/wiki)
- Email: support@asphalttracker.com

---

**AsphaltTracker Team** - Transforming construction safety through AI-powered video analytics