import { lazy } from 'react';
import { SiteSection } from '../types/cms';

const Hero = lazy(() => import('./Hero'));
const About = lazy(() => import('./About'));
const Background = lazy(() => import('./Background'));
const Work = lazy(() => import('./Work'));
const Certificates = lazy(() => import('./Certificates'));
const Contact = lazy(() => import('./Contact'));
const Value = lazy(() => import('./Value'));
const CustomSection = lazy(() => import('./CustomSection'));

// Draft custom sections (lazy-loaded)
const DraftSections = {
  StatsSection: lazy(() => import('./DraftSections').then((m) => ({ default: m.StatsSection }))),
  ServicesSection: lazy(() => import('./DraftSections').then((m) => ({ default: m.ServicesSection }))),
  TechStackSection: lazy(() => import('./DraftSections').then((m) => ({ default: m.TechStackSection }))),
  TestimonialsSection: lazy(() => import('./DraftSections').then((m) => ({ default: m.TestimonialsSection }))),
  BlogPreviewSection: lazy(() => import('./DraftSections').then((m) => ({ default: m.BlogPreviewSection }))),
};

interface SectionRendererProps {
  section: SiteSection;
  mode?: 'published' | 'draft';
}

export function SectionRenderer({ section, mode = 'published' }: SectionRendererProps) {
  const settings =
    mode === 'draft' ? section.draft_settings : section.published_settings;

  switch (section.type) {
    case 'hero':
      return <Hero id={section.anchor_id} settings={settings} />;
    case 'about':
      return <About id={section.anchor_id} settings={settings} />;
    case 'background':
      return <Background id={section.anchor_id} settings={settings} />;
    case 'work':
      return <Work id={section.anchor_id} settings={settings} />;
    case 'certificates':
      return <Certificates id={section.anchor_id} settings={settings} />;
    case 'contact':
      return <Contact id={section.anchor_id} settings={settings} />;
    case 'values':
      return <Value id={section.anchor_id} />;
    case 'custom_cta':
      return <CustomSection id={section.anchor_id} settings={settings} />;
    case 'stats':
      return <DraftSections.StatsSection id={section.anchor_id} settings={settings} />;
    case 'services':
      return <DraftSections.ServicesSection id={section.anchor_id} settings={settings} />;
    case 'tech_stack':
      return <DraftSections.TechStackSection id={section.anchor_id} settings={settings} />;
    case 'testimonials':
      return <DraftSections.TestimonialsSection id={section.anchor_id} settings={settings} />;
    case 'blog_preview':
      return <DraftSections.BlogPreviewSection id={section.anchor_id} settings={settings} />;
    default:
      return null;
  }
}
