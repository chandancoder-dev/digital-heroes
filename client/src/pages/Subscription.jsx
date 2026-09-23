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
      if (!user) {
        setLoading(false);
        return;
      }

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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");

    if (paymentStatus === "success") {
      setMessage("Payment successful. Your subscription is now active.");

      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (paymentStatus === "failed") {
      setMessage(
        "Payment was unsuccessful. Your subscription was not activated.",
      );

      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleSubscribe = async () => {
    if (!user) {
      setMessage("Please log in before subscribing.");
      return;
    }

    setSubscribing(true);
    setMessage("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/payu/create-payment",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: user.id,
            planType: selectedPlan,
            firstname:
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              "Digital Heroes User",
            email: user.email,
            phone: user.user_metadata?.phone || "9999999999",
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to create payment.");
      }

      const payment = result.payment;

      const form = document.createElement("form");

      form.method = "POST";
      form.action = "https://test.payu.in/_payment";

      Object.entries(payment).forEach(([key, value]) => {
        const input = document.createElement("input");

        input.type = "hidden";
        input.name = key;
        input.value = value ?? "";

        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    } catch (error) {
      console.error("Payment initiation error:", error);
      setMessage(error.message || "Unable to start payment. Please try again.");
      setSubscribing(false);
    }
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
              ? "Opening Payment..."
              : currentSubscription?.status === "active"
                ? "Change Subscription"
                : "Subscribe & Pay"}
          </button>

          {message && <p className="subscription-message">{message}</p>}
        </div>
      </section>
    </main>
  );
}

export default Subscription;
