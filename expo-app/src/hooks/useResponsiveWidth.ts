import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/**
 * Returns window width that matches SSR initial layout during first web hydration
 * so React 19 hydrateRoot never hits responsive-layout mismatch warnings (#418).
 */
export function useResponsiveWidth(ssrFallbackWidth = 1200): number {
  const { width } = useWindowDimensions();
  const [mounted, setMounted] = useState(Platform.OS !== 'web');

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return ssrFallbackWidth;
  }
  return width;
}
