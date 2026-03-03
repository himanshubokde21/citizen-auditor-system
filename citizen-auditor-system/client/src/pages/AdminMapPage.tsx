import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// Note: In a real app, this should be an environment variable
// For this demo, we'll use a placeholder or public token if available
// If no token is provided, Mapbox will show an error.
const MAPBOX_TOKEN = 'pk.eyJ1IjoiZGVtbyIsImEiOiJjbHRyeHpxbm0wMDRrMmtvNXp3eXp3eXp3In0.demo'; 

interface Report {
  id: number;
  area: string;
  complaintType: string;
  status: string;
  latitude: string | null;
  longitude: string | null;
}

export default function AdminMapPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [lng, setLng] = useState(78.9629);
  const [lat, setLat] = useState(20.5937);
  const [zoom, setZoom] = useState(4);

  const { data: reports, isLoading } = useQuery<Report[]>({
    queryKey: ['/api/reports'],
  });

  useEffect(() => {
    if (!mapContainer.current || isLoading) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [lng, lat],
      zoom: zoom
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    reports?.forEach((report) => {
      const reportLat = parseFloat(report.latitude || "");
      const reportLng = parseFloat(report.longitude || "");
      
      if (isNaN(reportLat) || isNaN(reportLng)) return;

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(
        `<div class="p-1">
          <h3 class="font-bold text-sm">${report.area}</h3>
          <p class="text-xs text-gray-600">${report.complaintType}</p>
          <span class="inline-block px-2 py-0.5 mt-1 text-[10px] border rounded">${report.status}</span>
        </div>`
      );

      new mapboxgl.Marker()
        .setLngLat([reportLng, reportLat])
        .setPopup(popup)
        .addTo(map.current!);
    });

    return () => {
      map.current?.remove();
    };
  }, [isLoading, reports]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-bold">Geo-Location Map (Mapbox)</h1>
      <Card>
        <CardHeader>
          <CardTitle>Complaint Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div ref={mapContainer} className="h-[600px] w-full rounded-md overflow-hidden relative border" />
        </CardContent>
      </Card>
    </div>
  );
}
