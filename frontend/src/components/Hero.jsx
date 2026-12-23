export function Hero() {
  return (
    <section className="hero-section content-width">
      <div className="hero-copy">
        <span className="bf-eyebrow hero-stagger hero-stagger-1">
          <span className="bf-eyebrow-dot" aria-hidden="true" />
          YOUR SKIN, YOUR STORY
        </span>
        <h1 className="hero-stagger hero-stagger-2">
          Care for your skin.<br />
          <em>Feel good</em> in your skin.
        </h1>
        <p className="hero-stagger hero-stagger-3">
          A calmer way to discover skincare and beauty. Thoughtful product details,
          local care, and guidance that puts your wellbeing first.
        </p>
        <div className="hero-actions hero-stagger hero-stagger-4">
          <a className="bf-btn bf-btn--primary hero-cta" href="#shop">
            <span>Explore the collection</span>
            <span className="bf-btn-arrow" aria-hidden="true">→</span>
          </a>
          <a className="secondary-link" href="#our-approach">
            <span className="play-icon" aria-hidden="true">▷</span>
            How Beauty Face works
          </a>
        </div>
        <div className="hero-trust hero-stagger hero-stagger-5">
          <span className="trust-stars" aria-hidden="true">✦ ✦ ✦</span>
          <span>Clear ingredients. More considered choices.</span>
        </div>
      </div>

      <div className="hero-visual" aria-hidden="true">
        <div className="hero-disc disc-back" />
        <div className="hero-disc disc-front" />
        <div className="hero-orbit-ring" />

        <div className="hero-bottle bottle-left">
          <span className="bottle-cap" />
          <span className="bottle-name">daily<br />care</span>
        </div>
        <div className="hero-bottle bottle-right">
          <span className="bottle-cap" />
          <span className="bottle-name">soft<br />glow</span>
        </div>
        <div className="hero-bottle bottle-small">
          <span className="bottle-cap" />
          <span className="bottle-name">skin<br />ritual</span>
        </div>

        <span className="hero-flower flower-a">✺</span>
        <span className="hero-flower flower-b">✦</span>
        <span className="hero-flower flower-c">✿</span>
        <div className="hero-note">
          <span>beauty begins<br />with understanding</span>
          <span className="note-line" />
        </div>
        <div className="hero-caption">
          <span>01 / 03</span>
          <span>Everyday essentials</span>
        </div>
      </div>
    </section>
  );
}
