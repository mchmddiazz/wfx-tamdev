import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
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
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export default function ManageBlogPosts() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPosts(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Confirm dialog
  const [confirmAction, setConfirmAction] = useState<
    { type: 'delete'; item: BlogPost } | { type: 'import' } | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleDelete = (item: BlogPost) => {
    setConfirmAction({ type: 'delete', item });
  };

  const handleImportDraft = () => {
    setConfirmAction({ type: 'import' });
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);

    if (confirmAction.type === 'delete') {
      const { error } = await supabase
        .from('blog_posts')
        .delete()
        .eq('id', confirmAction.item.id);
      setConfirmBusy(false);
      setConfirmAction(null);
      if (!error) fetchPosts();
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

  const togglePublish = async (post: BlogPost) => {
    const newPublished = !post.is_published;
    const { error } = await supabase
      .from('blog_posts')
      .update({
        is_published: newPublished,
        published_at: newPublished ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', post.id);
    if (!error) fetchPosts();
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-900/60 border border-neutral-800 p-5 rounded-xl">
        <div>
          <h1 className="text-xl font-bold">Blog Posts ({posts.length})</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Create, edit, and publish blog articles.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <button
            type="button"
            onClick={handleImportDraft}
            disabled={importing}
            className="px-3 py-2 text-xs font-medium rounded-lg bg-neutral-800 text-neutral-300 border border-neutral-700 hover:bg-neutral-700 disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import Draft Data'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/blog/new')}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700 transition"
          >
            + Add blog post
          </button>
        </div>
      </div>

      {/* Blog Posts List */}
      {loading ? (
        <p className="text-sm text-neutral-400">Loading blog posts...</p>
      ) : posts.length === 0 ? (
        <div className="text-center py-12 bg-neutral-900/40 border border-dashed border-neutral-800 rounded-xl">
          <p className="text-sm text-neutral-400 mb-3">No blog posts yet.</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleImportDraft}
              disabled={importing}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-800 text-white border border-neutral-700 hover:bg-neutral-700 disabled:opacity-50"
            >
              {importing ? 'Importing...' : 'Import 3 Draft Posts'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/blog/new')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700"
            >
              + Add blog post
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-900/70 border border-neutral-800 p-4 rounded-xl hover:border-neutral-700 transition"
            >
              <Link
                to={`/admin/blog/${post.id}`}
                className="min-w-0 flex-1 group"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm truncate group-hover:text-orange-400 transition">
                    {post.title}
                  </h3>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      post.is_published
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                    }`}
                  >
                    {post.is_published ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1 line-clamp-1">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="font-mono text-[11px] text-neutral-500">
                    /blog/{post.slug}
                  </span>
                  <span className="text-neutral-700">·</span>
                  <span className="font-mono text-[11px] text-neutral-500">
                    {post.read_time}
                  </span>
                  {post.tags.length > 0 && (
                    <>
                      <span className="text-neutral-700">·</span>
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </>
                  )}
                </div>
              </Link>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <a
                  href={`/blog/${post.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  title="View post"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition"
                >
                  <ExternalLink size={12} />
                  <span>View</span>
                </a>
                <button
                  type="button"
                  onClick={() => togglePublish(post)}
                  className={`px-3 py-1.5 text-xs rounded transition ${
                    post.is_published
                      ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                  }`}
                >
                  {post.is_published ? 'Hide' : 'Publish'}
                </button>
                <Link
                  to={`/admin/blog/${post.id}`}
                  className="px-3 py-1.5 text-xs rounded bg-neutral-800 hover:bg-neutral-700 transition"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(post)}
                  className="px-3 py-1.5 text-xs rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        variant={confirmAction?.type === 'delete' ? 'danger' : 'primary'}
        title={
          confirmAction?.type === 'delete'
            ? 'Delete blog post?'
            : 'Import draft blog posts?'
        }
        description={
          confirmAction?.type === 'delete' ? (
            <>
              <span className="text-neutral-200 font-medium">
                "{confirmAction.item.title}"
              </span>{' '}
              will be permanently deleted. This action cannot be undone.
            </>
          ) : (
            'Import the 3 static draft blog posts into Supabase? Duplicates (by slug) will be skipped.'
          )
        }
        confirmLabel={
          confirmAction?.type === 'delete' ? 'Delete permanently' : 'Import posts'
        }
        busyLabel={confirmAction?.type === 'delete' ? 'Deleting...' : 'Importing...'}
        busy={confirmBusy}
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
