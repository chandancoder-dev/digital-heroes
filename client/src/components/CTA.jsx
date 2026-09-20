import { ArrowRight } from "lucide-react";

function CTA() {
  return (
    <section className="cta-section" id="subscribe">
      <div>
        <span>READY TO JOIN?</span>
        <h2>Turn your next score into something bigger.</h2>
        <p>
          Play your game, support a cause, and become part of Digital Heroes.
        </p>
      </div>

      <a href="/register" className="primary-btn">
        Subscribe Now
        <ArrowRight size={18} />
      </a>
    </section>
  );
}

export default CTA;
