import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function AdminDashboard() {
  const { profile } = useAuth();

  const [stats, setStats] = useState({
    users: 0,
    activeSubscribers: 0,
    charities: 0,
    winners: 0,
  });

  const [draws, setDraws] = useState([]);
  const [winners, setWinners] = useState([]);

  const [loading, setLoading] = useState(true);
  const [runningSimulation, setRunningSimulation] = useState(false);

  const [simulationResult, setSimulationResult] = useState(null);
  const [message, setMessage] = useState("");

  const loadAdminData = async () => {
    setLoading(true);

    const [
      usersResult,
      subscriptionsResult,
      charitiesResult,
      winnersResult,
      drawsResult,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),

      supabase
        .from("subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),

      supabase
        .from("charities")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),

      supabase
        .from("winners")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("draws")
        .select("*")
        .order("draw_month", { ascending: false }),
    ]);

    setStats({
      users: usersResult.count || 0,
      activeSubscribers: subscriptionsResult.count || 0,
      charities: charitiesResult.count || 0,
      winners: winnersResult.data?.length || 0,
    });

    setDraws(drawsResult.data || []);
    setWinners(winnersResult.data || []);

    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const runSimulation = async (drawId) => {
    setRunningSimulation(true);
    setMessage("");
    setSimulationResult(null);

    const { data, error } = await supabase.rpc("run_draw_simulation", {
      p_draw_id: drawId,
    });

    if (error) {
      console.error("Draw simulation error:", error.message);

      setMessage(`Simulation failed: ${error.message}`);

      setRunningSimulation(false);
      return;
    }

    setSimulationResult(data);

    setMessage("Draw simulation completed successfully.");

    await loadAdminData();

    setRunningSimulation(false);
  };

  if (loading) {
    return (
      <main className="admin-page">
        <p>Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <section className="admin-header">
        <div>
          <span className="dashboard-eyebrow">ADMIN CONTROL CENTER</span>

          <h1>Welcome, {profile?.full_name || "Admin"}.</h1>

          <p>
            Manage subscribers, monthly draws, charities, winners and payouts.
          </p>
        </div>
      </section>

      <section className="admin-stats-grid">
        <div className="admin-stat-card">
          <span>TOTAL USERS</span>

          <h2>{stats.users}</h2>

          <p>Registered platform users</p>
        </div>

        <div className="admin-stat-card">
          <span>ACTIVE SUBSCRIBERS</span>

          <h2>{stats.activeSubscribers}</h2>

          <p>Currently active subscriptions</p>
        </div>

        <div className="admin-stat-card">
          <span>ACTIVE CHARITIES</span>

          <h2>{stats.charities}</h2>

          <p>Available charity partners</p>
        </div>

        <div className="admin-stat-card">
          <span>WINNERS</span>

          <h2>{stats.winners}</h2>

          <p>Recorded draw winners</p>
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">DRAW MANAGEMENT</span>

            <h2>Monthly Draws</h2>
          </div>
        </div>

        {draws.length === 0 ? (
          <p>No draws available.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Status</th>
                  <th>Mode</th>
                  <th>Subscribers</th>
                  <th>Prize Pool</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {draws.map((draw) => (
                  <tr key={draw.id}>
                    <td>
                      {new Date(draw.draw_month).toLocaleDateString("en-GB", {
                        month: "long",
                        year: "numeric",
                      })}
                    </td>

                    <td>
                      <span className="admin-status">{draw.status}</span>
                    </td>

                    <td>{draw.draw_mode}</td>

                    <td>{draw.active_subscriber_count}</td>

                    <td>
                      ₹{Number(draw.prize_pool || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <button
                        className="admin-action-button"
                        onClick={() => runSimulation(draw.id)}
                        disabled={runningSimulation}
                      >
                        {runningSimulation ? "Running..." : "Run Simulation"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {message && <p className="admin-message">{message}</p>}
      </section>

      {simulationResult && (
        <section className="admin-section">
          <div className="admin-section-header">
            <div>
              <span className="dashboard-eyebrow">SIMULATION RESULT</span>

              <h2>Draw Results</h2>
            </div>
          </div>

          <div className="simulation-result-grid">
            <div className="simulation-card">
              <span>WINNING NUMBERS</span>

              <strong>{simulationResult.winning_numbers?.join(" · ")}</strong>
            </div>

            <div className="simulation-card">
              <span>ACTIVE SUBSCRIBERS</span>

              <strong>{simulationResult.active_subscribers}</strong>
            </div>

            <div className="simulation-card">
              <span>PRIZE POOL</span>

              <strong>
                ₹
                {Number(simulationResult.prize_pool || 0).toLocaleString(
                  "en-IN",
                )}
              </strong>
            </div>

            <div className="simulation-card">
              <span>5 MATCH</span>

              <strong>{simulationResult.five_match_winners}</strong>

              <small>
                Pool: ₹
                {Number(simulationResult.five_match_pool || 0).toLocaleString(
                  "en-IN",
                )}
              </small>
            </div>

            <div className="simulation-card">
              <span>4 MATCH</span>

              <strong>{simulationResult.four_match_winners}</strong>

              <small>
                Pool: ₹
                {Number(simulationResult.four_match_pool || 0).toLocaleString(
                  "en-IN",
                )}
              </small>
            </div>

            <div className="simulation-card">
              <span>3 MATCH</span>

              <strong>{simulationResult.three_match_winners}</strong>

              <small>
                Pool: ₹
                {Number(simulationResult.three_match_pool || 0).toLocaleString(
                  "en-IN",
                )}
              </small>
            </div>
          </div>
        </section>
      )}

      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">WINNER MANAGEMENT</span>

            <h2>Recent Winners</h2>
          </div>
        </div>

        {winners.length === 0 ? (
          <p>No winners recorded yet.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Match</th>
                  <th>Prize</th>
                  <th>Verification</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {winners.map((winner) => (
                  <tr key={winner.id}>
                    <td>{winner.match_type}</td>

                    <td>
                      ₹
                      {Number(winner.prize_amount || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <span className="admin-status">
                        {winner.verification_status}
                      </span>
                    </td>

                    <td>
                      {new Date(winner.created_at).toLocaleDateString("en-GB")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
