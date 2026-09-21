import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [scores, setScores] = useState([]);
  const [charityName, setCharityName] = useState("");
  const [contribution, setContribution] = useState(null);

  const [subscription, setSubscription] = useState(null);

  const [loadingScores, setLoadingScores] = useState(true);
  const [loadingCharity, setLoadingCharity] = useState(true);
  const [loadingSubscription, setLoadingSubscription] = useState(true);

  useEffect(() => {
    const loadScores = async () => {
      if (!user) return;

      setLoadingScores(true);

      const { data, error } = await supabase
        .from("scores")
        .select("id, score, score_date")
        .eq("user_id", user.id)
        .order("score_date", { ascending: false });

      if (error) {
        console.error("Dashboard score error:", error.message);
        setScores([]);
      } else {
        setScores(data || []);
      }

      setLoadingScores(false);
    };

    loadScores();
  }, [user]);

  useEffect(() => {
    const loadCharity = async () => {
      if (!user) return;

      setLoadingCharity(true);

      const { data: selection, error: selectionError } = await supabase
        .from("user_charities")
        .select("charity_id, contribution_percentage")
        .eq("user_id", user.id)
        .maybeSingle();

      if (selectionError) {
        console.error(
          "Dashboard charity selection error:",
          selectionError.message,
        );

        setCharityName("");
        setContribution(null);
        setLoadingCharity(false);
        return;
      }

      if (!selection) {
        setCharityName("");
        setContribution(null);
        setLoadingCharity(false);
        return;
      }

      const { data: charity, error: charityError } = await supabase
        .from("charities")
        .select("name")
        .eq("id", selection.charity_id)
        .single();

      if (charityError) {
        console.error("Dashboard charity details error:", charityError.message);

        setCharityName("");
        setContribution(null);
      } else {
        setCharityName(charity.name);
        setContribution(selection.contribution_percentage);
      }

      setLoadingCharity(false);
    };

    loadCharity();
  }, [user]);

  useEffect(() => {
    const loadSubscription = async () => {
      if (!user) return;

      setLoadingSubscription(true);

      const { data, error } = await supabase
        .from("subscriptions")
        .select("id, plan_type, status, amount, currency, current_period_end")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error("Dashboard subscription error:", error.message);
        setSubscription(null);
      } else {
        setSubscription(data);
      }

      setLoadingSubscription(false);
    };

    loadSubscription();
  }, [user]);

  const scoreCount = scores.length;
  const latestScore = scores.length > 0 ? scores[0].score : null;

  const isSubscriptionActive = subscription?.status === "active";

  const subscriptionPlan =
    subscription?.plan_type === "monthly"
      ? "Monthly plan"
      : subscription?.plan_type === "yearly"
        ? "Yearly plan"
        : null;

  const subscriptionEndDate = subscription?.current_period_end
    ? new Date(subscription.current_period_end).toLocaleDateString("en-GB")
    : null;

  return (
    <main className="dashboard-page">
      <section className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">YOUR DIGITAL HEROES</span>

          <h1>
            Welcome back,{" "}
            {profile?.full_name || user?.email?.split("@")[0] || "Hero"}.
          </h1>

          <p>
            Track your scores, support your charity and follow your monthly draw
            participation.
          </p>
        </div>
      </section>

      <section className="dashboard-grid">
        {/* Subscription */}
        <button
          type="button"
          className="dashboard-card dashboard-card-clickable"
          onClick={() => navigate("/subscription")}
        >
          <span>SUBSCRIPTION</span>

          <h2>
            {loadingSubscription
              ? "..."
              : isSubscriptionActive
                ? "Active"
                : "Inactive"}
          </h2>

          <p>
            {loadingSubscription
              ? "Checking your subscription..."
              : isSubscriptionActive
                ? `${subscriptionPlan}${
                    subscriptionEndDate
                      ? ` · Renews on ${subscriptionEndDate}`
                      : ""
                  }`
                : "Subscribe to participate in platform features."}
          </p>
        </button>

        {/* Scores */}
        <button
          type="button"
          className="dashboard-card dashboard-card-clickable"
          onClick={() => navigate("/scores")}
        >
          <span>YOUR SCORES</span>

          <h2>{loadingScores ? "..." : `${scoreCount} / 5`}</h2>

          <p>
            {latestScore
              ? `Latest Stableford score: ${latestScore}`
              : "Your latest Stableford scores will appear here."}
          </p>
        </button>

        {/* Charity */}
        <button
          type="button"
          className="dashboard-card dashboard-card-clickable"
          onClick={() => navigate("/charities")}
        >
          <span>CHARITY</span>

          <h2>{loadingCharity ? "..." : charityName || "Not selected"}</h2>

          <p>
            {loadingCharity
              ? "Loading your charity selection..."
              : charityName
                ? `${contribution}% contribution`
                : "Choose a charity and set your contribution percentage."}
          </p>
        </button>

        {/* Monthly Draw */}
        <button
          type="button"
          className="dashboard-card dashboard-card-clickable"
          onClick={() => navigate("/draw")}
        >
          <span>MONTHLY DRAW</span>

          <h2>View Draw</h2>

          <p>
            Check your numbers, draw participation and monthly draw results.
          </p>
        </button>

        {/* Winnings */}
        <button
          type="button"
          className="dashboard-card dashboard-card-clickable"
          onClick={() => navigate("/winner-proof")}
        >
          <span>WINNINGS</span>

          <h2>₹0</h2>

          <p>Your winnings and payment status will appear here.</p>
        </button>
      </section>

      <section className="dashboard-section">
        <div>
          <span className="dashboard-eyebrow">SCORE TRACKER</span>

          <h2>Your latest scores</h2>

          <p>
            Add your Stableford scores to prepare for monthly draw
            participation.
          </p>
        </div>

        <button
          className="dashboard-primary-button"
          onClick={() => navigate("/scores")}
        >
          Add Score
        </button>
      </section>
    </main>
  );
}

export default Dashboard;
