/**
 * StockReportView Component
 * Visualizes stock report data with charts and tables
 */

import React from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartTheme, statusColor } from '../../utils/chartTheme';
import { Package, AlertTriangle, TrendingUp } from '../../components/icons';

const StockReportView = ({ data }) => {
  const chart = useChartTheme();
  if (!data || !data.materials) {
    return <div className="text-center py-8 text-slate-600 dark:text-slate-400">No data available</div>;
  }

  const { totalMaterials = 0, lowStockItems = 0, materials = [] } = data;

  // Prepare data for charts
  const stockLevelData = materials.slice(0, 10).map(item => ({
    name: (item.materialName || 'Unknown').length > 15 ? (item.materialName || 'Unknown').substring(0, 15) + '...' : (item.materialName || 'Unknown'),
    quantity: item.quantity || 0,
    minStock: item.minStockLevel || 0
  }));

  const stockStatusData = [
    { name: 'Normal Stock', value: totalMaterials - lowStockItems },
    { name: 'Low Stock', value: lowStockItems }
  ];


  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Total Materials</p>
              <p className="text-3xl font-bold mt-2">{totalMaterials}</p>
            </div>
            <Package className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Low Stock Items</p>
              <p className="text-3xl font-bold mt-2">{lowStockItems}</p>
            </div>
            <AlertTriangle className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Healthy Stock</p>
              <p className="text-3xl font-bold mt-2">{totalMaterials - lowStockItems}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-brand-200" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock Levels Bar Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Top 10 Materials - Stock Levels
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stockLevelData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fill: chart.axis, fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
              <YAxis tick={{ fill: chart.axis }} />
              <Tooltip 
                contentStyle={chart.tooltip}
              />
              <Legend />
              <Bar dataKey="quantity" fill={chart.single} name="Current Stock" />
              <Bar dataKey="minStock" fill={chart.status.neutral} name="Min Stock Level" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Stock Status Pie Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Stock Status Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stockStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                                dataKey="value"
              >
                {stockStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={statusColor(chart, entry.name)} stroke={chart.tooltip.backgroundColor} strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={chart.tooltip}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Materials Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm overflow-hidden">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
          All Materials
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Material</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Quantity</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Unit</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Min Stock</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Status</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((item, index) => (
                <tr key={index} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">{item.materialName || 'Unknown'}</td>
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">{item.quantity || 0}</td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">{item.unit || 'N/A'}</td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">{item.minStockLevel || 'N/A'}</td>
                  <td className="py-3 px-4">
                    {(item.quantity || 0) <= (item.minStockLevel || 0) ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StockReportView;
