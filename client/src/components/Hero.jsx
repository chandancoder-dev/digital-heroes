import { ArrowRight, Play } from "lucide-react";

function Hero() {
  return (
    <section className="hero">
      <div className="hero-content">
        <div className="hero-badge">
          <span className="badge-dot"></span>
          Golf. Give. Win.
        </div>

        <h1>
          Your game can make
          <span> a difference.</span>
        </h1>

        <p>
          Track your golf performance, support a charity you care about, and
          take part in a monthly prize draw designed to turn every score into an
          opportunity.
        </p>

        <div className="hero-actions">
          <a href="#subscribe" className="primary-btn">
            Start Playing
            <ArrowRight size={18} />
          </a>

          <a href="#how-it-works" className="secondary-btn">
            <span className="play-icon">
              <Play size={14} fill="currentColor" />
            </span>
            See how it works
          </a>
        </div>

        <div className="hero-stats">
          <div>
            <strong>5</strong>
            <span>Latest scores tracked</span>
          </div>

          <div>
            <strong>10%</strong>
            <span>Minimum charity contribution</span>
          </div>

          <div>
            <strong>3</strong>
            <span>Prize match levels</span>
          </div>
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-card main-card">
          <div className="card-top">
            <span>MONTHLY DRAW</span>
            <span className="live-dot">LIVE</span>
          </div>

          <div className="draw-number">05 · 12 · 18 · 27 · 41</div>

          <div className="card-divider"></div>

          <div className="draw-info">
            <div>
              <small>Prize Pool</small>
              <strong>₹24,500</strong>
            </div>

            <div>
              <small>Your best score</small>
              <strong>38</strong>
            </div>
          </div>
        </div>

        <div className="floating-card charity-card">
          <div className="charity-icon">+</div>
          <div>
            <small>Supporting</small>
            <strong>Community Charity</strong>
          </div>
        </div>

        <div className="floating-score">
          <span>Stableford</span>
          <strong>38</strong>
        </div>
      </div>
    </section>
  );
}

export default Hero;
