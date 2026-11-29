import { useEffect, useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function ManageBlogPosts() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [contentText, setContentText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [readTime, setReadTime] = useState('3 min read');
  const [isPublished, setIsPublished] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, saving]);

  // Auto-generate slug from title (unless manually edited)
  useEffect(() => {
    if (!slugManual && !editingId) {
      setSlug(slugify(title));
    }
  }, [title, slugManual, editingId]);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSlugManual(false);
    setExcerpt('');
    setContentText('');
    setTagsText('');
    setReadTime('3 min read');
    setIsPublished(false);
    setIsModalOpen(true);
  };

  const openEditModal = (post: BlogPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugManual(true);
    setExcerpt(post.excerpt);
    setContentText(post.content.join('\n\n'));
    setTagsText(post.tags.join(', '));
    setReadTime(post.read_time);
    setIsPublished(post.is_published);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const contentArr = contentText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      const tagsArr = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        content: contentArr,
        tags: tagsArr,
        read_time: readTime.trim(),
        is_published: isPublished,
        published_at: isPublished ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('blog_posts')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('blog_posts').insert([payload]);
        if (error) throw error;
      }

      setIsModalOpen(false);
      setEditingId(null);
      await fetchPosts();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save blog post');
    } finally {
      setSaving(false);
    }
  };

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

    // Import draft posts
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
          <h1 className="text-xl font-bold">
            Blog Posts ({posts.length})
          </h1>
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
            onClick={openAddModal}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700 transition"
          >
            + New Post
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
              onClick={openAddModal}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700"
            >
              + Write New Post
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
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm truncate">{post.title}</h3>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      post.is_published
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                    }`}
                  >
                    {post.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1 line-clamp-1">{post.excerpt}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="font-mono text-[11px] text-neutral-500">
                    /{post.slug}
                  </span>
                  <span className="text-neutral-700 dark:text-neutral-600">·</span>
                  <span className="font-mono text-[11px] text-neutral-500">
                    {post.read_time}
                  </span>
                  {post.tags.length > 0 && (
                    <>
                      <span className="text-neutral-700 dark:text-neutral-600">·</span>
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
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  onClick={() => togglePublish(post)}
                  className={`px-3 py-1.5 text-xs rounded transition ${
                    post.is_published
                      ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                  }`}
                >
                  {post.is_published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  onClick={() => openEditModal(post)}
                  className="px-3 py-1.5 text-xs rounded bg-neutral-800 hover:bg-neutral-700 transition"
                >
                  Edit
                </button>
                <button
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

      {/* ADD / EDIT POST MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
            onClick={closeModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-2xl my-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-neutral-800 pb-4 mb-5">
                <h2 className="text-lg font-bold">
                  {editingId ? 'Edit Blog Post' : 'New Blog Post'}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="text-neutral-400 hover:text-white text-xl leading-none px-2"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Article title..."
                    className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Slug *{' '}
                    <span className="text-neutral-600">(auto-generated from title)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugManual(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="article-url-slug"
                    className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm font-mono focus:outline-none focus:border-orange-500"
                  />
                </div>

                {/* Excerpt */}
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Excerpt *</label>
                  <textarea
                    required
                    rows={2}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="A short summary shown in listings..."
                    className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>

                {/* Content */}
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Content *{' '}
                    <span className="text-neutral-600">(separate paragraphs with blank lines)</span>
                  </label>
                  <textarea
                    required
                    rows={8}
                    value={contentText}
                    onChange={(e) => setContentText(e.target.value)}
                    placeholder={'First paragraph...\n\nSecond paragraph...\n\nThird paragraph...'}
                    className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm font-mono leading-relaxed focus:outline-none focus:border-orange-500"
                  />
                </div>

                {/* Tags + Read Time row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">
                      Tags <span className="text-neutral-600">(comma separated)</span>
                    </label>
                    <input
                      type="text"
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                      placeholder="Networking, SD-WAN, React"
                      className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">Read Time</label>
                    <input
                      type="text"
                      value={readTime}
                      onChange={(e) => setReadTime(e.target.value)}
                      placeholder="3 min read"
                      className="w-full px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                {/* Published toggle */}
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="rounded bg-neutral-800 border-neutral-700 accent-orange-600"
                  />
                  Publish immediately
                </label>

                {/* Actions */}
                <div className="flex justify-end gap-3 border-t border-neutral-800 pt-4 mt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-neutral-800 text-sm text-neutral-300 hover:bg-neutral-700 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Post'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
