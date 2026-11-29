import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';

interface BlogDetailData {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
  content: string[];
  author?: string | null;
  coverImageUrl?: string | null;
  seoTitle?: string | null;
}

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isDraft = searchParams.get('draft') === '1';

  const [post, setPost] = useState<BlogDetailData | null>(() => {
    if (!isDraft) return null;
    return DRAFT_BLOG_POSTS.find((p) => p.slug === slug) ?? null;
  });
  const [loading, setLoading] = useState(!isDraft);

  useEffect(() => {
    if (isDraft) {
      const found = DRAFT_BLOG_POSTS.find((p) => p.slug === slug) ?? null;
      setPost(found);
      if (found) document.title = `${found.title} | Tamdev`;
      setLoading(false);
      return;
    }

    if (!slug) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPost() {
      setLoading(true);
      const { data, error } = await supabase
        .from('blog_posts')
        .select('slug, title, excerpt, content, tags, read_time, author, cover_image_url, seo_title, published_at, created_at')
        .eq('slug', slug)
        .maybeSingle();

      if (cancelled) return;
      if (!error && data) {
        const mapped: BlogDetailData = {
          slug: data.slug,
          title: data.title,
          excerpt: data.excerpt,
          date: new Date(data.published_at || data.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
          readTime: data.read_time,
          tags: data.tags ?? [],
          content: data.content ?? [],
          author: data.author,
          coverImageUrl: data.cover_image_url,
          seoTitle: data.seo_title,
        };
        setPost(mapped);
        document.title = `${mapped.seoTitle || mapped.title} | Tamdev`;
      } else {
        setPost(null);
      }
      setLoading(false);
    }

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [slug, isDraft]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 py-20 flex items-center justify-center">
        <p className="font-mono text-sm text-neutral-500 dark:text-neutral-400">
          Loading article...
        </p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 py-20 flex flex-col items-center justify-center gap-4">
        <h1 className="font-gambarino text-3xl">Article not found</h1>
        <Link
          to={isDraft ? '/blog?draft=1' : '/blog'}
          className="font-mono text-sm text-orange-600 hover:underline"
        >
          ← Back to all posts
        </Link>
      </div>
    );
  }

  return (
    <article className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 sm:px-8 lg:pl-64 pt-20 lg:pt-16 pb-16 transition-colors">
      <div className="max-w-2xl mx-auto space-y-8">
        <Link
          to={isDraft ? '/blog?draft=1' : '/blog'}
          className="inline-block font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
        >
          ← Back to Blog
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-neutral-500 dark:text-neutral-400">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
            {post.author && (
              <>
                <span>·</span>
                <span>{post.author}</span>
              </>
            )}
          </div>
          <h1 className="font-gambarino text-3xl sm:text-5xl font-semibold leading-tight">
            {post.title}
          </h1>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="font-mono text-xs px-2.5 py-0.5 rounded bg-neutral-300/70 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </header>

        {post.coverImageUrl && (
          <div className="rounded-xl overflow-hidden border border-neutral-300 dark:border-neutral-800 aspect-[16/9]">
            <img
              src={post.coverImageUrl}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-5 font-mono text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
          {post.content.map((para, idx) => {
            const imgMatch = para.trim().match(/^!\[(.*?)\]\((.*?)\)$/);
            if (imgMatch) {
              const [, alt, src] = imgMatch;
              return (
                <figure
                  key={idx}
                  className="rounded-xl overflow-hidden border border-neutral-300 dark:border-neutral-800 my-6"
                >
                  <img src={src} alt={alt || post.title} className="w-full h-auto object-cover" />
                </figure>
              );
            }
            return <p key={idx}>{para}</p>;
          })}
        </div>
      </div>
    </article>
  );
}
