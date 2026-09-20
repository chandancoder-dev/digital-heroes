function PrizePool() {
  return (
    <section className="section prize-section" id="prizes">
      <div className="prize-intro">
        <span>MONTHLY PRIZE POOL</span>
        <h2>Your score could unlock a share.</h2>
        <p>
          Each monthly draw uses three prize match levels. When there are
          multiple winners in a tier, the available amount is shared equally.
        </p>
      </div>

      <div className="prize-grid">
        <div className="prize-card featured">
          <span>5 MATCH</span>
          <strong>40%</strong>
          <p>Jackpot tier</p>
        </div>

        <div className="prize-card">
          <span>4 MATCH</span>
          <strong>35%</strong>
          <p>Second tier</p>
        </div>

        <div className="prize-card">
          <span>3 MATCH</span>
          <strong>25%</strong>
          <p>Third tier</p>
        </div>
      </div>
    </section>
  );
}

export default PrizePool;
