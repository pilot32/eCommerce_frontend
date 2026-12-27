import Container from '../components/ui/Container';
import Breadcrumb from '../components/ui/Breadcrumb';
import Section from '../components/ui/Section';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { BRAND } from '../constants/brand';

const POLICIES = {
  shipping: {
    title: 'Shipping Policy',
    eyebrow: 'Delivery & Dispatch',
    subtitle: 'How we pack and ship handcrafted Wornora pieces across India.',
    sections: [
      {
        heading: 'Dispatch & Delivery Timelines',
        body: 'Orders are dispatched within 1–2 business days. Standard delivery takes 3–5 business days across metro cities and 4–7 business days for regional and remote pincodes.',
      },
      {
        heading: 'Shipping Charges',
        body: 'Complimentary shipping is offered on eligible orders above ₹1,999. Exact delivery charges (including Cash on Delivery fees where applicable) are calculated at checkout before you place your order.',
      },
      {
        heading: 'Order Tracking',
        body: 'Once dispatched, tracking details are sent via email and visible inside My Account → Orders.',
      },
    ],
  },
  returns: {
    title: 'Returns & Exchange Policy',
    eyebrow: '7-Day Easy Returns',
    subtitle: 'Simple returns and exchanges if the fit or style is not quite right.',
    sections: [
      {
        heading: 'Return Window & Hygiene',
        body: 'You may request a return or size exchange within 7 days of delivery. Garments must be unworn, unwashed, and returned with original tags and packaging intact. For hygiene reasons, jewellery returns are accepted only if unopened and unworn.',
      },
      {
        heading: 'How to Cancel or Return',
        body: `Orders in Placed or Confirmed status can be cancelled directly from My Account → Orders. For delivered orders, click Request Return inside My Account → Orders (or your Order Receipt page), or reach out to ${BRAND.email} with your order number.`,
      },
      {
        heading: 'Refund Processing',
        body: 'Approved refunds for prepaid orders are processed to the original payment method within 5–7 business days after quality inspection.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    eyebrow: 'Your Data & Trust',
    subtitle: 'How Wornora collects, uses, and protects your personal information.',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect your name, email address, delivery addresses, phone number, and order history solely to process orders, send one-time sign-in verification codes, and provide customer support.',
      },
      {
        heading: 'Payments & Security',
        body: 'Online payments are processed securely through Razorpay. Wornora never stores your card, UPI, or net-banking credentials on our servers.',
      },
      {
        heading: 'Contact for Privacy Requests',
        body: `You may request updates or deletion of your account data at any time by writing to ${BRAND.email}.`,
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    eyebrow: 'Store Terms',
    subtitle: 'Terms governing purchases and use of the Wornora storefront.',
    sections: [
      {
        heading: 'Pricing, Taxes & Availability',
        body: 'All prices are listed in Indian Rupees (INR) inclusive of applicable taxes unless stated otherwise at checkout. Handcrafted garments and jewellery may carry subtle artisanal variations. Product availability and delivery charges are confirmed at checkout.',
      },
      {
        heading: 'Orders & Cancellations',
        body: 'Wornora reserves the right to cancel orders in case of pricing errors, stock unavailability, or failed payment verification, with full refunds issued for prepaid orders.',
      },
      {
        heading: 'Customer Care & Grievance Support',
        body: `Need help with an order, refund, or store issue? Contact our customer care team at ${BRAND.email} or ${BRAND.phone} (Monday–Friday 10:00 AM–8:00 PM, Saturday 10:00 AM–6:00 PM IST).`,
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    eyebrow: 'Customer Care',
    subtitle: 'Quick answers on sizing, orders, payments, and delivery.',
    sections: [
      {
        heading: 'How do I sign in without a password?',
        body: 'Wornora uses passwordless 6-digit Email OTP verification. Enter your email on the Sign In page and enter the code sent to your inbox.',
      },
      {
        heading: 'Can I track, cancel, or return my order?',
        body: 'Yes. Use Track Order with your order number and email/phone, or sign in to My Account → Orders to view live tracking, cancel eligible orders before shipment, and request 7-day returns after delivery.',
      },
      {
        heading: 'How do coupons and free shipping work?',
        body: 'Visit Offers & Coupons or apply active promo codes directly in your shopping cart. Standard shipping is complimentary on orders of ₹1,999 or more (COD handling charges still apply to Cash on Delivery orders).',
      },
      {
        heading: 'What payment methods are accepted?',
        body: 'We accept Cash on Delivery (COD) and online payments (UPI, cards, net banking) via Razorpay.',
      },
    ],
  },
};

POLICIES.shippingReturns = {
  title: 'Shipping & Returns',
  subtitle: 'Delivery, order tracking, returns and exchanges.',
  sections: [...POLICIES.shipping.sections, ...POLICIES.returns.sections],
};

POLICIES.sizeGuide = {
  title: 'Size Guide',
  subtitle: 'Measure before choosing a size on the product page.',
  sections: [
    { heading: 'Bust, waist and hips', body: 'Keep the tape level and relaxed. Measure around the fullest part of your bust and hips and the narrowest part of your waist.' },
    { heading: 'Compare with the product', body: 'Check the sizes listed on the product page. Measure a garment you already own for comparison. If you need a specific garment measurement, contact us with the product name and size.' },
    { heading: 'Jewellery fit', body: 'Check the size options and notes on the product page. For rings, compare the inside diameter of a ring that fits comfortably.' },
  ],
};

export default function PolicyPage({ type = 'shipping' }) {
  const policy = POLICIES[type] || POLICIES.shipping;

  return (
    <div className="animate-fade-in">
      <Container className="pt-8 sm:pt-10">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: policy.title }]} />
      </Container>

      <Section eyebrow={policy.eyebrow} title={policy.title} subtitle={policy.subtitle}>
        <div className="mx-auto max-w-3xl space-y-5">
          {policy.sections.map((section) => (
            <Card key={section.heading} className="p-6">
              <h2 className="font-heading text-xl text-ink">{section.heading}</h2>
              <p className="mt-2 leading-relaxed text-ink-soft">{section.body}</p>
            </Card>
          ))}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button to="/shop">Continue Shopping</Button>
            <Button to="/contact" variant="outline">Contact Care Team</Button>
          </div>
        </div>
      </Section>
    </div>
  );
}
