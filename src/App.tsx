import { useState, useEffect, useRef, Suspense, lazy, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { ThemeProvider } from './contexts/ThemeContext';
import { Loading } from './components/Loading';
import { ScrollProgress } from './components/ScrollProgress';
import { SectionRenderer } from './components/SectionRenderer';
import { supabase } from './lib/supabase';
import { DEFAULT_SECTIONS, DRAFT_DEFAULT_SECTIONS } from './lib/sectionRegistry';
import { SiteSection } from './types/cms';

import Copyright from './components/Copyright';

// Lazy-loaded Blog Pages
const BlogList = lazy(() => import('./pages/BlogList'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));

// Lazy-loaded Public Portfolio Navigation
const Navigation = lazy(() => import('./components/Navigation'));

// CMS Imports
import Login from './pages/admin/Login';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import ManageSocials from './pages/admin/ManageSocials';
import ManageBlogPosts from './pages/admin/ManageBlogPosts';
import BlogPostEditor from './pages/admin/BlogPostEditor';
import ManageFiles from './pages/admin/ManageFiles';
import ThemesDashboard from './pages/admin/ThemesDashboard';
import CustomizeSite from './pages/admin/CustomizeSite';
import CustomizePreview from './pages/admin/CustomizePreview';

function usePublicSections() {
  const [searchParams] = useSearchParams();
  const previewThemeId = searchParams.get('previewThemeId');
  const isDraft = searchParams.get('draft') === '1';
  const [sections, setSections] = useState<SiteSection[]>(
    isDraft ? DRAFT_DEFAULT_SECTIONS : DEFAULT_SECTIONS
  );
  // Bump this to force a re-fetch after a hot-reload signal
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    async function loadSections() {
      if (isDraft) {
        setSections(DRAFT_DEFAULT_SECTIONS);
        return;
      }

      const themeQuery = previewThemeId
        ? supabase.from('site_themes').select('sections').eq('id', previewThemeId).single()
        : supabase.from('public_site_themes').select('sections').eq('is_live', true).single();

      const { data: themeData, error: themeErr } = await themeQuery;

      if (!themeErr && themeData?.sections && Array.isArray(themeData.sections) && themeData.sections.length > 0) {
        const sorted = [...(themeData.sections as SiteSection[])].sort(
          (a, b) => a.sort_order - b.sort_order
        );
        setSections(sorted);
        return;
      }

      const { data, error } = await supabase
        .from('public_site_sections')
        .select('id, type, nav_label, anchor_id, show_in_nav, is_visible, sort_order, published_settings, updated_at')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        setSections(data as SiteSection[]);
      }
    }
    loadSections();
  }, [previewThemeId, isDraft, reloadTick]);

  // Hot-reload: listen for save events from the editor in other tabs
  useEffect(() => {
    if (isDraft) return;
    let bc: BroadcastChannel;
    try {
      bc = new BroadcastChannel('tamdev_theme');
      bc.onmessage = (e) => {
        if (e.data?.type !== 'TAMDEV_THEME_SAVED') return;
        const { themeId: savedId, publish } = e.data;
        // Re-fetch when: the saved theme matches what we're previewing,
        // or it was published (which changes the live theme for everyone).
        const isRelevant =
          publish ||
          (previewThemeId && savedId === previewThemeId) ||
          (!previewThemeId && !savedId);
        if (isRelevant) setReloadTick((t) => t + 1);
      };
    } catch {
      // BroadcastChannel not supported — no-op
    }
    return () => { try { bc?.close(); } catch { /* ignore */ } };
  }, [previewThemeId, isDraft]);

  const headerSection = sections.find((s) => s.type === 'header');
  const copyrightSection = sections.find((s) => s.type === 'copyright');
  const visibleSections = sections.filter(
    (s) => s.is_visible && s.type !== 'header' && s.type !== 'copyright'
  );
  const navItems = visibleSections
    .filter((s) => s.show_in_nav)
    .map((s) => ({ id: s.anchor_id, label: s.nav_label }));

  return { headerSection, copyrightSection, visibleSections, navItems };
}

function PublicChrome({ children }: { children: ReactNode }) {
  const { headerSection, copyrightSection, navItems } = usePublicSections();

  return (
    <div className="min-h-screen bg-neutral-200 dark:bg-black transition-colors relative z-0 pb-safe-bottom">
      <ScrollProgress />
      <Suspense fallback={null}>
        {headerSection?.is_visible !== false && (
          <Navigation items={navItems} settings={headerSection?.published_settings} />
        )}
        {children}
      </Suspense>
      {copyrightSection
        ? copyrightSection.is_visible && (
            <Copyright settings={copyrightSection.published_settings} />
          )
        : <Copyright />}
    </div>
  );
}

function PortfolioPage() {
  const { visibleSections } = usePublicSections();

  useEffect(() => {
    document.title = 'Build With Passion | Tamdev* ';
  }, []);

  return (
    <PublicChrome>
      <main>
        {visibleSections.map((section) => (
          <SectionRenderer key={section.id} section={section} mode="published" />
        ))}
      </main>
    </PublicChrome>
  );
}

function AnimatedAppRoutes() {
  const location = useLocation();
  const isPublicRoute =
    !location.pathname.startsWith('/admin') && location.pathname !== '/wfx-login';

  const [isLoading, setIsLoading] = useState(isPublicRoute);
  const [loadingSpeed, setLoadingSpeed] = useState<'normal' | 'fast'>('normal');
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage(
        { type: 'TAMDEV_PREVIEW_ROUTE', path: location.pathname },
        window.location.origin
      );
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!isPublicRoute) {
      setIsLoading(false);
      prevPathRef.current = location.pathname;
      return;
    }

    if (prevPathRef.current !== null && prevPathRef.current !== location.pathname) {
      setLoadingSpeed('fast');
      setIsLoading(true);
    }
    prevPathRef.current = location.pathname;
  }, [location.pathname, isPublicRoute]);

  return (
    <>
      <AnimatePresence mode="wait">
        {isLoading && (
          <Loading
            key={location.pathname}
            setIsLoading={setIsLoading}
            speed={loadingSpeed}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname.startsWith('/admin') ? 'admin' : location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Routes location={location} key={location.pathname}>
            {/* Public Portfolio */}
            <Route path="/" element={<PortfolioPage />} />

            {/* Blog Routes with shared Portfolio Sidebar & Footer */}
            <Route
              path="/blog"
              element={
                <PublicChrome>
                  <BlogList />
                </PublicChrome>
              }
            />
            <Route
              path="/blog/:slug"
              element={
                <PublicChrome>
                  <BlogDetail />
                </PublicChrome>
              }
            />

            {/* Admin Login Route */}
            <Route path="/wfx-login" element={<Login />} />

            {/* Protected Admin CMS Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/admin/customize/editor" element={<CustomizeSite />} />
              <Route path="/admin/preview" element={<CustomizePreview />} />
              <Route path="/admin/preview/blog" element={<CustomizePreview />} />
              <Route path="/admin/preview/blog/:slug" element={<CustomizePreview />} />
              <Route element={<AdminLayout />}>
                <Route path="/admin/projects" element={<Navigate to="/admin/customize" replace />} />
                <Route path="/admin/profile" element={<Navigate to="/admin/customize" replace />} />
                <Route path="/admin/socials" element={<ManageSocials />} />
                <Route path="/admin/blog" element={<ManageBlogPosts />} />
                <Route path="/admin/blog/new" element={<BlogPostEditor />} />
                <Route path="/admin/blog/:id" element={<BlogPostEditor />} />
                <Route path="/admin/files" element={<ManageFiles />} />
                <Route path="/admin/experience" element={<Navigate to="/admin/customize" replace />} />
                <Route path="/admin/customize" element={<ThemesDashboard />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AnimatedAppRoutes />
        <SpeedInsights />
      </BrowserRouter>
    </ThemeProvider>
  );
}
