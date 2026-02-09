// API response types for the frontend - SecureWatch DC Security Platform

// Monitoring zones (mapped from trucks table for backward compatibility)
export interface Truck {
  id: number;
  truckNumber: string;  // Used as zone identifier
  driverId: number | null;  // Assigned contractor
  vendorId: number | null;  // Outsource company
  status: string;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;  // Security level indicator
  heading: number | null;
  lastUpdate: string | null;
  kpiScore: number | null;  // Compliance score
  location: string | null;
}

// Outsource contractors (mapped from drivers table)
export interface Driver {
  id: number;
  name: string;
  licenseNumber: string;  // Contractor ID / badge number
  phone: string | null;
  email: string | null;
  vendorId: number | null;  // Outsource company
  status: string;
  kpiScore: number | null;  // Compliance score
  totalTrips: number | null;  // Completed work orders
  safetyScore: number | null;
}

// Outsource companies (mapped from vendors table)
export interface Vendor {
  id: number;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  apiEndpoint: string | null;
  apiKey: string | null;
  status: string;
  trucksCount: number | null;  // Active contractors count
}

export interface Camera {
  id: number;
  truckId: number;  // Zone ID
  position: string;
  streamUrl: string | null;
  status: string;
  lastUpdate: string | null;
}

// Security zones (mapped from geofences table)
export interface Geofence {
  id: number;
  name: string;
  type: string;
  coordinates: any;
  radius: number | null;
  isActive: boolean | null;
  alertOnEnter: boolean | null;
  alertOnExit: boolean | null;
}

// Security alerts
export interface Alert {
  id: number;
  truckId: number | null;  // Zone ID
  driverId: number | null;  // Contractor ID
  type: string;
  severity: string;
  title: string;
  description: string | null;
  timestamp: string | null;
  acknowledged: boolean | null;
  resolvedAt: string | null;
}

// Work orders (mapped from trips table)
export interface Trip {
  id: number;
  truckId: number;  // Zone ID
  driverId: number;  // Contractor ID
  startTime: string;
  endTime: string | null;
  startLocation: string | null;
  endLocation: string | null;
  distance: number | null;
  duration: number | null;
  status: string;
  kpiScore: number | null;  // Completion score
}

export interface DashboardStats {
  activeTrucks: number;   // Online cameras
  offlineTrucks: number;  // Offline cameras
  activeDrivers: number;  // Active contractors on-site
  todayAlerts: number;    // Security alerts today
}
