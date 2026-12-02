import { useEffect, useRef, useState, FormEvent, KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Bold,
  ChevronDown,
  Code,
  Copy,
  ExternalLink,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StoredFileItem, uploadPortfolioFile } from '../../lib/storage';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { FilePickerModal } from '../../components/admin/FilePickerModal';

interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  tags: string[];
  read_time: string;
  author?: string | null;
  cover_image_url?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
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

function calculateReadTime(text: string): string {
  const words = text
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export default function BlogPostEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Core post fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [contentText, setContentText] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [isExcerptOpen, setIsExcerptOpen] = useState(false);

  // SEO fields
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [isSeoOpen, setIsSeoOpen] = useState(false);

  // Sidebar fields
  const [isPublished, setIsPublished] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [author, setAuthor] = useState('Mochamad Dhias Ath-Thariq');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [filePickerMode, setFilePickerMode] = useState<'content' | 'cover' | null>(null);

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = isNew ? 'Add blog post | Tamdev CMS' : 'Edit blog post | Tamdev CMS';
  }, [isNew]);

  // Close More actions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load existing post when editing
  useEffect(() => {
    if (isNew || !id) return;
    let cancelled = false;

    async function loadPost() {
      setLoading(true);
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('id', id)
        .single();

      if (cancelled) return;
      if (error || !data) {
        alert('Blog post not found');
        navigate('/admin/blog');
        return;
      }

      const post = data as BlogPostRow;
      setTitle(post.title);
      setSlug(post.slug);
      setSlugManual(true);
      setContentText((post.content ?? []).join('\n\n'));
      setExcerpt(post.excerpt ?? '');
      setIsExcerptOpen(Boolean(post.excerpt));
      setSeoTitle(post.seo_title ?? '');
      setSeoDescription(post.seo_description ?? '');
      setIsPublished(post.is_published);
      setPublishedAt(post.published_at);
      setCoverImageUrl(post.cover_image_url ?? '');
      setAuthor(post.author || 'Mochamad Dhias Ath-Thariq');
      setTags(post.tags ?? []);
      setLoading(false);
    }

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [id, isNew, navigate]);

  // Auto-generate slug from title on new posts
  useEffect(() => {
    if (isNew && !slugManual) {
      setSlug(slugify(title));
    }
  }, [title, isNew, slugManual]);

  // Formatting toolbar helper for content textarea
  const applyFormat = (prefix: string, suffix = '', placeholder = 'text') => {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentText.slice(start, end) || placeholder;
    const next =
      contentText.slice(0, start) + prefix + selected + suffix + contentText.slice(end);
    setContentText(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const url = await uploadPortfolioFile(file, 'blog');
      setCoverImageUrl(url);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFilePicked = (item: StoredFileItem) => {
    if (filePickerMode === 'cover') {
      setCoverImageUrl(item.publicUrl);
    } else if (filePickerMode === 'content') {
      const el = contentRef.current;
      const snippet = `\n\n![${item.name}](${item.publicUrl})\n\n`;
      if (!el) {
        setContentText((prev) => prev + snippet);
      } else {
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const next = contentText.slice(0, start) + snippet + contentText.slice(end);
        setContentText(next);
        requestAnimationFrame(() => {
          el.focus();
          const pos = start + snippet.length;
          el.setSelectionRange(pos, pos);
        });
      }
    }
    setFilePickerMode(null);
  };

  const addTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (!cleaned || tags.includes(cleaned)) return;
    setTags((prev) => [...prev, cleaned]);
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
      setTagInput('');
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Title is required');
      return;
    }

    const finalSlug = (slug || slugify(title)).trim();
    if (!finalSlug) {
      alert('Slug is required');
      return;
    }

    setSaving(true);
    try {
      const contentArr = contentText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);

      const finalTags = tagInput.trim()
        ? Array.from(new Set([...tags, tagInput.trim().replace(/^#/, '')]))
        : tags;

      const nextPublishedAt = isPublished
        ? publishedAt || new Date().toISOString()
        : null;

      const payload = {
        title: title.trim(),
        slug: finalSlug,
        excerpt: excerpt.trim(),
        content: contentArr,
        tags: finalTags,
        read_time: calculateReadTime(contentText),
        author: author.trim() || 'Mochamad Dhias Ath-Thariq',
        cover_image_url: coverImageUrl.trim() || null,
        seo_title: seoTitle.trim() || null,
        seo_description: seoDescription.trim() || null,
        is_published: isPublished,
        published_at: nextPublishedAt,
        updated_at: new Date().toISOString(),
      };

      if (isNew) {
        const { data, error } = await supabase
          .from('blog_posts')
          .insert([payload])
          .select('id')
          .single();
        if (error) throw error;
        if (data?.id) {
          navigate(`/admin/blog/${data.id}`, { replace: true });
        } else {
          navigate('/admin/blog');
        }
      } else {
        const { error } = await supabase
          .from('blog_posts')
          .update(payload)
          .eq('id', id);
        if (error) throw error;
        setPublishedAt(nextPublishedAt);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save blog post');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !id) return;
    setDeleting(true);
    const { error } = await supabase.from('blog_posts').delete().eq('id', id);
    setDeleting(false);
    setDeleteOpen(false);
    if (error) {
      alert(error.message);
      return;
    }
    navigate('/admin/blog');
  };

  const handleCopyUrl = () => {
    const url = `${window.location.origin}/blog/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
    setMoreOpen(false);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-neutral-400">
        Loading blog post...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Bar (Shopify-style: < Blog posts   |   View   More actions v   Save) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/blog')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-medium text-neutral-300 hover:text-white hover:border-neutral-700 transition"
          >
            <ArrowLeft size={14} />
            <span>Blog posts</span>
          </button>
          <h1 className="text-lg sm:text-xl font-bold truncate">
            {isNew ? 'Add blog post' : title || 'Edit blog post'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && slug && (
            <a
              href={`/blog/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition"
            >
              <ExternalLink size={13} />
              <span>View</span>
            </a>
          )}

          {!isNew && (
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition"
              >
                <span>More actions</span>
                <ChevronDown size={13} />
              </button>

              <AnimatePresence>
                {moreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-48 rounded-xl bg-neutral-900 border border-neutral-800 shadow-2xl py-1.5 z-30"
                  >
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-neutral-200 hover:bg-neutral-800 transition text-left"
                    >
                      <Copy size={14} className="text-neutral-400" />
                      <span>{copiedLink ? 'Copied URL!' : 'Copy post URL'}</span>
                    </button>
                    <div className="my-1 border-t border-neutral-800" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setDeleteOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition text-left"
                    >
                      <Trash2 size={14} />
                      <span>Delete blog post</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-1.5 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition"
          >
            {saving ? 'Saving...' : isNew ? 'Save post' : 'Save'}
          </button>
        </div>
      </div>

      {/* 2-Column Shopify-Style Editor Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* LEFT COLUMN (2/3) */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title + Content Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Practical SD-WAN Failover Lessons"
                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Content
              </label>
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 overflow-hidden focus-within:border-orange-500 transition-colors">
                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-neutral-800 bg-neutral-900/60">
                  <button
                    type="button"
                    title="Heading"
                    onClick={() => applyFormat('## ', '', 'Heading')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <Type size={14} />
                  </button>
                  <button
                    type="button"
                    title="Bold"
                    onClick={() => applyFormat('**', '**', 'bold text')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    title="Italic"
                    onClick={() => applyFormat('_', '_', 'italic text')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <Italic size={14} />
                  </button>
                  <div className="w-px h-4 bg-neutral-800 mx-1" />
                  <button
                    type="button"
                    title="Bullet list"
                    onClick={() => applyFormat('- ', '', 'List item')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    title="Numbered list"
                    onClick={() => applyFormat('1. ', '', 'List item')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <ListOrdered size={14} />
                  </button>
                  <div className="w-px h-4 bg-neutral-800 mx-1" />
                  <button
                    type="button"
                    title="Insert link"
                    onClick={() => applyFormat('[', '](https://)', 'link text')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <Link2 size={14} />
                  </button>
                  <button
                    type="button"
                    title="Insert image"
                    onClick={() => setFilePickerMode('content')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <ImagePlus size={14} />
                  </button>
                  <button
                    type="button"
                    title="Inline code"
                    onClick={() => applyFormat('`', '`', 'code')}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                  >
                    <Code size={14} />
                  </button>
                </div>

                <textarea
                  ref={contentRef}
                  required
                  rows={12}
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder={'Write your article here...\n\nSeparate paragraphs with a blank line.'}
                  className="w-full px-3.5 py-3 bg-transparent text-sm font-mono text-neutral-200 placeholder:text-neutral-600 leading-relaxed focus:outline-none resize-y"
                />
              </div>
            </div>
          </div>

          {/* Excerpt Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-200">Excerpt</h2>
              <button
                type="button"
                onClick={() => setIsExcerptOpen((v) => !v)}
                aria-label="Edit excerpt"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
              >
                <Pencil size={14} />
              </button>
            </div>

            {isExcerptOpen ? (
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Add a summary of the post to appear on your home page or blog."
                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-sm text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-orange-500"
              />
            ) : (
              <p
                onClick={() => setIsExcerptOpen(true)}
                className="text-xs text-neutral-400 cursor-pointer hover:text-neutral-300 transition"
              >
                {excerpt || 'Add a summary of the post to appear on your home page or blog.'}
              </p>
            )}
          </div>

          {/* Search Engine Listing Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-200">
                Search engine listing
              </h2>
              <button
                type="button"
                onClick={() => setIsSeoOpen((v) => !v)}
                aria-label="Edit search engine listing"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
              >
                <Pencil size={14} />
              </button>
            </div>

            {title || seoTitle || excerpt || seoDescription ? (
              <div className="rounded-lg bg-neutral-950/70 border border-neutral-800/80 p-3.5 space-y-1">
                <p className="text-xs font-mono text-neutral-400 truncate">
                  {window.location.origin}/blog/{slug || 'post-slug'}
                </p>
                <p className="text-sm font-medium text-orange-400 truncate">
                  {seoTitle || title || 'Post title'}
                </p>
                <p className="text-xs text-neutral-400 line-clamp-2">
                  {seoDescription || excerpt || 'Post summary will appear here.'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-neutral-400">
                Add a title and description to see how this blog post might appear in a search engine listing.
              </p>
            )}

            {isSeoOpen && (
              <div className="space-y-3 pt-2 border-t border-neutral-800">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Page title
                  </label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'SEO title override'}
                    className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Meta description
                  </label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder={excerpt || 'Meta description override'}
                    className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    URL handle (slug) *
                  </label>
                  <div className="flex items-center rounded-lg bg-neutral-950 border border-neutral-800 focus-within:border-orange-500 overflow-hidden">
                    <span className="px-3 py-2 text-xs font-mono text-neutral-500 bg-neutral-900 border-r border-neutral-800">
                      /blog/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="post-url-slug"
                      className="flex-1 px-3 py-2 bg-transparent text-sm font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (1/3) */}
        <div className="space-y-5">
          {/* Visibility Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neutral-200">Visibility</h2>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer text-neutral-200">
                <input
                  type="radio"
                  name="visibility"
                  checked={isPublished}
                  onChange={() => setIsPublished(true)}
                  className="accent-orange-600"
                />
                <span>Visible</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer text-neutral-200">
                <input
                  type="radio"
                  name="visibility"
                  checked={!isPublished}
                  onChange={() => setIsPublished(false)}
                  className="accent-orange-600"
                />
                <span>Hidden</span>
              </label>
            </div>
            {isPublished && publishedAt && (
              <p className="text-[11px] font-mono text-neutral-500 pt-1">
                Published {new Date(publishedAt).toLocaleDateString()}
              </p>
            )}
          </div>

          {/* Image Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-200">Image</h2>
              {coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setCoverImageUrl('')}
                  className="text-xs text-red-400 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
                e.target.value = '';
              }}
            />

            {coverImageUrl ? (
              <div className="space-y-2">
                <div className="relative rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950 aspect-video">
                  <img
                    src={coverImageUrl}
                    alt="Blog cover"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="py-1.5 rounded-lg bg-neutral-800 text-xs text-neutral-200 hover:bg-neutral-700 transition disabled:opacity-50"
                  >
                    {uploadingImage ? 'Uploading...' : 'Upload new'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilePickerMode('cover')}
                    className="py-1.5 rounded-lg bg-neutral-800 text-xs text-neutral-200 hover:bg-neutral-700 transition"
                  >
                    Browse files
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageUpload(file);
                  }}
                  className="border border-dashed border-neutral-700 hover:border-orange-500/70 rounded-xl p-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer bg-neutral-950/50 transition"
                >
                  <div className="p-2 rounded-lg bg-neutral-800 text-neutral-300">
                    <ImagePlus size={16} />
                  </div>
                  <span className="px-3 py-1 rounded-md bg-neutral-800 text-xs font-medium text-neutral-200">
                    {uploadingImage ? 'Uploading...' : 'Add Image'}
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    or drop an image to upload
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFilePickerMode('cover')}
                  className="w-full py-1.5 rounded-lg bg-neutral-800/80 text-xs text-neutral-300 hover:bg-neutral-800 transition"
                >
                  Select from uploaded files
                </button>
              </div>
            )}
          </div>

          {/* Organization Card */}
          <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-neutral-200">Organization</h2>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">
                Tags <span className="text-neutral-600">(Enter or comma)</span>
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-neutral-950 border border-neutral-800 focus-within:border-orange-500">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-800 text-xs text-neutral-200"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                      className="text-neutral-400 hover:text-white"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder={tags.length === 0 ? 'Networking, SD-WAN...' : 'Add tag...'}
                  className="flex-1 min-w-[90px] bg-transparent text-xs text-neutral-200 placeholder:text-neutral-600 focus:outline-none py-0.5"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <FilePickerModal
        open={filePickerMode !== null}
        defaultFolder="blog"
        title={
          filePickerMode === 'cover'
            ? 'Select or upload cover image'
            : 'Insert image into content'
        }
        onSelect={handleFilePicked}
        onClose={() => setFilePickerMode(null)}
      />

      <ConfirmDialog
        open={deleteOpen}
        variant="danger"
        title="Delete blog post?"
        description={
          <>
            <span className="text-neutral-200 font-medium">"{title}"</span> will be
            permanently deleted. This action cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        busyLabel="Deleting..."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </form>
  );
}
