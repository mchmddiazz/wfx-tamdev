// shortcut: static draft data for preview; replace with Supabase blog_posts query when graduating from draft.
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
  content: string[];
}

export const DRAFT_BLOG_POSTS: BlogPost[] = [
  {
    slug: 'sd-wan-failover-lessons',
    title: 'Practical SD-WAN Failover Lessons from Multi-Site Deployments',
    excerpt:
      'What actually breaks during ISP brownouts, and how health-check timers and route priorities keep branch offices online.',
    date: '2026-11-24',
    readTime: '4 min read',
    tags: ['Networking', 'SD-WAN'],
    content: [
      'Most failover setups look great in a lab when you unplug a cable. In production, links rarely die cleanly—they brownout with 30% packet loss or 800ms jitter.',
      'Setting aggressive ICMP/HTTP probes with clear SLA thresholds (latency, jitter, packet loss) prevents traffic from pinning to a degraded primary circuit.',
      'Always test asymmetric return paths and NAT state clearing after a failover event so VoIP and persistent VPN tunnels recover cleanly.',
    ],
  },
  {
    slug: 'lightweight-cms-with-react-supabase',
    title: 'Building a Section-Based Portfolio CMS with React & Supabase',
    excerpt:
      'How a single JSON-backed section registry lets you reorder, draft, and publish portfolio blocks without redeploying.',
    date: '2026-11-18',
    readTime: '5 min read',
    tags: ['React', 'TypeScript', 'Supabase'],
    content: [
      'Instead of hardcoding every landing page section, defining a typed SectionRegistry maps each section type to its default settings and editor fields.',
      'Storing draft_settings alongside published_settings lets you preview layout changes safely before flipping the live theme.',
      'Lazy-loading section components keeps the initial bundle small even as you add more custom blocks.',
    ],
  },
  {
    slug: 'automating-ops-with-python-telegram',
    title: 'Automating Network & Ops Alerts with Python & Telegram Bots',
    excerpt:
      'Turning repetitive CLI checks into structured Telegram commands with whitelist access control and async workers.',
    date: '2026-11-10',
    readTime: '3 min read',
    tags: ['Python', 'Automation'],
    content: [
      'When an incident happens on mobile, SSHing into a jump host is slow. A locked-down Telegram bot with user-ID whitelisting gives instant diagnostics.',
      'Separating async polling from persistent session storage ensures restarts never drop active credentials or access lists.',
    ],
  },
];
