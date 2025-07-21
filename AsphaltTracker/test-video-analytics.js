#!/usr/bin/env node

// Test Script for AsphaltTracker Video Analytics Platform
// Validates core functionality and API endpoints

import axios from 'axios';
import WebSocket from 'ws';

const BASE_URL = 'http://localhost:5000';
const WS_URL = 'ws://localhost:5000/ws';

class VideoAnalyticsTest {
  constructor() {
    this.testResults = [];
    this.ws = null;
  }

  async runAllTests() {
    console.log('🚀 Starting AsphaltTracker Video Analytics Tests...\n');

    try {
      // Test server health
      await this.testServerHealth();
      
      // Test camera management
      await this.testCameraManagement();
      
      // Test video analytics
      await this.testVideoAnalytics();
      
      // Test video search
      await this.testVideoSearch();
      
      // Test streaming endpoints
      await this.testStreamingEndpoints();
      
      // Test WebSocket functionality
      await this.testWebSocketConnection();
      
      // Test performance endpoints
      await this.testPerformanceEndpoints();
      
      // Print results
      this.printResults();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
      process.exit(1);
    }
  }

  async testServerHealth() {
    console.log('🏥 Testing Server Health...');
    
    try {
      const response = await axios.get(`${BASE_URL}/health`);
      this.addResult('Server Health Check', response.status === 200, response.data);
      
      const videoHealth = await axios.get(`${BASE_URL}/api/video/health`);
      this.addResult('Video Analytics Health', videoHealth.status === 200, videoHealth.data);
      
    } catch (error) {
      this.addResult('Server Health Check', false, error.message);
    }
  }

  async testCameraManagement() {
    console.log('📹 Testing Camera Management...');
    
    try {
      // Test get all cameras
      const getCameras = await axios.get(`${BASE_URL}/api/video/cameras`);
      this.addResult('Get All Cameras', getCameras.status === 200, getCameras.data);
      
      // Test add camera
      const newCamera = {
        name: 'Test Camera 1',
        camera_type: 'construction_site',
        stream_url: 'rtsp://test:test@192.168.1.100:554/stream',
        protocol: 'rtsp',
        location: {
          lat: 40.7128,
          lng: -74.0060,
          address: 'Test Construction Site'
        },
        resolution: '1920x1080',
        fps: 25
      };
      
      const addCamera = await axios.post(`${BASE_URL}/api/video/cameras`, newCamera);
      this.addResult('Add Camera', addCamera.status === 201, addCamera.data);
      
      // Test get camera by ID (using mock ID)
      const getCameraById = await axios.get(`${BASE_URL}/api/video/cameras/test-camera-id`);
      this.addResult('Get Camera by ID', getCameraById.status === 200 || getCameraById.status === 404, getCameraById.data);
      
    } catch (error) {
      this.addResult('Camera Management', false, error.message);
    }
  }

  async testVideoAnalytics() {
    console.log('🤖 Testing Video Analytics...');
    
    try {
      // Test start analytics
      const analyticsRequest = {
        camera_ids: ['test-camera-1', 'test-camera-2'],
        analysis_types: ['safety_monitoring', 'ppe_detection'],
        alert_threshold: 0.85,
        real_time: true
      };
      
      const startAnalytics = await axios.post(`${BASE_URL}/api/video/analytics`, analyticsRequest);
      this.addResult('Start Video Analytics', startAnalytics.status === 202, startAnalytics.data);
      
      // Test get analytics results
      const getResults = await axios.get(`${BASE_URL}/api/video/analytics/test-analytics-id`);
      this.addResult('Get Analytics Results', getResults.status === 200, getResults.data);
      
      // Test get metrics
      const getMetrics = await axios.get(`${BASE_URL}/api/video/metrics/test-camera-1`);
      this.addResult('Get Analytics Metrics', getMetrics.status === 200, getMetrics.data);
      
      // Test get alerts
      const getAlerts = await axios.get(`${BASE_URL}/api/video/alerts`);
      this.addResult('Get Safety Alerts', getAlerts.status === 200, getAlerts.data);
      
    } catch (error) {
      this.addResult('Video Analytics', false, error.message);
    }
  }

  async testVideoSearch() {
    console.log('🔍 Testing Video Search...');
    
    try {
      // Test video search
      const searchRequest = {
        query: 'workers without hard hats',
        confidence_threshold: 0.8,
        max_results: 20,
        sort_by: 'relevance'
      };
      
      const searchResults = await axios.post(`${BASE_URL}/api/video/search`, searchRequest);
      this.addResult('Video Search', searchResults.status === 200, searchResults.data);
      
      // Test video summarization
      const summarizeRequest = {
        video_url: 'http://example.com/test-video.mp4',
        query: 'Summarize safety events in this video'
      };
      
      const summarizeResults = await axios.post(`${BASE_URL}/api/video/summarize`, summarizeRequest);
      this.addResult('Video Summarization', summarizeResults.status === 200, summarizeResults.data);
      
    } catch (error) {
      this.addResult('Video Search', false, error.message);
    }
  }

  async testStreamingEndpoints() {
    console.log('📡 Testing Streaming Endpoints...');
    
    try {
      // Test streaming health
      const streamHealth = await axios.get(`${BASE_URL}/api/streams/health`);
      this.addResult('Streaming Health', streamHealth.status === 200, streamHealth.data);
      
      // Test initialize streaming
      const initStreaming = await axios.post(`${BASE_URL}/api/streams/initialize`);
      this.addResult('Initialize Streaming', initStreaming.status === 200, initStreaming.data);
      
      // Test start stream
      const startStream = await axios.post(`${BASE_URL}/api/streams/start/test-camera-1`, {
        protocol: 'webrtc',
        quality: 'medium'
      });
      this.addResult('Start Stream', startStream.status === 200, startStream.data);
      
      // Test get stream info
      const streamInfo = await axios.get(`${BASE_URL}/api/streams/test-camera-1/info`);
      this.addResult('Get Stream Info', streamInfo.status === 200, streamInfo.data);
      
      // Test stop stream
      const stopStream = await axios.post(`${BASE_URL}/api/streams/stop/test-camera-1`);
      this.addResult('Stop Stream', stopStream.status === 200, stopStream.data);
      
    } catch (error) {
      this.addResult('Streaming Endpoints', false, error.message);
    }
  }

  async testWebSocketConnection() {
    console.log('🔌 Testing WebSocket Connection...');
    
    return new Promise((resolve) => {
      try {
        this.ws = new WebSocket(WS_URL);
        let connectionEstablished = false;
        let subscriptionConfirmed = false;
        
        const timeout = setTimeout(() => {
          this.addResult('WebSocket Connection', false, 'Connection timeout');
          resolve();
        }, 5000);
        
        this.ws.on('open', () => {
          connectionEstablished = true;
          
          // Subscribe to channels
          this.ws.send(JSON.stringify({
            type: 'subscribe',
            channels: ['safety_alerts', 'analytics_updates', 'camera_status']
          }));
        });
        
        this.ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            
            if (message.type === 'connection_established') {
              this.addResult('WebSocket Connection Established', true, message.data);
            }
            
            if (message.type === 'subscription_confirmed') {
              subscriptionConfirmed = true;
              this.addResult('WebSocket Subscription', true, message.data);
              
              // Test ping
              this.ws.send(JSON.stringify({ type: 'ping' }));
            }
            
            if (message.type === 'pong') {
              this.addResult('WebSocket Ping/Pong', true, message.data);
              clearTimeout(timeout);
              this.ws.close();
              resolve();
            }
            
          } catch (error) {
            this.addResult('WebSocket Message Parsing', false, error.message);
          }
        });
        
        this.ws.on('error', (error) => {
          this.addResult('WebSocket Connection', false, error.message);
          clearTimeout(timeout);
          resolve();
        });
        
        this.ws.on('close', () => {
          if (connectionEstablished && subscriptionConfirmed) {
            this.addResult('WebSocket Close', true, 'Connection closed gracefully');
          }
          clearTimeout(timeout);
          resolve();
        });
        
      } catch (error) {
        this.addResult('WebSocket Connection', false, error.message);
        resolve();
      }
    });
  }

  async testPerformanceEndpoints() {
    console.log('📊 Testing Performance Endpoints...');
    
    try {
      // Test performance metrics
      const perfMetrics = await axios.get(`${BASE_URL}/api/performance/metrics`);
      this.addResult('Performance Metrics', perfMetrics.status === 200, perfMetrics.data);
      
      // Test mock endpoints
      const mockStatus = await axios.get(`${BASE_URL}/api/mock/status`);
      this.addResult('Mock Status', mockStatus.status === 200, mockStatus.data);
      
      const mockPopulate = await axios.post(`${BASE_URL}/api/mock/populate/quick`);
      this.addResult('Mock Data Population', mockPopulate.status === 200, mockPopulate.data);
      
    } catch (error) {
      this.addResult('Performance Endpoints', false, error.message);
    }
  }

  addResult(testName, passed, data) {
    this.testResults.push({
      test: testName,
      passed,
      data: passed ? '✅' : '❌',
      details: typeof data === 'object' ? JSON.stringify(data, null, 2) : data
    });
    
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`  ${status}: ${testName}`);
  }

  printResults() {
    console.log('\n📋 Test Results Summary:');
    console.log('=' .repeat(50));
    
    const passed = this.testResults.filter(r => r.passed).length;
    const total = this.testResults.length;
    const failedTests = this.testResults.filter(r => !r.passed);
    
    console.log(`Total Tests: ${total}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${total - passed}`);
    console.log(`Success Rate: ${Math.round((passed / total) * 100)}%`);
    
    if (failedTests.length > 0) {
      console.log('\n❌ Failed Tests:');
      failedTests.forEach(test => {
        console.log(`  - ${test.test}: ${test.details}`);
      });
    }
    
    console.log('\n🎉 Test suite completed!');
    
    // Exit with appropriate code
    process.exit(failedTests.length > 0 ? 1 : 0);
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new VideoAnalyticsTest();
  tester.runAllTests().catch(console.error);
}

export default VideoAnalyticsTest;