import { type SyntheticEvent, useState } from 'react';

type Message = { from: 'you' | 'bot'; text: string };

export default function StoreChatbot({ shopId }: { shopId: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { from: 'bot', text: 'Hi! Ask me about products, prices or stock.' },
  ]);

  async function send(event: SyntheticEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText('');
    setBusy(true);
    setMessages((all) => [...all, { from: 'you', text: message }]);
    let reply = 'Cannot reach the assistant.';
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId, message }),
      });
      const data = await res.json();
      reply = data.reply ?? data.error ?? reply;
    } catch {
      // keep the default message
    }
    // React shows this as plain text, so it can never run as code.
    setMessages((all) => [...all, { from: 'bot', text: reply }]);
    setBusy(false);
  }

  return (
    <div className="fixed right-4 bottom-4 z-10 flex flex-col items-end gap-2">
      {open && (
        <section aria-label="Mireva Assistant" className="w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <h2 className="font-bold">Mireva Assistant</h2>
          <p className="text-xs text-slate-500">AI can make mistakes. Do not share private details.</p>
          <ul aria-live="polite" className="my-2 flex h-64 flex-col gap-2 overflow-y-auto text-sm">
            {messages.map((m, i) => (
              <li key={i} className={`max-w-[85%] rounded-lg px-3 py-2 whitespace-pre-wrap ${m.from === 'you' ? 'self-end bg-emerald-700 text-white' : 'self-start bg-slate-100'}`}>
                {m.text}
              </li>
            ))}
            {busy && <li className="text-slate-500">Typing...</li>}
          </ul>
          <form onSubmit={send} className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Your question" placeholder="Ask a question" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button disabled={busy} className="rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white disabled:opacity-50">Send</button>
          </form>
        </section>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="rounded-full bg-emerald-700 px-5 py-3 font-semibold text-white shadow-lg">
        {open ? 'Close' : 'Chat'}
      </button>
    </div>
  );
}