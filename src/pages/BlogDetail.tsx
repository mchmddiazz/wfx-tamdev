import { Link, useParams } from 'react-router-dom';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const post = DRAFT_BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 py-20 flex flex-col items-center justify-center gap-4">
        <h1 className="font-gambarino text-3xl">Article not found</h1>
        <Link to="/blog" className="font-mono text-sm text-orange-600 hover:underline">
          ← Back to all posts
        </Link>
      </div>
    );
  }

  return (
    <article className="min-h-screen bg-neutral-200 dark:bg-black text-neutral-900 dark:text-white px-6 sm:px-8 py-16 transition-colors">
      <div className="max-w-2xl mx-auto space-y-8">
        <Link
          to="/blog"
          className="inline-block font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
        >
          ← Back to Blog
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-neutral-500 dark:text-neutral-400">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
          <h1 className="font-gambarino text-3xl sm:text-5xl font-semibold leading-tight">
            {post.title}
          </h1>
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
        </header>

        <div className="space-y-5 font-mono text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
          {post.content.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </div>
    </article>
  );
}
