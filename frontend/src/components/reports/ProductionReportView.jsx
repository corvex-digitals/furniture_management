/**
 * ProductionReportView Component
 * Visualizes production report data with charts and tables
 */

import React from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartTheme, statusColor } from '../../utils/chartTheme';
import { Factory, CheckCircle, XCircle, Clock } from '../../components/icons';

const ProductionReportView = ({ data }) => {
  const chart = useChartTheme();
  if (!data || !data.records) {
    return <div className="text-center py-8 text-slate-600 dark:text-slate-400">No data available</div>;
  }

  const { totalUnderProcess = 0, totalCompleted = 0, totalRejected = 0, records = [] } = data;

  // Status distribution
  const statusData = [
    { name: 'Under Process', value: totalUnderProcess },
    { name: 'Completed', value: totalCompleted },
    { name: 'Rejected', value: totalRejected }
  ];


  // Production timeline (last 10 records)
  const timelineData = records.slice(0, 10).map(record => ({
    date: record.createdAt ? new Date(record.createdAt).toLocaleDateString() : 'N/A',
    quantity: record.quantity || 0
  }));

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Under Process</p>
              <p className="text-3xl font-bold mt-2">{totalUnderProcess}</p>
            </div>
            <Clock className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Completed</p>
              <p className="text-3xl font-bold mt-2">{totalCompleted}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Rejected</p>
              <p className="text-3xl font-bold mt-2">{totalRejected}</p>
            </div>
            <XCircle className="w-12 h-12 text-brand-200" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution Pie Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Production Status Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={statusColor(chart, entry.name)} stroke={chart.tooltip.backgroundColor} strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={chart.tooltip}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Production Timeline */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Recent Production Quantities
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="date" tick={{ fill: chart.axis, fontSize: 12 }} />
              <YAxis tick={{ fill: chart.axis }} />
              <Tooltip 
                contentStyle={chart.tooltip}
              />
              <Legend />
              <Line type="monotone" dataKey="quantity" stroke={chart.single} strokeWidth={2} name="Quantity" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Production Records Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm overflow-hidden">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Production Records
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Product</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Quantity</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Date</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Notes</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={index} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">{record.productName || 'N/A'}</td>
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">{record.quantity || 0}</td>
                  <td className="py-3 px-4">
                    {record.status === 'Completed' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        Completed
                      </span>
                    )}
                    {record.status === 'UnderProcess' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
                        Under Process
                      </span>
                    )}
                    {record.status === 'Rejected' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                        Rejected
                      </span>
                    )}
                    {!record.status && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300">
                        Unknown
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {record.createdAt ? new Date(record.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {record.notes || 'N/A'}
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

export default ProductionReportView;
