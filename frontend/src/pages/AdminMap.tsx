import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Filter, Map as MapIcon, Layers, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCurrentUser } from '@/hooks/use-user-profile';
import { shouldContinuePolling } from '@/lib/queryClient';

interface Complaint {
  id: number;
  area: string;
  complaintType: string;
  description: string;
  severityScore: number;
  status: string;
  timestamp: string;
  latitude: number | null;
  longitude: number | null;
}

export default function AdminMap() {
  const { t } = useLanguage();
  const { data: userData } = useCurrentUser();
  const isAdmin = userData?.profile?.role === "admin";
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
    queryKey: ['/api/reports'],
    enabled: isAdmin,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => shouldContinuePolling(query.state.error) ? 30000 : false,
  });


  const categories = React.useMemo(() => {
    if (!complaints) return [];
    return Array.from(new Set(complaints.map(c => c.complaintType))).sort();
  }, [complaints]);

  const statuses = React.useMemo(() => {
    if (!complaints) return [];
    return Array.from(new Set(complaints.map(c => c.status))).sort();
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

  // Keep a ref so the map 'load' callback always sees fresh data
  const filteredRef = useRef(filteredComplaints);
  const viewModeRef = useRef(viewMode);
  useEffect(() => { filteredRef.current = filteredComplaints; }, [filteredComplaints]);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);

  // Initialize map once data arrives
  useEffect(() => {
    if (!mapContainer.current || isLoading) return;
    if (map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: [78.9629, 20.5937],
      zoom: 5,
      pitch: 30,
      bearing: 0,
    });

    map.current.on('load', () => {
      updateMapLayers(filteredRef.current, viewModeRef.current);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [isLoading]);

  // Re-render markers/heatmap whenever filters or viewMode change
  useEffect(() => {
    if (map.current?.loaded()) {
      updateMapLayers(filteredComplaints, viewMode);
    }
  }, [filteredComplaints, viewMode]);

  const getStatusColor = (status: string) => {
    const statusColorMap: Record<string, { bg: string; text: string }> = {
      "Report Sent": { bg: "#FCE7C4", text: "#743A1B" },
      "Received": { bg: "#E4E3F6", text: "#33377A" },
      "Admin Verified": { bg: "#C6C5E9", text: "#23265E" },
      "Budget Allocated": { bg: "#F8D18A", text: "#4F291B" },
      "Contractor Selected": { bg: "#FFF6E7", text: "#9A4F1F" },
      "Work Started": { bg: "#dcfce7", text: "#166534" },
      "Work Completed": { bg: "#33377A", text: "#F3E9D7" },
      "Feedback Submitted": { bg: "#AEB3E0", text: "#1E2150" }
    };
    return statusColorMap[status] || { bg: "#F3E9D7", text: "#1E2150" };
  };

  const getSeverityColor = (score: number) => {
    if (score > 70) return { bg: "#fee2e2", text: "#991b1b" };
    if (score > 35) return { bg: "#fef3c7", text: "#92400e" };
    return { bg: "#dcfce7", text: "#166534" };
  };

  const updateMapLayers = (data: Complaint[], mode: 'markers' | 'heatmap') => {
    if (!map.current) return;

    markers.current.forEach(m => m.remove());
    markers.current = [];

    if (map.current.getLayer('complaints-heat')) map.current.removeLayer('complaints-heat');
    if (map.current.getSource('complaints')) map.current.removeSource('complaints');

    if (mode === 'markers') {
      data.forEach(c => {
        const lat = c.latitude;
        const lng = c.longitude;
        if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) return;

        const severityMarkerColor = c.severityScore > 70 ? '#ef4444' : 
                                    c.severityScore > 35 ? '#eab308' : '#22c55e';
        
        const statusColor = getStatusColor(c.status);
        const severityColor = getSeverityColor(c.severityScore);

        const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
          `<div style="padding: 8px; display: flex; flex-direction: column; gap: 4px; font-family: system-ui, -apple-system, sans-serif; background: #F3E9D7; color: #1E2150; border-radius: 8px;">
            <h3 style="font-weight: bold; font-size: 14px; margin: 0;">${c.area}</h3>
            <p style="font-size: 12px; color: #5359A9; margin: 0;">${c.complaintType}</p>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <span style="padding: 3px 8px; font-size: 10px; background-color: ${statusColor.bg}; color: ${statusColor.text}; border-radius: 4px; font-weight: 500;">${c.status}</span>
              <span style="padding: 3px 8px; font-size: 10px; background-color: ${severityColor.bg}; color: ${severityColor.text}; border-radius: 4px; font-weight: 600;">Score: ${c.severityScore}/100</span>
            </div>
            <p style="font-size: 10px; margin: 4px 0 0 0; color: #33377A; line-height: 1.3;">${c.description.substring(0, 60)}${c.description.length > 60 ? '...' : ''}</p>
          </div>`
        );

        const el = document.createElement('div');
        el.style.width = '24px';
        el.style.height = '24px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = severityMarkerColor;
        el.style.border = '3px solid #F3E9D7';
        el.style.cursor = 'pointer';
        el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';

        const marker = new maplibregl.Marker({element: el})
          .setLngLat([lng, lat])
          .setPopup(popup)
          .addTo(map.current!);
        markers.current.push(marker);
      });
    } else {
      const geojson: GeoJSON.FeatureCollection<GeoJSON.Point, { intensity: number }> = {
        type: 'FeatureCollection',
        features: data
          .filter(c => c.latitude !== null && c.longitude !== null)
          .map(c => ({
            type: 'Feature',
            properties: { intensity: c.severityScore / 100 },
            geometry: {
              type: 'Point',
              coordinates: [c.longitude!, c.latitude!]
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
            0, 'rgba(30,33,80,0)',
            0.2, 'rgb(83,89,169)',
            0.4, 'rgb(174,179,224)',
            0.6, 'rgb(248,209,138)',
            0.8, 'rgb(242,163,58)',
            1, 'rgb(154,79,31)'
          ],
          'heatmap-radius': 30,
          'heatmap-opacity': 0.8
        }
      });
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
        Admin map data is available after signing in as an administrator.
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold">{t("geoLocationMap")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("realtimeVisualization")}</p>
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
            {t("refresh")}
          </Button>
          <Button 
            variant={viewMode === 'markers' ? 'default' : 'outline'} 
            onClick={() => setViewMode('markers')}
            size="sm"
          >
            <MapIcon className="w-4 h-4 mr-2" /> {t("markers")}
          </Button>
          <Button 
            variant={viewMode === 'heatmap' ? 'default' : 'outline'} 
            onClick={() => setViewMode('heatmap')}
            size="sm"
          >
            <Layers className="w-4 h-4 mr-2" /> {t("heatmap")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Filter className="w-4 h-4 mr-2" /> {t("filtersLabel")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("status")}</label>
              <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("allStatuses")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allStatuses")}</SelectItem>
                  {statuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("category")}</label>
              <Select value={filters.category} onValueChange={(v) => setFilters(f => ({ ...f, category: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("allCategories")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allCategories")}</SelectItem>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-2">
                {filteredComplaints.length} {t("complaintsShown")}
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("severity")}</label>
              <Select value={filters.severity} onValueChange={(v) => setFilters(f => ({ ...f, severity: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("allSeverity")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allSeverity")}</SelectItem>
                  <SelectItem value="high">{t("high")} ({">"}70)</SelectItem>
                  <SelectItem value="medium">{t("medium")} (36-70)</SelectItem>
                  <SelectItem value="low">{t("low")} ({"≤"}35)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 relative">
          <div ref={mapContainer} className="h-[600px] w-full rounded-md overflow-hidden relative border" />
          {isFetching && (
            <div className="absolute top-4 right-4 bg-white/90 px-3 py-2 rounded-lg flex items-center gap-2 text-sm shadow-sm">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{t("updatingMap")}</span>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
