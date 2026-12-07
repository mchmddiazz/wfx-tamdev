import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { checkIsAdmin } from '../../lib/auth';
import { LoadingSession } from '../LoadingSession'; // Adjust path to your Loading component

export function ProtectedRoute() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);
  const [isLoadingAnim, setIsLoadingAnim] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!active) return;
      setSession(initialSession);
      setSessionLoaded(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setSessionLoaded(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!sessionLoaded || !userId) return;

    let active = true;

    checkIsAdmin(userId, supabase)
      .then((admin) => {
        if (!active) return;
        setIsAdmin(admin);
        setCheckedUserId(userId);
      })
      .catch(() => {
        if (!active) return;
        setIsAdmin(false);
        setCheckedUserId(userId);
      });

    return () => {
      active = false;
    };
  }, [sessionLoaded, userId]);

  const isCheckingAdmin = Boolean(userId && checkedUserId !== userId);

  // Stay on Loading until BOTH auth checks AND the animation finish
  if (!sessionLoaded || isCheckingAdmin || isLoadingAnim) {
    return <LoadingSession setIsLoadingSession={setIsLoadingAnim} speed="fast" />;
  }

  if (!session) {
    return <Navigate to="/wfx-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/wfx-login" state={{ unauthorized: true }} replace />;
  }

  return <Outlet />;
}