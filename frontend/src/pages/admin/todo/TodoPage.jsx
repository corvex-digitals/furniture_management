import { useState, useEffect, useCallback } from 'react';
import GlassCard from '../../../components/common/GlassCard';
import PageBar, { RefreshButton } from '../../../components/common/PageBar';
import Button from '../../../components/common/Button';
import { Calendar, Plus, Filter, ListTodo, Search, Clock, CheckCircle2 } from '../../../components/icons';
import { todoApi } from '../../../services/todoApi';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../utils/roleUtils';

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TodoPage = () => {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [refreshing, setRefreshing] = useState(false);
  const [showCompleted, setShowCompleted] = useState(true);
  const { user } = useAuth();
  const canCreate = user?.role === ROLES.SUPER_ADMIN;
  const [quickOpen, setQuickOpen] = useState(false);
  const [quick, setQuick] = useState({ task: '', day: '' });
  const [quickState, setQuickState] = useState({ saving: false, error: '' });

  const fetchTodos = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const data = await todoApi.getTodos();
      // Since the API uses 'day' enum in spec [Monday, Tuesday...], but the local UI uses HTML dates,
      // we'll fetch all and filter client-side for consistency with the existing UI logic, 
      // or map the date to a day if the backend requires the 'day' parameter.
      // For now, let's just fetch all as per getTodos() call.
      setTodos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  // Auto-refresh simulation
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTodos(true);
    }, 60000); // Auto-refresh every minute
    return () => clearInterval(interval);
  }, [fetchTodos]);

  const handleRefresh = () => {
    fetchTodos(true);
  };

  const toggleTodo = async (todo) => {
    try {
      const updated = { ...todo, isCompleted: !todo.isCompleted };
      setTodos(prev => prev.map(t => t.id === todo.id ? updated : t)); // optimistic
      await todoApi.toggleTodo(todo.id);
    } catch (error) {
      console.error('Failed to update todo:', error);
      setTodos(prev => prev.map(t => t.id === todo.id ? todo : t)); // roll back
    }
  };

  const addQuickTask = async (e) => {
    e.preventDefault();
    const task = quick.task.trim();
    const day = quick.day || (WEEK_DAYS.includes(getDayName(filterDate)) ? getDayName(filterDate) : 'Monday');
    if (!task) {
      setQuickState({ saving: false, error: 'Please describe the task.' });
      return;
    }
    setQuickState({ saving: true, error: '' });
    try {
      await todoApi.addTodo({ task, day });
      setQuick({ task: '', day: '' });
      setQuickState({ saving: false, error: '' });
      setQuickOpen(false);
      fetchTodos(true);
    } catch (error) {
      setQuickState({ saving: false, error: error.message });
    }
  };

  const getDayName = (dateStr) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date(dateStr).getDay()];
  };

  const filteredTodos = todos.filter(t => {
    // Backend spec uses 'day' (Monday, Tuesday...), UI uses date strings.
    // We'll match either if the backend structure varies, but prioritizing 'day' from spec.
    const targetDay = getDayName(filterDate);
    const matchesDate = t.day === targetDay || t.date === filterDate;
    const matchesCompleted = showCompleted || !t.isCompleted;
    return matchesDate && matchesCompleted;
  });

  const completionRate = todos.length > 0 ? Math.round((todos.filter(t => t.isCompleted).length / todos.length) * 100) : 0;

  const getRelativeDateLabel = (date) => {
    const today = new Date().toISOString().split('T')[0];
    if (date === today) return 'Today';
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    if (date === tomorrow) return 'Tomorrow';
    return date;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageBar
        actions={
          <>
            <RefreshButton onClick={handleRefresh} refreshing={refreshing} label="Refresh tasks" />
            {canCreate && (
              <Button onClick={() => setQuickOpen((o) => !o)} aria-expanded={quickOpen}>
                <Plus className="w-4 h-4" /> Quick task
              </Button>
            )}
          </>
        }
      >
        <span>This week: <span className="font-semibold text-slate-900 dark:text-slate-100">{completionRate}% done</span></span>
      </PageBar>

      {quickOpen && (
        <GlassCard>
          <form onSubmit={addQuickTask} className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
            <div>
              <label htmlFor="quick-task" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Task</label>
              <input
                id="quick-task"
                autoFocus
                value={quick.task}
                onChange={(e) => setQuick((q) => ({ ...q, task: e.target.value }))}
                placeholder="e.g. Check walnut veneer stock"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="quick-day" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Day</label>
              <select
                id="quick-day"
                value={quick.day || (WEEK_DAYS.includes(getDayName(filterDate)) ? getDayName(filterDate) : 'Monday')}
                onChange={(e) => setQuick((q) => ({ ...q, day: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {WEEK_DAYS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <Button type="submit" loading={quickState.saving}>Add task</Button>
            {quickState.error && <p className="sm:col-span-3 text-sm text-red-600 dark:text-red-400">{quickState.error}</p>}
          </form>
        </GlassCard>
      )}

      {/* Toolbox */}
      <div className="flex flex-col md:flex-row items-center gap-4">
        <GlassCard className="flex-1 p-3 flex items-center gap-4 border-slate-200/50 dark:border-slate-800/50">
          <Calendar className="w-5 h-5 text-slate-400" />
          <div className="flex-1 flex gap-2">
            {[0, 1, 2].map(offset => {
               const d = new Date();
               d.setDate(d.getDate() + offset);
               const dateStr = d.toISOString().split('T')[0];
               return (
                <button
                  key={dateStr}
                  onClick={() => setFilterDate(dateStr)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterDate === dateStr 
                    ? 'bg-brand-500 text-white shadow-md' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {getRelativeDateLabel(dateStr)}
                </button>
               );
            })}
          </div>
        </GlassCard>
        
        <GlassCard className="p-3 flex items-center gap-3">
          <Filter className="w-5 h-5 text-slate-400" />
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="checkbox" 
              checked={showCompleted}
              onChange={() => setShowCompleted(!showCompleted)}
              className="hidden"
            />
            <div className={`w-10 h-5 rounded-full p-1 transition-all ${showCompleted ? 'bg-green-500' : 'bg-slate-300'}`}>
              <div className={`w-3 h-3 bg-white rounded-full transition-all ${showCompleted ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-tighter">Show Done</span>
          </label>
        </GlassCard>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto"></div>
            <p className="text-slate-500 mt-4 font-bold uppercase tracking-widest">Loading Tasks...</p>
          </div>
        ) : (
          <>
            {filteredTodos.map(todo => (
              <GlassCard 
                key={todo.id} 
                className={`p-4 transition-all hover:scale-[1.01] cursor-pointer group flex items-center gap-4 ${
                  todo.isCompleted ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/50' : 'border-l-4 border-l-brand-500'
                }`}
                onClick={() => toggleTodo(todo)}
              >
                <button className="flex-shrink-0 transition-transform active:scale-90">
                  {todo.isCompleted ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <div className="w-6 h-6 rounded-lg border-2 border-slate-300 dark:border-slate-700 group-hover:border-brand-400 transition-colors" />
                  )}
                </button>
                
                <div className="flex-1">
                  <p className={`font-semibold text-slate-900 dark:text-slate-100 transition-all ${
                    todo.isCompleted ? 'line-through text-slate-500' : ''
                  }`}>
                    {todo.task || todo.text}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Due {todo.day || getRelativeDateLabel(todo.date)}
                    </span>
                    {todo.isCompleted && (
                      <span className="text-[10px] font-bold uppercase text-green-500">Verified</span>
                    )}
                  </div>
                </div>

                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                   <button className="p-2 text-slate-400 hover:text-brand-600">
                      <Search className="w-4 h-4" />
                   </button>
                </div>
              </GlassCard>
            ))}

            {filteredTodos.length === 0 && (
              <div className="text-center py-20">
                 <ListTodo className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                 <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200">No tasks for {getDayName(filterDate)}</h3>
                 <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{canCreate ? "Use “Quick task” to add one." : "Nothing planned for this day."}</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Auto-refresh indicator */}
      <div className="flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-4">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
        Refreshes every minute
      </div>
    </div>
  );
};

export default TodoPage;

