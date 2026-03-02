import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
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

interface Report {
  id: number;
  area: string;
  complaintType: string;
  status: string;
  latitude: string | null;
  longitude: string | null;
}

export default function AdminMapPage() {
  const { data: reports, isLoading } = useQuery<Report[]>({
    queryKey: ['/api/reports'],
  });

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
      <h1 className="text-2xl font-bold">Geo-Location Map</h1>
      <Card>
        <CardHeader>
          <CardTitle>Complaint Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[600px] w-full rounded-md overflow-hidden relative border">
            <MapContainer center={center} zoom={5} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {reports?.map(report => {
                const lat = parseFloat(report.latitude || "");
                const lng = parseFloat(report.longitude || "");
                
                if (isNaN(lat) || isNaN(lng)) return null;

                return (
                  <Marker key={report.id} position={[lat, lng]}>
                    <Popup>
                      <div className="p-1 space-y-1">
                        <h3 className="font-bold text-sm">{report.area}</h3>
                        <p className="text-xs text-muted-foreground">{report.complaintType}</p>
                        <Badge variant="outline" className="text-[10px]">{report.status}</Badge>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
