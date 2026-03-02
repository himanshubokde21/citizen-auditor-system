import React, { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Filter, Map as MapIcon, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// Fix Leaflet icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface Complaint {
  id: number;
  area: string;
  complaintType: string;
  description: string;
  severityScore: number;
  status: string;
  timestamp: string;
  latitude: string | null;
  longitude: string | null;
}

export default function AdminMap() {
  const [viewMode, setViewMode] = useState<'markers' | 'heatmap'>('markers');
  const [filters, setFilters] = useState({
    status: 'all',
    category: 'all',
    severity: 'all'
  });

  const { data: complaints, isLoading } = useQuery<Complaint[]>({
    queryKey: ['/api/admin/complaints'],
  });

  const filteredComplaints = useMemo(() => {
    if (!complaints) return [];
    return complaints.filter(c => {
      const matchStatus = filters.status === 'all' || c.status === filters.status;
      const matchCategory = filters.category === 'all' || c.complaintType === filters.category;
      const matchSeverity = filters.severity === 'all' || 
        (filters.severity === 'high' && c.severityScore > 60) ||
        (filters.severity === 'medium' && c.severityScore > 30 && c.severityScore <= 60) ||
        (filters.severity === 'low' && c.severityScore <= 30);
      return matchStatus && matchCategory && matchSeverity;
    });
  }, [complaints, filters]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const center: [number, number] = [20.5937, 78.9629]; // Center of India

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">Admin Geo-Location Map</h1>
        <div className="flex items-center gap-2">
          <Button 
            variant={viewMode === 'markers' ? 'default' : 'outline'} 
            onClick={() => setViewMode('markers')}
            size="sm"
          >
            <MapIcon className="w-4 h-4 mr-2" /> Marker View
          </Button>
          <Button 
            variant={viewMode === 'heatmap' ? 'default' : 'outline'} 
            onClick={() => setViewMode('heatmap')}
            size="sm"
          >
            <Layers className="w-4 h-4 mr-2" /> Heatmap View
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Filter className="w-4 h-4 mr-2" /> Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Report Sent">Report Sent</SelectItem>
                  <SelectItem value="Received">Received</SelectItem>
                  <SelectItem value="Work Completed">Work Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={filters.category} onValueChange={(v) => setFilters(f => ({ ...f, category: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Road">Road</SelectItem>
                  <SelectItem value="Garbage">Garbage</SelectItem>
                  <SelectItem value="Water">Water</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Severity</label>
              <Select value={filters.severity} onValueChange={(v) => setFilters(f => ({ ...f, severity: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="high">High ({">"}60)</SelectItem>
                  <SelectItem value="medium">Medium (31-60)</SelectItem>
                  <SelectItem value="low">Low ({"<="}30)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <div className="h-[600px] w-full rounded-md overflow-hidden relative">
            <MapContainer center={center} zoom={5} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {viewMode === 'markers' ? (
                <MarkerClusterGroup>
                  {filteredComplaints.map(complaint => {
                    const lat = parseFloat(complaint.latitude || "20");
                    const lng = parseFloat(complaint.longitude || "78");
                    return (
                      <Marker key={complaint.id} position={[lat, lng]}>
                        <Popup>
                          <div className="p-2 space-y-2">
                            <h3 className="font-bold text-sm">{complaint.area}</h3>
                            <p className="text-xs text-muted-foreground">{complaint.complaintType}</p>
                            <div className="flex gap-2">
                              <Badge variant="outline">{complaint.status}</Badge>
                              <Badge variant={complaint.severityScore > 60 ? "destructive" : "secondary"}>
                                Score: {complaint.severityScore}
                              </Badge>
                            </div>
                            <p className="text-xs line-clamp-2">{complaint.description}</p>
                            <Button 
                              size="sm" 
                              className="w-full mt-2" 
                              variant="outline"
                              onClick={() => window.location.href = `/report/${complaint.id}`}
                            >
                              View Full Complaint
                            </Button>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MarkerClusterGroup>
              ) : (
                 <HeatmapLayer points={filteredComplaints} />
              )}
            </MapContainer>
            
            {viewMode === 'heatmap' && (
              <div className="absolute bottom-4 right-4 bg-white/90 p-2 rounded shadow text-xs z-[1000]">
                <p className="font-bold mb-1">Density Intensity</p>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div> <span>Low</span>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div> <span>Medium</span>
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div> <span>High</span>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function HeatmapLayer({ points }: { points: Complaint[] }) {
  const map = useMap();
  
  React.useEffect(() => {
    // Basic heatmap implementation using circles as Leaflet heatmap plugin requires external scripts often
    // For a real production app, we'd use 'leaflet.heat'
    const layers: L.Circle[] = [];
    points.forEach(p => {
      const lat = parseFloat(p.latitude || "20");
      const lng = parseFloat(p.longitude || "78");
      const circle = L.circle([lat, lng], {
        color: p.severityScore > 60 ? 'red' : p.severityScore > 30 ? 'yellow' : 'blue',
        fillColor: p.severityScore > 60 ? '#f03' : p.severityScore > 30 ? '#ff0' : '#00f',
        fillOpacity: 0.5,
        radius: 50000 // Large radius for heatmap effect
      }).addTo(map);
      layers.push(circle);
    });

    return () => {
      layers.forEach(l => map.removeLayer(l));
    };
  }, [map, points]);

  return null;
}
