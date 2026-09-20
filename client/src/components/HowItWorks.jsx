function HowItWorks() {
  const steps = [
    {
      number: "01",
      title: "Subscribe",
      text: "Choose a monthly or yearly subscription to become an active Digital Heroes member.",
    },
    {
      number: "02",
      title: "Add your score",
      text: "Enter your latest Stableford golf score. Keep your five most recent scores updated.",
    },
    {
      number: "03",
      title: "Support a charity",
      text: "Choose a charity and decide how much of your subscription contribution goes towards it.",
    },
    {
      number: "04",
      title: "Join the draw",
      text: "Your performance data contributes to your monthly draw participation and potential rewards.",
    },
  ];

  return (
    <section className="section how-section" id="how-it-works">
      <div className="section-heading">
        <span>HOW IT WORKS</span>
        <h2>
          Simple to play.
          <br />
          Meaningful to give.
        </h2>
      </div>

      <div className="steps-grid">
        {steps.map((step) => (
          <article className="step-card" key={step.number}>
            <span className="step-number">{step.number}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default HowItWorks;
