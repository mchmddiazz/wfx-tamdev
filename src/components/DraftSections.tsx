import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { CardSlider } from './CardSlider';
import { supabase } from '../lib/supabase';
import { sanitizeHref } from '../lib/urlSafety';
import { DRAFT_BLOG_POSTS } from '../data/blogPosts';
import {
  SectionSettings,
  ServiceBlockItem,
  TechStackBlockItem,
  TestimonialBlockItem,
} from '../types/cms';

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
        className="max-w-6xl mx-auto w-full grid grid-cols-2 sm:grid-cols-4 gap-4"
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

const DEFAULT_SERVICES: ServiceBlockItem[] = [
  {
    id: 'svc-1',
    title: 'Network & SD-WAN Architecture',
    description:
      'Multi-site routing, MikroTik/Cisco setup, failover tuning, and automated monitoring.',
    cta_label: 'Discuss project ↗',
    cta_href: '#contact',
    is_active: true,
  },
  {
    id: 'svc-2',
    title: 'Full-Stack Web Apps',
    description:
      'Fast React, TypeScript, and Supabase applications tailored to real operational workflows.',
    cta_label: 'Discuss project ↗',
    cta_href: '#contact',
    is_active: true,
  },
  {
    id: 'svc-3',
    title: 'Ops & Bot Automation',
    description:
      'Python scripts and Telegram bots for alerting, diagnostics, and daily team workflows.',
    cta_label: 'Discuss project ↗',
    cta_href: '#contact',
    is_active: true,
  },
];

export function ServicesSection({ id = 'services', settings = {} }: SectionProps) {
  const rawItems = Array.isArray(settings.items)
    ? (settings.items as ServiceBlockItem[])
    : DEFAULT_SERVICES;
  const services = rawItems.filter((item) => item.is_active !== false);

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-6xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'SERVICES')}
          heading={String(settings.heading ?? 'What I Can Help You Build')}
        />
        <div className="grid sm:grid-cols-3 gap-4">
          {services.map((svc, idx) => (
            <div
              key={svc.id || `${svc.title}-${idx}`}
              className="p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 flex flex-col justify-between gap-4"
            >
              <div>
                <h3 className="font-gambarino text-xl text-neutral-900 dark:text-white mb-2">
                  {svc.title}
                </h3>
                <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed whitespace-pre-line">
                  {svc.description}
                </p>
              </div>
              <a
                href={sanitizeHref(svc.cta_href, { fallback: '#contact' })}
                className="font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline"
              >
                {svc.cta_label || 'Discuss project ↗'}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const DEFAULT_TECH_STACK: TechStackBlockItem[] = [
  {
    id: 'stack-1',
    group: 'Networking',
    items: ['MikroTik', 'SD-WAN', 'BGP / OSPF', 'SNMP', 'WireGuard'],
    is_active: true,
  },
  {
    id: 'stack-2',
    group: 'Frontend',
    items: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Framer Motion'],
    is_active: true,
  },
  {
    id: 'stack-3',
    group: 'Backend & Ops',
    items: ['Python', 'Supabase', 'PostgreSQL', 'Docker', 'Linux'],
    is_active: true,
  },
];

export function TechStackSection({ id = 'tech-stack', settings = {} }: SectionProps) {
  const rawItems = Array.isArray(settings.items)
    ? (settings.items as TechStackBlockItem[])
    : DEFAULT_TECH_STACK;
  const groups = rawItems.filter((g) => g.is_active !== false);
  const layout = settings.layout === '3col' ? '3col' : '1x1';

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-6xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'STACK')}
          heading={String(settings.heading ?? 'Tools & Technologies')}
        />
        <div
          className={
            layout === '3col' ? 'grid sm:grid-cols-3 gap-6' : 'grid grid-cols-1 gap-6'
          }
        >
          {groups.map((g, idx) => (
            <div
              key={g.id || `${g.group}-${idx}`}
              className={
                layout === '1x1'
                  ? 'p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 space-y-3'
                  : 'space-y-3'
              }
            >
              <h3 className="font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                {g.group}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(Array.isArray(g.items) ? g.items : []).map((item) => (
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

const DEFAULT_TESTIMONIALS: TestimonialBlockItem[] = [
  {
    id: 'test-1',
    quote:
      'Clean rollout across all branch sites—failover worked on day one without manual intervention.',
    author: 'Infrastructure Lead',
    org: 'Enterprise Client',
    is_active: true,
  },
  {
    id: 'test-2',
    quote:
      'Delivered the monitoring dashboard ahead of schedule with clear documentation for our ops team.',
    author: 'Operations Manager',
    org: 'ISP Partner',
    is_active: true,
  },
];

export function TestimonialsSection({ id = 'testimonials', settings = {} }: SectionProps) {
  const rawItems = Array.isArray(settings.items)
    ? (settings.items as TestimonialBlockItem[])
    : DEFAULT_TESTIMONIALS;
  const quotes = rawItems.filter((q) => q.is_active !== false);
  const useSlider = quotes.length > 3;

  const renderCard = (q: TestimonialBlockItem, idx: number, isSlide: boolean) => (
    <blockquote
      key={q.id || `${q.author}-${idx}`}
      className={`p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 space-y-3 ${
        isSlide
          ? 'snap-start shrink-0 w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] flex flex-col justify-between'
          : ''
      }`}
    >
      <p className="font-mono text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
        “{q.quote}”
      </p>
      <footer className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
        <span className="text-neutral-900 dark:text-white font-medium">{q.author}</span>
        {q.org ? ` · ${q.org}` : ''}
      </footer>
    </blockquote>
  );

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-6xl mx-auto w-full">
        <SectionHeader
          eyebrow={String(settings.eyebrow ?? 'TESTIMONIALS')}
          heading={String(settings.heading ?? 'Client Feedback')}
        />
        {useSlider ? (
          <CardSlider itemCount={quotes.length}>
            {quotes.map((q, idx) => renderCard(q, idx, true))}
          </CardSlider>
        ) : (
          <div className={`grid gap-4 ${quotes.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {quotes.map((q, idx) => renderCard(q, idx, false))}
          </div>
        )}
      </div>
    </section>
  );
}

export function BlogPreviewSection({ id = 'blog', settings = {} }: SectionProps) {
  const [searchParams] = useSearchParams();
  const isDraft = searchParams.get('draft') === '1';
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [posts, setPosts] = useState(
    isDraft
      ? DRAFT_BLOG_POSTS.slice(0, 5).map((p) => ({ ...p, coverImageUrl: null as string | null }))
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
        DRAFT_BLOG_POSTS.slice(0, 5).map((p) => ({ ...p, coverImageUrl: null }))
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
        .limit(5);

      if (cancelled) return;
      if (!error && data) {
        setPosts(
          data.slice(0, 5).map((row) => ({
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

  const useSlider = posts.length > 3 || (isMobile && posts.length > 1);

  const renderPostCard = (
    post: (typeof posts)[number],
    isSlide: boolean
  ) => (
    <Link
      key={post.slug}
      to={isDraft ? `/blog/${post.slug}?draft=1` : `/blog/${post.slug}`}
      className={`group flex flex-col rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 hover:border-orange-500 transition-colors overflow-hidden ${
        isSlide
          ? 'snap-start shrink-0 w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]'
          : ''
      }`}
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
  );

  return (
    <section id={id} className={sectionClass}>
      <div className="max-w-6xl mx-auto w-full">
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
        {useSlider ? (
          <CardSlider itemCount={posts.length}>
            {posts.map((post) => renderPostCard(post, true))}
          </CardSlider>
        ) : (
          <div className="grid sm:grid-cols-3 gap-5">
            {posts.map((post) => renderPostCard(post, false))}
          </div>
        )}
      </div>
    </section>
  );
}
