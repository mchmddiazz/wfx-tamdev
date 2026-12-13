import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  Plus,
  Trash2,
  Check,
  Sparkles,
  Upload,
  Database,
  Lock,
  PanelLeft,
  MoreHorizontal,
  Code2,
  BookOpen,
  Keyboard,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  FileText,
  Newspaper,
  Search,
  Star,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  ProjectBlockItem,
  SiteSection,
  SectionType,
  WorkExperienceBlockItem,
} from '../../types/cms';
import { SECTION_REGISTRY, DEFAULT_SECTIONS } from '../../lib/sectionRegistry';
import { normalizeThemeSections } from '../../lib/themeUtils';
import { StorageFolder, uploadPortfolioFile } from '../../lib/storage';
import { isSafeHref } from '../../lib/urlSafety';
import { handleTextareaNewlineKeyDown } from '../../lib/textareaUtils';
import { BlockListEditor } from '../../components/admin/BlockListEditor';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { LEGACY_WORK_EXPERIENCES } from '../../data/LegacyWorkExperiences';
import { LEGACY_PROJECTS } from '../../data/LegacyProjects';

const DEFAULT_ABOUT_GREETING = "Hi, I'm Diaz";
const DEFAULT_ABOUT_BIO =
  'Network Engineer with a 5+ year background in Digital Marketing Agencies, managing Shopify platforms for major brands like Atmos Indonesia, Persebaya Store, Woodka Watch, and 15+ client projects. Now leveraging strong technical and problem-solving skills into enterprise network engineering. Hands-on experience at Digiserve by Telkom Indonesia delivering large-scale SD-WAN configurations for PT Indomarco Prismatama, including leading Phase 2 rollout across Greater Bandung, Sumedang, and Sukabumi. Bringing strong TCP/IP fundamentals and high field adaptability to ISP operations.';

type SidebarView = 'list' | 'add' | 'inspect';

export default function CustomizeSite() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const themeId = searchParams.get('themeId');

  const [themeName, setThemeName] = useState('Tamdev Portfolio');
  const [isThemeLive, setIsThemeLive] = useState(true);
  const [sections, setSections] = useState<SiteSection[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const [pendingLeavePath, setPendingLeavePath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [tableMissing, setTableMissing] = useState(false);

  const [sidebarView, setSidebarView] = useState<SidebarView>('list');
  const [previewRoute, setPreviewRoute] = useState<string>('/');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const pageMenuRef = useRef<HTMLDivElement | null>(null);
  const [pageSubMenu, setPageSubMenu] = useState<string | null>(null);
  const [pageSearch, setPageSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    document.title = 'Customize Site | Tamdev CMS';
    fetchSections();
  }, []);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    if (!pageMenuOpen) {
      setPageSubMenu(null);
      setPageSearch('');
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (pageMenuRef.current && !pageMenuRef.current.contains(e.target as Node)) {
        setPageMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPageMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pageMenuOpen]);

  // Sync sections & selection to preview iframe
  const postPreviewUpdate = (nextSections: SiteSection[], nextSelectedId: string | null) => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'TAMDEV_PREVIEW_UPDATE',
        sections: nextSections,
        selectedId: nextSelectedId,
      },
      window.location.origin
    );
  };

  // Page switcher — the pages available to preview
  type SubPage = { key: string; label: string; path: string; subtitle?: string };
  type PreviewPage = {
    key: string;
    label: string;
    path: string;
    icon: React.ReactNode;
    subPages?: SubPage[];
  };
  const PREVIEW_PAGES: PreviewPage[] = [
    {
      key: 'home',
      label: 'Home page',
      path: '/admin/preview',
      icon: <LayoutDashboard size={14} />,
    },
    {
      key: 'blog',
      label: 'Blog',
      path: '/admin/preview/blog',
      icon: <Newspaper size={14} />,
      subPages: [
        { key: 'default-blog', label: 'Default blog', path: '/admin/preview/blog', subtitle: 'Blog post list page' },
      ],
    },
    {
      key: 'blog-detail',
      label: 'Blog Post',
      path: '/admin/preview/blog/sd-wan-failover-lessons',
      icon: <FileText size={14} />,
      subPages: [
        {
          key: 'default-blog-post',
          label: 'Default blog post',
          path: '/admin/preview/blog/sd-wan-failover-lessons',
          subtitle: 'Assigned to all blog posts',
        },
      ],
    },
  ];
  const activePage = PREVIEW_PAGES.find((p) => {
    if (p.key === 'home') return !previewRoute.startsWith('/blog');
    if (p.key === 'blog-detail') return previewRoute.startsWith('/blog/');
    return previewRoute === '/blog';
  }) ?? PREVIEW_PAGES[0];

  const navigatePreview = (path: string) => {
    setPageMenuOpen(false);
    if (iframeRef.current) {
      iframeRef.current.src = path;
    }
  };

  // Filter top-level pages by search (sub-pages not shown in level 1)
  const filteredPages = pageSearch.trim()
    ? PREVIEW_PAGES.filter((p) =>
        p.label.toLowerCase().includes(pageSearch.toLowerCase())
      )
    : PREVIEW_PAGES;

  const activeSubPage = pageSubMenu
    ? PREVIEW_PAGES.find((p) => p.key === pageSubMenu)
    : null;

  useEffect(() => {
    postPreviewUpdate(sections, selectedId);
  }, [sections, selectedId]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'TAMDEV_PREVIEW_READY') {
        postPreviewUpdate(sections, selectedId);
      } else if (event.data?.type === 'TAMDEV_PREVIEW_SELECT' && event.data.id) {
        setSelectedId(event.data.id);
        setSidebarView('inspect');
        setSidebarOpen(true);
      } else if (event.data?.type === 'TAMDEV_PREVIEW_ROUTE' && typeof event.data.path === 'string') {
        const nextPath = event.data.path;
        setPreviewRoute(nextPath);
        const blogSec = sections.find((s) => s.type === 'blog_page');
        if (nextPath.startsWith('/blog')) {
          if (blogSec) {
            setSelectedId(blogSec.id);
            setSidebarView('inspect');
            setSidebarOpen(true);
          }
        } else if (blogSec && selectedId === blogSec.id) {
          setSelectedId(null);
          setSidebarView('list');
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [sections, selectedId]);

  const fetchSections = async () => {
    setLoading(true);

    // 1. Try loading from site_themes first
    const themeQuery = themeId
      ? supabase.from('site_themes').select('*').eq('id', themeId).single()
      : supabase.from('site_themes').select('*').eq('is_live', true).single();

    const { data: themeData, error: themeError } = await themeQuery;

    if (!themeError && themeData) {
      setTableMissing(false);
      setThemeName(themeData.name);
      setIsThemeLive(themeData.is_live);
      const rawSections =
        Array.isArray(themeData.sections) && themeData.sections.length > 0
          ? themeData.sections
          : DEFAULT_SECTIONS;
      const normalized = normalizeThemeSections(rawSections);
      setSections(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      setLoading(false);
      return;
    }

    // 2. Fallback to site_sections or DEFAULT_SECTIONS
    const { data, error } = await supabase
      .from('site_sections')
      .select('*')
      .order('sort_order', { ascending: true });

    let nextSections: SiteSection[];
    if (error) {
      setTableMissing(true);
      nextSections = normalizeThemeSections(DEFAULT_SECTIONS);
    } else if (data && data.length > 0) {
      setTableMissing(false);
      nextSections = normalizeThemeSections(data);
    } else {
      setTableMissing(false);
      nextSections = normalizeThemeSections(DEFAULT_SECTIONS);
    }
    setSections(nextSections);
    setSavedSnapshot(JSON.stringify(nextSections));
    setLoading(false);
  };

  const selectedSection = sections.find((s) => s.id === selectedId) || null;
  const hasUnsavedEdits = Boolean(savedSnapshot) && JSON.stringify(sections) !== savedSnapshot;
  const hasDraftChanges = hasUnsavedEdits || sections.some((s) => s.has_unpublished_changes);

  useEffect(() => {
    if (!hasUnsavedEdits) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedEdits]);

  const handleGuardedLink = (e: React.MouseEvent, path: string) => {
    if (!hasUnsavedEdits) return;
    e.preventDefault();
    setPendingLeavePath(path);
  };

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    const header = sections.find((s) => s.type === 'header');
    const copyright = sections.find((s) => s.type === 'copyright');
    const middle = sections.filter((s) => s.type !== 'header' && s.type !== 'copyright');
    const index = middle.findIndex((s) => s.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= middle.length) return;

    const nextMiddle = [...middle];
    const [moved] = nextMiddle.splice(index, 1);
    nextMiddle.splice(target, 0, moved);

    const reordered = [
      ...(header ? [header] : []),
      ...nextMiddle,
      ...(copyright ? [copyright] : []),
    ].map((s, i) => ({
      ...s,
      sort_order: i,
      has_unpublished_changes: true,
    }));
    setSections(reordered);
  };

  const handleToggleVisibility = (id: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, is_visible: !s.is_visible, has_unpublished_changes: true }
          : s
      )
    );
  };

  const handleAddSection = (type: SectionType) => {
    const def = SECTION_REGISTRY[type];
    if (def.isStatic) return;
    const uniqueSuffix = Math.floor(Math.random() * 1000);
    const newSection: SiteSection = {
      id: `temp-${Date.now()}-${uniqueSuffix}`,
      type,
      nav_label: def.defaultNavLabel,
      anchor_id:
        sections.some((s) => s.anchor_id === def.defaultAnchorId)
          ? `${def.defaultAnchorId}-${uniqueSuffix}`
          : def.defaultAnchorId,
      show_in_nav: true,
      is_visible: true,
      sort_order: sections.length,
      draft_settings: { ...def.defaultSettings },
      published_settings: { ...def.defaultSettings },
      has_unpublished_changes: true,
    };

    setSections((prev) => normalizeThemeSections([...prev, newSection]));
    setSelectedId(newSection.id);
    setSidebarView('inspect');
  };

  const handleRemoveSection = (id: string) => {
    const target = sections.find((s) => s.id === id);
    if (target && SECTION_REGISTRY[target.type]?.isStatic) return;
    setSections((prev) =>
      prev
        .filter((s) => s.id !== id)
        .map((s, i) => ({ ...s, sort_order: i, has_unpublished_changes: true }))
    );
    if (selectedId === id) {
      setSelectedId(null);
      setSidebarView('list');
    }
  };

  const updateSelected = (patch: Partial<SiteSection>) => {
    if (!selectedId) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === selectedId ? { ...s, ...patch, has_unpublished_changes: true } : s
      )
    );
  };

  const updateSelectedSetting = (key: string, value: unknown) => {
    if (!selectedId) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === selectedId
          ? {
              ...s,
              draft_settings: { ...s.draft_settings, [key]: value },
              has_unpublished_changes: true,
            }
          : s
      )
    );
  };

  const handleUploadFieldFile = async (
    fieldKey: string,
    folder: StorageFolder,
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const url = await uploadPortfolioFile(file, folder);
      updateSelectedSetting(fieldKey, url);
      showToast('File uploaded!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload file';
      alert(msg);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSeedFromCms = async () => {
    if (!selectedSection) return;
    setSeeding(true);
    try {
      const sectionType = selectedSection.type;
      let nextDraftPatch: Record<string, unknown> = {};

      if (sectionType === 'header') {
        const { data } = await supabase
          .from('site_profile')
          .select('resume_pdf_url')
          .eq('id', 1)
          .single();
        if (data?.resume_pdf_url) {
          nextDraftPatch = { resumePdfUrl: data.resume_pdf_url };
        } else {
          showToast('No legacy resume URL found in Profile.');
          setSeeding(false);
          return;
        }
      } else if (sectionType === 'about') {
        const { data } = await supabase
          .from('site_profile')
          .select('subheadline, bio, profile_image_url')
          .eq('id', 1)
          .single();
        nextDraftPatch = {
          subheadline: data?.subheadline || DEFAULT_ABOUT_GREETING,
          bio: data?.bio || DEFAULT_ABOUT_BIO,
          profileImageUrl: data?.profile_image_url || '',
        };
      } else if (sectionType === 'background') {
        const { data, error } = await supabase
          .from('work_experiences')
          .select('*')
          .order('sort_order', { ascending: true });

        const rows = !error && data && data.length > 0 ? data : LEGACY_WORK_EXPERIENCES;
        const mapped: WorkExperienceBlockItem[] = rows.map((row, idx) => ({
          id: 'id' in row && typeof row.id === 'string' ? row.id : `exp-seed-${Date.now()}-${idx}`,
          company: row.company,
          role: row.role,
          period: row.period,
          city: row.city || '',
          description: row.description,
          is_active: row.is_active ?? true,
        }));
        nextDraftPatch = { items: mapped };
      } else if (sectionType === 'work') {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .order('sort_order', { ascending: true });

        let mapped: ProjectBlockItem[];
        if (!error && data && data.length > 0) {
          mapped = data.map((row, idx) => ({
            id: typeof row.id === 'string' ? row.id : `proj-seed-${Date.now()}-${idx}`,
            title: row.title || '',
            category: row.category || '',
            description: row.description || '',
            thumbnail_url: row.thumbnail_url || '',
            live_url: row.live_url ?? null,
            repo_url: row.repo_url ?? null,
            tech_stack: Array.isArray(row.tech_stack) ? row.tech_stack : [],
            is_published: row.is_published ?? true,
          }));
        } else {
          mapped = LEGACY_PROJECTS.map((row, idx) => ({
            id: `proj-legacy-${Date.now()}-${idx}`,
            title: row.title,
            category: row.category,
            description: row.description,
            thumbnail_url: row.image,
            live_url: row.live_url,
            repo_url: row.repo_url,
            tech_stack: row.technologies,
            is_published: true,
          }));
        }
        nextDraftPatch = { items: mapped };
      }

      setSections((prev) =>
        prev.map((s) =>
          s.id === selectedSection.id
            ? {
                ...s,
                draft_settings: { ...s.draft_settings, ...nextDraftPatch },
                has_unpublished_changes: true,
              }
            : s
        )
      );
      showToast('Seeded from existing CMS data!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to seed CMS data';
      alert(msg);
    } finally {
      setSeeding(false);
    }
  };

  const persistSections = async (publish: boolean) => {
    if (tableMissing) {
      alert('Please run supabase/migrations/20261125_create_site_themes.sql in Supabase first.');
      return;
    }

    for (const s of sections) {
      const ctaHref = s.draft_settings?.ctaHref;
      if (typeof ctaHref === 'string' && ctaHref.trim() !== '' && !isSafeHref(ctaHref)) {
        alert(
          `Invalid CTA link in "${s.nav_label || s.type}". Use https://, http://, mailto:, tel:, #anchor, or /path.`,
        );
        return;
      }
    }

    publish ? setPublishing(true) : setSaving(true);

    try {
      const normalized = normalizeThemeSections(sections).map((s, i) => ({
        ...s,
        sort_order: i,
        published_settings: publish ? s.draft_settings : s.published_settings,
        has_unpublished_changes: publish ? false : s.has_unpublished_changes,
      }));

      // Save to site_themes if themeId is present (or live theme exists)
      if (themeId) {
        if (publish) {
          await supabase.from('site_themes').update({ is_live: false }).neq('id', themeId);
        }
        const { error } = await supabase
          .from('site_themes')
          .update({
            sections: normalized,
            ...(publish ? { is_live: true } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq('id', themeId);

        if (error) throw error;
        if (publish) setIsThemeLive(true);
      } else {
        // Fallback: save to site_sections
        const { data: existingRows } = await supabase.from('site_sections').select('id');
        const existingIds = new Set((existingRows || []).map((r: { id: string }) => r.id));
        const currentIds = new Set(normalized.map((s) => s.id));

        for (const id of existingIds) {
          if (!currentIds.has(id)) {
            await supabase.from('site_sections').delete().eq('id', id);
          }
        }

        for (let i = 0; i < normalized.length; i++) {
          const s = normalized[i];
          const isTemp = s.id.startsWith('temp-') || s.id.startsWith('default-');
          const payload = {
            type: s.type,
            nav_label: s.nav_label,
            anchor_id: s.anchor_id,
            show_in_nav: s.show_in_nav,
            is_visible: s.is_visible,
            sort_order: i,
            draft_settings: s.draft_settings,
            published_settings: s.published_settings,
            has_unpublished_changes: s.has_unpublished_changes,
            updated_at: new Date().toISOString(),
          };

          if (isTemp) {
            const { error } = await supabase.from('site_sections').insert([payload]);
            if (error) throw error;
          } else {
            const { error } = await supabase
              .from('site_sections')
              .update(payload)
              .eq('id', s.id);
            if (error) throw error;
          }
        }
      }

      await fetchSections();
      // Hot-reload: notify all open tabs (ThemesDashboard preview + public site tabs)
      try {
        const bc = new BroadcastChannel('tamdev_theme');
        bc.postMessage({ type: 'TAMDEV_THEME_SAVED', themeId: themeId ?? null, publish });
        bc.close();
      } catch {
        // BroadcastChannel not supported — no-op
      }
      showToast(publish ? 'Published to live site!' : 'Changes saved!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save changes';
      alert(msg);
    } finally {
      setSaving(false);
      setPublishing(false);
    }
  };

  const portfolioDefs = Object.values(SECTION_REGISTRY).filter(
    (d) => !d.isStatic && d.category === 'portfolio'
  );
  const customDefs = Object.values(SECTION_REGISTRY).filter(
    (d) => !d.isStatic && d.category === 'custom'
  );

  const headerSection = sections.find((s) => s.type === 'header');
  const copyrightSection = sections.find((s) => s.type === 'copyright');
  const blogPageSection = sections.find((s) => s.type === 'blog_page');
  const middleSections = sections.filter(
    (s) => s.type !== 'header' && s.type !== 'copyright' && s.type !== 'blog_page'
  );
  const isBlogPreviewRoute = previewRoute.startsWith('/blog');

  return (
    <div className="h-screen flex flex-col bg-neutral-950 text-neutral-100 overflow-hidden">
      {/* Top Shopify-style Customizer Bar */}
      <header className="h-14 shrink-0 border-b border-neutral-800 bg-neutral-900 px-3 md:px-4 flex items-center justify-between gap-2 md:gap-4">
        {/* Left: Back to Themes + Sidebar Toggle + (Mobile) 2-line Theme Name & Status */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/admin/customize"
              onClick={(e) => handleGuardedLink(e, '/admin/customize')}
              title="Back to Themes"
              aria-label="Back to Themes"
              className="h-8 w-8 md:w-auto md:px-2 inline-flex items-center justify-center gap-1.5 text-xs text-neutral-300 hover:text-white rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 transition"
            >
              <ArrowLeft size={15} />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Hide section sidebar' : 'Show section sidebar'}
              aria-pressed={sidebarOpen}
              title={sidebarOpen ? 'Hide section sidebar' : 'Show section sidebar'}
              className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border transition ${
                sidebarOpen
                  ? 'bg-orange-500/15 text-orange-400 border-orange-500/30 hover:bg-orange-500/25'
                  : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:text-white hover:bg-neutral-700'
              }`}
            >
              <PanelLeft size={15} />
            </button>
          </div>

          {/* Mobile 2-line theme name + status */}
          <div className="flex md:hidden flex-col justify-center min-w-0 leading-tight">
            <span className="font-semibold text-xs text-orange-500 tracking-tight truncate max-w-[135px]">
              {themeName}
            </span>
            <span
              className={`mt-0.5 w-fit text-[10px] leading-none px-1.5 py-0.5 rounded-full border ${
                !isThemeLive || hasDraftChanges
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {isThemeLive ? (hasDraftChanges ? 'Unsaved' : 'Live') : 'Draft'}
            </span>
          </div>
        </div>

        {/* Center (Desktop): Active Theme Name + Status + Page Switcher */}
        <div className="hidden md:flex items-center justify-center gap-2.5 min-w-0">
          <span className="font-bold text-sm text-orange-500 tracking-tight truncate max-w-[220px]">
            {themeName}
          </span>
          <span
            className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full border ${
              !isThemeLive || hasDraftChanges
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}
          >
            {isThemeLive ? (hasDraftChanges ? 'Unsaved' : 'Live') : 'Draft'}
          </span>

          {/* Page Switcher Dropdown */}
          <div className="relative" ref={pageMenuRef}>
            <button
              type="button"
              onClick={() => setPageMenuOpen((prev) => !prev)}
              aria-expanded={pageMenuOpen}
              aria-label="Switch preview page"
              className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border transition ${
                pageMenuOpen
                  ? 'bg-neutral-700 text-white border-neutral-600'
                  : 'bg-neutral-800 text-neutral-200 border-neutral-700 hover:bg-neutral-700 hover:text-white'
              }`}
            >
              <span className="text-neutral-400">{activePage.icon}</span>
              <span>{activePage.label}</span>
              <ChevronDown
                size={12}
                className={`text-neutral-400 transition-transform ${pageMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {pageMenuOpen && (
              <div
                role="menu"
                className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl z-50 text-xs overflow-hidden"
              >
                {/* Search */}
                <div className="p-2 border-b border-neutral-800">
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search pages"
                      value={pageSearch}
                      onChange={(e) => { setPageSearch(e.target.value); setPageSubMenu(null); }}
                      className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500"
                      autoFocus
                    />
                  </div>
                </div>

                {/* Level 1: page list */}
                {!pageSubMenu && (
                  <div className="py-1.5 max-h-72 overflow-y-auto">
                    {filteredPages.map((page) => {
                      const isActive = activePage.key === page.key;
                      const hasSub = Boolean(page.subPages?.length);
                      return (
                        <button
                          key={page.key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            if (hasSub) {
                              setPageSubMenu(page.key);
                            } else {
                              navigatePreview(page.path);
                            }
                          }}
                          className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left transition ${
                            isActive && !hasSub
                              ? 'bg-neutral-800 text-white'
                              : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                          }`}
                        >
                          <span className={isActive ? 'text-orange-400' : 'text-neutral-400'}>
                            {page.icon}
                          </span>
                          <span className="flex-1 font-medium">{page.label}</span>
                          {hasSub ? (
                            <ChevronRight size={13} className="text-neutral-500 shrink-0" />
                          ) : isActive ? (
                            <Check size={12} className="text-orange-400 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                    {filteredPages.length === 0 && (
                      <p className="px-3.5 py-3 text-neutral-500">No pages found.</p>
                    )}
                  </div>
                )}

                {/* Level 2: sub-page list */}
                {pageSubMenu && activeSubPage && (
                  <div className="py-1.5">
                    {/* Back button */}
                    <button
                      type="button"
                      onClick={() => { setPageSubMenu(null); setPageSearch(''); }}
                      className="w-full flex items-center gap-2 px-3.5 py-2.5 text-left text-neutral-200 hover:text-white font-semibold border-b border-neutral-800 mb-1 transition"
                    >
                      <ChevronRight size={13} className="text-neutral-400 rotate-180 shrink-0" />
                      <span>{activeSubPage.label}</span>
                    </button>

                    {/* Sub-page items */}
                    {activeSubPage.subPages?.map((sub) => {
                      const subRoute = sub.path.replace('/admin/preview', '') || '/';
                      const isSubActive =
                        subRoute === '/blog'
                          ? previewRoute === '/blog'
                          : previewRoute === subRoute || previewRoute.startsWith('/blog/');
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          role="menuitem"
                          onClick={() => navigatePreview(sub.path)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition ${
                            isSubActive ? 'bg-neutral-800' : 'hover:bg-neutral-800'
                          }`}
                        >
                          <Star size={14} className="text-neutral-500 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className={`font-medium truncate ${isSubActive ? 'text-white' : 'text-neutral-200'}`}>
                              {sub.label}
                            </div>
                            {sub.subtitle && (
                              <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                                {sub.subtitle}
                              </div>
                            )}
                          </div>
                          {isSubActive && (
                            <Check size={12} className="ml-auto text-orange-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {statusMsg && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 shrink-0">
              <Check size={13} /> {statusMsg}
            </span>
          )}
        </div>

        {/* Right: (Desktop) Viewport Switcher + Save Draft, (All) Theme Options + Publish */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:inline-flex h-8 items-center bg-neutral-800 rounded-lg p-0.5 border border-neutral-700 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`h-7 w-7 inline-flex items-center justify-center rounded-md transition ${
                previewMode === 'desktop'
                  ? 'bg-neutral-700 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Desktop Preview"
              aria-label="Desktop Preview"
            >
              <Monitor size={14} />
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`h-7 w-7 inline-flex items-center justify-center rounded-md transition ${
                previewMode === 'mobile'
                  ? 'bg-neutral-700 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Mobile Preview"
              aria-label="Mobile Preview"
            >
              <Smartphone size={14} />
            </button>
          </div>

          {/* <button
            type="button"
            onClick={() => persistSections(false)}
            disabled={saving || publishing}
            className="hidden md:inline-flex h-8 px-3 items-center justify-center text-xs font-medium rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 disabled:opacity-50 transition"
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button> */}
            {/* Theme Options Dropdown */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-label="Theme options"
                aria-expanded={moreMenuOpen}
                title="Theme options"
                className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border transition ${
                  moreMenuOpen
                    ? 'bg-neutral-700 text-white border-neutral-600'
                    : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:text-white hover:bg-neutral-700'
                }`}
              >
                <MoreHorizontal size={15} />
              </button>

              {moreMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-neutral-800 bg-neutral-900 shadow-2xl py-1.5 z-50 text-xs text-neutral-200"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={saving || publishing}
                    onClick={() => {
                      setMoreMenuOpen(false);
                      persistSections(false);
                    }}
                    className="md:hidden w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 disabled:opacity-50 transition text-left text-orange-400 font-medium"
                  >
                    <Check size={14} className="shrink-0" />
                    <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setSidebarOpen(true);
                      setSidebarView('list');
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <Code2 size={14} className="text-neutral-400 shrink-0" />
                    <span>Edit sections</span>
                  </button>
                  <Link
                    to="/admin/socials"
                    role="menuitem"
                    onClick={(e) => {
                      setMoreMenuOpen(false);
                      handleGuardedLink(e, '/admin/socials');
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <Database size={14} className="text-neutral-400 shrink-0" />
                    <span>Edit default theme content</span>
                  </Link>
                  <a
                    href={themeId ? `/?previewThemeId=${themeId}` : '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    onClick={() => setMoreMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <Eye size={14} className="text-neutral-400 shrink-0" />
                    <span>View</span>
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setStatusMsg('Shortcuts: Esc closes menus');
                      setTimeout(() => setStatusMsg(null), 3000);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <Keyboard size={14} className="text-neutral-400 shrink-0" />
                    <span>Keyboard shortcuts</span>
                  </button>
                  <Link
                    to="/admin/customize"
                    role="menuitem"
                    onClick={(e) => {
                      setMoreMenuOpen(false);
                      handleGuardedLink(e, '/admin/customize');
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <BookOpen size={14} className="text-neutral-400 shrink-0" />
                    <span>Manage themes</span>
                  </Link>
                  <a
                    href="mailto:mchmddiazz@gmail.com?subject=Tamdev%20CMS%20Support"
                    role="menuitem"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMoreMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-800 transition text-left"
                  >
                    <HelpCircle size={14} className="text-neutral-400 shrink-0" />
                    <span>Get support</span>
                  </a>

                  <div className="mt-1.5 pt-2 px-3.5 pb-1 border-t border-neutral-800">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-semibold text-white truncate">{themeName}</span>
                      <span className="text-[11px] text-neutral-500">v1.2</span>
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-0.5">
                      Developed by Tamdev
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => persistSections(true)}
              disabled={saving || publishing}
              className="h-8 px-3 md:px-4 inline-flex items-center justify-center text-xs font-semibold rounded-lg bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 transition"
            >
              {publishing ? 'Publishing...' : 'Publish'}
            </button>
        </div>
      </header>

      {tableMissing && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-xs text-amber-300">
          Database table <code className="font-mono">site_sections</code> not found yet — previewing defaults. Run{' '}
          <code className="font-mono">supabase/migrations/20261125_create_site_sections.sql</code> to enable saving.
        </div>
      )}

      {/* Main Split-Screen Body */}
      <div className="relative flex-1 flex overflow-hidden">
        {/* Mobile backdrop when sidebar open */}
        <div
          className={`absolute inset-0 bg-black/50 z-20 md:hidden transition-opacity duration-300 ease-out ${
            sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        {/* Left Sidebar */}
        <aside
          aria-hidden={!sidebarOpen}
          className={`absolute inset-y-0 left-0 z-30 md:static md:z-auto shrink-0 bg-neutral-900 overflow-hidden transition-all duration-300 ease-out ${
            sidebarOpen
              ? 'w-80 max-w-[85vw] translate-x-0 opacity-100 border-r border-neutral-800 md:w-80'
              : 'w-80 max-w-[85vw] -translate-x-full opacity-0 pointer-events-none border-r-0 md:w-0 md:translate-x-0'
          }`}
        >
          <div className="w-80 max-w-[85vw] h-full flex flex-col overflow-y-auto">
          {sidebarView === 'list' && (
            <div className="p-4 space-y-5">
              {loading ? (
                <p className="text-xs text-neutral-500">Loading sections...</p>
              ) : (
                <>
                  {/* Locked Blog Archive Settings (shown when previewing /blog) */}
                  {isBlogPreviewRoute && blogPageSection && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">
                        Static Blog Page
                      </span>
                      <div
                        onClick={() => {
                          setSelectedId(blogPageSection.id);
                          setSidebarView('inspect');
                        }}
                        className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border bg-orange-500/10 border-orange-500/40 hover:border-orange-500 transition cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                            <Lock size={11} className="text-orange-400 shrink-0" />
                            <span>{SECTION_REGISTRY.blog_page.name}</span>
                          </div>
                          <div className="text-[10px] text-neutral-300 truncate">
                            {blogPageSection.draft_settings?.loadMode === 'lazy'
                              ? 'Lazy Load (On Scroll)'
                              : 'Pagination'}
                            {' · '}
                            {Number(blogPageSection.draft_settings?.pageSize ?? 6)} per batch
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Top Pinned Static Header */}
                  {headerSection && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Header
                      </span>
                      <div
                        onClick={() => {
                          setSelectedId(headerSection.id);
                          setSidebarView('inspect');
                        }}
                        className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border bg-neutral-800/40 border-neutral-800 hover:border-orange-500/60 transition cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                            <Lock size={11} className="text-orange-400 shrink-0" />
                            <span>{SECTION_REGISTRY.header.name}</span>
                          </div>
                          {/* <div className="text-[10px] text-neutral-400 truncate">
                            Pinned top navigation bar
                          </div> */}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Middle Reorderable Sections */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Sections ({middleSections.length})
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {middleSections.map((sec, idx) => {
                        const def = SECTION_REGISTRY[sec.type];
                        return (
                          <div
                            key={sec.id}
                            className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border transition cursor-pointer ${
                              sec.is_visible
                                ? 'bg-neutral-800/60 border-neutral-800 hover:border-neutral-700'
                                : 'bg-neutral-900/40 border-neutral-800/60 opacity-55'
                            }`}
                            onClick={() => {
                              setSelectedId(sec.id);
                              setSidebarView('inspect');
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-white truncate">
                                {sec.nav_label || def?.name}
                              </div>
                              <div className="text-[10px] text-neutral-400 truncate">
                                {def?.name} · #{sec.anchor_id}
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleMove(sec.id, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-700 disabled:opacity-30"
                                title="Move Up"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMove(sec.id, 1)}
                                disabled={idx === middleSections.length - 1}
                                className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-700 disabled:opacity-30"
                                title="Move Down"
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleVisibility(sec.id)}
                                className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-700"
                                title={sec.is_visible ? 'Hide section' : 'Show section'}
                              >
                                {sec.is_visible ? <Eye size={13} /> : <EyeOff size={13} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveSection(sec.id)}
                                className="p-1 rounded text-neutral-400 hover:text-red-400 hover:bg-neutral-700"
                                title="Delete section"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSidebarView('add')}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-neutral-700 hover:border-orange-500 text-xs font-semibold text-orange-400 hover:text-orange-300 hover:bg-orange-500/5 transition"
                    >
                      <Plus size={14} />
                      Add Section
                    </button>
                  </div>

                  {/* Bottom Pinned Static Copyright */}
                  {copyrightSection && (
                    <div className="space-y-1.5 pt-2 border-t border-neutral-800/80">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Footer
                      </span>
                      <div
                        onClick={() => {
                          setSelectedId(copyrightSection.id);
                          setSidebarView('inspect');
                        }}
                        className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border transition cursor-pointer ${
                          copyrightSection.is_visible
                            ? 'bg-neutral-800/40 border-neutral-800 hover:border-orange-500/60'
                            : 'bg-neutral-900/40 border-neutral-800/60 opacity-55'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                            <Lock size={11} className="text-orange-400 shrink-0" />
                            <span>{SECTION_REGISTRY.copyright.name}</span>
                          </div>
                          {/* <div className="text-[10px] text-neutral-400 truncate">
                            Pinned bottom footer
                          </div> */}
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(copyrightSection.id)}
                            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-700"
                            title={copyrightSection.is_visible ? 'Hide footer' : 'Show footer'}
                          >
                            {copyrightSection.is_visible ? (
                              <Eye size={13} />
                            ) : (
                              <EyeOff size={13} />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {sidebarView === 'add' && (
            <div className="p-4 space-y-5">
              <button
                type="button"
                onClick={() => setSidebarView('list')}
                className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white"
              >
                <ArrowLeft size={13} /> Back to Sections
              </button>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  Custom Blocks
                </h3>
                <div className="space-y-2">
                  {customDefs.map((def) => (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => handleAddSection(def.type)}
                      className="w-full text-left p-3 rounded-xl bg-neutral-800/70 border border-neutral-700/70 hover:border-orange-500 transition"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Sparkles size={12} className="text-orange-400" />
                        {def.name}
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-1">{def.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  Portfolio Sections
                </h3>
                <div className="space-y-2">
                  {portfolioDefs.map((def) => (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => handleAddSection(def.type)}
                      className="w-full text-left p-3 rounded-xl bg-neutral-800/50 border border-neutral-800 hover:border-orange-500 transition"
                    >
                      <div className="text-xs font-semibold text-white">{def.name}</div>
                      <p className="text-[11px] text-neutral-400 mt-1">{def.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {sidebarView === 'inspect' && selectedSection && (() => {
            const selectedDef = SECTION_REGISTRY[selectedSection.type];
            const isStatic = Boolean(selectedDef?.isStatic);
            const canSeedFromCms = ['about', 'background', 'work', 'header'].includes(
              selectedSection.type
            );

            return (
              <div className="p-4 space-y-5">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <button
                    type="button"
                    onClick={() => setSidebarView('list')}
                    className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white"
                  >
                    <ArrowLeft size={13} /> Sections
                  </button>
                  <span className="text-xs font-semibold text-orange-400">
                    {selectedDef?.name}
                  </span>
                </div>

                {/* Seed from existing CMS data */}
                {canSeedFromCms && (
                  <div className="rounded-lg border border-neutral-800 bg-neutral-800/40 p-3 space-y-2">
                    <p className="text-[11px] text-neutral-400">
                      Populate this section from existing CMS tables or legacy defaults.
                    </p>
                    <button
                      type="button"
                      onClick={handleSeedFromCms}
                      disabled={seeding}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-medium text-orange-300 disabled:opacity-50 transition"
                    >
                      <Database size={13} />
                      {seeding ? 'Seeding...' : 'Seed from existing CMS data'}
                    </button>
                  </div>
                )}

                {/* Menu & Visibility */}
                {(!isStatic || selectedSection.type === 'copyright' || selectedSection.type === 'header') && (
                  <div className="space-y-3">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      {isStatic ? 'Visibility' : 'Menu & Visibility'}
                    </h4>

                    {!isStatic && (
                      <>
                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">
                            Nav Menu Label
                          </label>
                          <input
                            type="text"
                            value={selectedSection.nav_label}
                            onChange={(e) => updateSelected({ nav_label: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white focus:outline-none focus:border-orange-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">
                            Anchor ID
                          </label>
                          <input
                            type="text"
                            value={selectedSection.anchor_id}
                            onChange={(e) =>
                              updateSelected({
                                anchor_id: e.target.value
                                  .toLowerCase()
                                  .replace(/[^a-z0-9-_]/g, ''),
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs font-mono text-white focus:outline-none focus:border-orange-500"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedSection.show_in_nav}
                            onChange={(e) =>
                              updateSelected({ show_in_nav: e.target.checked })
                            }
                            className="rounded accent-orange-600"
                          />
                          Show in Navigation Menu
                        </label>
                      </>
                    )}

                    <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSection.is_visible}
                        onChange={(e) => updateSelected({ is_visible: e.target.checked })}
                        className="rounded accent-orange-600"
                      />
                      Visible on Page
                    </label>
                  </div>
                )}

                {/* Schema-driven Content Fields */}
                {selectedDef?.fields.length > 0 && (
                  <div className="space-y-3 border-t border-neutral-800 pt-4">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Section Settings
                    </h4>

                    {selectedDef.fields.map((field) => {
                      const val =
                        selectedSection.draft_settings[field.key] ??
                        selectedDef.defaultSettings[field.key] ??
                        (field.type === 'block_list' ? [] : '');

                      if (field.type === 'toggle') {
                        return (
                          <label
                            key={field.key}
                            className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                updateSelectedSetting(field.key, e.target.checked)
                              }
                              className="rounded accent-orange-600"
                            />
                            {field.label}
                          </label>
                        );
                      }

                      if (field.type === 'select') {
                        return (
                          <div key={field.key}>
                            <label className="block text-xs text-neutral-400 mb-1">
                              {field.label}
                            </label>
                            <select
                              value={String(val)}
                              onChange={(e) =>
                                updateSelectedSetting(field.key, e.target.value)
                              }
                              className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white focus:outline-none focus:border-orange-500"
                            >
                              {(field.options || []).map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      }

                      if (field.type === 'range') {
                        const min = field.min ?? 16;
                        const max = field.max ?? 64;
                        const step = field.step ?? 2;
                        const numVal = Number(val) || min;
                        return (
                          <div key={field.key} className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="block text-xs text-neutral-400">
                                {field.label}
                              </label>
                              <span className="text-xs font-mono text-orange-400">
                                {numVal}
                                {field.unit || ''}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={min}
                              max={max}
                              step={step}
                              value={numVal}
                              onChange={(e) =>
                                updateSelectedSetting(field.key, Number(e.target.value))
                              }
                              className="w-full accent-orange-600 cursor-pointer"
                            />
                          </div>
                        );
                      }

                      if (field.type === 'image' || field.type === 'file') {
                        const isPdf = field.type === 'file';
                        const folder: StorageFolder =
                          field.uploadFolder || (isPdf ? 'resume' : 'logos');
                        const accept = isPdf ? 'application/pdf,.pdf' : 'image/*';
                        return (
                          <div key={field.key} className="space-y-1.5">
                            <label className="block text-xs text-neutral-400">
                              {field.label}
                            </label>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={String(val)}
                                placeholder={field.placeholder}
                                onChange={(e) =>
                                  updateSelectedSetting(field.key, e.target.value)
                                }
                                className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white focus:outline-none focus:border-orange-500"
                              />
                              <input
                                ref={(el) => {
                                  fileInputRefs.current[field.key] = el;
                                }}
                                type="file"
                                accept={accept}
                                className="hidden"
                                onChange={(e) => {
                                  handleUploadFieldFile(
                                    field.key,
                                    folder,
                                    e.target.files?.[0]
                                  );
                                  e.target.value = '';
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRefs.current[field.key]?.click()}
                                disabled={uploadingField === field.key}
                                className="px-2.5 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs text-white shrink-0 flex items-center gap-1 disabled:opacity-50"
                                title={isPdf ? 'Upload PDF' : 'Upload Image'}
                              >
                                <Upload size={12} />
                                {uploadingField === field.key ? '...' : 'Upload'}
                              </button>
                            </div>
                            {field.type === 'image' && typeof val === 'string' && val && (
                              <img
                                src={val}
                                alt={field.label}
                                className="h-12 w-auto rounded border border-neutral-800 object-contain bg-neutral-950 p-1"
                              />
                            )}
                          </div>
                        );
                      }

                      if (field.type === 'block_list' && field.blockType) {
                        return (
                          <div key={field.key} className="space-y-1.5">
                            <label className="block text-xs text-neutral-400">
                              {field.label}
                            </label>
                            <BlockListEditor
                              blockType={field.blockType}
                              items={Array.isArray(val) ? val : []}
                              onChange={(next) => updateSelectedSetting(field.key, next)}
                            />
                          </div>
                        );
                      }

                      if (field.type === 'textarea') {
                        return (
                          <div key={field.key}>
                            <label className="block text-xs text-neutral-400 mb-1">
                              {field.label}
                            </label>
                            <textarea
                              rows={4}
                              value={String(val)}
                              placeholder={field.placeholder}
                              onChange={(e) =>
                                updateSelectedSetting(field.key, e.target.value)
                              }
                              onKeyDown={handleTextareaNewlineKeyDown}
                              className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white focus:outline-none focus:border-orange-500 whitespace-pre-wrap"
                            />
                          </div>
                        );
                      }

                      return (
                        <div key={field.key}>
                          <label className="block text-xs text-neutral-400 mb-1">
                            {field.label}
                          </label>
                          <input
                            type="text"
                            value={String(val)}
                            placeholder={field.placeholder}
                            onChange={(e) =>
                              updateSelectedSetting(field.key, e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white focus:outline-none focus:border-orange-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Remove Section */}
                {!isStatic && (
                  <div className="border-t border-neutral-800 pt-4">
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(selectedSection.id)}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition"
                    >
                      <Trash2 size={13} />
                      Remove Section
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
          </div>
        </aside>

        {/* Right Live Preview Canvas (iframe for authentic responsive breakpoints) */}
        <main className="flex-1 bg-neutral-950 p-4 md:p-6 overflow-hidden flex justify-center items-stretch">
          <div
            className={`h-full rounded-xl border border-neutral-800 shadow-2xl overflow-hidden bg-black transition-all duration-300 w-[390px] max-w-full ${
              previewMode === 'mobile' ? 'md:w-[390px]' : 'md:w-full'
            }`}
          >
            <iframe
              ref={iframeRef}
              src="/admin/preview"
              title="Portfolio Live Preview"
              className="w-full h-full border-0"
            />
          </div>
        </main>
      </div>
      <ConfirmDialog
        open={Boolean(pendingLeavePath)}
        variant="danger"
        title="Discard unsaved changes?"
        description="You have unsaved changes in the theme editor. If you leave now, your changes will not be saved."
        confirmLabel="Leave without saving"
        onConfirm={() => {
          const target = pendingLeavePath;
          setPendingLeavePath(null);
          if (target) navigate(target);
        }}
        onCancel={() => setPendingLeavePath(null)}
      />
    </div>
  );
}
