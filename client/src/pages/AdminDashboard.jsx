import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import CharityManagement from "../components/admin/CharityManagement";
import ReportsAnalytics from "../components/admin/ReportsAnalytics";

function AdminDashboard() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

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

  const [adminUsers, setAdminUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [processingUser, setProcessingUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [runningSimulation, setRunningSimulation] = useState(false);
  const [publishingDraw, setPublishingDraw] = useState(null);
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
    await loadAdminUsers();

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
      .order("submitted_at", {
        ascending: false,
      });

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

  const loadAdminUsers = async () => {
    setLoadingUsers(true);

    const [profilesResult, subscriptionsResult, scoresResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, role, created_at")
          .order("created_at", {
            ascending: false,
          }),

        supabase
          .from("subscriptions")
          .select(
            "id, user_id, plan_type, status, amount, currency, started_at, current_period_end",
          )
          .order("created_at", {
            ascending: false,
          }),

        supabase
          .from("scores")
          .select("id, user_id, score, score_date")
          .order("score_date", {
            ascending: false,
          }),
      ]);

    if (profilesResult.error) {
      console.error(
        "Admin profiles loading error:",
        profilesResult.error.message,
      );

      setError(`Unable to load users: ${profilesResult.error.message}`);

      setLoadingUsers(false);
      return;
    }

    if (subscriptionsResult.error) {
      console.error(
        "Admin subscriptions loading error:",
        subscriptionsResult.error.message,
      );
    }

    if (scoresResult.error) {
      console.error("Admin scores loading error:", scoresResult.error.message);
    }

    const subscriptions = subscriptionsResult.data || [];

    const scores = scoresResult.data || [];

    const subscriptionMap = {};

    subscriptions.forEach((subscription) => {
      if (!subscriptionMap[subscription.user_id]) {
        subscriptionMap[subscription.user_id] = subscription;
      }
    });

    const scoreMap = {};

    scores.forEach((score) => {
      if (!scoreMap[score.user_id]) {
        scoreMap[score.user_id] = [];
      }

      if (scoreMap[score.user_id].length < 5) {
        scoreMap[score.user_id].push(score);
      }
    });

    const combinedUsers = (profilesResult.data || []).map((user) => ({
      ...user,
      subscription: subscriptionMap[user.id] || null,
      scores: scoreMap[user.id] || [],
    }));

    setAdminUsers(combinedUsers);
    setLoadingUsers(false);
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

  const updateDrawMode = async (drawId, mode) => {
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("draws")
      .update({
        draw_mode: mode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", drawId);

    if (error) {
      console.error("Draw mode update error:", error.message);

      setError(`Unable to update draw mode: ${error.message}`);

      return;
    }

    setDraws((currentDraws) =>
      currentDraws.map((draw) =>
        draw.id === drawId
          ? {
              ...draw,
              draw_mode: mode,
            }
          : draw,
      ),
    );

    setMessage(
      `Draw mode updated to ${mode === "weighted" ? "Weighted" : "Random"}.`,
    );
  };

  const publishDraw = async (drawId) => {
    setPublishingDraw(drawId);
    setMessage("");
    setError("");

    const { data, error } = await supabase.rpc("publish_draw", {
      p_draw_id: drawId,
    });

    if (error) {
      console.error("Draw publishing error:", error.message);

      setError(`Unable to publish draw: ${error.message}`);

      setPublishingDraw(null);
      return;
    }

    setMessage(
      `Draw published successfully. Winning numbers: ${
        data?.winning_numbers?.join(" · ") || "available in draw results"
      }`,
    );

    await loadAdminData();

    setPublishingDraw(null);
  };

  const updateUser = async (userId) => {
    const selectedUser = adminUsers.find((user) => user.id === userId);

    if (!selectedUser) return;

    setProcessingUser(userId);
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: selectedUser.full_name,
        role: selectedUser.role,
      })
      .eq("id", userId);

    if (error) {
      console.error("User profile update error:", error.message);

      setError(`Unable to update user: ${error.message}`);

      setProcessingUser(null);
      return;
    }

    setMessage("User profile updated successfully.");

    setEditingUser(null);

    await loadAdminUsers();

    setProcessingUser(null);
  };

  const updateUserField = (userId, field, value) => {
    setAdminUsers((currentUsers) =>
      currentUsers.map((user) =>
        user.id === userId
          ? {
              ...user,
              [field]: value,
            }
          : user,
      ),
    );
  };

  const updateSubscription = async (userId, updates) => {
    const selectedUser = adminUsers.find((user) => user.id === userId);

    if (!selectedUser?.subscription) {
      setError("This user does not have a subscription record.");
      return;
    }

    setProcessingUser(userId);
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("subscriptions")
      .update(updates)
      .eq("id", selectedUser.subscription.id);

    if (error) {
      console.error("Subscription update error:", error.message);

      setError(`Unable to update subscription: ${error.message}`);

      setProcessingUser(null);
      return;
    }

    setMessage("Subscription updated successfully.");

    await loadAdminUsers();

    setProcessingUser(null);
  };

  const addAdminScore = async (userId) => {
    const scoreValue = window.prompt("Enter Stableford score (1-45):");

    if (scoreValue === null) return;

    const score = Number(scoreValue);

    if (!Number.isInteger(score) || score < 1 || score > 45) {
      setError("Stableford score must be an integer between 1 and 45.");
      return;
    }

    const scoreDate = window.prompt(
      "Enter score date (YYYY-MM-DD):",
      new Date().toISOString().split("T")[0],
    );

    if (!scoreDate) return;

    setProcessingUser(userId);
    setMessage("");
    setError("");

    const { error } = await supabase.from("scores").insert({
      user_id: userId,
      score,
      score_date: scoreDate,
    });

    if (error) {
      console.error("Admin score creation error:", error.message);

      setError(`Unable to add score: ${error.message}`);

      setProcessingUser(null);
      return;
    }

    setMessage("Score added successfully.");

    await loadAdminUsers();

    setProcessingUser(null);
  };

  const editAdminScore = async (userId, scoreRecord) => {
    const scoreValue = window.prompt(
      "Enter Stableford score (1-45):",
      String(scoreRecord.score),
    );

    if (scoreValue === null) return;

    const score = Number(scoreValue);

    if (!Number.isInteger(score) || score < 1 || score > 45) {
      setError("Stableford score must be an integer between 1 and 45.");
      return;
    }

    const scoreDate = window.prompt(
      "Enter score date (YYYY-MM-DD):",
      scoreRecord.score_date,
    );

    if (!scoreDate) return;

    setProcessingUser(userId);
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("scores")
      .update({
        score,
        score_date: scoreDate,
      })
      .eq("id", scoreRecord.id);

    if (error) {
      console.error("Admin score update error:", error.message);

      setError(`Unable to update score: ${error.message}`);

      setProcessingUser(null);
      return;
    }

    setMessage("Score updated successfully.");

    await loadAdminUsers();

    setProcessingUser(null);
  };

  const deleteAdminScore = async (userId, scoreId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this score?",
    );

    if (!confirmed) return;

    setProcessingUser(userId);
    setMessage("");
    setError("");

    const { error } = await supabase.from("scores").delete().eq("id", scoreId);

    if (error) {
      console.error("Admin score deletion error:", error.message);

      setError(`Unable to delete score: ${error.message}`);

      setProcessingUser(null);
      return;
    }

    setMessage("Score deleted successfully.");

    await loadAdminUsers();

    setProcessingUser(null);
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

  const formatSubscriptionDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB");
  };

  const handleLogout = async () => {
    const { error } = await logout();

    if (error) {
      setError(`Unable to logout: ${error.message}`);
      return;
    }

    navigate("/login", { replace: true });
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
      {/* HEADER */}

      <section className="admin-header">
        <div>
          <span className="dashboard-eyebrow">ADMIN CONTROL CENTER</span>

          <h1>Welcome, {profile?.full_name || "Admin"}.</h1>

          <p>
            Manage subscribers, monthly draws, charities, winners and payouts.
          </p>
        </div>

        <button
          type="button"
          className="admin-logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </section>

      {/* STATS */}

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

      {/* USER MANAGEMENT */}

      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">USER MANAGEMENT</span>

            <h2>Users</h2>
          </div>
        </div>

        {loadingUsers ? (
          <p>Loading users...</p>
        ) : adminUsers.length === 0 ? (
          <p>No users available.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Subscription</th>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Renewal</th>
                  <th>Latest 5 Scores</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {adminUsers.map((adminUser) => {
                  const subscription = adminUser.subscription;

                  const isEditing = editingUser === adminUser.id;

                  const isProcessing = processingUser === adminUser.id;

                  return (
                    <tr key={adminUser.id}>
                      <td>
                        {isEditing ? (
                          <input
                            type="text"
                            value={adminUser.full_name || ""}
                            onChange={(event) =>
                              updateUserField(
                                adminUser.id,
                                "full_name",
                                event.target.value,
                              )
                            }
                            className="admin-input"
                          />
                        ) : (
                          <strong>
                            {adminUser.full_name || "Unnamed User"}
                          </strong>
                        )}
                      </td>

                      <td>{adminUser.email || "—"}</td>

                      <td>
                        {isEditing ? (
                          <select
                            value={adminUser.role || "subscriber"}
                            onChange={(event) =>
                              updateUserField(
                                adminUser.id,
                                "role",
                                event.target.value,
                              )
                            }
                            className="admin-draw-mode-select"
                          >
                            <option value="subscriber">Subscriber</option>

                            <option value="admin">Admin</option>
                          </select>
                        ) : (
                          <span className="admin-status">{adminUser.role}</span>
                        )}
                      </td>

                      <td>
                        {subscription ? (
                          <select
                            value={subscription.status}
                            onChange={(event) =>
                              updateSubscription(adminUser.id, {
                                status: event.target.value,
                              })
                            }
                            className="admin-draw-mode-select"
                            disabled={isProcessing}
                          >
                            <option value="active">Active</option>

                            <option value="cancelled">Cancelled</option>

                            <option value="past_due">Past Due</option>

                            <option value="lapsed">Lapsed</option>

                            <option value="inactive">Inactive</option>
                          </select>
                        ) : (
                          "No subscription"
                        )}
                      </td>

                      <td>
                        {subscription ? (
                          <select
                            value={subscription.plan_type || "monthly"}
                            onChange={(event) =>
                              updateSubscription(adminUser.id, {
                                plan_type: event.target.value,
                              })
                            }
                            className="admin-draw-mode-select"
                            disabled={isProcessing}
                          >
                            <option value="monthly">Monthly</option>

                            <option value="yearly">Yearly</option>
                          </select>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td>
                        {subscription
                          ? `₹${Number(
                              subscription.amount || 0,
                            ).toLocaleString()}`
                          : "—"}
                      </td>

                      <td>
                        {subscription
                          ? formatSubscriptionDate(
                              subscription.current_period_end,
                            )
                          : "—"}
                      </td>

                      <td>
                        {adminUser.scores.length > 0 ? (
                          <div className="admin-score-list">
                            {adminUser.scores.map((score) => (
                              <div key={score.id} className="admin-score-item">
                                <strong>{score.score}</strong>

                                <span>{formatDate(score.score_date)}</span>

                                <button
                                  type="button"
                                  className="admin-small-button"
                                  onClick={() =>
                                    editAdminScore(adminUser.id, score)
                                  }
                                  disabled={isProcessing}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  className="admin-small-danger-button"
                                  onClick={() =>
                                    deleteAdminScore(adminUser.id, score.id)
                                  }
                                  disabled={isProcessing}
                                >
                                  Delete
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span>No scores</span>
                        )}

                        <button
                          type="button"
                          className="admin-small-button"
                          onClick={() => addAdminScore(adminUser.id)}
                          disabled={isProcessing}
                        >
                          Add Score
                        </button>
                      </td>

                      <td>
                        {isEditing ? (
                          <div className="admin-winner-actions">
                            <button
                              type="button"
                              className="admin-approve-button"
                              onClick={() => updateUser(adminUser.id)}
                              disabled={isProcessing}
                            >
                              {isProcessing ? "Saving..." : "Save"}
                            </button>

                            <button
                              type="button"
                              className="admin-reject-button"
                              onClick={() => {
                                setEditingUser(null);

                                loadAdminUsers();
                              }}
                              disabled={isProcessing}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={() => setEditingUser(adminUser.id)}
                          >
                            Edit Profile
                          </button>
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

      {/* DRAW MANAGEMENT */}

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
                {draws.map((draw) => {
                  const isPublished =
                    draw.status === "published" || draw.status === "completed";

                  return (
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

                      <td>
                        <select
                          value={draw.draw_mode || "random"}
                          onChange={(event) =>
                            updateDrawMode(draw.id, event.target.value)
                          }
                          className="admin-draw-mode-select"
                          disabled={isPublished}
                        >
                          <option value="random">Random</option>

                          <option value="weighted">Weighted</option>
                        </select>
                      </td>

                      <td>{draw.active_subscriber_count || 0}</td>

                      <td>₹{Number(draw.prize_pool || 0).toLocaleString()}</td>

                      <td>
                        <div className="admin-winner-actions">
                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={() => runSimulation(draw.id)}
                            disabled={
                              runningSimulation ||
                              publishingDraw === draw.id ||
                              isPublished
                            }
                          >
                            {runningSimulation
                              ? "Running..."
                              : isPublished
                                ? "Published"
                                : "Run Simulation"}
                          </button>

                          {draw.status === "simulated" && (
                            <button
                              type="button"
                              className="admin-approve-button"
                              onClick={() => publishDraw(draw.id)}
                              disabled={
                                runningSimulation || publishingDraw === draw.id
                              }
                            >
                              {publishingDraw === draw.id
                                ? "Publishing..."
                                : "Publish Draw"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {message && <p className="admin-message">{message}</p>}

        {error && <p className="winner-proof-error">{error}</p>}
      </section>

      {/* SIMULATION RESULT */}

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

            <div className="simulation-card">
              <span>JACKPOT ROLLOVER</span>

              <strong>
                ₹
                {Number(
                  simulationResult.jackpot_rollover || 0,
                ).toLocaleString()}
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* WINNER MANAGEMENT */}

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

      {/* CHARITY MANAGEMENT */}

      <CharityManagement />

      {/* REPORTS & ANALYTICS */}

      <ReportsAnalytics />

      {/* PAYOUT MANAGEMENT */}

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
