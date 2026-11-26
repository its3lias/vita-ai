import type { Metadata } from 'next';
import { BookingCalendar } from '@/components/site/BookingCalendar';

export const metadata: Metadata = {
  title: 'Book a demo',
  description: 'Pick a time for a 30 minute Vita AI demo: the Company Brain, AI clones, the AI team and the CRM, on a business like yours.',
};

export default function Book() {
  return (
    <section className="s-hero s-book s-enter">
      <div className="s-head">
        <small className="s-kick">Book a demo</small>
        <h1 className="s-h1-sm"><span className="ln">Book a 30 minute</span> <span className="ln">Vita AI demo</span></h1>
        <p>Pick a day and a time that suits you. We show the product on a business like yours, and tell you straight whether it fits.</p>
      </div>
      <BookingCalendar />
    </section>
  );
}
