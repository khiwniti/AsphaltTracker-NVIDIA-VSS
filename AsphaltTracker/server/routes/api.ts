// Main API Routes
// Core API endpoints for the AsphaltTracker platform

import { Router } from 'express';
import { getPerformanceMetrics } from '../middleware/performance.js';

const router = Router();

// Mock data for existing endpoints
const mockTrucks = [
  {
    id: 1,
    truckNumber: 'TRK-001',
    driverId: 1,
    vendorId: 1,
    status: 'active',
    latitude: 40.7128,
    longitude: -74.0060,
    speed: 45,
    heading: 90,
    lastUpdate: new Date().toISOString(),
    kpiScore: 85,
    location: 'Construction Site A'
  },
  {
    id: 2,
    truckNumber: 'TRK-002',
    driverId: 2,
    vendorId: 1,
    status: 'active',
    latitude: 40.7589,
    longitude: -73.9851,
    speed: 30,
    heading: 180,
    lastUpdate: new Date().toISOString(),
    kpiScore: 92,
    location: 'Construction Site B'
  }
];

const mockDrivers = [
  {
    id: 1,
    name: 'John Smith',
    licenseNumber: 'DL123456',
    phone: '+1-555-0101',
    email: 'john.smith@example.com',
    vendorId: 1,
    status: 'active',
    kpiScore: 88,
    totalTrips: 145,
    safetyScore: 95
  },
  {
    id: 2,
    name: 'Maria Garcia',
    licenseNumber: 'DL789012',
    phone: '+1-555-0102',
    email: 'maria.garcia@example.com',
    vendorId: 1,
    status: 'active',
    kpiScore: 94,
    totalTrips: 167,
    safetyScore: 98
  }
];

const mockVendors = [
  {
    id: 1,
    name: 'ABC Logistics',
    contactPerson: 'Robert Johnson',
    phone: '+1-555-0201',
    email: 'contact@abclogistics.com',
    apiEndpoint: 'https://api.abclogistics.com',
    apiKey: 'abc_key_123',
    status: 'active',
    trucksCount: 25
  }
];

const mockCameras = [
  {
    id: 1,
    truckId: 1,
    position: 'front',
    streamUrl: 'rtsp://camera1.example.com/stream',
    status: 'online',
    lastUpdate: new Date().toISOString()
  },
  {
    id: 2,
    truckId: 1,
    position: 'back',
    streamUrl: 'rtsp://camera2.example.com/stream',
    status: 'online',
    lastUpdate: new Date().toISOString()
  },
  {
    id: 3,
    truckId: 1,
    position: 'left',
    streamUrl: 'rtsp://camera3.example.com/stream',
    status: 'offline',
    lastUpdate: new Date(Date.now() - 300000).toISOString()
  },
  {
    id: 4,
    truckId: 1,
    position: 'right',
    streamUrl: 'rtsp://camera4.example.com/stream',
    status: 'online',
    lastUpdate: new Date().toISOString()
  }
];

const mockAlerts = [
  {
    id: 1,
    truckId: 1,
    driverId: 1,
    type: 'safety_violation',
    severity: 'high',
    title: 'Hard Hat Violation',
    description: 'Worker detected without hard hat near operating equipment',
    timestamp: new Date().toISOString(),
    acknowledged: false,
    resolvedAt: null
  },
  {
    id: 2,
    truckId: 2,
    driverId: 2,
    type: 'speed_violation',
    severity: 'medium',
    title: 'Speed Limit Exceeded',
    description: 'Vehicle exceeded speed limit in construction zone',
    timestamp: new Date(Date.now() - 600000).toISOString(),
    acknowledged: true,
    resolvedAt: new Date(Date.now() - 300000).toISOString()
  }
];

// Dashboard stats endpoint
router.get('/dashboard/stats', (req, res) => {
  const stats = {
    activeTrucks: mockTrucks.filter(t => t.status === 'active').length,
    offlineTrucks: mockTrucks.filter(t => t.status === 'offline').length,
    activeDrivers: mockDrivers.filter(d => d.status === 'active').length,
    todayAlerts: mockAlerts.filter(a => {
      const alertDate = new Date(a.timestamp);
      const today = new Date();
      return alertDate.toDateString() === today.toDateString();
    }).length
  };
  
  res.json(stats);
});

// Trucks endpoints
router.get('/trucks', (req, res) => {
  res.json(mockTrucks);
});

router.get('/trucks/:id', (req, res) => {
  const truck = mockTrucks.find(t => t.id === parseInt(req.params.id));
  if (!truck) {
    return res.status(404).json({ error: 'Truck not found' });
  }
  res.json(truck);
});

router.get('/trucks/:id/cameras', (req, res) => {
  const truckId = parseInt(req.params.id);
  const cameras = mockCameras.filter(c => c.truckId === truckId);
  res.json(cameras);
});

// Drivers endpoints
router.get('/drivers', (req, res) => {
  res.json(mockDrivers);
});

router.get('/drivers/:id', (req, res) => {
  const driver = mockDrivers.find(d => d.id === parseInt(req.params.id));
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }
  res.json(driver);
});

// Vendors endpoints
router.get('/vendors', (req, res) => {
  res.json(mockVendors);
});

router.get('/vendors/:id', (req, res) => {
  const vendor = mockVendors.find(v => v.id === parseInt(req.params.id));
  if (!vendor) {
    return res.status(404).json({ error: 'Vendor not found' });
  }
  res.json(vendor);
});

// Alerts endpoints
router.get('/alerts', (req, res) => {
  res.json(mockAlerts);
});

router.put('/alerts/:id/acknowledge', (req, res) => {
  const alert = mockAlerts.find(a => a.id === parseInt(req.params.id));
  if (!alert) {
    return res.status(404).json({ error: 'Alert not found' });
  }
  
  alert.acknowledged = true;
  res.json(alert);
});

// Performance metrics endpoint
router.get('/performance/metrics', getPerformanceMetrics);

// Mock endpoints for development
router.post('/mock/populate/quick', (req, res) => {
  res.json({
    success: true,
    message: 'Mock data populated successfully',
    data: {
      trucks: mockTrucks.length,
      drivers: mockDrivers.length,
      vendors: mockVendors.length,
      cameras: mockCameras.length,
      alerts: mockAlerts.length
    }
  });
});

router.post('/mock/simulation/start', (req, res) => {
  res.json({
    success: true,
    message: 'Mock simulation started',
    simulation_id: `sim_${Date.now()}`,
    status: 'running'
  });
});

router.get('/mock/status', (req, res) => {
  res.json({
    success: true,
    status: 'active',
    data_sets: {
      trucks: mockTrucks.length,
      drivers: mockDrivers.length,
      vendors: mockVendors.length,
      cameras: mockCameras.length,
      alerts: mockAlerts.length
    },
    last_updated: new Date().toISOString()
  });
});

export default router;