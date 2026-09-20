import { useState } from "react";

function Subscription() {
  const [selectedPlan, setSelectedPlan] = useState("monthly");

  const plans = {
    monthly: {
      name: "Monthly",
      price: "₹499",
      period: "/ month",
    },
    yearly: {
      name: "Yearly",
      price: "₹4,999",
      period: "/ year",
    },
  };

  const plan = plans[selectedPlan];

  return (
    <main className="subscription-page">
      <section className="subscription-header">
        <span>SUBSCRIPTION</span>

        <h1>Play with purpose.</h1>

        <p>
          Choose your Digital Heroes subscription and take part in monthly prize
          draws while supporting the charity you selected.
        </p>
      </section>

      <section className="subscription-content">
        <div className="subscription-toggle">
          <button
            className={selectedPlan === "monthly" ? "active" : ""}
            onClick={() => setSelectedPlan("monthly")}
          >
            Monthly
          </button>

          <button
            className={selectedPlan === "yearly" ? "active" : ""}
            onClick={() => setSelectedPlan("yearly")}
          >
            Yearly
          </button>
        </div>

        <div className="subscription-card">
          <span className="subscription-plan">
            {plan.name.toUpperCase()} PLAN
          </span>

          <h2>{plan.price}</h2>

          <p>{plan.period}</p>

          <div className="subscription-features">
            <div>Monthly draw participation</div>
            <div>Stableford score tracking</div>
            <div>Charity contribution</div>
            <div>Winner verification support</div>
          </div>

          <button className="subscription-button">Subscribe with Stripe</button>
        </div>
      </section>
    </main>
  );
}

export default Subscription;
