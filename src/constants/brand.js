/**
 * Brand-level constants: identity, navigation, footer, USPs.
 * No magic strings scattered across components — everything lives here.
 */

export const BRAND = {
  name: 'Wornora',
  tagline: 'by keerti',
  description:
    'Indian fashion and jewellery for women, from printed kurtis and floral tops to statement earrings and rings.',
  phone: '+91 98765 43210',
  email: 'care@wornora.com',
  addressLine: '12 Heritage Lane, Jaipur, Rajasthan 302001',
  year: 2026,
};

/** Rotating announcement-bar messages. */
export const ANNOUNCEMENTS = [
  '✨ Free shipping on all orders above ₹1,999',
  '🪔 Festive Edit is live — up to 40% off',
  '↩ Easy 7-day returns & exchange',
];

/** Primary header navigation (text links shown on desktop). */
export const PRIMARY_NAV = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Sale', to: '/sale' },
  { label: 'New Arrivals', to: '/shop?filter=new' },
  { label: 'Clothing', to: '/shop?category=clothing' },
  { label: 'Jewellery', to: '/shop?category=jewellery' },
];

/** "Why shop with us" — lucide icon names resolved in the component. */
export const USPS = [
  {
    icon: 'Sparkles',
    title: 'Festive & Everyday Style',
    description: 'Discover printed kurtis, floral tops and jewellery for everyday wear and special occasions.',
  },
  {
    icon: 'Truck',
    title: 'Free & Fast Delivery',
    description: 'Complimentary shipping across India on orders above ₹1,999.',
  },
  {
    icon: 'RefreshCw',
    title: 'Easy 7-Day Returns',
    description: 'Changed your mind? Enjoy hassle-free returns and exchange.',
  },
  {
    icon: 'ShieldCheck',
    title: 'Secure Payments',
    description: '100% secure checkout with trusted payment partners.',
  },
];

/** Footer link columns. */
export const FOOTER_LINKS = {
  Shop: [
    { label: 'All Products', to: '/shop' },
    { label: 'Sale', to: '/sale' },
    { label: 'Offers & Coupons', to: '/offers' },
  ],
  'Customer Care': [
    { label: 'Contact Us', to: '/contact' },
    { label: 'Track Order', to: '/track-order' },
    { label: 'Shipping & Returns', to: '/shipping-returns' },
    { label: 'Size Guide', to: '/size-guide' },
    { label: 'FAQs', to: '/faqs' },
  ],
  Company: [
    { label: 'About Wornora', to: '/about' },
    { label: 'Privacy Policy', to: '/privacy-policy' },
    { label: 'Terms & Conditions', to: '/terms' },
  ],
};

/** Social links — lucide icon names. */
export const SOCIAL_LINKS = [];
