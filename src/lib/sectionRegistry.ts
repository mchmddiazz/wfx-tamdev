import { SectionSettings, SectionType, SiteSection } from '../types/cms';
import { StorageFolder } from './storage';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'toggle'
  | 'select'
  | 'range'
  | 'image'
  | 'file'
  | 'block_list';

export interface SectionFieldSchema {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  uploadFolder?: StorageFolder;
  blockType?:
    | 'projects'
    | 'experience'
    | 'certificates'
    | 'services'
    | 'tech_stack'
    | 'testimonials';
}

export interface SectionDefinition {
  type: SectionType;
  name: string;
  category: 'static' | 'portfolio' | 'custom';
  isStatic?: boolean;
  description: string;
  defaultNavLabel: string;
  defaultAnchorId: string;
  defaultSettings: SectionSettings;
  fields: SectionFieldSchema[];
}

export const SECTION_REGISTRY: Record<SectionType, SectionDefinition> = {
  header: {
    type: 'header',
    name: 'Header & Navigation',
    category: 'static',
    isStatic: true,
    description: 'Top navigation bar brand display and resume link.',
    defaultNavLabel: 'Header',
    defaultAnchorId: 'header',
    defaultSettings: {
      displayMode: 'text',
      brandText: 'Tamdev.',
      logoUrl: '',
      logoSize: 28,
      logoRounded: 'lg',
      showResumeLink: true,
      resumeLabel: 'Resume*',
      resumePdfUrl: '',
    },
    fields: [
      {
        key: 'displayMode',
        label: 'Brand Display Mode',
        type: 'select',
        options: [
          { label: 'Text Only', value: 'text' },
          { label: 'Logo Only', value: 'logo' },
          { label: 'Logo + Text', value: 'logo_with_text' },
        ],
      },
      {
        key: 'brandText',
        label: 'Brand Text',
        type: 'text',
        placeholder: 'Tamdev.',
      },
      {
        key: 'logoUrl',
        label: 'Brand Logo',
        type: 'image',
        placeholder: 'https://...',
        uploadFolder: 'logos',
      },
      {
        key: 'logoSize',
        label: 'Logo Size',
        type: 'range',
        min: 16,
        max: 64,
        step: 2,
        unit: 'px',
      },
      {
        key: 'logoRounded',
        label: 'Logo Border Radius',
        type: 'select',
        options: [
          { label: 'Rounded', value: 'lg' },
          { label: 'Circle', value: 'full' },
          { label: 'Square (None)', value: 'none' },
        ],
      },
      {
        key: 'showResumeLink',
        label: 'Show Resume Link',
        type: 'toggle',
      },
      {
        key: 'resumeLabel',
        label: 'Resume Link Label',
        type: 'text',
        placeholder: 'Resume*',
      },
      {
        key: 'resumePdfUrl',
        label: 'Resume PDF',
        type: 'file',
        placeholder: 'https://...',
        uploadFolder: 'resume',
      },
    ],
  },
  hero: {
    type: 'hero',
    name: 'Hero Banner',
    category: 'portfolio',
    description: 'Full-height intro headline with online status indicator.',
    defaultNavLabel: 'Intro',
    defaultAnchorId: 'intro',
    defaultSettings: {
      headline: '',
      statusText: 'Online',
      showStatusDot: true,
    },
    fields: [
      {
        key: 'headline',
        label: 'Headline (optional override)',
        type: 'textarea',
        placeholder: 'Leave blank to use Profile headline...',
      },
      {
        key: 'statusText',
        label: 'Status Badge Text',
        type: 'text',
        placeholder: 'Online',
      },
      { key: 'showStatusDot', label: 'Show Status Dot', type: 'toggle' },
    ],
  },
  about: {
    type: 'about',
    name: 'About / Bio',
    category: 'portfolio',
    description: '2-column profile photo and personal introduction.',
    defaultNavLabel: 'About',
    defaultAnchorId: 'about',
    defaultSettings: {},
    fields: [
      {
        key: 'subheadline',
        label: 'Greeting / Subheadline',
        type: 'text',
        placeholder: "Hi, I'm Diaz",
      },
      {
        key: 'bio',
        label: 'Biography',
        type: 'textarea',
        placeholder: 'Write your personal introduction...',
      },
      {
        key: 'profileImageUrl',
        label: 'Profile Image',
        type: 'image',
        placeholder: 'https://...',
        uploadFolder: 'profile',
      },
    ],
  },
  background: {
    type: 'background',
    name: 'Work Experience',
    category: 'portfolio',
    description: 'Vertical career timeline powered by dynamic experience blocks.',
    defaultNavLabel: 'Background',
    defaultAnchorId: 'background',
    defaultSettings: {
      heading: 'WORK EXPERIENCE',
    },
    fields: [
      {
        key: 'heading',
        label: 'Section Heading',
        type: 'text',
        placeholder: 'WORK EXPERIENCE',
      },
      {
        key: 'items',
        label: 'Experience Items',
        type: 'block_list',
        blockType: 'experience',
      },
    ],
  },
  work: {
    type: 'work',
    name: 'Projects Carousel',
    category: 'portfolio',
    description: 'Interactive project showcase powered by dynamic project blocks.',
    defaultNavLabel: 'Work',
    defaultAnchorId: 'work',
    defaultSettings: {
      heading: 'Selected Work',
    },
    fields: [
      {
        key: 'heading',
        label: 'Section Heading',
        type: 'text',
        placeholder: 'Selected Work',
      },
      {
        key: 'items',
        label: 'Project Items',
        type: 'block_list',
        blockType: 'projects',
      },
    ],
  },
  certificates: {
    type: 'certificates',
    name: 'Certificates',
    category: 'portfolio',
    description: 'Showcase of professional certifications and credentials.',
    defaultNavLabel: 'Certificates',
    defaultAnchorId: 'certificates',
    defaultSettings: {
      heading: 'CERTIFICATES',
      subtitle: '',
      items: [],
    },
    fields: [
      {
        key: 'heading',
        label: 'Section Heading',
        type: 'text',
        placeholder: 'CERTIFICATES',
      },
      {
        key: 'subtitle',
        label: 'Subtitle (optional)',
        type: 'text',
        placeholder: 'Industry certifications and achievements',
      },
      {
        key: 'items',
        label: 'Certificate Items',
        type: 'block_list',
        blockType: 'certificates',
      },
    ],
  },
  values: {
    type: 'values',
    name: 'Core Values',
    category: 'custom',
    description: '3-column Innovation, Quality, and Collaboration grid.',
    defaultNavLabel: 'Values',
    defaultAnchorId: 'values',
    defaultSettings: {},
    fields: [],
  },
  custom_cta: {
    type: 'custom_cta',
    name: 'Custom Text / CTA',
    category: 'custom',
    description: 'Flexible announcement, service highlight, or call-to-action block.',
    defaultNavLabel: 'Highlight',
    defaultAnchorId: 'highlight',
    defaultSettings: {
      eyebrow: 'FEATURED',
      heading: 'Available for Network & Web Projects',
      body: 'Need help with enterprise SD-WAN deployments, MikroTik/routing setups, or custom Shopify/React applications? Let’s collaborate.',
      ctaLabel: 'Get in Touch',
      ctaHref: '#contact',
    },
    fields: [
      {
        key: 'eyebrow',
        label: 'Eyebrow Label',
        type: 'text',
        placeholder: 'FEATURED',
      },
      {
        key: 'heading',
        label: 'Heading',
        type: 'text',
        placeholder: 'Section heading...',
      },
      {
        key: 'body',
        label: 'Body Text',
        type: 'textarea',
        placeholder: 'Write your message...',
      },
      {
        key: 'ctaLabel',
        label: 'Button Label',
        type: 'text',
        placeholder: 'Get in Touch',
      },
      {
        key: 'ctaHref',
        label: 'Button Link / Anchor',
        type: 'text',
        placeholder: '#contact',
      },
    ],
  },
  contact: {
    type: 'contact',
    name: 'Contact & Socials',
    category: 'portfolio',
    description: 'Email copy action and global social links.',
    defaultNavLabel: 'Contact',
    defaultAnchorId: 'contact',
    defaultSettings: {},
    fields: [
      {
        key: 'title',
        label: 'Heading (optional override)',
        type: 'textarea',
        placeholder: "Let's\nConnect",
      },
      {
        key: 'subtitle',
        label: 'Subtitle (optional override)',
        type: 'textarea',
        placeholder:
          'Available for collaborations, opportunities, or just a friendly chat.',
      },
    ],
  },
  copyright: {
    type: 'copyright',
    name: 'Copyright Footer',
    category: 'static',
    isStatic: true,
    description: 'Bottom footer copyright bar.',
    defaultNavLabel: 'Copyright',
    defaultAnchorId: 'copyright',
    defaultSettings: {
      text: 'Build with Passion, Tamdev © 2026',
    },
    fields: [
      {
        key: 'text',
        label: 'Copyright Text',
        type: 'text',
        placeholder: 'Build with Passion, Tamdev © 2026',
      },
    ],
  },
  stats: {
    type: 'stats',
    name: 'Impact Stats',
    category: 'custom',
    description: '4-column key metrics strip.',
    defaultNavLabel: 'Stats',
    defaultAnchorId: 'stats',
    defaultSettings: { stat1Value: '25+', stat2Value: '40+', stat3Value: '4+', stat4Value: '99.9%' },
    fields: [
      { key: 'stat1Value', label: 'Projects Shipped', type: 'text', placeholder: '25+' },
      { key: 'stat2Value', label: 'Networks Deployed', type: 'text', placeholder: '40+' },
      { key: 'stat3Value', label: 'Years Experience', type: 'text', placeholder: '4+' },
      { key: 'stat4Value', label: 'Core Uptime', type: 'text', placeholder: '99.9%' },
    ],
  },
  services: {
    type: 'services',
    name: 'Services',
    category: 'custom',
    description: 'Overview of services offered powered by dynamic service blocks.',
    defaultNavLabel: 'Services',
    defaultAnchorId: 'services',
    defaultSettings: {
      eyebrow: 'SERVICES',
      heading: 'What I Can Help You Build',
      items: [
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
      ],
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'SERVICES' },
      { key: 'heading', label: 'Heading', type: 'text', placeholder: 'What I Can Help You Build' },
      {
        key: 'items',
        label: 'Service Blocks',
        type: 'block_list',
        blockType: 'services',
      },
    ],
  },
  tech_stack: {
    type: 'tech_stack',
    name: 'Tech Stack & Tools',
    category: 'custom',
    description: 'Categorized badges for networking, web, and backend tools.',
    defaultNavLabel: 'Stack',
    defaultAnchorId: 'tech-stack',
    defaultSettings: {
      eyebrow: 'STACK',
      heading: 'Tools & Technologies',
      layout: '1x1',
      items: [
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
      ],
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'STACK' },
      { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Tools & Technologies' },
      {
        key: 'layout',
        label: 'Grid Layout',
        type: 'select',
        options: [
          { label: '1x1 (Single Column)', value: '1x1' },
          { label: '3 Columns', value: '3col' },
        ],
      },
      {
        key: 'items',
        label: 'Stack Group Blocks',
        type: 'block_list',
        blockType: 'tech_stack',
      },
    ],
  },
  testimonials: {
    type: 'testimonials',
    name: 'Testimonials',
    category: 'custom',
    description: 'Client and partner feedback quotes powered by dynamic blocks.',
    defaultNavLabel: 'Testimonials',
    defaultAnchorId: 'testimonials',
    defaultSettings: {
      eyebrow: 'TESTIMONIALS',
      heading: 'Client Feedback',
      items: [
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
      ],
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'TESTIMONIALS' },
      { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Client Feedback' },
      {
        key: 'items',
        label: 'Testimonial Blocks',
        type: 'block_list',
        blockType: 'testimonials',
      },
    ],
  },
  blog_preview: {
    type: 'blog_preview',
    name: 'Blog Preview',
    category: 'custom',
    description: 'Latest blog posts (up to 5, slider when > 3) with link to /blog.',
    defaultNavLabel: 'Blog',
    defaultAnchorId: 'blog',
    defaultSettings: { eyebrow: 'WRITING', heading: 'Latest Blog Posts' },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'WRITING' },
      { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Latest Blog Posts' },
    ],
  },
  blog_page: {
    type: 'blog_page',
    name: 'Blog Archive Settings',
    category: 'static',
    isStatic: true,
    description: 'Controls how /blog articles load: Pagination or Lazy Load on scroll.',
    defaultNavLabel: 'Blog Page',
    defaultAnchorId: 'blog-page',
    defaultSettings: {
      loadMode: 'pagination',
      pageSize: 6,
    },
    fields: [
      {
        key: 'loadMode',
        label: 'Page Load Mode',
        type: 'select',
        options: [
          { label: 'Pagination', value: 'pagination' },
          { label: 'Lazy Load (On Scroll)', value: 'lazy' },
        ],
      },
      {
        key: 'pageSize',
        label: 'Articles Per Page / Batch',
        type: 'range',
        min: 2,
        max: 12,
        step: 2,
        unit: '',
      },
    ],
  },
};

export const DEFAULT_SECTIONS: SiteSection[] = [
  {
    id: 'default-header',
    type: 'header',
    nav_label: 'Header',
    anchor_id: 'header',
    show_in_nav: false,
    is_visible: true,
    sort_order: 0,
    draft_settings: { ...SECTION_REGISTRY.header.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.header.defaultSettings },
    has_unpublished_changes: false,
  },
  {
    id: 'default-hero',
    type: 'hero',
    nav_label: 'Intro',
    anchor_id: 'intro',
    show_in_nav: true,
    is_visible: true,
    sort_order: 1,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  {
    id: 'default-about',
    type: 'about',
    nav_label: 'About',
    anchor_id: 'about',
    show_in_nav: true,
    is_visible: true,
    sort_order: 2,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  {
    id: 'default-background',
    type: 'background',
    nav_label: 'Background',
    anchor_id: 'background',
    show_in_nav: true,
    is_visible: true,
    sort_order: 3,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  {
    id: 'default-work',
    type: 'work',
    nav_label: 'Work',
    anchor_id: 'work',
    show_in_nav: true,
    is_visible: true,
    sort_order: 4,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  {
    id: 'default-contact',
    type: 'contact',
    nav_label: 'Contact',
    anchor_id: 'contact',
    show_in_nav: true,
    is_visible: true,
    sort_order: 5,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  {
    id: 'default-copyright',
    type: 'copyright',
    nav_label: 'Copyright',
    anchor_id: 'copyright',
    show_in_nav: false,
    is_visible: true,
    sort_order: 6,
    draft_settings: { ...SECTION_REGISTRY.copyright.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.copyright.defaultSettings },
    has_unpublished_changes: false,
  },
];

/**
 * Extended DEFAULT_SECTIONS including the 5 draft custom sections.
 * Used when `?draft=1` is present to preview stats, services, tech_stack,
 * testimonials, and blog_preview without needing a live Supabase theme.
 */
export const DRAFT_DEFAULT_SECTIONS: SiteSection[] = [
  // Static header
  {
    id: 'default-header',
    type: 'header',
    nav_label: 'Header',
    anchor_id: 'header',
    show_in_nav: false,
    is_visible: true,
    sort_order: 0,
    draft_settings: { ...SECTION_REGISTRY.header.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.header.defaultSettings },
    has_unpublished_changes: false,
  },
  // Hero
  {
    id: 'default-hero',
    type: 'hero',
    nav_label: 'Intro',
    anchor_id: 'intro',
    show_in_nav: true,
    is_visible: true,
    sort_order: 1,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  // About
  {
    id: 'default-about',
    type: 'about',
    nav_label: 'About',
    anchor_id: 'about',
    show_in_nav: true,
    is_visible: true,
    sort_order: 2,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  // Stats
  {
    id: 'draft-stats',
    type: 'stats',
    nav_label: 'Stats',
    anchor_id: 'stats',
    show_in_nav: true,
    is_visible: true,
    sort_order: 3,
    draft_settings: { ...SECTION_REGISTRY.stats.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.stats.defaultSettings },
    has_unpublished_changes: false,
  },
  // Background
  {
    id: 'default-background',
    type: 'background',
    nav_label: 'Background',
    anchor_id: 'background',
    show_in_nav: true,
    is_visible: true,
    sort_order: 4,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  // Work / Projects
  {
    id: 'default-work',
    type: 'work',
    nav_label: 'Work',
    anchor_id: 'work',
    show_in_nav: true,
    is_visible: true,
    sort_order: 5,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  // Services
  {
    id: 'draft-services',
    type: 'services',
    nav_label: 'Services',
    anchor_id: 'services',
    show_in_nav: true,
    is_visible: true,
    sort_order: 6,
    draft_settings: { ...SECTION_REGISTRY.services.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.services.defaultSettings },
    has_unpublished_changes: false,
  },
  // Tech Stack
  {
    id: 'draft-tech-stack',
    type: 'tech_stack',
    nav_label: 'Stack',
    anchor_id: 'tech-stack',
    show_in_nav: true,
    is_visible: true,
    sort_order: 7,
    draft_settings: { ...SECTION_REGISTRY.tech_stack.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.tech_stack.defaultSettings },
    has_unpublished_changes: false,
  },
  // Testimonials
  {
    id: 'draft-testimonials',
    type: 'testimonials',
    nav_label: 'Testimonials',
    anchor_id: 'testimonials',
    show_in_nav: true,
    is_visible: true,
    sort_order: 8,
    draft_settings: { ...SECTION_REGISTRY.testimonials.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.testimonials.defaultSettings },
    has_unpublished_changes: false,
  },
  // Blog Preview
  {
    id: 'draft-blog-preview',
    type: 'blog_preview',
    nav_label: 'Blog',
    anchor_id: 'blog',
    show_in_nav: true,
    is_visible: true,
    sort_order: 9,
    draft_settings: { ...SECTION_REGISTRY.blog_preview.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.blog_preview.defaultSettings },
    has_unpublished_changes: false,
  },
  // Contact
  {
    id: 'default-contact',
    type: 'contact',
    nav_label: 'Contact',
    anchor_id: 'contact',
    show_in_nav: true,
    is_visible: true,
    sort_order: 10,
    draft_settings: {},
    published_settings: {},
    has_unpublished_changes: false,
  },
  // Copyright
  {
    id: 'default-copyright',
    type: 'copyright',
    nav_label: 'Copyright',
    anchor_id: 'copyright',
    show_in_nav: false,
    is_visible: true,
    sort_order: 11,
    draft_settings: { ...SECTION_REGISTRY.copyright.defaultSettings },
    published_settings: { ...SECTION_REGISTRY.copyright.defaultSettings },
    has_unpublished_changes: false,
  },
];
