/* Sources on the left pulse into the Brain; the Brain branches to each team's assistant on the right.
   Pure SVG and CSS: the pulses are dashes travelling along the lines, still under reduced motion. */
import { TOOLS } from './site-data';

const LEFT = ['googledrive', 'zoom', 'notion', 'gmail', 'hubspot', 'loom'];
const RIGHT = ['Sales', 'Operations', 'Support', 'New hires', 'Leadership'];

export function HubDiagram() {
  const tools = LEFT.map(s => TOOLS.find(t => t.slug === s)!);
  const W = 560, H = 420, cx = 280, cy = 210;
  const ly = (i: number) => 40 + i * ((H - 80) / (tools.length - 1));
  const ry = (i: number) => 60 + i * ((H - 120) / (RIGHT.length - 1));
  return (
    <div className="hub" role="img" aria-label="Your tools feed the Company Brain, which answers each team with only the data that team may see">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {tools.map((t, i) => {
          const d = `M60 ${ly(i)} C 170 ${ly(i)}, 170 ${cy}, ${cx - 56} ${cy}`;
          return <g key={t.slug}><path className="hub-l" d={d} /><path className="hub-p" d={d} style={{ animationDelay: `${i * 0.45}s` }} /></g>;
        })}
        {RIGHT.map((r, i) => {
          const d = `M${cx + 56} ${cy} C 390 ${cy}, 390 ${ry(i)}, ${W - 120} ${ry(i)}`;
          return <g key={r}><path className="hub-l" d={d} /><path className="hub-p out" d={d} style={{ animationDelay: `${1.2 + i * 0.4}s` }} /></g>;
        })}
      </svg>
      {tools.map((t, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <span key={t.slug} className="tool hub-t" style={{ left: `${(60 / W) * 100}%`, top: `${(ly(i) / H) * 100}%` }} title={t.name}><img src={`/icons/${t.slug}.svg`} alt={t.name} width={18} height={18} /></span>
      ))}
      <div className="hub-c" style={{ left: `${(cx / W) * 100}%`, top: `${(cy / H) * 100}%` }}><span className="logo">V</span><b>Company Brain</b></div>
      {RIGHT.map((r, i) => <span key={r} className="hub-r" style={{ left: `${((W - 120) / W) * 100}%`, top: `${(ry(i) / H) * 100}%` }}>{r}</span>)}
    </div>
  );
}
