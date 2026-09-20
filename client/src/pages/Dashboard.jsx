import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [scores, setScores] = useState([]);
  const [loadingScores, setLoadingScores] = useState(true);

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
        console.error("Dashboard score loading error:", error.message);
        setScores([]);
        setLoadingScores(false);
        return;
      }

      setScores(data || []);
      setLoadingScores(false);
    };

    loadScores();
  }, [user]);

  const scoreCount = scores.length;

  const latestScore = scores.length > 0 ? scores[0].score : null;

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
        <div className="dashboard-card">
          <span>SUBSCRIPTION</span>

          <h2>Inactive</h2>

          <p>Subscribe to participate in platform features.</p>
        </div>

        <div className="dashboard-card">
          <span>YOUR SCORES</span>

          <h2>{loadingScores ? "..." : `${scoreCount} / 5`}</h2>

          <p>
            {latestScore
              ? `Latest Stableford score: ${latestScore}`
              : "Your latest Stableford scores will appear here."}
          </p>
        </div>

        <div className="dashboard-card">
          <span>CHARITY</span>

          <h2>Not selected</h2>

          <p>Choose a charity and set your contribution percentage.</p>
        </div>

        <div className="dashboard-card">
          <span>WINNINGS</span>

          <h2>₹0</h2>

          <p>Your winnings and payment status will appear here.</p>
        </div>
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
