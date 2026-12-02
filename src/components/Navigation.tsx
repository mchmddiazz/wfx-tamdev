import { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { sanitizeHref } from '../lib/urlSafety';
import defaultResumePdf from '../assets/resume.pdf';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { motion, AnimatePresence } from 'framer-motion';
import { HeaderDisplayMode } from '../types/cms';


export interface NavItem {
  id: string;
  label: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { id: 'intro', label: 'Intro' },
  { id: 'about', label: 'About' },
  { id: 'background', label: 'Background' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
];

export default function Navigation({
  items,
  settings,
}: {
  items?: NavItem[];
  settings?: Record<string, any>;
}) {
  const navItems = items && items.length > 0 ? items : DEFAULT_NAV_ITEMS;
  const displayMode = (settings?.displayMode as HeaderDisplayMode) || 'text';
  const brandText = (settings?.brandText as string) || 'Tamdev.';
  const logoUrl = typeof settings?.logoUrl === 'string' ? settings.logoUrl.trim() : '';
  const parsedLogoSize = Number(settings?.logoSize);
  const logoSize =
    Number.isFinite(parsedLogoSize) && parsedLogoSize > 0
      ? Math.min(64, Math.max(16, parsedLogoSize))
      : displayMode === 'logo'
        ? 28
        : 24;
  const logoRounded = (settings?.logoRounded as string) || 'lg';
  const showResumeLink = settings?.showResumeLink !== false;
  const resumeLabel = (settings?.resumeLabel as string) || 'Resume*';
  const rawResumePdfUrl = settings?.resumePdfUrl as string | undefined;
  const resumePdfUrl =
    typeof rawResumePdfUrl === 'string' && rawResumePdfUrl.trim().length > 0
      ? rawResumePdfUrl
      : undefined;

  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const isBlogRoute = location.pathname.startsWith('/blog');

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('intro');
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const observed = new Set<Element>();
    const options = { root: null, rootMargin: '-45% 0px -45% 0px', threshold: 0 };
    observer.current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    }, options);

    const observeSections = () => {
      document.querySelectorAll('section[id]').forEach((sec) => {
        if (!observed.has(sec)) {
          observed.add(sec);
          observer.current?.observe(sec);
        }
      });
    };

    observeSections();

    const mutObserver = new MutationObserver(() => {
      observeSections();
    });
    mutObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutObserver.disconnect();
      observed.forEach((sec) => observer.current?.unobserve(sec));
      observer.current?.disconnect();
    };
  }, [isHome, navItems]);

  const isActive = (section: string) =>
    isBlogRoute ? section === 'blog' : isHome && activeSection === section;

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    setIsMenuOpen(false);
    if (sectionId === 'blog' && !isHome) {
      e.preventDefault();
      navigate('/blog');
      return;
    }
    if (!isHome) {
      e.preventDefault();
      navigate(`/#${sectionId}`);
    }
  };

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setIsMenuOpen(false);
    if (!isHome) {
      e.preventDefault();
      navigate('/');
    }
  };
  const navLinkClass = (section: string) =>
    `block text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors text-md font-gambarino tracking-tight leading-none ${
      isActive(section) ? '!text-orange-600 dark:!text-orange-600 font-medium' : ''
    }`;
  const mobileNavLinkClass = (section: string) =>
    `block text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors text-xl font-gambarino tracking-tight leading-none ${
      isActive(section) ? '!text-orange-600 dark:!text-orange-600 font-medium' : ''
    }`;

  const [fallbackResumeUrl, setFallbackResumeUrl] = useState<string>(defaultResumePdf);

  const logoShapeClass =
    logoRounded === 'none'
      ? ''
      : logoRounded === 'full'
        ? 'rounded-full border border-neutral-300/70 dark:border-neutral-700/70'
        : 'rounded-lg border border-neutral-300/70 dark:border-neutral-700/70';

  const renderBrand = () => {
    if (displayMode === 'logo' && logoUrl) {
      return (
        <img
          src={logoUrl}
          alt={brandText}
          style={{ height: `${logoSize}px`, width: 'auto' }}
          className={`object-contain ${logoShapeClass}`}
        />
      );
    }
    if (displayMode === 'logo_with_text' && logoUrl) {
      return (
        <span className="flex items-center gap-2">
          <img
            src={logoUrl}
            alt={brandText}
            style={{ height: `${logoSize}px`, width: 'auto' }}
            className={`object-contain ${logoShapeClass}`}
          />
          <span>{brandText}</span>
        </span>
      );
    }
    return <>{brandText}</>;
  };

  // Framer Motion variants
  const menuVariants = {
    hidden: { opacity: 0, y: '-100%' },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut', when: 'beforeChildren', staggerChildren: 0.1 },
    },
    exit: {
      opacity: 0,
      y: '-100%',
      transition: { duration: 0.5, ease: 'easeIn', staggerChildren: 0.1, staggerDirection: -1 },
    },
  };

  const linkVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.3, ease: 'easeIn' } },
  };

  useEffect(() => {
    if (resumePdfUrl !== undefined) return;
    let active = true;
    async function loadResume() {
      const { data, error } = await supabase
        .from('site_profile')
        .select('resume_pdf_url')
        .eq('id', 1)
        .single();

      if (active && !error && data?.resume_pdf_url) {
        const safeFallback = sanitizeHref(data.resume_pdf_url, { allowHash: false, fallback: '' });
        if (safeFallback) {
          setFallbackResumeUrl(safeFallback);
        }
      }
    }
    loadResume();
    return () => {
      active = false;
    };
  }, [resumePdfUrl]);

  const resumeUrl = sanitizeHref(resumePdfUrl, { allowHash: false, fallback: '' }) || fallbackResumeUrl;

  return (
    <>
      {/* Mobile/Tablet Menu */}
      <AnimatePresence mode="wait">
        {isMenuOpen && (
          <motion.div
            key="mobile-menu"
            variants={menuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="lg:hidden fixed top-0 left-0 right-0 h-screen bg-neutral-200 dark:bg-black z-[100]"
          >
            <motion.div className="h-full flex flex-col justify-start items-start px-8 pb-8 pt-20 space-y-6">
              <div className="space-y-6 w-full">
                {navItems.map(item => (
                  <motion.a
                    key={item.id}
                    href={isHome ? `#${item.id}` : `/#${item.id}`}
                    variants={linkVariants}
                    className={
                      `${mobileNavLinkClass(item.id)} py-1 pl-2 pr-6 relative transition-all flex items-center justify-between` +
                      (isActive(item.id)
                        ? ' !text-orange-600 dark:!text-orange-600 font-medium'
                        : ' hover:pl-3')
                    }
                    onClick={(e) => handleNavClick(e, item.id)}
                  >
                    <span>{item.label}</span>
                  </motion.a>
                ))}
                {/* Divider above Resume */}
                {showResumeLink && (
                  <div className="border-t border-neutral-300 dark:border-neutral-800 pt-4 mt-2 w-full">
                    <motion.a
                      href={resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download="resume.pdf"
                      variants={linkVariants}
                      onClick={() => setIsMenuOpen(false)}
                      className="underline decoration-dotted underline-offset-2 text-neutral-500 dark:text-neutral-400 hover:text-orange-600 dark:hover:text-orange-600 transition-colors text-xl font-gambarino tracking-tight leading-none flex items-center gap-1 pt-2"
                    >
                      {resumeLabel}
                    </motion.a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Navigation */}
      <motion.nav
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="fixed left-0 top-0 h-screen w-64 z-[101] hidden lg:flex flex-col"
      >
        <div className="p-8 flex flex-col h-full">
          <a
            href={isHome ? '#intro' : '/'}
            onClick={handleBrandClick}
            className="text-xl font-gambarino text-orange-600 dark:text-orange-600 hover:text-orange-800 dark:hover:text-orange-800 transition-colors tracking-tight leading-none"
          >
            {renderBrand()}
          </a>
          <div className="flex-1 flex flex-col justify-center space-y-4">
            {navItems.map((item, idx) => (
              <motion.a
                key={item.id}
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.08 * idx }}
                whileHover={{ x: 4 }}
                href={isHome ? `#${item.id}` : `/#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`${navLinkClass(item.id)} flex items-center gap-2`}
              >
                {isActive(item.id) && (
                  <motion.span
                    layoutId="activeNavIndicator"
                    className="w-1.5 h-1.5 rounded-full bg-orange-600 inline-block"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  />
                )}
                <span>{item.label}</span>
              </motion.a>
            ))}
            {showResumeLink && (
              <motion.a
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.08 * 5 }}
                whileHover={{ x: 4 }}
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                download="resume.pdf"
                className="underline decoration-dotted underline-offset-2 text-neutral-500 dark:text-neutral-400 hover:text-orange-600 dark:hover:text-orange-600 transition-colors text-md font-gambarino tracking-tight leading-none flex items-center gap-1"
              >
                {resumeLabel}
              </motion.a>
            )}
          </div>
          <motion.div
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 1, delay: 0.1 }}
            className="mt-8"
          >
            <ThemeToggle />
          </motion.div>
        </div>
      </motion.nav>

      {/* Mobile Top Bar */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1 }}
        className="lg:hidden fixed top-0 left-0 right-0 z-[101] flex items-center justify-between px-6 py-4 bg-gradient-to-b from-neutral-200 to-transparent dark:from-black dark:to-transparent"
      >
        <a
          href={isHome ? '#intro' : '/'}
          onClick={handleBrandClick}
          className="text-xl font-gambarino text-orange-600 dark:text-orange-600 hover:text-orange-800 dark:hover:text-orange-800 transition-colors tracking-tight leading-none"
        >
          {renderBrand()}
        </a>
        <div className="flex items-center space-x-3">
          <ThemeToggle />
          <motion.button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            whileTap={{ scale: 0.85 }}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            className="text-neutral-900 dark:text-white p-1.5 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isMenuOpen ? 'open' : 'closed'}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="block"
              >
                {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}