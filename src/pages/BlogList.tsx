import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';

export default function BlogList() {
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const tags = ['All', ...Array.from(new Set(DRAFT_BLOG_POSTS.flatMap((p) => p.tags)))];
  const posts =
    selectedTag === 'All'
      ? DRAFT_BLOG_POSTS
      : DRAFT_BLOG_POSTS.filter((p) => p.tags.includes(selectedTag));

  return (
    <div className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 sm:px-8 py-16 transition-colors">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/?draft=1"
            className="font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
          >
            ← Back to Portfolio
          </Link>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded-full border border-orange-500/40 text-orange-600 dark:text-orange-400">
            Draft Preview
          </span>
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

        <div className="space-y-4">
          {posts.map((post) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="block p-6 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 hover:border-orange-500 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                <span>{post.date}</span>
                <span>{post.readTime}</span>
              </div>
              <h2 className="font-gambarino text-2xl font-semibold">{post.title}</h2>
              <p className="font-mono text-sm text-neutral-600 dark:text-neutral-400">
                {post.excerpt}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
