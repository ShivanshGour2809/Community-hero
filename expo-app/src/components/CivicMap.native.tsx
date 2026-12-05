import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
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
  height = 300,
  markers = [],
  pickerMode = false,
  selectedLat,
  selectedLng,
  onSelectLocation,
  onSelectMarker,
}: CivicMapProps) {
  const { mode, colors } = useTheme();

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

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data);
      if (parsed?.type === 'location_pick' && onSelectLocation) {
        onSelectLocation({ latitude: parsed.latitude, longitude: parsed.longitude });
      } else if (parsed?.type === 'marker_select' && onSelectMarker && parsed.complaintId) {
        onSelectMarker(parsed.complaintId);
      }
    } catch {
      // ignore non-JSON messages
    }
  };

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
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        style={{ flex: 1, backgroundColor: 'transparent' }}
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
