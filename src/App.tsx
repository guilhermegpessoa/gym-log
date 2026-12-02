import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import ActivityForm from './components/ActivityForm';
import StatsDisplay from './components/StatsDisplay';
import RoutinesManager from './components/RoutinesManager';
import Login from './components/Login';
import { useFeedback } from './feedback/FeedbackContext';
import type { ActivityLog } from './types';
import type { Session } from '@supabase/supabase-js';

function App() {
  const { toast, confirm } = useFeedback();

  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<'log' | 'routines' | 'stats'>('log');
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingLog, setEditingLog] = useState<ActivityLog | null>(null);

  const fetchLogs = useCallback(async () => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching logs:', error);
      toast('Could not load your workouts. Please try again.', 'error');
    } else {
      setLogs(data as ActivityLog[]);
    }
  }, [toast]);

  useEffect(() => {
    // undefined = "no session event received yet" (differs from null = logged out)
    let lastUserId: string | null | undefined = undefined;

    const handleSession = async (s: Session | null) => {
      setSession((prev) => (prev?.user.id === s?.user.id ? prev : s));

      const userId = s?.user.id ?? null;
      if (userId === lastUserId) return; // token refresh / tab focus: nothing to do
      lastUserId = userId;

      if (userId) await fetchLogs();
      else setLogs([]);

      setLoading(false); // loading spinner is only for the very first load
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      // Deferred on purpose: awaiting Supabase calls directly inside this
      // callback can deadlock the auth client.
      setTimeout(() => handleSession(s), 0);
    });

    return () => subscription.unsubscribe();
  }, [fetchLogs]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLogs([]);
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm('Delete this workout? This cannot be undone.', {
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;

    const { error } = await supabase.from('activities').delete().eq('id', id);

    if (error) {
      toast('Error deleting: ' + error.message, 'error');
    } else {
      // Remove locally to look fast
      setLogs((prev) => prev.filter((log) => log.id !== id));
      toast('Workout deleted.', 'success');
    }
  };

  const handleEdit = (log: ActivityLog) => {
    setEditingLog(log); // Save the log to state
    setView('log'); // Switch to form view
  };

  const handleSuccess = async () => {
    await fetchLogs();
    setEditingLog(null);
    setView('stats');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-100 p-4 flex items-center justify-center">
        {loading ? (
          <div className="text-center text-gray-500">Loading...</div>
        ) : (
          <Login />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden flex flex-col min-h-[600px]">
        <div className="p-6 pb-2 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Gym Log 💪</h1>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-red-500 underline"
          >
            Sign Out
          </button>
        </div>

        <div className="flex border-b border-gray-200 mb-6 bg-white">
          <button
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${view === 'log' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}
            onClick={() => setView('log')}
          >
            Log Workout
          </button>
          <button
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${view === 'routines' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}
            onClick={() => setView('routines')}
          >
            Worksheets
          </button>
          <button
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${view === 'stats' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}
            onClick={() => setView('stats')}
          >
            My Stats
          </button>
        </div>

        <div className="p-6 flex-1">
          {loading ? (
            <div className="text-center py-10 text-gray-500">
              Loading your history...
            </div>
          ) : (
            <>
              <div className={view === 'log' ? '' : 'hidden'}>
                <ActivityForm
                  // Remount when switching between "new" and a specific log
                  key={editingLog?.id ?? 'new'}
                  initialData={editingLog}
                  onSuccess={handleSuccess}
                  onCancel={() => setEditingLog(null)}
                />
              </div>
              <div className={view === 'routines' ? '' : 'hidden'}>
                <RoutinesManager />
              </div>
              <div className={view === 'stats' ? '' : 'hidden'}>
                <StatsDisplay
                  logs={logs}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
