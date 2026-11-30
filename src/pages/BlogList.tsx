import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';
import { SiteSection } from '../types/cms';

interface BlogListItem {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
  author?: string | null;
  coverImageUrl?: string | null;
}

export default function BlogList() {
  const [searchParams] = useSearchParams();
  const isDraft = searchParams.get('draft') === '1';

  const [posts, setPosts] = useState<BlogListItem[]>(isDraft ? DRAFT_BLOG_POSTS : []);
  const [loading, setLoading] = useState(!isDraft);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [loadMode, setLoadMode] = useState<'pagination' | 'lazy'>('pagination');
  const [pageSize, setPageSize] = useState<number>(6);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Sync blog_page settings from theme/DB and live Customize Editor postMessage
  useEffect(() => {
    const isEmbedded = typeof window !== 'undefined' && window.parent !== window;

    const applyBlogPageSettings = (rawSettings?: Record<string, unknown>) => {
      if (!rawSettings) return;
      const mode = rawSettings.loadMode === 'lazy' ? 'lazy' : 'pagination';
      const size = Math.max(2, Number(rawSettings.pageSize) || 6);
      setLoadMode(mode);
      setPageSize(size);
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'TAMDEV_PREVIEW_UPDATE' && Array.isArray(event.data.sections)) {
        const blogPage = (event.data.sections as SiteSection[]).find(
          (s) => s.type === 'blog_page'
        );
        if (blogPage) {
          applyBlogPageSettings(blogPage.draft_settings);
        }
      }
    };

    if (isEmbedded) {
      window.addEventListener('message', handleMessage);
      window.parent.postMessage({ type: 'TAMDEV_PREVIEW_ROUTE', path: '/blog' }, window.location.origin);
      window.parent.postMessage({ type: 'TAMDEV_PREVIEW_READY' }, window.location.origin);
    }

    let cancelled = false;
    async function loadBlogPageSettings() {
      const useDraftSource = isDraft || isEmbedded;
      const { data: themeData } = await (useDraftSource
        ? supabase.from('site_themes').select('sections').eq('is_live', true).limit(1).maybeSingle()
        : supabase.from('public_site_themes').select('sections').eq('is_live', true).limit(1).maybeSingle());

      if (cancelled) return;
      if (themeData && Array.isArray(themeData.sections)) {
        const blogPage = (themeData.sections as SiteSection[]).find(
          (s) => s.type === 'blog_page'
        );
        if (blogPage) {
          applyBlogPageSettings(
            useDraftSource ? blogPage.draft_settings : blogPage.published_settings
          );
          return;
        }
      }

      const { data: secData } = await (useDraftSource
        ? supabase
            .from('site_sections')
            .select('draft_settings, published_settings')
            .eq('type', 'blog_page')
            .limit(1)
            .maybeSingle()
        : supabase
            .from('public_site_sections')
            .select('published_settings')
            .eq('type', 'blog_page')
            .limit(1)
            .maybeSingle());

      if (!cancelled && secData) {
        const settings = useDraftSource
          ? (secData as { draft_settings?: Record<string, unknown> }).draft_settings
          : (secData as { published_settings?: Record<string, unknown> }).published_settings;
        applyBlogPageSettings(settings);
      }
    }

    loadBlogPageSettings();
    return () => {
      cancelled = true;
      if (isEmbedded) {
        window.removeEventListener('message', handleMessage);
      }
    };
  }, [isDraft]);

  useEffect(() => {
    document.title = 'Blog | Tamdev';
    if (isDraft) {
      setPosts(DRAFT_BLOG_POSTS);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPosts() {
      setLoading(true);
      const { data, error } = await supabase
        .from('blog_posts')
        .select('slug, title, excerpt, tags, read_time, author, cover_image_url, published_at, created_at')
        .eq('is_published', true)
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (cancelled) return;
      if (!error && data) {
        setPosts(
          data.map((row) => ({
            slug: row.slug,
            title: row.title,
            excerpt: row.excerpt,
            date: new Date(row.published_at || row.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            }),
            readTime: row.read_time,
            tags: row.tags ?? [],
            author: row.author,
            coverImageUrl: row.cover_image_url,
          }))
        );
      }
      setLoading(false);
    }

    loadPosts();
    return () => {
      cancelled = true;
    };
  }, [isDraft]);

  const tags = ['All', ...Array.from(new Set(posts.flatMap((p) => p.tags)))];
  const filteredPosts =
    selectedTag === 'All'
      ? posts
      : posts.filter((p) => p.tags.includes(selectedTag));

  useEffect(() => {
    setCurrentPage(1);
    setVisibleCount(pageSize);
  }, [selectedTag, loadMode, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const displayedPosts =
    loadMode === 'lazy'
      ? filteredPosts.slice(0, visibleCount)
      : filteredPosts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const hasMoreLazy = loadMode === 'lazy' && visibleCount < filteredPosts.length;

  useEffect(() => {
    if (!hasMoreLazy || !loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filteredPosts.length, prev + pageSize));
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMoreLazy, filteredPosts.length, pageSize]);

  return (
    <div className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 sm:px-8 lg:pl-64 pt-20 lg:pt-16 pb-16 transition-colors">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to={isDraft ? '/?draft=1' : '/'}
            className="font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
          >
            ← Back to Portfolio
          </Link>
          {isDraft && (
            <span className="font-mono text-[11px] px-2.5 py-1 rounded-full border border-orange-500/40 text-orange-600 dark:text-orange-400">
              Draft Preview
            </span>
          )}
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-orange-600 dark:text-orange-500">
            BLOG
          </p>
          <h1 className="font-gambarino text-4xl sm:text-5xl font-semibold">
            Notes & Articles
          </h1>
          <p className="font-mono text-sm text-neutral-600 dark:text-neutral-400">
            Writing on networking, web engineering, and automation.
          </p>
        </div>

        {tags.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1 rounded-full font-mono text-xs border transition-colors ${
                  selectedTag === tag
                    ? 'bg-orange-600 border-orange-600 text-white'
                    : 'border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-orange-500'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="font-mono text-sm text-neutral-500 dark:text-neutral-400">
            Loading articles...
          </p>
        ) : filteredPosts.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 text-center">
            <p className="font-mono text-sm text-neutral-500 dark:text-neutral-400">
              No published articles yet.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {displayedPosts.map((post) => (
                <Link
                  key={post.slug}
                  to={isDraft ? `/blog/${post.slug}?draft=1` : `/blog/${post.slug}`}
                  className="group flex flex-col rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 hover:border-orange-500 transition-colors overflow-hidden"
                >
                  {/* Uniform Card Cover */}
                  <div className="aspect-[16/10] w-full bg-neutral-300/60 dark:bg-neutral-900 border-b border-neutral-300/80 dark:border-neutral-800 overflow-hidden flex items-center justify-center">
                    {post.coverImageUrl ? (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <FileText
                        size={28}
                        className="text-neutral-400 dark:text-neutral-700 group-hover:text-orange-500 transition-colors"
                      />
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span>{post.date}</span>
                        <span>{post.readTime}</span>
                      </div>
                      <h2 className="font-gambarino text-base sm:text-xl font-semibold text-neutral-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-500 transition-colors line-clamp-2">
                        {post.title}
                      </h2>
                      {post.excerpt && (
                        <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {post.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="font-mono text-[10px] px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination Controls */}
            {loadMode === 'pagination' && totalPages > 1 && (
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-neutral-300/70 dark:border-neutral-800">
                <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="p-2 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200 hover:border-orange-500 disabled:opacity-35 transition"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`min-w-[32px] h-8 px-2 rounded-lg font-mono text-xs border transition ${
                        currentPage === page
                          ? 'bg-orange-600 border-orange-600 text-white font-semibold'
                          : 'border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:border-orange-500'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="p-2 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200 hover:border-orange-500 disabled:opacity-35 transition"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* Lazy Load Sentinel */}
            {loadMode === 'lazy' && hasMoreLazy && (
              <div
                ref={loadMoreRef}
                className="py-6 text-center font-mono text-xs text-neutral-500 dark:text-neutral-400"
              >
                Loading more articles...
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
