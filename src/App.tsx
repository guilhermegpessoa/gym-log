import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import ActivityForm from './components/ActivityForm';
import StatsDisplay from './components/StatsDisplay';
import RoutinesManager from './components/RoutinesManager';
import Login from './components/Login';
import BottomNav, { type View } from './components/BottomNav';
import AppSkeleton from './components/AppSkeleton';
import { useFeedback } from './feedback/FeedbackContext';
import type { ActivityLog } from './types';
import type { Session } from '@supabase/supabase-js';

function App() {
  const { toast, confirm } = useFeedback();

  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<View>('log');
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

  // Change screen and start at the top of it
  const goTo = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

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
    goTo('log'); // Switch to form view
  };

  const handleSuccess = async () => {
    await fetchLogs();
    setEditingLog(null);
    goTo('stats');
  };

  if (!session) {
    return (
      <div className="min-h-dvh bg-app p-4 flex items-center justify-center">
        {loading ? (
          <div
            role="status"
            aria-label="Loading"
            className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent"
          />
        ) : (
          <Login />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-app text-ink">
      <header
        className="sticky top-0 z-30 border-b border-line bg-app/90 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold text-ink">
            Gym Log
          </h1>
          <button
            onClick={handleLogout}
            className="-mr-2 rounded-lg px-2 py-2 text-xs text-muted underline hover:text-red-400"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {loading ? (
          <AppSkeleton />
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
      </main>

      <BottomNav view={view} onChange={goTo} />
    </div>
  );
}

export default App;
