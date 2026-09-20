import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Scores() {
  const { user } = useAuth();

  const [scores, setScores] = useState([]);
  const [score, setScore] = useState("");
  const [scoreDate, setScoreDate] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadScores = async () => {
    if (!user) return;

    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("scores")
      .select("*")
      .eq("user_id", user.id)
      .order("score_date", { ascending: false });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setScores(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadScores();
  }, [user]);

  const resetForm = () => {
    setScore("");
    setScoreDate("");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const numericScore = Number(score);

    if (!numericScore || numericScore < 1 || numericScore > 45) {
      setError("Stableford score must be between 1 and 45.");
      return;
    }

    if (!scoreDate) {
      setError("Please select a score date.");
      return;
    }

    setSaving(true);

    // EDIT EXISTING SCORE
    if (editingId) {
      const { error: updateError } = await supabase
        .from("scores")
        .update({
          score: numericScore,
          score_date: scoreDate,
        })
        .eq("id", editingId)
        .eq("user_id", user.id);

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }

      setMessage("Score updated successfully.");
      resetForm();
      await loadScores();

      setSaving(false);
      return;
    }

    // CHECK FOR DUPLICATE DATE
    const { data: existingScore, error: existingError } = await supabase
      .from("scores")
      .select("id")
      .eq("user_id", user.id)
      .eq("score_date", scoreDate)
      .maybeSingle();

    if (existingError) {
      setError(existingError.message);
      setSaving(false);
      return;
    }

    if (existingScore) {
      setError(
        "A score already exists for this date. Edit the existing score instead.",
      );
      setSaving(false);
      return;
    }

    // ADD NEW SCORE
    const { error: insertError } = await supabase.from("scores").insert({
      user_id: user.id,
      score: numericScore,
      score_date: scoreDate,
    });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    // KEEP ONLY LATEST 5 SCORES
    const { data: latestScores, error: fetchError } = await supabase
      .from("scores")
      .select("id, score_date")
      .eq("user_id", user.id)
      .order("score_date", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setSaving(false);
      return;
    }

    if (latestScores.length > 5) {
      const scoresToRemove = latestScores.slice(5);
      const idsToRemove = scoresToRemove.map((item) => item.id);

      const { error: deleteOldError } = await supabase
        .from("scores")
        .delete()
        .in("id", idsToRemove)
        .eq("user_id", user.id);

      if (deleteOldError) {
        setError(deleteOldError.message);
        setSaving(false);
        return;
      }
    }

    resetForm();
    setMessage("Score added successfully.");

    await loadScores();

    setSaving(false);
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setScore(String(item.score));
    setScoreDate(item.score_date);

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    setError("");
    setMessage("");

    const { error } = await supabase
      .from("scores")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setError(error.message);
      return;
    }

    if (editingId === id) {
      resetForm();
    }

    setMessage("Score deleted successfully.");

    await loadScores();
  };

  return (
    <main className="scores-page">
      <section className="scores-header">
        <span>SCORE TRACKER</span>

        <h1>Your latest golf scores</h1>

        <p>
          Add your Stableford scores. You can keep up to five of your latest
          scores.
        </p>
      </section>

      <section className="score-form-card">
        <h2>{editingId ? "Edit score" : "Add a score"}</h2>

        <form onSubmit={handleSubmit}>
          <label>
            Stableford score
            <input
              type="number"
              min="1"
              max="45"
              value={score}
              onChange={(event) => setScore(event.target.value)}
              placeholder="1 - 45"
              required
            />
          </label>

          <label>
            Score date
            <input
              type="date"
              value={scoreDate}
              onChange={(event) => setScoreDate(event.target.value)}
              required
            />
          </label>

          <div className="score-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? editingId
                  ? "Updating..."
                  : "Adding..."
                : editingId
                  ? "Update Score"
                  : "Add Score"}
            </button>

            {editingId && (
              <button
                type="button"
                className="score-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {error && <p className="score-error">{error}</p>}

        {message && <p className="score-success">{message}</p>}
      </section>

      <section className="scores-list-section">
        <div className="scores-list-heading">
          <div>
            <span>YOUR SCORES</span>
            <h2>Latest 5 scores</h2>
          </div>

          <strong>{scores.length} / 5</strong>
        </div>

        {loading ? (
          <p>Loading scores...</p>
        ) : scores.length === 0 ? (
          <p>No scores added yet.</p>
        ) : (
          <div className="scores-list">
            {scores.map((item) => (
              <div className="score-row" key={item.id}>
                <div>
                  <strong>{item.score}</strong>
                  <span>Stableford</span>
                </div>

                <div>
                  <span>{item.score_date}</span>

                  <button
                    className="score-edit-button"
                    onClick={() => handleEdit(item)}
                  >
                    Edit
                  </button>

                  <button onClick={() => handleDelete(item.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Scores;
