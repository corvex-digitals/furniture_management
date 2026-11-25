/**
 * PaymentsReportView Component
 * Visualizes payments report data with charts and tables
 */

import React from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartTheme, statusColor } from '../../utils/chartTheme';
import { DollarSign, CreditCard, CheckCircle, Clock } from '../../components/icons';

const PaymentsReportView = ({ data }) => {
  const chart = useChartTheme();
  if (!data || !data.payments) {
    return <div className="text-center py-8 text-slate-600 dark:text-slate-400">No data available</div>;
  }

  const { totalPayments = 0, totalAmount = 0, payments = [] } = data;

  // Payment status distribution
  const statusCounts = payments.reduce((acc, payment) => {
    acc[payment.status] = (acc[payment.status] || 0) + 1;
    return acc;
  }, {});

  const statusData = Object.entries(statusCounts).map(([status, count]) => ({
    name: status,
    value: count
  }));


  // Payment method distribution
  const methodCounts = payments.reduce((acc, payment) => {
    const method = payment.paymentMethod || 'Unknown';
    acc[method] = (acc[method] || 0) + 1;
    return acc;
  }, {});

  const methodData = Object.entries(methodCounts).map(([method, count]) => ({
    name: method,
    value: count
  }));

  // Average payment amount
  const avgPayment = totalPayments > 0 ? (totalAmount / totalPayments).toFixed(2) : 0;

  // Successful payments
  const successfulPayments = payments.filter(p => p.status === 'Completed' || p.status === 'Success').length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Total Amount</p>
              <p className="text-3xl font-bold mt-2">ETB {totalAmount.toLocaleString()}</p>
            </div>
            <DollarSign className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Total Payments</p>
              <p className="text-3xl font-bold mt-2">{totalPayments}</p>
            </div>
            <CreditCard className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Avg Payment</p>
              <p className="text-3xl font-bold mt-2">ETB {avgPayment}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-brand-200" />
          </div>
        </div>

        <div className="rounded-xl p-6 text-white bg-brand-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-sm font-medium">Successful</p>
              <p className="text-3xl font-bold mt-2">{successfulPayments}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-brand-200" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Status Distribution */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Payment Status Distribution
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

        {/* Payment Method Distribution */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Payment Methods
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={methodData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fill: chart.axis, fontSize: 12 }} />
              <YAxis tick={{ fill: chart.axis }} />
              <Tooltip 
                contentStyle={chart.tooltip}
              />
              <Legend />
              <Bar dataKey="value" fill={chart.single} name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm overflow-hidden">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
          All Payments
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Payment ID</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Order ID</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Method</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment, index) => (
                <tr key={index} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">#{payment.id || 'N/A'}</td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">#{payment.orderId || 'N/A'}</td>
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-medium">
                    ETB {(payment.amount || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {payment.paymentMethod || 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${(payment.status === 'Completed' || payment.status === 'Success') ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : ''}
                      ${payment.status === 'Pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' : ''}
                      ${payment.status === 'Failed' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' : ''}
                      ${!payment.status || (payment.status !== 'Completed' && payment.status !== 'Success' && payment.status !== 'Pending' && payment.status !== 'Failed') ? 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300' : ''}
                    `}>
                      {payment.status || 'Unknown'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : 'N/A'}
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

export default PaymentsReportView;
