import { useState, useEffect } from 'react';
import ExecutiveDashboard from './ExecutiveDashboard';
import DashboardCards from '../../core/dashboard/DashboardCards';
import DashboardCharts from '../../core/dashboard/DashboardCharts';
import { getDashboardDataFromAPI } from '../../core/dashboard/dashboardService';
import GlassCard from '../../../components/common/GlassCard';
import Button from '../../../components/common/Button';
import PageBar, { RefreshButton } from '../../../components/common/PageBar';
import { RefreshCw, Shield, LayoutGrid, BarChart3 } from '../../../components/icons';

/**
 * Admin Dashboard Page
 * Displays dashboard for Admin role users
 * Access: Admin only
 * Features: Executive Dashboard (System Overview) and Operational Dashboard
 */
const AdminDashboardPage = () => {
  const [viewMode, setViewMode] = useState('executive'); // 'executive' or 'operational'
  // Render Executive Dashboard by default
  if (viewMode === 'executive') {
    return <ExecutiveDashboard viewSwitch={<ViewSwitch value="executive" onChange={setViewMode} />} />;
  }

  // Operational Dashboard (legacy view)
  return <OperationalDashboard viewSwitch={<ViewSwitch value="operational" onChange={setViewMode} />} />;
};

/** Small two-option switch between the dashboard views (the page title stays "Dashboard" in the top bar). */
const ViewSwitch = ({ value, onChange }) => (
  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800" role="group" aria-label="Dashboard view">
    {[
      { id: 'executive', label: 'Overview', Icon: LayoutGrid },
      { id: 'operational', label: 'Operations', Icon: BarChart3 },
    ].map((opt) => (
      <button
        key={opt.id}
        type="button"
        aria-pressed={value === opt.id}
        onClick={() => onChange(opt.id)}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          value === opt.id
            ? 'bg-brand-700 text-white dark:bg-brand-400 dark:text-slate-900'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
        }`}
      >
        <opt.Icon className="h-4 w-4" aria-hidden="true" />
        {opt.label}
      </button>
    ))}
  </div>
);

/**
 * Operational Dashboard Component (Legacy View)
 * Shows detailed operational metrics with time-based filtering
 */
const OperationalDashboard = ({ viewSwitch }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState('7d');
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [selectedTimeRange]);

  const loadDashboardData = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setError(null);
    try {
      const data = await getDashboardDataFromAPI(selectedTimeRange, 'Admin');
      setDashboardData(data);
    } catch (err) {
      console.error('Failed to load Admin dashboard data:', err);
      setError('Unable to sync with operations server. Please check your network connection.');
    } finally {
      if (isManualRefresh) {
        setTimeout(() => setRefreshing(false), 800);
      } else {
        setLoading(false);
      }
    }
  };

  const handleRefresh = () => {
    loadDashboardData(true);
  };

  if (loading && !dashboardData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-400"></div>
        <p className="text-slate-500 animate-pulse text-sm font-medium">Loading operational metrics...</p>
      </div>
    );
  }

  if (error && !dashboardData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <div className="bg-brand-500/5 p-8 rounded-3xl max-w-md border border-brand-500/10">
          <div className="w-16 h-16 bg-brand-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8 text-brand-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Sync Interrupted</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-8">{error}</p>
          <Button onClick={() => loadDashboardData()} variant="primary" className="w-full">
            Retry Connection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 relative animate-in fade-in duration-500">
<PageBar
        actions={
          <>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value)}
              aria-label="Time range"
              className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-400 focus:border-brand-400 outline-none"
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
            <RefreshButton onClick={handleRefresh} refreshing={refreshing} label="Refresh dashboard" />
          </>
        }
      >
        {viewSwitch}
      </PageBar>

      {/* Dashboard Cards - Admin View (no revenue) */}
      <DashboardCards data={dashboardData} />

      {/* Dashboard Charts and Activities */}
      <DashboardCharts data={dashboardData} />
    </div>
  );
};

export default AdminDashboardPage;
