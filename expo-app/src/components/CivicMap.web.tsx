import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/tokens';
import { buildLeafletMapHtml, CivicMapMarker } from './mapHtml';

export interface CivicMapProps {
  centerLat: number;
  centerLng: number;
  zoom?: number;
  height?: number;
  markers?: CivicMapMarker[];
  pickerMode?: boolean;
  selectedLat?: number;
  selectedLng?: number;
  onSelectLocation?: (coords: { latitude: number; longitude: number }) => void;
  onSelectMarker?: (complaintId: string) => void;
}

export function CivicMap({
  centerLat,
  centerLng,
  zoom = 13,
  height = 320,
  markers = [],
  pickerMode = false,
  selectedLat,
  selectedLng,
  onSelectLocation,
  onSelectMarker,
}: CivicMapProps) {
  const { mode, colors } = useTheme();

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.type === 'location_pick' && onSelectLocation) {
          onSelectLocation({ latitude: parsed.latitude, longitude: parsed.longitude });
        } else if (parsed?.type === 'marker_select' && onSelectMarker && parsed.complaintId) {
          onSelectMarker(parsed.complaintId);
        }
      } catch {
        // Ignore unrelated postMessage payloads
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onSelectLocation, onSelectMarker]);

  const html = useMemo(
    () =>
      buildLeafletMapHtml({
        centerLat,
        centerLng,
        zoom,
        markers,
        pickerMode,
        selectedLat,
        selectedLng,
        darkMode: mode === 'dark',
      }),
    [centerLat, centerLng, zoom, markers, pickerMode, selectedLat, selectedLng, mode]
  );

  return (
    <View
      style={[
        styles.container,
        {
          height,
          borderColor: colors.borderHairline,
          backgroundColor: colors.bgSurfaceMuted,
        },
      ]}
    >
      <iframe
        title="Community Hero Civic Map"
        srcDoc={html}
        style={{ width: '100%', height: '100%', border: 'none', borderRadius: radius.lg }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
