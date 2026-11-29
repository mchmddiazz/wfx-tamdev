import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';
import { SectionSettings } from '../types/cms';

interface SectionProps {
  id?: string;
  settings?: SectionSettings;
}

const sectionClass =
  'w-full flex flex-col items-start justify-center bg-neutral-200 dark:bg-black transition-colors px-6 sm:px-8 py-16';

function SectionHeader({ eyebrow, heading }: { eyebrow: string; heading: string }) {
  return (
    <div className="space-y-2 mb-8">
      <p className="font-mono text-xs uppercase tracking-widest text-orange-600 dark:text-orange-500">
        {eyebrow}
      </p>
      <h2 className="font-gambarino text-3xl sm:text-4xl font-semibold text-neutral-900 dark:text-white leading-tight">
        {heading}
      </h2>
    </div>
  );
}

export function StatsSection({ id = 'stats', settings = {} }: SectionProps) {
  const stats = [
    { label: 'Projects Shipped', value: String(settings.stat1Value ?? '25+') },
    { label: 'Networks Deployed', value: String(settings.stat2Value ?? '40+') },
    { label: 'Years Experience', value: String(settings.stat3Value ?? '4+') },
    { label: 'Core Uptime', value: String(settings.stat4Value ?? '99.9%') },
  ];

  return (
    <section id={id} className={sectionClass}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-4xl mx-auto w-full grid grid-cols-2 sm:grid-cols-4 gap-4"
      >
        {stats.map((item) => (
          <div
            key={item.label}
            className="p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950"
          >
            <p className="font-gambarino text-3xl font-semibold text-orange-600 dark:text-orange-500">
              {item.value}
            </p>
            <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400 mt-1">
              {item.label}
            </p>
          </div>
        ))}
      </motion.div>
    </section>
  );
}

export function ServicesSection({ id = 'services', settings = {} }: SectionProps) {
  const services = [
    {
      title: 'Network & SD-WAN Architecture',
      desc: 'Multi-site routing, MikroTik/Cisco setup, failover tuning, and automated monitoring.',
    },
    {
      title: 'Full-Stack Web Apps',
      desc: 'Fast React, TypeScript, and Supabase applications tailored to real operational workflows.',
    },
    {
      title: 'Ops & Bot Automation',
      desc: 'Python scripts and Telegram bots for alerting, diagnostics, and daily team workflows.',
    },
  ];

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-4xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'SERVICES')}
          heading={String(settings.heading ?? 'What I Can Help You Build')}
        />
        <div className="grid sm:grid-cols-3 gap-4">
          {services.map((svc) => (
            <div
              key={svc.title}
              className="p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 flex flex-col justify-between gap-4"
            >
              <div>
                <h3 className="font-gambarino text-xl text-neutral-900 dark:text-white mb-2">
                  {svc.title}
                </h3>
                <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {svc.desc}
                </p>
              </div>
              <a
                href="#contact"
                className="font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
              >
                Discuss project ↗
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TechStackSection({ id = 'tech-stack', settings = {} }: SectionProps) {
  const groups = [
    { group: 'Networking', items: ['MikroTik', 'SD-WAN', 'BGP / OSPF', 'SNMP', 'WireGuard'] },
    { group: 'Frontend', items: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Framer Motion'] },
    { group: 'Backend & Ops', items: ['Python', 'Supabase', 'PostgreSQL', 'Docker', 'Linux'] },
  ];

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-4xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'STACK')}
          heading={String(settings.heading ?? 'Tools & Technologies')}
        />
        <div className="grid sm:grid-cols-3 gap-6">
          {groups.map((g) => (
            <div key={g.group} className="space-y-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                {g.group}
              </h3>
              <div className="flex flex-wrap gap-2">
                {g.items.map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1.5 rounded-lg font-mono text-xs border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-800 dark:text-neutral-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection({ id = 'testimonials', settings = {} }: SectionProps) {
  const quotes = [
    {
      quote: 'Clean rollout across all branch sites—failover worked on day one without manual intervention.',
      author: 'Infrastructure Lead',
      org: 'Enterprise Client',
    },
    {
      quote: 'Delivered the monitoring dashboard ahead of schedule with clear documentation for our ops team.',
      author: 'Operations Manager',
      org: 'ISP Partner',
    },
  ];

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-4xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'TESTIMONIALS')}
          heading={String(settings.heading ?? 'Client Feedback')}
        />
        <div className="grid sm:grid-cols-2 gap-4">
          {quotes.map((q) => (
            <blockquote
              key={q.author}
              className="p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 space-y-3"
            >
              <p className="font-mono text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                “{q.quote}”
              </p>
              <footer className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                <span className="text-neutral-900 dark:text-white font-medium">{q.author}</span> · {q.org}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BlogPreviewSection({ id = 'blog', settings = {} }: SectionProps) {
  const [searchParams] = useSearchParams();
  const isDraft = searchParams.get('draft') === '1';
  const [posts, setPosts] = useState(
    isDraft
      ? DRAFT_BLOG_POSTS.slice(0, 3).map((p) => ({ ...p, coverImageUrl: null as string | null }))
      : ([] as {
          slug: string;
          title: string;
          excerpt: string;
          date: string;
          readTime: string;
          coverImageUrl?: string | null;
        }[])
  );

  useEffect(() => {
    if (isDraft) {
      setPosts(
        DRAFT_BLOG_POSTS.slice(0, 3).map((p) => ({ ...p, coverImageUrl: null }))
      );
      return;
    }

    let cancelled = false;
    async function loadLatest() {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('slug, title, excerpt, read_time, cover_image_url, published_at, created_at')
        .eq('is_published', true)
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(3);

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
            coverImageUrl: row.cover_image_url,
          }))
        );
      }
    }

    loadLatest();
    return () => {
      cancelled = true;
    };
  }, [isDraft]);

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-4xl mx-auto w-full">
        <div className="flex items-end justify-between gap-4 mb-8">
          <SectionHeader
            eyebrow={String(settings.eyebrow ?? 'WRITING')}
            heading={String(settings.heading ?? 'Latest Blog Posts')}
          />
          <Link
            to={isDraft ? '/blog?draft=1' : '/blog'}
            className="font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline mb-8 shrink-0"
          >
            View all posts →
          </Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-5">
          {posts.map((post) => (
            <Link
              key={post.slug}
              to={isDraft ? `/blog/${post.slug}?draft=1` : `/blog/${post.slug}`}
              className="group flex flex-col rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 hover:border-orange-500 transition-colors overflow-hidden"
            >
              <div className="aspect-[16/10] w-full bg-neutral-300/60 dark:bg-neutral-900 border-b border-neutral-300/80 dark:border-neutral-800 overflow-hidden flex items-center justify-center">
                {post.coverImageUrl ? (
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <FileText
                    size={24}
                    className="text-neutral-400 dark:text-neutral-700 group-hover:text-orange-500 transition-colors"
                  />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    {post.date} · {post.readTime}
                  </p>
                  <h3 className="font-gambarino text-lg text-neutral-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-500 transition-colors line-clamp-2">
                    {post.title}
                  </h3>
                  {post.excerpt && (
                    <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400 line-clamp-3">
                      {post.excerpt}
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-orange-600 dark:text-orange-500">
                  Read article →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
