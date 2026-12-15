import { useWindowDimensions } from "react-native";

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isNarrow = width < 360;
  const isTablet = width >= 680;
  const isDesktop = width >= 1024;

  const horizontalPadding = isNarrow ? 12 : isTablet ? 24 : 16;
  const contentMaxWidth = isDesktop ? 880 : isTablet ? 700 : width;

  const kpiColumns = isDesktop ? 4 : isNarrow ? 1 : 2;
  const interestColumns = width >= 860 ? 5 : width >= 600 ? 3 : 2;
  const planColumns = width >= 840 ? 3 : 1;

  function gridItemPercent(columns: number, gap = 10): `${number}%` {
    if (columns <= 1) return "100%";
    const usable = Math.max(240, Math.min(width, contentMaxWidth) - horizontalPadding * 2);
    const cardPx = (usable - gap * (columns - 1)) / columns;
    const pct = Math.max(18, Math.floor((cardPx / usable) * 1000) / 10);
    return `${pct}%`;
  }

  return {
    width,
    height,
    isNarrow,
    isTablet,
    isDesktop,
    horizontalPadding,
    contentMaxWidth,
    kpiColumns,
    interestColumns,
    planColumns,
    gridItemPercent,
  };
}
