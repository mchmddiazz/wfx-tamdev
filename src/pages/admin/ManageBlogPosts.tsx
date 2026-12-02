import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { DRAFT_BLOG_POSTS } from '../../data/blogPosts';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  tags: string[];
  read_time: string;
  author?: string | null;
  cover_image_url?: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';
type SortDir = 'desc' | 'asc';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ManageBlogPosts() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  // Search, filter, sort, selection
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      setPosts(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (visibilityFilter === 'visible' && !p.is_published) return false;
        if (visibilityFilter === 'hidden' && p.is_published) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.author ?? '').toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const ta = new Date(a.updated_at || a.created_at).getTime();
        const tb = new Date(b.updated_at || b.created_at).getTime();
        return sortDir === 'desc' ? tb - ta : ta - tb;
      });
  }, [posts, search, visibilityFilter, sortDir]);

  const allSelected =
    filteredPosts.length > 0 && filteredPosts.every((p) => selectedIds.has(p.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPosts.map((p) => p.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Confirm dialog
  const [confirmAction, setConfirmAction] = useState<
    { type: 'bulk_delete'; ids: string[] } | { type: 'import' } | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleBulkVisibility = async (publish: boolean) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    const { error } = await supabase
      .from('blog_posts')
      .update({
        is_published: publish,
        published_at: publish ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .in('id', ids);
    if (!error) {
      setSelectedIds(new Set());
      fetchPosts();
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);

    if (confirmAction.type === 'bulk_delete') {
      const { error } = await supabase
        .from('blog_posts')
        .delete()
        .in('id', confirmAction.ids);
      setConfirmBusy(false);
      setConfirmAction(null);
      if (!error) {
        setSelectedIds(new Set());
        fetchPosts();
      }
      return;
    }

    setImporting(true);
    try {
      const existingSlugs = new Set(posts.map((p) => p.slug));
      const toInsert = DRAFT_BLOG_POSTS.filter(
        (p) => !existingSlugs.has(p.slug)
      ).map((p) => ({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        content: p.content,
        tags: p.tags,
        read_time: p.readTime,
        is_published: false,
        published_at: null,
      }));

      if (toInsert.length > 0) {
        const { error } = await supabase.from('blog_posts').insert(toInsert);
        if (error) throw error;
      }

      await fetchPosts();
      setConfirmAction(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to import draft posts');
    } finally {
      setImporting(false);
      setConfirmBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar (Shopify-style: Icon + Title left, actions right) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText size={18} className="text-neutral-300" />
          <h1 className="text-lg sm:text-xl font-bold">Blog posts</h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmAction({ type: 'import' })}
            disabled={importing}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-neutral-300 border border-neutral-800 hover:bg-neutral-800 disabled:opacity-50 transition"
          >
            {importing ? 'Importing...' : 'Import draft data'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/blog/new')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700 transition"
          >
            <Plus size={14} />
            <span>Add blog post</span>
          </button>
        </div>
      </div>

      {/* Unified Table Card */}
      <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl overflow-hidden">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as VisibilityFilter)}
              aria-label="Filter by visibility"
              className="px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-medium text-neutral-200 focus:outline-none focus:border-orange-500"
            >
              <option value="all">All</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </select>

            <div className="relative flex-1 max-w-md">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search and filter"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-400 mr-1">
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                onClick={() => handleBulkVisibility(true)}
                className="px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 transition"
              >
                Set visible
              </button>
              <button
                type="button"
                onClick={() => handleBulkVisibility(false)}
                className="px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 transition"
              >
                Set hidden
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    type: 'bulk_delete',
                    ids: Array.from(selectedIds),
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-xs text-red-400 transition"
              >
                <Trash2 size={12} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="py-12 text-center text-xs text-neutral-400">
            Loading blog posts...
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3">
            <p className="text-sm text-neutral-400">
              {posts.length === 0
                ? 'No blog posts yet.'
                : 'No blog posts match your filter.'}
            </p>
            {posts.length === 0 && (
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'import' })}
                  disabled={importing}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-800 text-white border border-neutral-700 hover:bg-neutral-700 disabled:opacity-50"
                >
                  {importing ? 'Importing...' : 'Import 3 Draft Posts'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/blog/new')}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700"
                >
                  + Add blog post
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-950/50 text-[11px] font-medium text-neutral-400">
                  <th className="py-2.5 pl-4 pr-2 w-9">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all posts"
                      className="rounded border-neutral-700 bg-neutral-900 accent-orange-600"
                    />
                  </th>
                  <th className="py-2.5 px-3">Title</th>
                  <th className="py-2.5 px-3">Visibility</th>
                  <th className="py-2.5 px-3">Author</th>
                  <th className="py-2.5 px-3">Tags</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
                      }
                      className="inline-flex items-center gap-1 hover:text-white transition"
                    >
                      <span>Updated</span>
                      {sortDir === 'desc' ? (
                        <ArrowDown size={11} />
                      ) : (
                        <ArrowUp size={11} />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-4">Published</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80 text-xs">
                {filteredPosts.map((post) => {
                  const checked = selectedIds.has(post.id);
                  return (
                    <tr
                      key={post.id}
                      className={`hover:bg-neutral-800/40 transition ${
                        checked ? 'bg-orange-500/5' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(post.id)}
                          aria-label={`Select ${post.title}`}
                          className="rounded border-neutral-700 bg-neutral-900 accent-orange-600"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          to={`/admin/blog/${post.id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-9 h-9 rounded-lg border border-neutral-800 bg-neutral-950 flex items-center justify-center shrink-0 overflow-hidden">
                            {post.cover_image_url ? (
                              <img
                                src={post.cover_image_url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon size={14} className="text-neutral-600" />
                            )}
                          </div>
                          <span className="font-medium text-neutral-100 group-hover:text-orange-400 transition line-clamp-1">
                            {post.title}
                          </span>
                        </Link>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            post.is_published
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                              : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                          }`}
                        >
                          {post.is_published ? 'Visible' : 'Hidden'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-neutral-300 whitespace-nowrap">
                        {post.author || 'Mochamad Dhias Ath-Thariq'}
                      </td>
                      <td className="py-3 px-3">
                        {post.tags.length > 0 ? (
                          <div className="flex items-center gap-1 flex-wrap">
                            {post.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="text-[11px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300"
                              >
                                {t}
                              </span>
                            ))}
                            {post.tags.length > 2 && (
                              <span className="text-[11px] text-neutral-500">
                                +{post.tags.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-neutral-600">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-neutral-400 whitespace-nowrap">
                        {formatRelativeTime(post.updated_at || post.created_at)}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-neutral-400 whitespace-nowrap">
                        {formatDate(post.published_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        variant={confirmAction?.type === 'bulk_delete' ? 'danger' : 'primary'}
        title={
          confirmAction?.type === 'bulk_delete'
            ? `Delete ${confirmAction.ids.length} blog post${
                confirmAction.ids.length === 1 ? '' : 's'
              }?`
            : 'Import draft blog posts?'
        }
        description={
          confirmAction?.type === 'bulk_delete'
            ? 'Selected blog posts will be permanently deleted. This action cannot be undone.'
            : 'Import the 3 static draft blog posts into Supabase? Duplicates (by slug) will be skipped.'
        }
        confirmLabel={
          confirmAction?.type === 'bulk_delete' ? 'Delete permanently' : 'Import posts'
        }
        busyLabel={
          confirmAction?.type === 'bulk_delete' ? 'Deleting...' : 'Importing...'
        }
        busy={confirmBusy}
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
