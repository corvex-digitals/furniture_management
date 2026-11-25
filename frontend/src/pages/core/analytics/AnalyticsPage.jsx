import { useState } from 'react';
import GlassCard from '../../../components/common/GlassCard';
import PageBar, { RefreshButton } from '../../../components/common/PageBar';
import Button from '../../../components/common/Button';
import { TrendingUp, Download } from '../../../components/icons';

const AnalyticsPage = () => {
  return (
    <div className="space-y-6">
      <PageBar
        actions={
          <>
            <RefreshButton onClick={() => window.location.reload()} label="Refresh analytics" />
            <Button variant="primary" className="flex items-center gap-2">
              <Download className="w-4 h-4" /> Export
            </Button>
          </>
        }
      />

      {/* Coming Soon */}
      <GlassCard variant="standard">
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Analytics Module
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            Full analytics and reporting features coming soon...
          </p>
        </div>
      </GlassCard>
    </div>
  );
};

export default AnalyticsPage;
