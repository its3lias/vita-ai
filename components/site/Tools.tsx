/* Real tool icons on white tiles so dark marks (Notion) read on the dark theme too */
import { TOOLS } from './site-data';

export function ToolIcon({ slug, name, size = 20 }: { slug: string; name: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="tool" title={name}><img src={`/icons/${slug}.svg`} alt={name} width={size} height={size} /></span>;
}

export function ToolRow({ slugs }: { slugs?: string[] }) {
  const list = slugs ? TOOLS.filter(t => slugs.includes(t.slug)) : TOOLS;
  return <div className="tools">{list.map(t => <ToolIcon key={t.slug} {...t} />)}</div>;
}
