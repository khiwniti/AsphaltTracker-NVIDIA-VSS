import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Users, 
  HardHat,
  Eye,
  Activity,
  Clock,
  MapPin,
  Camera,
  Zap
} from "lucide-react";

interface SafetyAlert {
  id: string;
  type: 'ppe_violation' | 'unsafe_behavior' | 'restricted_area' | 'equipment_misuse';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  location: string;
  timestamp: string;
  cameraId: string;
  confidence: number;
  status: 'active' | 'acknowledged' | 'resolved';
  imageUrl?: string;
}

interface SafetyMetrics {
  overallScore: number;
  ppeCompliance: number;
  safetyZoneCompliance: number;
  incidentCount: number;
  activeWorkers: number;
  monitoredAreas: number;
}

export default function SafetyMonitoring() {
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [metrics, setMetrics] = useState<SafetyMetrics>({
    overallScore: 87,
    ppeCompliance: 92,
    safetyZoneCompliance: 85,
    incidentCount: 3,
    activeWorkers: 24,
    monitoredAreas: 8
  });
  const [selectedAlert, setSelectedAlert] = useState<SafetyAlert | null>(null);
  const [isLiveMode, setIsLiveMode] = useState(true);

  useEffect(() => {
    // Fetch initial safety data
    fetchSafetyAlerts();
    fetchSafetyMetrics();

    // Set up real-time updates
    const interval = setInterval(() => {
      if (isLiveMode) {
        fetchSafetyAlerts();
        fetchSafetyMetrics();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isLiveMode]);

  const fetchSafetyAlerts = async () => {
    try {
      // Mock data - replace with actual API call
      const mockAlerts: SafetyAlert[] = [
        {
          id: "alert_001",
          type: "ppe_violation",
          severity: "high",
          description: "Unauthorized person detected in restricted server room",
          location: "Server Room A - Rack 3",
          timestamp: new Date(Date.now() - 300000).toISOString(),
          cameraId: "CAM_001",
          confidence: 0.94,
          status: "active"
        },
        {
          id: "alert_002",
          type: "unsafe_behavior",
          severity: "medium",
          description: "Contractor accessing non-authorized equipment rack",
          location: "Cooling Plant - Section 1",
          timestamp: new Date(Date.now() - 600000).toISOString(),
          cameraId: "CAM_003",
          confidence: 0.87,
          status: "acknowledged"
        },
        {
          id: "alert_003",
          type: "restricted_area",
          severity: "critical",
          description: "Unregistered individual in power distribution area",
          location: "Power Room - UPS Area",
          timestamp: new Date(Date.now() - 900000).toISOString(),
          cameraId: "CAM_005",
          confidence: 0.91,
          status: "active"
        }
      ];
      setAlerts(mockAlerts);
    } catch (error) {
      console.error("Failed to fetch safety alerts:", error);
    }
  };

  const fetchSafetyMetrics = async () => {
    try {
      // Mock data - replace with actual API call
      const mockMetrics: SafetyMetrics = {
        overallScore: 87 + Math.floor(Math.random() * 6) - 3,
        ppeCompliance: 92 + Math.floor(Math.random() * 6) - 3,
        safetyZoneCompliance: 85 + Math.floor(Math.random() * 6) - 3,
        incidentCount: 3,
        activeWorkers: 24 + Math.floor(Math.random() * 6) - 3,
        monitoredAreas: 8
      };
      setMetrics(mockMetrics);
    } catch (error) {
      console.error("Failed to fetch safety metrics:", error);
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    try {
      // Update alert status
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId 
          ? { ...alert, status: 'acknowledged' }
          : alert
      ));
    } catch (error) {
      console.error("Failed to acknowledge alert:", error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      // Update alert status
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId 
          ? { ...alert, status: 'resolved' }
          : alert
      ));
    } catch (error) {
      console.error("Failed to resolve alert:", error);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'acknowledged': return <Eye className="h-4 w-4 text-yellow-500" />;
      case 'resolved': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <XCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const activeAlerts = alerts.filter(alert => alert.status === 'active');
  const acknowledgedAlerts = alerts.filter(alert => alert.status === 'acknowledged');

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Security Compliance</h2>
          <p className="text-muted-foreground">
            Real-time AI-powered security & access compliance monitoring
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={isLiveMode ? "default" : "secondary"} className="flex items-center gap-1">
            <Zap className="h-3 w-3" />
            {isLiveMode ? "Live" : "Paused"}
          </Badge>
          <Button
            variant="outline"
            onClick={() => setIsLiveMode(!isLiveMode)}
          >
            {isLiveMode ? "Pause" : "Resume"} Live Updates
          </Button>
        </div>
      </div>

      {/* Safety Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Security Score</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.overallScore}%</div>
            <Progress value={metrics.overallScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Access Compliance</CardTitle>
            <HardHat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.ppeCompliance}%</div>
            <Progress value={metrics.ppeCompliance} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Contractors</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeWorkers}</div>
            <p className="text-xs text-muted-foreground">
              Across {metrics.monitoredAreas} monitored areas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security Incidents</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{activeAlerts.length}</div>
            <p className="text-xs text-muted-foreground">
              Require immediate attention
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts Banner */}
      {activeAlerts.length > 0 && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-700">
            <strong>{activeAlerts.length} active safety alert{activeAlerts.length > 1 ? 's' : ''}</strong> requiring immediate attention.
          </AlertDescription>
        </Alert>
      )}

      {/* Safety Alerts and Details */}
      <Tabs defaultValue="alerts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="alerts">Security Alerts</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="compliance">Access Compliance Report</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Alerts List */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Security Alerts</CardTitle>
                <CardDescription>
                  AI-detected safety violations and incidents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      selectedAlert?.id === alert.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedAlert(alert)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(alert.status)}
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <h4 className="font-medium mt-2">{alert.description}</h4>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3" />
                        <span>{alert.location}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Camera className="h-3 w-3" />
                        <span>{alert.cameraId}</span>
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-xs text-muted-foreground">
                        Confidence: {Math.round(alert.confidence * 100)}%
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Alert Details */}
            <Card>
              <CardHeader>
                <CardTitle>Alert Details</CardTitle>
                <CardDescription>
                  {selectedAlert ? "Detailed information and actions" : "Select an alert to view details"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedAlert ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Badge className={getSeverityColor(selectedAlert.severity)}>
                        {selectedAlert.severity.toUpperCase()}
                      </Badge>
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(selectedAlert.status)}
                        <span className="text-sm capitalize">{selectedAlert.status}</span>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium">{selectedAlert.description}</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Detected by AI with {Math.round(selectedAlert.confidence * 100)}% confidence
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Location:</span>
                        <p className="text-muted-foreground">{selectedAlert.location}</p>
                      </div>
                      <div>
                        <span className="font-medium">Camera:</span>
                        <p className="text-muted-foreground">{selectedAlert.cameraId}</p>
                      </div>
                      <div>
                        <span className="font-medium">Time:</span>
                        <p className="text-muted-foreground">
                          {new Date(selectedAlert.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Type:</span>
                        <p className="text-muted-foreground capitalize">
                          {selectedAlert.type.replace('_', ' ')}
                        </p>
                      </div>
                    </div>

                    {selectedAlert.imageUrl && (
                      <div>
                        <span className="font-medium">Evidence:</span>
                        <img 
                          src={selectedAlert.imageUrl} 
                          alt="Alert evidence"
                          className="mt-2 rounded-lg border w-full"
                        />
                      </div>
                    )}

                    <div className="flex space-x-2">
                      {selectedAlert.status === 'active' && (
                        <Button
                          onClick={() => acknowledgeAlert(selectedAlert.id)}
                          variant="outline"
                          size="sm"
                        >
                          Acknowledge
                        </Button>
                      )}
                      {selectedAlert.status !== 'resolved' && (
                        <Button
                          onClick={() => resolveAlert(selectedAlert.id)}
                          size="sm"
                        >
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a security alert to view detailed information</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security Analytics</CardTitle>
              <CardDescription>
                Trends and insights from AI-powered safety monitoring
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-8">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Security analytics dashboard coming soon</p>
                <p className="text-sm">Real-time trends, patterns, and predictive insights</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Compliance Report</CardTitle>
              <CardDescription>
                Access compliance metrics and regulatory reporting
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-8">
                <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Compliance reporting dashboard coming soon</p>
                <p className="text-sm">Automated compliance tracking and reporting</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}