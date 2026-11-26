/* Your ad platforms and tools pulse into the Brain; the Brain branches to each team's assistant.
   Pure SVG and CSS: the pulses are dashes travelling along the lines, still under reduced motion. */
import { TOOLS } from './site-data';

const ADS = ['meta', 'tiktok', 'googleads', 'youtube'];
const LEFT = ['googledrive', 'zoom', 'notion', 'gmail', 'hubspot', 'stripe'];
const RIGHT = ['Sales', 'Operations', 'Support', 'New hires', 'Leadership'];

export function HubDiagram() {
  const ads = ADS.map(s => TOOLS.find(t => t.slug === s)!);
  const tools = LEFT.map(s => TOOLS.find(t => t.slug === s)!);
  const W = 560, H = 520, cx = 290, cy = 260;
  // one column: ad platforms first, then the tools, evenly spaced
  const all = [...ads, ...tools];
  const nodes = all.map((t, i) => ({ t, y: 34 + i * ((H - 68) / (all.length - 1)) }));
  const ry = (i: number) => 90 + i * ((H - 180) / (RIGHT.length - 1));
  return (
    <div className="hub" role="img" aria-label="Your ad platforms and tools feed the Company Brain, which answers each team with only the data that team may see">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {nodes.map(({ t, y }, i) => {
          const d = `M74 ${y} C 180 ${y}, 180 ${cy}, ${cx - 60} ${cy}`;
          return <g key={t.slug}><path className="hub-l" d={d} /><path className="hub-p" d={d} style={{ animationDelay: `${i * 0.33}s` }} /></g>;
        })}
        {RIGHT.map((r, i) => {
          const d = `M${cx + 60} ${cy} C 400 ${cy}, 400 ${ry(i)}, ${W - 120} ${ry(i)}`;
          return <g key={r}><path className="hub-l" d={d} /><path className="hub-p out" d={d} style={{ animationDelay: `${1.2 + i * 0.4}s` }} /></g>;
        })}
      </svg>
      {nodes.map(({ t, y }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <span key={t.slug} className="tool hub-t" style={{ left: `${(52 / W) * 100}%`, top: `${(y / H) * 100}%` }} title={t.name}><img src={`/icons/${t.slug}.svg`} alt={t.name} width={18} height={18} /></span>
      ))}
      <div className="hub-c" style={{ left: `${(cx / W) * 100}%`, top: `${(cy / H) * 100}%` }}><span className="logo">V</span><b>Company Brain</b></div>
      {RIGHT.map((r, i) => <span key={r} className="hub-r" style={{ left: `${((W - 120) / W) * 100}%`, top: `${(ry(i) / H) * 100}%` }}>{r}</span>)}
    </div>
  );
}
