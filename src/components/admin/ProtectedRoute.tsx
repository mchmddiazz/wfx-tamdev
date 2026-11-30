import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { checkIsAdmin } from '../../lib/auth';

export function ProtectedRoute() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let checkSeq = 0;

    const syncAuth = async (nextSession: Session | null) => {
      const seq = ++checkSeq;
      if (!nextSession) {
        if (!active || seq !== checkSeq) return;
        setSession(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      const admin = await checkIsAdmin(nextSession.user.id, supabase);
      if (!active || seq !== checkSeq) return;
      setSession(nextSession);
      setIsAdmin(admin);
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      void syncAuth(initialSession);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncAuth(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) return <div className="p-8 text-center">Checking session...</div>;
  return session && isAdmin ? <Outlet /> : <Navigate to="/admin/login" replace />;
}
