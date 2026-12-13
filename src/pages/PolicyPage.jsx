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
        heading: 'Return Window',
        body: 'You may request a return or size exchange within 7 days of delivery. Items must be unworn, unwashed, and returned with original tags and packaging intact.',
      },
      {
        heading: 'How to Cancel or Return',
        body: `Orders in Placed or Confirmed status can be cancelled directly from My Account → Orders. For delivered orders, reach out to ${BRAND.email} with your order number to initiate a pickup or exchange.`,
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
        heading: 'Pricing & Availability',
        body: 'All prices are listed in Indian Rupees (INR). Handcrafted garments and jewellery may carry subtle artisanal variations. Product availability and prices are confirmed at checkout.',
      },
      {
        heading: 'Orders & Cancellations',
        body: 'Wornora reserves the right to cancel orders in case of pricing errors, stock unavailability, or failed payment verification, with full refunds issued for prepaid orders.',
      },
      {
        heading: 'Governing Law',
        body: 'These terms are governed by the laws of India.',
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
        heading: 'Can I track or cancel my order?',
        body: 'Yes. Visit My Account → Orders to view live order status, tracking links, and cancel eligible COD orders before shipment.',
      },
      {
        heading: 'What payment methods are accepted?',
        body: 'We accept Cash on Delivery (COD) and online payments (UPI, cards, net banking) via Razorpay.',
      },
    ],
  },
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
