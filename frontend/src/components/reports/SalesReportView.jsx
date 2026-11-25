/**
 * SalesReportView Component
 * Visualizes sales report data with charts and tables
 */

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartTheme } from '../../utils/chartTheme';
import { TrendingUp, DollarSign, Package, Award } from '../../components/icons';

const SalesReportView = ({ data }) => {
  const chart = useChartTheme();
  if (!data) {
    return <div className="text-center py-8 text-slate-600 dark:text-slate-400">No data available</div>;
  }

  const { period, totalSales = 0, topProducts = [] } = data;

  // Prepare top products data for chart
  const topProductsData = topProducts.slice(0, 10).map(product => ({
    name: (product.productName || 'Unknown').length > 15 ? (product.productName || 'Unknown').substring(0, 15) + '...' : (product.productName || 'Unknown'),
    sales: product.salesCount || 0,
    revenue: product.revenue || 0
  }));

  // Calculate total revenue from top products
  const totalRevenue = topProducts.reduce((sum, product) => sum + (product.revenue || 0), 0);
  const totalUnits = topProducts.reduce((sum, product) => sum + (product.salesCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Period Info */}
      <div className="rounded-xl p-8 text-white bg-brand-700">
        <h2 className="text-3xl font-bold mb-2">Sales Report</h2>
        <p className="text-brand-100 text-lg">Period: {period || 'All Time'}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl p-6 text-white shadow-sm bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium mb-1">Total Revenue</p>
              <p className="text-4xl font-bold">ETB {totalRevenue.toLocaleString()}</p>
            </div>
            <div className="p-4 bg-white/20 rounded-xl">
              <DollarSign className="w-10 h-10" />
            </div>
          </div>
        </div>

        <div className="rounded-xl p-6 text-white shadow-sm bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium mb-1">Total Sales</p>
              <p className="text-4xl font-bold">{totalSales || 0}</p>
            </div>
            <div className="p-4 bg-white/20 rounded-xl">
              <TrendingUp className="w-10 h-10" />
            </div>
          </div>
        </div>

        <div className="rounded-xl p-6 text-white shadow-sm bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium mb-1">Units Sold</p>
              <p className="text-4xl font-bold">{totalUnits}</p>
            </div>
            <div className="p-4 bg-white/20 rounded-xl">
              <Package className="w-10 h-10" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products by Sales Count */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
            <div className="w-1 h-6 rounded-full bg-brand-500"></div>
            Top Products by Units Sold
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProductsData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fill: chart.axis, fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
              <YAxis tick={{ fill: chart.axis }} />
              <Tooltip 
                contentStyle={chart.tooltip}
              />
              <Legend />
              <Bar dataKey="sales" fill={chart.single} name="Units Sold" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products by Revenue */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
            <div className="w-1 h-6 rounded-full bg-green-500"></div>
            Top Products by Revenue
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProductsData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fill: chart.axis, fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
              <YAxis tick={{ fill: chart.axis }} />
              <Tooltip 
                contentStyle={chart.tooltip}
                formatter={(value) => `ETB ${value.toLocaleString()}`}
              />
              <Legend />
              <Bar dataKey="revenue" fill={chart.single} name="Revenue (ETB)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-brand-500">
            <Award className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Top Selling Products
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left py-4 px-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Rank</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Product Name</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Units Sold</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Revenue</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Avg Price</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((product, index) => {
                const avgPrice = (product.salesCount || 0) > 0 ? ((product.revenue || 0) / (product.salesCount || 0)).toFixed(2) : 0;
                return (
                  <tr key={index} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="py-4 px-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm
                        ${index === 0 ? 'bg-brand-700 text-white' : ''}
                        ${index === 1 ? 'bg-brand-400 text-slate-900' : ''}
                        ${index === 2 ? 'bg-brand-200 text-brand-900' : ''}
                        ${index > 2 ? 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' : ''}
                      `}>
                        {index + 1}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-900 dark:text-slate-100 font-medium">
                      {product.productName || 'Unknown'}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-600 dark:text-slate-300">
                      {product.salesCount || 0}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold">
                      ETB {(product.revenue || 0).toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-600 dark:text-slate-300">
                      ETB {avgPrice}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SalesReportView;
