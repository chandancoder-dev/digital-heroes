import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Subscription() {
  const { user } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState("monthly");
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [message, setMessage] = useState("");

  const plans = {
    monthly: {
      name: "Monthly",
      price: 499,
      displayPrice: "₹499",
      period: "/ month",
    },
    yearly: {
      name: "Yearly",
      price: 4999,
      displayPrice: "₹4,999",
      period: "/ year",
    },
  };

  const plan = plans[selectedPlan];

  useEffect(() => {
    const loadSubscription = async () => {
      if (!user) return;

      setLoading(true);

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error("Subscription loading error:", error.message);
      } else {
        setCurrentSubscription(data);
      }

      setLoading(false);
    };

    loadSubscription();
  }, [user]);

  const handleSubscribe = async () => {
    if (!user) return;

    setSubscribing(true);
    setMessage("");

    const now = new Date();

    const periodEnd = new Date(now);

    if (selectedPlan === "monthly") {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    } else {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    }

    const { data, error } = await supabase
      .from("subscriptions")
      .upsert(
        {
          user_id: user.id,
          plan_type: selectedPlan,
          status: "active",
          amount: plan.price,
          currency: "INR",
          started_at: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        },
        {
          onConflict: "user_id",
        },
      )
      .select()
      .single();

    if (error) {
      console.error("Subscription error:", error.message);
      setMessage("Unable to activate subscription. Please try again.");
    } else {
      setCurrentSubscription(data);
      setMessage(
        `Demo subscription activated successfully on the ${plan.name.toLowerCase()} plan.`,
      );
    }

    setSubscribing(false);
  };

  const handleCancel = async () => {
    if (!user || !currentSubscription) return;

    setMessage("");

    const { data, error } = await supabase
      .from("subscriptions")
      .update({
        status: "cancelled",
      })
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("Cancellation error:", error.message);
      setMessage("Unable to cancel subscription.");
    } else {
      setCurrentSubscription(data);
      setMessage("Your subscription has been cancelled.");
    }
  };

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

      {currentSubscription?.status === "active" && (
        <section className="subscription-status-card">
          <span>ACTIVE SUBSCRIPTION</span>

          <h2>
            {currentSubscription.plan_type === "monthly"
              ? "Monthly Plan"
              : "Yearly Plan"}
          </h2>

          <p>
            ₹{currentSubscription.amount} {currentSubscription.currency}
          </p>

          {currentSubscription.current_period_end && (
            <p>
              Current period ends on{" "}
              {new Date(
                currentSubscription.current_period_end,
              ).toLocaleDateString()}
            </p>
          )}

          <button className="subscription-cancel-button" onClick={handleCancel}>
            Cancel Subscription
          </button>
        </section>
      )}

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

          <h2>{plan.displayPrice}</h2>

          <p>{plan.period}</p>

          <div className="subscription-features">
            <div>Monthly draw participation</div>
            <div>Stableford score tracking</div>
            <div>Charity contribution</div>
            <div>Winner verification support</div>
          </div>

          <button
            className="subscription-button"
            onClick={handleSubscribe}
            disabled={subscribing || loading}
          >
            {subscribing
              ? "Activating..."
              : currentSubscription?.status === "active"
                ? "Change Subscription"
                : "Activate Demo Subscription"}
          </button>

          {message && <p className="subscription-message">{message}</p>}
        </div>
      </section>
    </main>
  );
}

export default Subscription;
