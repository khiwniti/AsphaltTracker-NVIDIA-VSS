import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Video, MapPin, Shield, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface ZoneCardProps {
  zone: {
    id: number;
    truckNumber: string;
    status: string;
    location?: string;
    speed?: number;
    kpiScore?: number;
    lastUpdate?: Date;
  };
}

export default function ZoneCard({ zone }: ZoneCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500/20 text-green-500';
      case 'offline':
        return 'bg-red-500/20 text-red-500';
      case 'idle':
        return 'bg-yellow-500/20 text-yellow-500';
      case 'maintenance':
        return 'bg-blue-500/20 text-blue-500';
      default:
        return 'bg-gray-500/20 text-gray-500';
    }
  };

  const getComplianceColor = (score?: number) => {
    if (!score) return 'text-gray-500';
    if (score >= 90) return 'text-green-500';
    if (score >= 75) return 'text-yellow-500';
    if (score >= 60) return 'text-orange-500';
    return 'text-red-500';
  };

  const getStatusIcon = (status: string) => {
    return <div className={cn("w-2 h-2 rounded-full", status === 'online' ? 'bg-green-500' : status === 'offline' ? 'bg-red-500' : status === 'idle' ? 'bg-yellow-500' : 'bg-blue-500')} />;
  };

  return (
    <Card className="bg-muted border-border hover:border-border/60 transition-colors hover-card">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Camera className="text-primary-foreground" size={16} />
            </div>
            <div>
              <p className="font-semibold text-sm">{zone.truckNumber}</p>
              <p className="text-muted-foreground text-xs">Monitoring Point</p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            {getStatusIcon(zone.status)}
            <span className={cn("text-xs capitalize", getStatusColor(zone.status).split(' ')[1])}>
              {zone.status}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center">
              <MapPin size={12} className="mr-1" />
              Location
            </span>
            <span className="truncate max-w-[120px]" title={zone.location}>
              {zone.location || 'Unassigned'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center">
              <Shield size={12} className="mr-1" />
              Security Level
            </span>
            <span>{zone.speed || 0 > 50 ? 'High' : zone.speed || 0 > 25 ? 'Medium' : 'Standard'}</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center">
              <TrendingUp size={12} className="mr-1" />
              Compliance
            </span>
            <span className={getComplianceColor(zone.kpiScore)}>
              {zone.kpiScore || 0}%
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center space-x-2">
          <Button size="sm" className="flex-1 h-8 text-xs">
            View Cameras
          </Button>
          <Button variant="outline" size="sm" className="h-8 w-8 p-0">
            <Video size={14} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
