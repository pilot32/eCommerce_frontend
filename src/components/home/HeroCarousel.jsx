import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { heroSlidesApi } from '../../services/homeContentApi';
import { useHomeContent } from '../../hooks/useHomeContent';
import SmartImage from '../ui/SmartImage';
import Container from '../ui/Container';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
import { cn } from '../../utils/cn';
import { isSaleLink } from '../../utils/saleLinks';

const AUTOPLAY_MS = 5000;

/**
 * Full-bleed hero carousel using saved homepage content.
 * Autoplays every 5s (paused on hover), with arrow + dot controls and a
 * crossfade between slides. Each slide layers a SmartImage background, a warm
 * ink gradient for text contrast, and the slide copy + CTAs.
 */
export default function HeroCarousel() {
  const { saleLabel } = useOutletContext() ?? {};
  const slides = useHomeContent(heroSlidesApi);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const goTo = useCallback((i) => setActive((i + count) % (count || 1)), [count]);
  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  // Autoplay via a functional update so the interval never needs the latest
  // `active` (no ref-during-render, no interval churn).
  useEffect(() => {
    if (paused || count < 2) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const id = setInterval(() => setActive((a) => (a + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  return (
    <section
      aria-label="Featured collections"
      aria-roledescription="carousel"
      className="relative isolate min-h-[72vh] overflow-hidden bg-ink lg:min-h-[82vh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {!count && (
        <div className="absolute inset-0 grid place-items-center bg-maroon px-6 text-center text-cream">
          <div>
            <h1 className="font-heading text-4xl sm:text-5xl">Wornora by Keerti</h1>
            <Button to="/shop" className="mt-6">Shop the collection</Button>
          </div>
        </div>
      )}
      {slides.map((slide, i) => {
        const isActive = i === active % count;
        const Heading = isActive ? 'h1' : 'h2';
        const primaryCtaLabel = slide.cta?.label?.trim().toLowerCase() === 'done'
          ? 'Shop the collection'
          : slide.cta?.label;
        return (
          <div
            key={slide._id}
            aria-hidden={!isActive}
            inert={!isActive}
            className={cn(
              'absolute inset-0 transition-all duration-700 ease-out',
              isActive ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-4 opacity-0'
            )}
          >
            <div className="pointer-events-none absolute inset-0">
              <SmartImage
                src={slide.image}
                alt={slide.title.replace(/\n/g, ' ')}
                className="h-full w-full"
              />
            </div>
            <div className={cn("absolute inset-0 from-ink/75 via-ink/35 to-transparent", slide.align === "right" ? "bg-gradient-to-l" : slide.align === "center" ? "bg-ink/50" : "bg-gradient-to-r")} />

            <Container className="relative flex min-h-[72vh] items-center lg:min-h-[82vh]">
              <div className="flex w-full px-2 sm:px-14">
              <div className={cn("min-w-0 w-full max-w-xl py-16", slide.align === "center" && "mx-auto text-center", slide.align === "right" && "ml-auto text-right")}>
                {slide.eyebrow && (
                  <p className="mb-3 font-accent text-xs uppercase tracking-[0.22em] text-gold-light">
                    {slide.eyebrow}
                  </p>
                )}
                <Heading className="whitespace-pre-line wrap-break-word font-heading text-4xl leading-tight text-cream sm:text-5xl lg:text-6xl">
                  {slide.title}
                </Heading>
                {slide.subtitle && (
                  <p className="mt-5 text-base text-cream/90 sm:text-lg">{slide.subtitle}</p>
                )}
                <div className={cn("mt-8 flex flex-wrap gap-3", slide.align === "center" && "justify-center", slide.align === "right" && "justify-end")}>
                  {slide.cta?.to && primaryCtaLabel && (saleLabel || !isSaleLink(slide.cta.to)) && (
                    <Button to={slide.cta.to} size="lg">
                      {primaryCtaLabel}
                    </Button>
                  )}
                  {slide.secondaryCta?.label && slide.secondaryCta?.to && (saleLabel || !isSaleLink(slide.secondaryCta.to)) && (
                    <Button to={slide.secondaryCta.to} size="lg" variant="light">
                      {slide.secondaryCta.label}
                    </Button>
                  )}
                </div>
              </div>
              </div>
            </Container>
          </div>
        );
      })}

      {/* Prev / next arrows */}
      {count > 1 && <div className="pointer-events-none absolute inset-x-2 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-between sm:flex lg:inset-x-4">
        <IconButton
          label="Previous slide"
          variant="outline"
          size="lg"
          className="pointer-events-auto bg-cream/90 backdrop-blur"
          onClick={prev}
        >
          <ChevronLeft size={20} />
        </IconButton>
        <IconButton
          label="Next slide"
          variant="outline"
          size="lg"
          className="pointer-events-auto bg-cream/90 backdrop-blur"
          onClick={next}
        >
          <ChevronRight size={20} />
        </IconButton>
      </div>}

      {/* Dot indicators */}
      <div className="absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-2.5">
        {slides.map((slide, i) => (
          <button
            key={slide._id}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === active % count}
            onClick={() => goTo(i)}
            className={cn(
              'h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ink',
              i === active % count ? 'w-8 bg-gold' : 'w-2.5 bg-cream/60 hover:bg-cream'
            )}
          />
        ))}
      </div>
    </section>
  );
}
