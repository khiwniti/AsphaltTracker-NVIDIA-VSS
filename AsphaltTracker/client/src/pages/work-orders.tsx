import { useState } from "react";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, ClipboardList, Clock, CheckCircle, AlertTriangle, Wrench, User, MapPin, Calendar } from "lucide-react";

const taskTypes = [
  { value: 'facility_repair', label: 'Facility Repair', color: 'bg-orange-500/20 text-orange-500' },
  { value: 'machine_maintenance', label: 'Machine Maintenance', color: 'bg-blue-500/20 text-blue-500' },
  { value: 'network_cabling', label: 'Network Cabling', color: 'bg-purple-500/20 text-purple-500' },
  { value: 'hvac_service', label: 'HVAC Service', color: 'bg-cyan-500/20 text-cyan-500' },
  { value: 'electrical_work', label: 'Electrical Work', color: 'bg-yellow-500/20 text-yellow-500' },
  { value: 'security_upgrade', label: 'Security Upgrade', color: 'bg-red-500/20 text-red-500' },
  { value: 'cleaning', label: 'Cleaning Service', color: 'bg-green-500/20 text-green-500' },
  { value: 'general', label: 'General Maintenance', color: 'bg-gray-500/20 text-gray-500' },
];

export default function WorkOrders() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: workOrders, isLoading } = useQuery({
    queryKey: ['/api/trips'],
    refetchInterval: 30000,
  });

  const filteredOrders = workOrders?.filter((order: any) => {
    const matchesSearch = (order.startLocation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (order.endLocation || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'in_progress':
        return <Badge className="bg-blue-500/20 text-blue-500">In Progress</Badge>;
      case 'completed':
        return <Badge className="bg-green-500/20 text-green-500">Completed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500/20 text-yellow-500">Pending</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-500/20 text-red-500">Cancelled</Badge>;
      default:
        return <Badge className="bg-gray-500/20 text-gray-500">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header
          title="Work Orders"
          subtitle="Track outsource maintenance and repair tasks"
        />
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const totalOrders = workOrders?.length || 0;
  const activeOrders = workOrders?.filter((o: any) => o.status === 'in_progress').length || 0;
  const completedOrders = workOrders?.filter((o: any) => o.status === 'completed').length || 0;
  const pendingOrders = workOrders?.filter((o: any) => o.status === 'pending' || !o.endTime).length || 0;

  return (
    <div className="min-h-screen bg-background">
      <Header
        title="Work Orders"
        subtitle="Track outsource maintenance and repair tasks"
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <ClipboardList className="text-primary" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">Total Orders</p>
                  <p className="text-2xl font-bold">{totalOrders}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Wrench className="text-blue-500" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">In Progress</p>
                  <p className="text-2xl font-bold text-blue-500">{activeOrders}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="text-green-500" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-500">{completedOrders}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="text-yellow-500" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold text-yellow-500">{pendingOrders}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="relative w-64">
              <Input
                type="text"
                placeholder="Search work orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button>
            <Plus size={16} className="mr-2" />
            Create Work Order
          </Button>
        </div>

        <div className="space-y-4">
          {filteredOrders.map((order: any) => {
            const taskType = taskTypes[Math.floor(order.id % taskTypes.length)];
            return (
              <Card key={order.id} className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${taskType.color}`}>
                        <Wrench size={20} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="text-lg font-semibold">WO-{String(order.id).padStart(4, '0')}</h3>
                          {getStatusBadge(order.status)}
                          <Badge variant="outline">{taskType.label}</Badge>
                        </div>
                        <p className="text-muted-foreground text-sm mb-3">
                          {order.startLocation || 'Server Room A'} - {taskType.label}
                        </p>
                        <div className="flex items-center space-x-6 text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <MapPin size={14} />
                            <span>{order.endLocation || 'Data Center Floor 2'}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <User size={14} />
                            <span>Contractor #{order.driverId || 'Unassigned'}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar size={14} />
                            <span>{order.startTime ? new Date(order.startTime).toLocaleDateString() : 'Not scheduled'}</span>
                          </div>
                          {order.duration && (
                            <div className="flex items-center space-x-1">
                              <Clock size={14} />
                              <span>{Math.round(order.duration / 60)} hrs</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="outline">View Details</Button>
                      <Button size="sm" variant="outline">CCTV Verify</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredOrders.length === 0 && (
            <div className="text-center py-12">
              <ClipboardList size={48} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No work orders found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
