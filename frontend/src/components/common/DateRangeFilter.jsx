import { useId } from 'react';

/** Date range inputs for report cards (unique ids, so each label targets its own input). */
const inputClass =
  'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/30 dark:focus:ring-brand-400/30 focus:border-brand-600 dark:focus:border-brand-400';

const DateRangeFilter = ({ fromDate, toDate, onFromDateChange, onToDateChange }) => {
  const id = useId();
  return (
    <div className="grid grid-cols-2 gap-3 mb-4">
      <div>
        <label htmlFor={`${id}-from`} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">From</label>
        <input id={`${id}-from`} type="date" value={fromDate} onChange={(e) => onFromDateChange(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor={`${id}-to`} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">To</label>
        <input id={`${id}-to`} type="date" value={toDate} onChange={(e) => onToDateChange(e.target.value)} className={inputClass} />
      </div>
    </div>
  );
};

export default DateRangeFilter;
