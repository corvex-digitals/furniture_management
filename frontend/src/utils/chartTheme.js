import { useTheme } from '../context/ThemeContext';

/**
 * Admin chart colours (validated with the dataviz palette checks for light and dark surfaces).
 * - single: one-series charts use the brand copper
 * - series: categorical identity, fixed order (never cycled by index)
 * - status: reserved for good / warning / critical — always shown with a legend or label
 */
const LIGHT = {
  single: '#A8582A',
  series: ['#A8582A', '#2a78d6', '#1baf7a', '#eda100'],
  status: { good: '#16a34a', warning: '#ca8a04', critical: '#dc2626', neutral: '#A8A29E' },
  grid: '#E7E5E4',
  axis: '#78716C',
  tooltip: { backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: '8px', color: '#1C1917', boxShadow: '0 4px 12px rgba(28,25,23,0.08)' },
};

const DARK = {
  single: '#C0703C',
  series: ['#C0703C', '#3987e5', '#199e70', '#c98500'],
  status: { good: '#22c55e', warning: '#eab308', critical: '#ef4444', neutral: '#78716C' },
  grid: '#44403C',
  axis: '#A8A29E',
  tooltip: { backgroundColor: '#1C1917', border: '1px solid #44403C', borderRadius: '8px', color: '#F5F5F4' },
};

export const useChartTheme = () => (useTheme().isDark ? DARK : LIGHT);

/** Order / payment / production / stock statuses → status colour (by entity, not position). */
export const statusColor = (theme, name) => {
  const s = theme.status;
  const map = {
    // Orders
    OrderSubmitted: s.neutral,
    PaymentConfirmed: theme.series[0],
    UnderProcess: s.warning,
    Completed: s.good,
    ReadyForDelivery: theme.series[1],
    Delivered: s.good,
    Cancelled: s.critical,
    // Payments
    Pending: s.warning,
    Failed: s.critical,
    // Production
    'Under Process': s.warning,
    Rejected: s.critical,
    // Stock
    'Normal Stock': s.good,
    'Low Stock': s.critical,
  };
  return map[name] || s.neutral;
};
