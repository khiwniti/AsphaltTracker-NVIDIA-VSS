import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Shield,
  MapPin,
  Video,
  Users,
  Building,
  TrendingUp,
  AlertTriangle,
  Brain,
  Search,
  Activity,
  Eye,
  Zap,
  ClipboardList,
  Lock,
  MonitorCheck
} from "lucide-react";

const navigation = [
  { name: "Operations Center", href: "/", icon: MonitorCheck },
  { name: "Live Monitoring", href: "/live-monitoring", icon: Video, badge: "Live" },
  { name: "CCTV Cameras", href: "/cctv-monitor", icon: Eye },
  { name: "AI Analytics", href: "/ai-analytics", icon: Brain, badge: "AI" },
  { name: "Video Search", href: "/video-analytics", icon: Search },
  { name: "Security Zones", href: "/security-zones", icon: Lock },
  { name: "Contractors", href: "/contractors", icon: Users },
  { name: "Work Orders", href: "/work-orders", icon: ClipboardList },
  { name: "Outsource Companies", href: "/vendors", icon: Building },
  { name: "Security Compliance", href: "/safety-monitoring", icon: Shield, badge: "Live" },
  { name: "Activity Timeline", href: "/activity-timeline", icon: Activity },
  { name: "Security Alerts", href: "/alerts", icon: AlertTriangle },
  { name: "Analytics", href: "/analytics", icon: TrendingUp },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <nav className="w-64 bg-card border-r border-border flex-shrink-0">
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Shield className="text-primary-foreground" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-semibold">SecureWatch</h1>
            <p className="text-muted-foreground text-sm">DC Security Platform</p>
          </div>
        </div>

        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-lg transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <div className="flex items-center space-x-3">
                    <item.icon size={18} />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span className={cn(
                      "px-2 py-1 text-xs rounded-full font-medium",
                      item.badge === "AI"
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                        : item.badge === "Live"
                        ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    )}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
