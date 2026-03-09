import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Filter, Map as MapIcon, Layers, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const [viewMode, setViewMode] = useState<'markers' | 'heatmap'>('markers');
  const [filters, setFilters] = useState({
    status: 'all',
    category: 'all',
    severity: 'all'
  });

  const { data: complaints, isLoading, refetch, isFetching } = useQuery<Complaint[]>({
    queryKey: ['/api/admin/complaints'],
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
  });

  // Extract unique categories from complaints data
  const categories = React.useMemo(() => {
    if (!complaints) return [];
    const uniqueCategories = Array.from(new Set(complaints.map(c => c.complaintType)));
    return uniqueCategories.sort();
  }, [complaints]);

  // Extract unique statuses from complaints data
  const statuses = React.useMemo(() => {
    if (!complaints) return [];
    const uniqueStatuses = Array.from(new Set(complaints.map(c => c.status)));
    return uniqueStatuses.sort();
  }, [complaints]);

  const filteredComplaints = React.useMemo(() => {
    if (!complaints) return [];
    return complaints.filter(c => {
      const matchStatus = filters.status === 'all' || c.status === filters.status;
      const matchCategory = filters.category === 'all' || c.complaintType === filters.category;
      const matchSeverity = filters.severity === 'all' || 
        (filters.severity === 'high' && c.severityScore > 70) ||
        (filters.severity === 'medium' && c.severityScore > 35 && c.severityScore <= 70) ||
        (filters.severity === 'low' && c.severityScore <= 35);
      return matchStatus && matchCategory && matchSeverity;
    });
  }, [complaints, filters]);

  useEffect(() => {
    if (!mapContainer.current || isLoading) return;

    if (map.current) {
      // Map already initialized, just update it
      updateMapLayers();
      return;
    }

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: [78.9629, 20.5937],
      zoom: 5,
      pitch: 60,
      bearing: -20,
      antialias: true
    });

    map.current.on('load', () => {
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
      updateMapLayers();
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [isLoading]);

  useEffect(() => {
    if (map.current && map.current.loaded()) {
      updateMapLayers();
    }
  }, [filteredComplaints, viewMode]);

  const updateMapLayers = () => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(m => m.remove());
    markers.current = [];

    // Remove heatmap layers if they exist
    if (map.current.getLayer('complaints-heat')) map.current.removeLayer('complaints-heat');
    if (map.current.getSource('complaints')) map.current.removeSource('complaints');

    if (viewMode === 'markers') {
      filteredComplaints.forEach(c => {
        const lat = parseFloat(c.latitude || "");
        const lng = parseFloat(c.longitude || "");
        if (isNaN(lat) || isNaN(lng)) return;

        const severityColor = c.severityScore > 70 ? '#ef4444' : 
                              c.severityScore > 35 ? '#eab308' : '#22c55e';

        const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
          `<div class="p-2 space-y-1">
            <h3 class="font-bold text-sm">${c.area}</h3>
            <p class="text-xs text-gray-500">${c.complaintType}</p>
            <div class="flex gap-1">
              <span class="px-1.5 py-0.5 text-[10px] border rounded">${c.status}</span>
              <span class="px-1.5 py-0.5 text-[10px] bg-gray-100 rounded">Score: ${c.severityScore}/100</span>
            </div>
            <p class="text-[10px] line-clamp-2 mt-1">${c.description}</p>
          </div>`
        );

        const el = document.createElement('div');
        el.style.width = '24px';
        el.style.height = '24px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = severityColor;
        el.style.border = '3px solid white';
        el.style.cursor = 'pointer';

        const marker = new maplibregl.Marker({element: el})
          .setLngLat([lng, lat])
          .setPopup(popup)
          .addTo(map.current!);
        markers.current.push(marker);
      });
    } else {
      const geojson: any = {
        type: 'FeatureCollection',
        features: filteredComplaints.map(c => ({
          type: 'Feature',
          properties: { intensity: c.severityScore / 100 },
          geometry: {
            type: 'Point',
            coordinates: [parseFloat(c.longitude || "0"), parseFloat(c.latitude || "0")]
          }
        }))
      };

      map.current.addSource('complaints', {
        type: 'geojson',
        data: geojson
      });

      map.current.addLayer({
        id: 'complaints-heat',
        type: 'heatmap',
        source: 'complaints',
        paint: {
          'heatmap-weight': ['get', 'intensity'],
          'heatmap-intensity': 1,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(33,102,172,0)',
            0.2, 'rgb(103,169,207)',
            0.4, 'rgb(209,229,240)',
            0.6, 'rgb(253,219,199)',
            0.8, 'rgb(239,138,98)',
            1, 'rgb(178,24,43)'
          ],
          'heatmap-radius': 30,
          'heatmap-opacity': 0.8
        }
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Geo-Location Map</h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time complaint visualization with live updates</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            size="sm"
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            variant={viewMode === 'markers' ? 'default' : 'outline'} 
            onClick={() => setViewMode('markers')}
            size="sm"
          >
            <MapIcon className="w-4 h-4 mr-2" /> Markers
          </Button>
          <Button 
            variant={viewMode === 'heatmap' ? 'default' : 'outline'} 
            onClick={() => setViewMode('heatmap')}
            size="sm"
          >
            <Layers className="w-4 h-4 mr-2" /> Heatmap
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
                  {statuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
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
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-2">
                {filteredComplaints.length} complaint{filteredComplaints.length !== 1 ? 's' : ''} shown
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Severity</label>
              <Select value={filters.severity} onValueChange={(v) => setFilters(f => ({ ...f, severity: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="high">High ({">"}70)</SelectItem>
                  <SelectItem value="medium">Medium (36-70)</SelectItem>
                  <SelectItem value="low">Low ({"≤"}35)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <div ref={mapContainer} className="h-[600px] w-full rounded-md overflow-hidden relative border" />
          {isFetching && (
            <div className="absolute top-4 right-4 bg-white/90 px-3 py-2 rounded-lg flex items-center gap-2 text-sm shadow-sm">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Updating map...</span>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
