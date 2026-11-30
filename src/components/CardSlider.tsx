import { ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CardSliderProps {
  children: ReactNode;
  itemCount: number;
}

export function CardSlider({ children, itemCount }: CardSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateScrollButtons = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [itemCount]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, el.clientWidth * 0.75);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4 w-full">
      <div
        ref={trackRef}
        onScroll={updateScrollButtons}
        className="flex items-stretch gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          disabled={!canPrev}
          aria-label="Previous slide"
          className="p-2 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200 hover:border-orange-500 disabled:opacity-35 transition"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          disabled={!canNext}
          aria-label="Next slide"
          className="p-2 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200 hover:border-orange-500 disabled:opacity-35 transition"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
