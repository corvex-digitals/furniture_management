/**
 * ReportsPage Component
 * Main page for displaying business reports with role-based access
 * Modern futuristic design with glassmorphism effects
 */

import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import GlassCard from '../../../components/common/GlassCard';
import ReportCard from '../../../components/common/ReportCard';
import ReportViewer from '../../../components/common/ReportViewer';
import { getReportsForRole } from '../../../config/reportConfig';
import { FileText } from '../../../components/icons';

const ReportsPage = () => {
  const { user } = useAuth();
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportType, setReportType] = useState(null);
  const [showViewer, setShowViewer] = useState(false);

  // Get reports filtered by user role
  const reports = getReportsForRole(user?.role);

  const handleViewReport = (data, type) => {
    setSelectedReport(data);
    setReportType(type);
    setShowViewer(true);
  };

  const handleCloseViewer = () => {
    setShowViewer(false);
    setSelectedReport(null);
    setReportType(null);
  };

  return (
    <div className="space-y-6">
      {reports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {reports.map((report) => (
            <ReportCard key={report.type} config={report} onView={handleViewReport} />
          ))}
        </div>
      ) : (
        <GlassCard>
          <div className="py-10 text-center">
            <FileText className="w-12 h-12 mx-auto text-slate-400" />
            <h2 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">No reports available</h2>
            <p className="mt-1 text-slate-500 dark:text-slate-400">You don't have access to any reports at this time.</p>
          </div>
        </GlassCard>
      )}

      {/* Report Viewer Modal */}
      {showViewer && selectedReport && (
        <ReportViewer
          data={selectedReport}
          reportType={reportType}
          onClose={handleCloseViewer}
        />
      )}
    </div>
  );
};

export default ReportsPage;
