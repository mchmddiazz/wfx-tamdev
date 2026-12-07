import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function LoadingSession({
  setIsLoadingSession,
  speed = 'normal',
}: {
  setIsLoadingSession: (loading: boolean) => void;
  speed?: 'normal' | 'fast';
}) {
  const name = 'Checking Session...';
  const charDelay = speed === 'fast' ? 85 : 220;
  const holdDelay = speed === 'fast' ? 350 : 700;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    setCurrentIndex(0);
    setShowCursor(true);
    let i = 0;
    let timeoutId: ReturnType<typeof setTimeout>;
    const type = () => {
      if (i < name.length) {
        setCurrentIndex(i + 1);
        i++;
        timeoutId = setTimeout(type, charDelay);
      }
    };
    type();
    const cursorInterval = setInterval(() => setShowCursor(c => !c), 500);
    return () => {
      clearInterval(cursorInterval);
      clearTimeout(timeoutId);
    };
  }, [name, setIsLoadingSession, charDelay]);

  useEffect(() => {
    if (currentIndex === name.length) {
      const doneTimeout = setTimeout(() => setIsLoadingSession(false), holdDelay);
      return () => clearTimeout(doneTimeout);
    }
  }, [currentIndex, name.length, setIsLoadingSession, holdDelay]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20, transition: { duration: 0.5, ease: 'easeInOut' } }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-200 dark:bg-black"
    >
      <span className="font-gambarino text-[2rem] text-neutral-900 dark:text-white bg-transparent drop-shadow-md inline-flex whitespace-pre">
        {name.split('').map((char, idx) => {
          if (idx >= currentIndex) return null;
          const isAsterisk = char === '*';
          const isSpace = char === ' ';
          if (idx === currentIndex - 1) {
            return (
              <motion.span
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={
                  isAsterisk
                    ? 'inline-block text-orange-600'
                    : isSpace
                    ? 'inline-block'
                    : 'inline-block tracking-wider'
                }
              >
                {isSpace ? '\u00A0' : char}
              </motion.span>
            );
          }
          return (
            <span
              key={idx}
              className={
                isAsterisk
                  ? 'text-orange-600'
                  : isSpace
                  ? ''
                  : 'tracking-wider'
              }
            >
              {isSpace ? '\u00A0' : char}
            </span>
          );
        })}
        <span className={showCursor ? 'inline' : 'invisible'}>|</span>
      </span>
    </motion.div>
  );
}