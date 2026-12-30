import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { authSlidesApi } from '../../services/homeContentApi';
import { useHomeContent } from '../../hooks/useHomeContent';
import editorialPhoto from '../../assets/editorial/login-floral-top.jpg';
import Button from '../ui/Button';
import Logo from '../ui/Logo';
import SmartImage from '../ui/SmartImage';

const AUTOPLAY_MS = 5000;

const FALLBACK_SLIDE = {
  _id: 'login-fallback',
  image: editorialPhoto,
  title: 'White Floral Corset Top',
};

export default function AuthSlidePanel() {
  const savedSlides = useHomeContent(authSlidesApi);
  const slides = savedSlides.length ? savedSlides : [FALLBACK_SLIDE];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const activeIndex = active % count;

  const goTo = useCallback((index) => {
    setActive((index + count) % count);
  }, [count]);

  useEffect(() => {
    if (paused || count < 2) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = setInterval(() => {
      setActive((index) => (index + 1) % count);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [count, paused]);

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
  };

  return (
    <aside
      aria-label="Wornora featured collections"
      aria-roledescription="carousel"
      className="relative hidden min-h-screen overflow-hidden bg-ink lg:block"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={handleBlur}
    >
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;

        return (
          <div
            key={slide._id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
            aria-hidden={!isActive}
            inert={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ${isActive ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <SmartImage
              src={slide.image}
              alt={slide.title || slide.eyebrow || 'Wornora collection'}
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover"
              loading={index === activeIndex ? 'eager' : 'lazy'}
            />
            <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/35 to-ink/20" />
            <div className="relative flex h-full min-h-screen flex-col justify-between p-10 xl:p-14">
              <Logo size="lg" onDark />
              <div className="max-w-lg pb-8">
                {slide.eyebrow && (
                  <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-light">
                    {slide.eyebrow}
                  </p>
                )}
                {slide.title && (
                  <h2 className="mt-3 whitespace-pre-line font-heading text-3xl leading-snug text-cream xl:text-4xl">
                    {slide.title}
                  </h2>
                )}
                {slide.subtitle && (
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/85">
                    {slide.subtitle}
                  </p>
                )}
                {slide.cta?.label && slide.cta?.to && (
                  <Button to={slide.cta.to} className="mt-6">
                    {slide.cta.label}
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => goTo(activeIndex - 1)}
            className="absolute left-5 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-cream/90 text-ink shadow-soft transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-gold"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => goTo(activeIndex + 1)}
            className="absolute right-5 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-cream/90 text-ink shadow-soft transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-gold"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide._id}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === activeIndex}
                onClick={() => goTo(index)}
                className={`h-2.5 rounded-full transition-all ${index === activeIndex ? 'w-8 bg-gold' : 'w-2.5 bg-cream/65 hover:bg-cream'}`}
              />
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
