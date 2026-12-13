import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { sanitizeHref } from "../lib/urlSafety";
import { Project, ProjectBlockItem } from "../types/cms";
import { CardSlider } from "./CardSlider";

const projectImages = import.meta.glob<string>("../assets/img/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

interface DisplayProject {
  id?: string;
  title: string;
  description: string;
  image: string;
  technologies: string[];
  url: string;
  isRepo?: boolean;
}

const FALLBACK_PROJECTS: DisplayProject[] = [
  {
    title: "Green Rebel Foods",
    description:
      "Implemented custom cart logic to alert customers when frozen and non-frozen items are mixed in the same shipment.",
    image: projectImages["../assets/img/gr-foods.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript", "Cart.js", "Storefront API"],
    url: "https://greenrebelfoods.com",
  },
  {
    title: "Mario Minardi",
    description:
      "Optimized site performance, fixed legacy bugs, adding new features, and integrated third-party applications to enhance user experience.",
    image: projectImages["../assets/img/mariominardi.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript", "Storefront API"],
    url: "https://mariominardi.com",
  },
  {
    title: "Luma (ex Kasanoa)",
    description:
      "Built a custom Shopify theme for a client, focusing on a clean and modern design to enhance user experience.",
    image: projectImages["../assets/img/luma-ex-kasanoa.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript"],
    url: "https://luma.id",
  },
  {
    title: "Persebaya Store",
    description:
      "Engineered custom jersey name-set personalization and tailored the checkout flow for a seamless customer purchasing experience.",
    image: projectImages["../assets/img/persebaya.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript", "Cart.js", "Storefront API"],
    url: "https://persebayastore.com",
  },
  {
    title: "Sonderlab",
    description:
      "Developed a custom Shopify theme featuring specialized e-commerce features and bug fixes to drive engagement and sales.",
    image: projectImages["../assets/img/sonderlab.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript"],
    url: "https://sonderlab.co",
  },
  {
    title: "Woodka Watch",
    description:
      "Created a custom Shopify theme with bespoke product bundling features to boost store conversion and average order value.",
    image: projectImages["../assets/img/woodka.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript", "Cart.js", "Storefront API"],
    url: "https://woodka.fun",
  },
  {
    title: "Easea.co",
    description:
      "Optimized site performance, fixed legacy bugs, and integrated third-party applications to boost overall speed and user experience.",
    image: projectImages["../assets/img/easea.webp"],
    technologies: ["Shopify", "Liquid", "JavaScript"],
    url: "https://easea.co",
  },
  {
    title: "WFX Session Tools",
    description:
      "Developed an automated Telegram bot and cli using Telethon to manage session files, export data with Telethon",
    image: projectImages["../assets/img/wfx-tele-update.webp"],
    technologies: ["Python", "Telethon", "Aiogram", "Telegram API"],
    url: "https://github.com/mchmddiazz/wfx-telegram-bot",
    isRepo: true,
  },
];

function ProjectCard({ project }: { project: DisplayProject }) {
  return (
    <div className="group h-full min-w-0 flex flex-col justify-between gap-4 p-5 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-950 hover:border-orange-500 transition-colors">
      <div aria-label={`Project: ${project.title}`} className="flex flex-col gap-3 min-w-0">
        <div className="w-full aspect-[16/10] overflow-hidden rounded-lg border border-neutral-300/80 dark:border-neutral-800 bg-neutral-300/60 dark:bg-neutral-900">
          <img
            src={project.image}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
            loading="lazy"
          />
        </div>
        <h3 className="font-gambarino text-xl font-semibold text-neutral-900 dark:text-white leading-tight">
          {project.title}
        </h3>
        <p className="text-neutral-600 dark:text-neutral-400 font-mono text-xs leading-relaxed line-clamp-3 whitespace-pre-line">
          {project.description}
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {project.technologies.map((tech, techIndex) => (
            <span
              key={techIndex}
              className="font-mono text-[11px] px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {(() => {
        const safeUrl = sanitizeHref(project.url, {
          allowHash: false,
          allowRelative: false,
          fallback: "",
        });
        if (!safeUrl) return null;
        return (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center font-mono text-xs text-orange-600 dark:text-orange-500 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            {project.isRepo || project.title.includes("Telegram")
              ? "View on GitHub ↗"
              : "Visit Site ↗"}
          </a>
        );
      })()}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function Work({ id = "work", settings }: { id?: string; settings?: Record<string, any> }) {
  const [legacyProjects, setLegacyProjects] = useState<DisplayProject[]>(FALLBACK_PROJECTS);

  const hasSeededItems = Array.isArray(settings?.items);

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true });

      if (!cancelled && !error && data && data.length > 0) {
        const mapped: DisplayProject[] = (data as Project[]).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          image: item.thumbnail_url,
          technologies: item.tech_stack || [],
          url: item.live_url || item.repo_url || "#",
          isRepo: !item.live_url && Boolean(item.repo_url),
        }));
        setLegacyProjects(mapped);
      }
    }

    if (!hasSeededItems) {
      loadProjects();
    }

    return () => {
      cancelled = true;
    };
  }, [hasSeededItems]);

  const projects: DisplayProject[] = hasSeededItems
    ? (settings!.items as ProjectBlockItem[])
        .filter((item) => item.is_published !== false)
        .map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          image: item.thumbnail_url,
          technologies: item.tech_stack || [],
          url: item.live_url || item.repo_url || "#",
          isRepo: !item.live_url && Boolean(item.repo_url),
        }))
    : legacyProjects;

  const heading =
    typeof settings?.heading === "string" && settings.heading.trim().length > 0
      ? settings.heading
      : "PAST PROJECTS";

  return (
    <motion.section
      id={id}
      className="min-h-screen w-full flex flex-col items-start justify-center bg-neutral-200 dark:bg-black transition-colors px-6 sm:px-8 py-12 sm:py-8"
      aria-labelledby="portfolio-title"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-full max-w-6xl mx-auto">
        <h2
          id="portfolio-title"
          className="font-gambarino text-lg sm:text-xl md:text-2xl font-semibold mb-4 mt-8 md:mt-auto text-orange-600 dark:text-orange-600"
        >
          {heading}
        </h2>
        <p className="mt-4 font-mono text-neutral-600 dark:text-neutral-400 text-sm sm:text-md mb-6 md:mt-auto">
          A selection of client e-commerce platforms, custom Shopify builds, and automation tools I've built and maintained over the years. Each project showcases my expertise in web development, problem-solving, and delivering high-quality solutions that meet client needs.
        </p>

        {projects.length > 3 ? (
          <CardSlider itemCount={projects.length}>
            {projects.map((project, index) => (
              <div
                key={project.id ?? index}
                className="snap-start shrink-0 w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] min-w-0"
              >
                <ProjectCard project={project} />
              </div>
            ))}
          </CardSlider>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectCard key={project.id ?? index} project={project} />
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}