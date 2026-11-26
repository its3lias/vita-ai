'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCrm, DealPanel } from '@/components/crm';
import { autoReply, inboxThreads, suggestReply } from '@/lib/inbox';
import type { MsgChannel } from '@/lib/crm';
import { initials, shortDate } from '@/lib/format';

type Filter = 'all' | 'unread' | MsgChannel;
const CH_LABEL: Record<MsgChannel, string> = { sms: 'SMS', email: 'Email', call: 'Call', dm: 'DM' };

export default function Inbox() {
  const crm = useCrm();
  const { ds, today } = crm;
  const smb = ds.org.profile.id === 'smb';
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [via, setVia] = useState<MsgChannel>(smb ? 'email' : 'sms');
  const [typing, setTyping] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const endRef = useRef<HTMLDivElement>(null);

  const threads = useMemo(() => inboxThreads(ds, crm.deals, crm.edits.messages, today), [ds, crm.deals, crm.edits.messages, today]);
  const shown = threads.filter(t => (filter === 'all' || (filter === 'unread' ? t.unread : t.msgs.some(m => m.channel === filter)))
    && (!q.trim() || `${t.deal.name} ${t.deal.company}`.toLowerCase().includes(q.trim().toLowerCase())));
  const cur = threads.find(t => t.deal.id === sel) || shown[0];
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [cur?.deal.id, cur?.msgs.length, typing]);
  useEffect(() => { setText(''); }, [cur?.deal.id]);

  function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!cur || !text.trim()) return;
    const d = cur.deal, stage = d.stage;
    crm.send(d.id, { dir: 'out', channel: via, text: text.trim(), by: 'You', ...(via === 'email' ? { subject: 'Following up' } : {}) });
    setText('');
    // The contact writes back a few seconds later, like a real conversation
    if (via !== 'call') {
      setTyping(true);
      setTimeout(() => { crm.send(d.id, { dir: 'in', channel: via, text: autoReply(ds, d, stage), by: d.name }); setTyping(false); }, 2600 + Math.random() * 1800);
    }
  }
  const unread = threads.filter(t => t.unread).length;
  const score = cur ? crm.scores[cur.deal.id] : null;

  return (
    <>
      <div className="inbox">
        <aside className="ib-list">
          <input className="crm-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
          <div className="ib-f" role="group" aria-label="Filter">
            {(['all', 'unread', 'sms', 'email', 'call', ...(smb ? [] : ['dm'])] as Filter[]).map(f => (
              <button key={f} className={filter === f ? 'on' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : f === 'unread' ? `Unread ${unread}` : CH_LABEL[f as MsgChannel]}</button>
            ))}
          </div>
          <ol>
            {shown.slice(0, 80).map(t => (
              <li key={t.deal.id}>
                <button className={`ib-row ${cur?.deal.id === t.deal.id ? 'on' : ''}`} onClick={() => setSel(t.deal.id)}>
                  <span className="av">{initials(t.deal.name)}</span>
                  <span className="ib-m">
                    <span className="ib-n">{t.deal.name}{t.unread && <i className="dotu" aria-label="unread" />}</span>
                    <span className="ib-s">{t.last.dir === 'out' ? (t.last.by === 'You' ? 'You: ' : `${t.last.by.replace(' agent', '')}: `) : ''}{t.last.text}</span>
                  </span>
                  <span className="ib-t">{t.last.date === today ? t.last.time : shortDate(t.last.date)}<span>{CH_LABEL[t.last.channel]}</span></span>
                </button>
              </li>
            ))}
            {!shown.length && <li className="empty">No conversations.</li>}
          </ol>
        </aside>

        {cur ? (
          <section className="ib-thread">
            <header className="ib-h">
              <div><b>{cur.deal.name}</b><span>{smb ? [cur.deal.title, cur.deal.company].filter(Boolean).join(', ') : cur.deal.source}</span></div>
              <div className="ib-h-r">
                {score && <span className={`score s-${score.label.toLowerCase()}`}>{score.score} {score.label}</span>}
                <span className="ib-stage">{crm.stages.find(s => s.id === cur.deal.stage)?.label}</span>
                <button className="sbtn" onClick={() => setPanel(cur.deal.id)}>Open deal</button>
              </div>
            </header>
            <div className="ib-msgs">
              {cur.msgs.map((m, i) => {
                const newDay = i === 0 || cur.msgs[i - 1].date !== m.date;
                return (
                  <div key={m.id}>
                    {newDay && <div className="ib-day">{m.date === today ? 'Today' : shortDate(m.date)}</div>}
                    {m.channel === 'call' ? (
                      <div className="ib-call"><b>{m.dir === 'out' ? 'Call' : 'Incoming call'}{m.duration ? `, ${m.duration} min` : ''}</b><span>{m.text}</span><span className="ib-meta">{m.time} · {m.by}</span></div>
                    ) : (
                      <div className={`bub ${m.dir}`}>
                        {m.subject && <div className="bub-s">{m.subject}</div>}
                        <div>{m.text}</div>
                        <div className="ib-meta">{CH_LABEL[m.channel]} · {m.time}{m.dir === 'out' ? ` · ${m.by}${m.by === 'You' ? ' · Delivered' : ''}` : ''}</div>
                      </div>
                    )}
                  </div>
                );
              })}
              {typing && <div className="bub in typing"><span className="thinking">{cur.deal.name.split(' ')[0]} is typing</span></div>}
              <div ref={endRef} />
            </div>
            <form className="ib-compose" onSubmit={send}>
              <div className="ib-c-top">
                <div className="seg" role="group" aria-label="Send as">
                  {(['sms', 'email'] as MsgChannel[]).map(c => <button type="button" key={c} className={via === c ? 'on' : ''} aria-pressed={via === c} onClick={() => setVia(c)}>{CH_LABEL[c]}</button>)}
                </div>
                <button type="button" className="sbtn ghost" onClick={() => setText(suggestReply(ds, cur.deal, cur.deal.stage))}>Suggest a reply</button>
                <Link className="sbtn ghost" href={`/dialer?id=${encodeURIComponent(cur.deal.id)}`}>Call</Link>
              </div>
              <textarea value={text} onChange={e => setText(e.target.value)} rows={2} placeholder={`Message ${cur.deal.name.split(' ')[0]} by ${CH_LABEL[via]}`}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <div className="ib-c-b"><span className="hint">Sent from your business number. Simulated in this demo; nothing leaves the browser.</span><button className="go" type="submit" disabled={!text.trim()}>Send</button></div>
            </form>
          </section>
        ) : <section className="ib-thread empty">No conversation selected.</section>}
      </div>
      <DealPanel crm={crm} id={panel} onClose={closePanel} />
    </>
  );
}
