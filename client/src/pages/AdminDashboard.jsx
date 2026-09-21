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
  const [winnerProofs, setWinnerProofs] = useState({});
  const [payouts, setPayouts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [runningSimulation, setRunningSimulation] = useState(false);
  const [processingWinner, setProcessingWinner] = useState(null);
  const [processingPayout, setProcessingPayout] = useState(null);

  const [simulationResult, setSimulationResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadAdminData = async () => {
    setLoading(true);
    setError("");

    const [
      usersResult,
      subscriptionsResult,
      charitiesResult,
      winnersResult,
      drawsResult,
      payoutsResult,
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

      supabase
        .from("payouts")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (usersResult.error) {
      console.error("Users loading error:", usersResult.error.message);
    }

    if (subscriptionsResult.error) {
      console.error(
        "Subscriptions loading error:",
        subscriptionsResult.error.message,
      );
    }

    if (charitiesResult.error) {
      console.error("Charities loading error:", charitiesResult.error.message);
    }

    if (winnersResult.error) {
      console.error("Winners loading error:", winnersResult.error.message);
    }

    if (drawsResult.error) {
      console.error("Draws loading error:", drawsResult.error.message);
    }

    if (payoutsResult.error) {
      console.error("Payouts loading error:", payoutsResult.error.message);
    }

    const loadedWinners = winnersResult.data || [];

    setStats({
      users: usersResult.count || 0,
      activeSubscribers: subscriptionsResult.count || 0,
      charities: charitiesResult.count || 0,
      winners: loadedWinners.length,
    });

    setDraws(drawsResult.data || []);
    setWinners(loadedWinners);
    setPayouts(payoutsResult.data || []);

    await loadWinnerProofs(loadedWinners);

    setLoading(false);
  };

  const loadWinnerProofs = async (winnerList) => {
    if (!winnerList.length) {
      setWinnerProofs({});
      return;
    }

    const winnerIds = winnerList.map((winner) => winner.id);

    const { data, error } = await supabase
      .from("winner_proofs")
      .select("*")
      .in("winner_id", winnerIds)
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Winner proofs loading error:", error.message);
      return;
    }

    const proofMap = {};

    (data || []).forEach((proof) => {
      if (!proofMap[proof.winner_id]) {
        proofMap[proof.winner_id] = proof;
      }
    });

    setWinnerProofs(proofMap);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const runSimulation = async (drawId) => {
    setRunningSimulation(true);
    setMessage("");
    setError("");
    setSimulationResult(null);

    const { data, error } = await supabase.rpc("run_draw_simulation", {
      p_draw_id: drawId,
    });

    if (error) {
      console.error("Draw simulation error:", error.message);
      setError(`Simulation failed: ${error.message}`);
      setRunningSimulation(false);
      return;
    }

    setSimulationResult(data);
    setMessage("Draw simulation completed successfully.");

    await loadAdminData();

    setRunningSimulation(false);
  };

  const getProofUrl = async (filePath) => {
    const { data, error } = await supabase.storage
      .from("winner-proofs")
      .createSignedUrl(filePath, 60 * 10);

    if (error) {
      console.error("Proof URL error:", error.message);
      setError("Unable to open the winner proof.");
      return;
    }

    if (data?.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    }
  };

  const updateWinnerStatus = async (winnerId, status) => {
    setProcessingWinner(winnerId);
    setMessage("");
    setError("");

    const selectedWinner = winners.find((winner) => winner.id === winnerId);

    if (!selectedWinner) {
      setError("Winner record not found.");
      setProcessingWinner(null);
      return;
    }

    const { error: winnerError } = await supabase
      .from("winners")
      .update({
        verification_status: status,
      })
      .eq("id", winnerId);

    if (winnerError) {
      console.error("Winner verification error:", winnerError.message);

      setError(`Unable to update winner: ${winnerError.message}`);

      setProcessingWinner(null);
      return;
    }

    if (status === "approved") {
      const { data: existingPayout, error: payoutCheckError } = await supabase
        .from("payouts")
        .select("id")
        .eq("winner_id", winnerId)
        .maybeSingle();

      if (payoutCheckError) {
        console.error("Payout check error:", payoutCheckError.message);

        setError(
          `Winner approved, but payout check failed: ${payoutCheckError.message}`,
        );

        setProcessingWinner(null);
        return;
      }

      if (!existingPayout) {
        const { error: payoutError } = await supabase.from("payouts").insert({
          winner_id: winnerId,
          user_id: selectedWinner.user_id,
          amount: selectedWinner.prize_amount,
          status: "pending",
        });

        if (payoutError) {
          console.error("Payout creation error:", payoutError.message);

          setError(
            `Winner approved, but payout creation failed: ${payoutError.message}`,
          );

          setProcessingWinner(null);
          return;
        }
      }
    }

    setWinners((currentWinners) =>
      currentWinners.map((winner) =>
        winner.id === winnerId
          ? {
              ...winner,
              verification_status: status,
            }
          : winner,
      ),
    );

    await loadAdminData();

    setMessage(
      status === "approved"
        ? "Winner approved and payout created successfully."
        : "Winner proof rejected.",
    );

    setProcessingWinner(null);
  };

  const updatePayoutStatus = async (payoutId, status) => {
    setProcessingPayout(payoutId);
    setMessage("");
    setError("");

    let paymentReference = null;

    if (status === "paid") {
      paymentReference = window.prompt("Enter the payment reference:");

      if (paymentReference === null) {
        setProcessingPayout(null);
        return;
      }

      paymentReference = paymentReference.trim();

      if (!paymentReference) {
        setError("Payment reference is required.");
        setProcessingPayout(null);
        return;
      }
    }

    const updateData = {
      status,
    };

    if (status === "paid") {
      updateData.payment_reference = paymentReference;
      updateData.paid_at = new Date().toISOString();
    }

    const { error: payoutError } = await supabase
      .from("payouts")
      .update(updateData)
      .eq("id", payoutId);

    if (payoutError) {
      console.error("Payout update error:", payoutError.message);

      setError(`Unable to update payout: ${payoutError.message}`);

      setProcessingPayout(null);
      return;
    }

    setPayouts((currentPayouts) =>
      currentPayouts.map((payout) =>
        payout.id === payoutId
          ? {
              ...payout,
              ...updateData,
            }
          : payout,
      ),
    );

    setMessage(
      status === "paid"
        ? "Payout marked as paid successfully."
        : `Payout status updated to ${status}.`,
    );

    setProcessingPayout(null);
  };

  const formatMatchType = (matchType) => {
    if (!matchType) return "—";

    return matchType
      .replace("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB");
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
          <strong>{stats.users}</strong>
        </div>

        <div className="admin-stat-card">
          <span>ACTIVE SUBSCRIBERS</span>
          <strong>{stats.activeSubscribers}</strong>
        </div>

        <div className="admin-stat-card">
          <span>ACTIVE CHARITIES</span>
          <strong>{stats.charities}</strong>
        </div>

        <div className="admin-stat-card">
          <span>TOTAL WINNERS</span>
          <strong>{stats.winners}</strong>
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
                      {new Date(draw.draw_month).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </td>

                    <td>
                      <span className="admin-status">{draw.status}</span>
                    </td>

                    <td>{draw.draw_mode}</td>

                    <td>{draw.active_subscriber_count || 0}</td>

                    <td>₹{Number(draw.prize_pool || 0).toLocaleString()}</td>

                    <td>
                      <button
                        type="button"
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

        {error && <p className="winner-proof-error">{error}</p>}
      </section>

      {simulationResult && (
        <section className="admin-section">
          <div className="admin-section-header">
            <div>
              <span className="dashboard-eyebrow">SIMULATION RESULT</span>

              <h2>Latest Draw Simulation</h2>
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
                ₹{Number(simulationResult.prize_pool || 0).toLocaleString()}
              </strong>
            </div>

            <div className="simulation-card">
              <span>5 MATCH WINNERS</span>
              <strong>{simulationResult.five_match_winners}</strong>
            </div>

            <div className="simulation-card">
              <span>4 MATCH WINNERS</span>
              <strong>{simulationResult.four_match_winners}</strong>
            </div>

            <div className="simulation-card">
              <span>3 MATCH WINNERS</span>
              <strong>{simulationResult.three_match_winners}</strong>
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
                  <th>Proof</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {winners.map((winner) => {
                  const proof = winnerProofs[winner.id];

                  return (
                    <tr key={winner.id}>
                      <td>{formatMatchType(winner.match_type)}</td>

                      <td>
                        ₹{Number(winner.prize_amount || 0).toLocaleString()}
                      </td>

                      <td>
                        <span className="admin-status">
                          {winner.verification_status}
                        </span>
                      </td>

                      <td>
                        {proof ? (
                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={() => getProofUrl(proof.file_url)}
                          >
                            View Proof
                          </button>
                        ) : (
                          "Not submitted"
                        )}
                      </td>

                      <td>
                        {winner.verification_status === "pending" ? (
                          <div className="admin-winner-actions">
                            <button
                              type="button"
                              className="admin-approve-button"
                              onClick={() =>
                                updateWinnerStatus(winner.id, "approved")
                              }
                              disabled={processingWinner === winner.id}
                            >
                              {processingWinner === winner.id
                                ? "Updating..."
                                : "Approve"}
                            </button>

                            <button
                              type="button"
                              className="admin-reject-button"
                              onClick={() =>
                                updateWinnerStatus(winner.id, "rejected")
                              }
                              disabled={processingWinner === winner.id}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span>
                            {winner.verification_status === "approved"
                              ? "Approved"
                              : "Rejected"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">PAYOUT MANAGEMENT</span>

            <h2>Payouts</h2>
          </div>
        </div>

        {payouts.length === 0 ? (
          <p>No payouts available.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Payment Reference</th>
                  <th>Paid At</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td>₹{Number(payout.amount || 0).toLocaleString()}</td>

                    <td>
                      <span className="admin-status">{payout.status}</span>
                    </td>

                    <td>{payout.payment_reference || "—"}</td>

                    <td>{formatDate(payout.paid_at)}</td>

                    <td>
                      {payout.status !== "paid" ? (
                        <button
                          type="button"
                          className="admin-approve-button"
                          onClick={() => updatePayoutStatus(payout.id, "paid")}
                          disabled={processingPayout === payout.id}
                        >
                          {processingPayout === payout.id
                            ? "Updating..."
                            : "Mark Paid"}
                        </button>
                      ) : (
                        <span>Paid</span>
                      )}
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
