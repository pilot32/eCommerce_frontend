import { useEffect, useState } from 'react';
import Container from '../ui/Container';
import { ANNOUNCEMENTS } from '../../constants/brand';

/** Rotating store announcements (respects reduced motion). */
export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (ANNOUNCEMENTS.length < 2) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-maroon text-cream">
      <Container className="flex h-8 items-center justify-center">
        <p className="truncate font-accent text-[11px] font-medium tracking-wide sm:text-xs">
          {ANNOUNCEMENTS[index] || ANNOUNCEMENTS[0]}
        </p>
      </Container>
    </div>
  );
}
