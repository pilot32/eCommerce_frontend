import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import Container from '../ui/Container';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import Button from '../ui/Button';
import { BRAND, FOOTER_LINKS, SOCIAL_LINKS } from '../../constants/brand';
import { supportApi } from '../../services/supportApi';
import { useToast } from '../../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function StoreFooter({ collections }) {
  const { addToast } = useToast();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const email = newsletterEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      addToast('Please enter a valid email address.', 'error');
      return;
    }

    setSubscribing(true);
    try {
      const res = await supportApi.subscribeNewsletter({ email, source: 'footer' });
      addToast(res.data?.message || 'Subscribed to Wornora updates!', 'success');
      setNewsletterEmail('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not subscribe right now.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className="mt-auto bg-ink text-cream/80">
      {/* Newsletter */}
      <div className="bg-gradient-to-r from-maroon to-[#6e1414]">
        <Container className="grid gap-6 py-10 md:grid-cols-2 md:items-center">
          <div>
            <h3 className="font-heading text-2xl text-cream">Join the Wornora family</h3>
            <p className="mt-1 text-sm text-cream/80">
              Receive early access to new collections, festive edits, and seasonal offers.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5 sm:flex-row md:ml-auto md:w-full md:max-w-md" noValidate>
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Newsletter email address"
              required
              className="h-11 flex-1 rounded-btn border border-cream/25 bg-cream/10 px-4 text-sm text-cream placeholder:text-cream/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/50"
            />
            <Button type="submit" variant="primary" loading={subscribing} className="shrink-0">
              {subscribing ? 'Joining…' : 'Subscribe'}
            </Button>
          </form>
        </Container>
      </div>

      {/* Main */}
      <Container className="grid grid-cols-2 gap-8 py-14 md:grid-cols-4 lg:grid-cols-5">
        <div className="col-span-2 lg:col-span-2">
          <Logo size="md" onDark />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/70">{BRAND.description}</p>
          <ul className="mt-5 space-y-2 text-sm text-cream/70">
            <li className="flex items-center gap-2">
              <MapPin size={15} className="shrink-0 text-gold" /> {BRAND.addressLine}
            </li>
            <li className="flex items-center gap-2">
              <Phone size={15} className="shrink-0 text-gold" />
              <a
                href={`tel:${BRAND.phone.replace(/\s+/g, '')}`}
                className="transition-colors hover:text-gold"
              >
                {BRAND.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail size={15} className="shrink-0 text-gold" />
              <a
                href={`mailto:${BRAND.email}`}
                className="transition-colors hover:text-gold"
              >
                {BRAND.email}
              </a>
            </li>
          </ul>
        </div>

        {Object.entries(FOOTER_LINKS).map(([title, links]) => (
          <div key={title}>
            <h4 className="font-accent text-sm font-semibold uppercase tracking-wider text-cream">{title}</h4>
            <ul className="mt-4 space-y-2.5">
              {(title === 'Shop' ? [links[0], ...collections, links.at(-1)] : links).map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="text-sm text-cream/70 transition-colors hover:text-gold">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>

      {/* Bottom */}
      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
          <p className="text-xs text-cream/60">
            © {new Date().getFullYear()} {BRAND.name} · {BRAND.tagline}. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream transition-colors hover:bg-gold hover:text-ink"
              >
                <Icon name={social.icon} size={16} />
              </a>
            ))}
          </div>
          <p className="text-xs text-cream/60">Secure payments · UPI · Cards · COD</p>
        </Container>
      </div>
    </footer>
  );
}
