import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPosts.map((post) => (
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
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>{post.date}</span>
                      <span>{post.readTime}</span>
                    </div>
                    <h2 className="font-gambarino text-xl font-semibold text-neutral-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-500 transition-colors line-clamp-2">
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
        )}
      </div>
    </div>
  );
}
