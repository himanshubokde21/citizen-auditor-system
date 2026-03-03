import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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
  const map = useRef<maplibregl.Map | null>(null);

  const { data: reports, isLoading } = useQuery<Report[]>({
    queryKey: ['/api/reports'],
  });

  useEffect(() => {
    if (!mapContainer.current || isLoading) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: [78.9629, 20.5937],
      zoom: 5,
      pitch: 60,
      bearing: -20,
      antialias: true
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      // Add 3D buildings layer
      if (map.current) {
        map.current.addLayer({
          'id': '3d-buildings',
          'source': 'openmaptiles',
          'source-layer': 'building',
          'type': 'fill-extrusion',
          'minzoom': 15,
          'paint': {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': ['get', 'min_height'],
            'fill-extrusion-opacity': 0.7
          }
        });
      }

      reports?.forEach((report) => {
        const reportLat = parseFloat(report.latitude || "");
        const reportLng = parseFloat(report.longitude || "");
        
        if (isNaN(reportLat) || isNaN(reportLng)) return;

        const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
          `<div class="p-1">
            <h3 class="font-bold text-sm">${report.area}</h3>
            <p class="text-xs text-gray-600">${report.complaintType}</p>
            <span class="inline-block px-2 py-0.5 mt-1 text-[10px] border rounded">${report.status}</span>
          </div>`
        );

        new maplibregl.Marker()
          .setLngLat([reportLng, reportLat])
          .setPopup(popup)
          .addTo(map.current!);
      });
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
      <h1 className="text-2xl font-bold">Geo-Location Map (MapLibre)</h1>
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
