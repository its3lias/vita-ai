/**
 * The 33 second launch film. Two cuts, one shown at a time by CSS: landscape on
 * wide screens, vertical on phones. preload="none" means nothing but the poster
 * loads until someone presses play.
 */
const CUTS = [
  { id: 'landscape', w: 1920, h: 1080 },
  { id: 'vertical', w: 1080, h: 1920 },
] as const;

export function LaunchFilm() {
  return (
    <section className="s-sec s-film" id="film">
      <div className="s-head">
        <h2>Got a sec? See Vita AI in 33 seconds</h2>
      </div>
      {CUTS.map(c => (
        <video key={c.id} className={`film-${c.id}`} width={c.w} height={c.h} controls playsInline preload="none"
          poster={`/film/poster-${c.id}.jpg`} aria-label="Vita AI launch film, 33 seconds">
          <source src={`/film/vita-ai-launch-${c.id}.mp4`} type="video/mp4" />
        </video>
      ))}
    </section>
  );
}
