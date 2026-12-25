import { brand } from '../config';

const email = 'buy.mireva@gmail.com';

// These are promises to customers. Keep them the same as server/src/config/delivery.ts.
const pages = {
  delivery: {
    title: 'Delivery',
    sections: [
      { heading: 'How long it takes', lines: ['3 to 5 business days.'] },
      { heading: 'Where we deliver', lines: ['Worldwide.'] },
      {
        heading: 'What it costs',
        lines: [
          'Free on orders from $70, counted after any discount.',
          '1 to 2 items: $6.00',
          '3 to 4 items: $7.50',
          '5 items or more: $9.00',
        ],
      },
      { heading: 'Payment', lines: ['Cash on Delivery. Some orders are confirmed with you before they are sent.'] },
    ],
  },
  returns: {
    title: 'Returns',
    sections: [
      { heading: 'Time limit', lines: ['You can return an item within 14 days of delivery.'] },
      { heading: 'Condition', lines: ['The item must be unused and in its original packaging.'] },
      { heading: 'Return delivery', lines: ['The customer pays the cost of sending the item back.'] },
      { heading: 'How to start', lines: ['Email us your order number and the item you want to return.'] },
    ],
  },
};

export default function Policy({ page }: { page: keyof typeof pages }) {
  const { title, sections } = pages[page];
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <a href="/" className="font-serif text-xl tracking-[0.3em]">{brand}</a>
          <a href="/" className="text-sm underline">Back to store</a>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-serif text-5xl">{title}</h1>
        {sections.map((section) => (
          <section key={section.heading} className="mt-8 border-t border-line pt-6">
            <h2 className="font-serif text-2xl">{section.heading}</h2>
            {section.lines.map((line) => <p key={line} className="mt-2 text-muted">{line}</p>)}
          </section>
        ))}
        <p className="mt-10 border border-line bg-white p-5 text-sm">
          Questions? Email <a className="underline" href={`mailto:${email}`}>{email}</a>
        </p>
      </main>
    </div>
  );
}