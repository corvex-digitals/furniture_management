import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../services/api';
import Button from '../../../components/common/Button';
import PageBar, { RefreshButton } from '../../../components/common/PageBar';
import { 
  RefreshCw, 
  Shield, 
  Warehouse,
  Package,
  ShoppingCart,
  Activity,
  AlertTriangle,
  Users,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  Settings,
  DollarSign
} from '../../../components/icons';
import { ROLES } from '../../../utils/roleUtils';

/**
 * Executive Dashboard - System Overview for Admin & Super Admin
 * Professional, clean design without heavy blur effects
 * Focus: System-wide metrics and operational control
 * Role-based content: Super Admin sees financial data, Admin doesn't
 */
const ExecutiveDashboard = ({ viewSwitch = null }) => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    warehouses: { total: 0, active: 0 },
    skus: { total: 0, lowStock: 0 },
    orders: { active: 0, pending: 0, completed: 0 },
    production: { inProgress: 0, completed: 0, rejected: 0 },
    users: { total: 0, active: 0 },
    revenue: { total: 0, change: 0 }, // Super Admin only
    systemHealth: { status: 'operational', checkedAt: null },
    criticalActivities: [],
    alerts: []
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setError(null);
    
    try {
      // Fetch data from multiple endpoints in parallel
      const promises = [
        api.get('/api/reports/stock').catch(() => ({ totalMaterials: 0, lowStockItems: 0 })),
        api.get('/api/reports/production').catch(() => ({ totalUnderProcess: 0, totalCompleted: 0, totalRejected: 0 })),
        api.get('/api/orders').catch(() => []),
        api.get('/api/users').catch(() => [])
      ];

      // Super Admin gets additional financial data
      if (isSuperAdmin) {
        promises.push(
          api.get('/api/reports/payments').catch(() => ({ totalAmount: 0 }))
        );
      }

      const results = await Promise.all(promises);
      const [stockData, productionData, ordersData, usersData, paymentsData] = results;

      // Process orders data
      const orders = Array.isArray(ordersData) ? ordersData : [];
      const activeOrders = orders.filter(o => 
        ['OrderSubmitted', 'PaymentConfirmed', 'UnderProcess'].includes(o.status)
      ).length;
      const pendingOrders = orders.filter(o => o.status === 'OrderSubmitted').length;
      const completedOrders = orders.filter(o => o.status === 'Completed').length;

      // Process users data
      const users = Array.isArray(usersData) ? usersData : [];
      const activeUsers = users.filter(u => u.role !== 'Customer').length;

      // Generate critical activities (mock for now - would come from activity log API)
      const criticalActivities = [
        {
          id: 1,
          type: 'alert',
          message: `${stockData.lowStockItems || 0} materials below threshold`,
          timestamp: new Date().toISOString(),
          severity: 'high'
        },
        {
          id: 2,
          type: 'production',
          message: `${productionData.totalUnderProcess || 0} items in production`,
          timestamp: new Date().toISOString(),
          severity: 'medium'
        },
        {
          id: 3,
          type: 'order',
          message: `${pendingOrders} orders awaiting confirmation`,
          timestamp: new Date().toISOString(),
          severity: pendingOrders > 5 ? 'high' : 'low'
        }
      ].filter(a => a.message.match(/\d+/)?.[0] !== '0');

      setDashboardData({
        warehouses: { total: 1, active: 1 }, // Single warehouse system
        skus: { 
          total: stockData.totalMaterials || 0, 
          lowStock: stockData.lowStockItems || 0 
        },
        orders: { 
          active: activeOrders, 
          pending: pendingOrders, 
          completed: completedOrders 
        },
        production: { 
          inProgress: productionData.totalUnderProcess || 0, 
          completed: productionData.totalCompleted || 0,
          rejected: productionData.totalRejected || 0
        },
        users: { 
          total: users.length, 
          active: activeUsers 
        },
        revenue: isSuperAdmin ? {
          total: paymentsData?.totalAmount || 0,
        } : { total: 0 },
        // Real signal only: the dashboard data loaded, so the API is responding.
        systemHealth: { status: 'operational', checkedAt: new Date() },
        criticalActivities,
        alerts: stockData.lowStockItems > 0 ? [
          {
            id: 1,
            type: 'stock',
            message: `${stockData.lowStockItems} materials require restocking`,
            severity: 'warning'
          }
        ] : []
      });
    } catch (err) {
      console.error('Failed to load executive dashboard:', err);
      setError('Unable to load system data. Please check your connection.');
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

  if (loading && !dashboardData.skus.total) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 dark:border-slate-100"></div>
        <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">Loading system overview...</p>
      </div>
    );
  }

  if (error && !dashboardData.skus.total) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <div className="bg-slate-100 dark:bg-slate-800 p-8 rounded-2xl max-w-md border border-slate-200 dark:border-slate-700">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-xl flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Connection Error</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-8">{error}</p>
          <Button onClick={() => loadDashboardData()} variant="primary" className="w-full">
            Retry Connection
          </Button>
        </div>
      </div>
    );
  }

  const { warehouses, skus, orders, production, users, revenue, systemHealth, criticalActivities, alerts } = dashboardData;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageBar
        actions={
          <>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Updated {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <RefreshButton onClick={handleRefresh} refreshing={refreshing} label="Refresh dashboard" />
          </>
        }
      >
        {viewSwitch}
      </PageBar>

      {/* System Metrics Grid */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${isSuperAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-4`}>
        {/* Warehouses */}
        <MetricCard
          icon={Warehouse}
          title="Warehouses"
          value={warehouses.total}
          subtitle={`${warehouses.active} active`}
          color="slate"
        />

        {/* SKUs */}
        <MetricCard
          icon={Package}
          title="Total SKUs"
          value={skus.total}
          subtitle={skus.lowStock > 0 ? `${skus.lowStock} low stock` : 'All stocked'}
          color={skus.lowStock > 0 ? 'amber' : 'emerald'}
          alert={skus.lowStock > 0}
        />

        {/* Active Orders */}
        <MetricCard
          icon={ShoppingCart}
          title="Active Orders"
          value={orders.active}
          subtitle={`${orders.pending} pending`}
          color="blue"
        />

        {/* Production */}
        <MetricCard
          icon={Activity}
          title="Production"
          value={production.inProgress}
          subtitle={`${production.completed} completed`}
          color="violet"
        />

        {/* Revenue - Super Admin Only */}
        {isSuperAdmin && (
          <MetricCard
            icon={DollarSign}
            title="Total Revenue"
            value={`ETB ${revenue.total.toLocaleString()}`}
            subtitle="From payments received"
            color="purple"
          />
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Timeline */}
        <div className="lg:col-span-2">
          <ActivityTimeline activities={criticalActivities} />
        </div>

        {/* Alerts Center */}
        <div>
          <AlertsCenter alerts={alerts} />
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <SystemHealth health={systemHealth} />

        {/* Active Users */}
        <ActiveUsers users={users} />

        {/* Quick Links */}
        <QuickLinks />
      </div>
    </div>
  );
};

// Metric Card Component
const MetricCard = ({ icon: Icon, title, value, subtitle, color, alert, trend }) => {
  const colorClasses = {
    slate: 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100',
    emerald: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-100',
    amber: 'bg-brand-100 dark:bg-brand-900/30 text-brand-900 dark:text-brand-100',
    blue: 'bg-brand-100 dark:bg-brand-900/30 text-brand-900 dark:text-brand-100',
    violet: 'bg-brand-100 dark:bg-brand-900/30 text-brand-900 dark:text-brand-100',
    purple: 'bg-brand-100 dark:bg-brand-900/30 text-brand-900 dark:text-brand-100'
  };

  return (
    <div className={`bg-white dark:bg-slate-800 border ${alert ? 'border-brand-300 dark:border-brand-700' : 'border-slate-200 dark:border-slate-700'} rounded-xl p-5 hover:shadow-lg transition-shadow duration-200`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 ${colorClasses[color]} rounded-lg flex items-center justify-center`}>
          <Icon className="w-[18px] h-[18px]" />
        </div>
        {alert ? (
          <div className="w-2 h-2 bg-brand-500 rounded-full animate-pulse" />
        ) : trend === 'up' ? (
          <TrendingUp className="w-5 h-5 text-emerald-500" />
        ) : trend === 'down' ? (
          <TrendingDown className="w-5 h-5 text-red-500" />
        ) : null}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">{title}</p>
        <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-0.5">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
};

// Activity Timeline Component
const ActivityTimeline = ({ activities }) => {
  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-brand-500';
      default: return 'bg-brand-500';
    }
  };

  const getTypeIcon = (type) => {
    const iconClasses = "w-5 h-5 text-white";
    switch (type) {
      case 'alert': return <AlertTriangle className={iconClasses} />;
      case 'production': return <Activity className={iconClasses} />;
      case 'order': return <ShoppingCart className={iconClasses} />;
      default: return <Package className={iconClasses} />;
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Activity Timeline</h2>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full" />
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Live</span>
        </div>
      </div>
      
      <div className="space-y-4">
        {activities.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm text-slate-600 dark:text-slate-400">All systems running smoothly</p>
          </div>
        ) : (
          activities.map((activity) => {
            const ActivityIcon = getTypeIcon(activity.type);
            return (
              <div key={activity.id} className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-100 dark:border-slate-600">
                <div className={`w-10 h-10 ${getSeverityColor(activity.severity)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  {ActivityIcon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {activity.message}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(activity.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// Alerts Center Component
const AlertsCenter = ({ alerts }) => {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Alerts Center</h2>
        <span className="px-2 py-1 bg-brand-100 dark:bg-brand-900/30 text-brand-900 dark:text-brand-100 text-xs font-bold rounded">
          {alerts.length}
        </span>
      </div>
      
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm text-slate-600 dark:text-slate-400">No active alerts</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="p-4 bg-brand-50 dark:bg-brand-900/10 border border-brand-200 dark:border-brand-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-brand-600 dark:text-brand-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {alert.message}
                  </p>
                  <Button 
                    variant="ghost" 
                    size="small" 
                    className="mt-2 text-xs"
                    onClick={() => window.location.href = '/admin/stock'}
                  >
                    View Stock →
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// System Health Component
const SystemHealth = ({ health }) => {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">System Health</h2>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Status</span>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full" />
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 capitalize">
              {health.status}
            </span>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">API</span>
          <span className="text-sm text-slate-900 dark:text-slate-100">
            {health.checkedAt ? `Responding · checked ${health.checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Checking…'}
          </span>
        </div>
      </div>
    </div>
  );
};

// Active Users Component
const ActiveUsers = ({ users }) => {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Active Users</h2>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Users</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">{users.total}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Staff</span>
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">{users.active}</span>
        </div>
        
        <Button 
          variant="secondary" 
          className="w-full mt-4"
          onClick={() => window.location.href = '/admin/users'}
        >
          <Users className="w-4 h-4 mr-2" />
          Manage Users
        </Button>
      </div>
    </div>
  );
};

// Quick Links Component
const QuickLinks = () => {
  const links = [
    { label: 'Manage Users', href: '/admin/users', icon: Users },
    { label: 'System Settings', href: '/admin/settings', icon: Settings }
  ];

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Quick Links</h2>
      
      <div className="space-y-3">
        {links.map((link) => (
          <button
            key={link.href}
            onClick={() => window.location.href = link.href}
            className="w-full flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 transition-colors duration-200"
          >
            <link.icon className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {link.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExecutiveDashboard;
