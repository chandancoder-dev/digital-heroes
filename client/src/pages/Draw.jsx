import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Draw() {
  const { user } = useAuth();

  const [draw, setDraw] = useState(null);
  const [scores, setScores] = useState([]);
  const [selectedNumbers, setSelectedNumbers] = useState([]);
  const [existingEntry, setExistingEntry] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadDrawData = async () => {
      if (!user) return;

      setLoading(true);
      setMessage("");

      // Load the latest published monthly draw.
      // Simulated/test draws are not shown to normal users.
      const { data: drawData, error: drawError } = await supabase
        .from("draws")
        .select("*")
        .eq("status", "published")
        .order("draw_month", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (drawError) {
        console.error("Draw loading error:", drawError.message);
        setDraw(null);
        setMessage("Unable to load the monthly draw.");
        setLoading(false);
        return;
      }

      if (!drawData) {
        console.error("No published monthly draw is currently available.");
        setDraw(null);
        setMessage("No monthly draw is currently available.");
        setLoading(false);
        return;
      }

      setDraw(drawData);

      // Load user's existing draw entry for the current published draw.
      const { data: entry, error: entryError } = await supabase
        .from("draw_entries")
        .select("*")
        .eq("draw_id", drawData.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (entryError) {
        console.error("Draw entry loading error:", entryError.message);
      } else if (entry) {
        setExistingEntry(entry);
        setSelectedNumbers(entry.selected_numbers || []);
      } else {
        setExistingEntry(null);
        setSelectedNumbers([]);
      }

      // Load user's latest 5 Stableford scores.
      const { data: scoreData, error: scoreError } = await supabase
        .from("scores")
        .select("id, score, score_date")
        .eq("user_id", user.id)
        .order("score_date", { ascending: false })
        .limit(5);

      if (scoreError) {
        console.error("Score loading error:", scoreError.message);
        setScores([]);
      } else {
        setScores(scoreData || []);
      }

      setLoading(false);
    };

    loadDrawData();
  }, [user]);

  const toggleNumber = (number) => {
    setMessage("");

    if (selectedNumbers.includes(number)) {
      setSelectedNumbers(selectedNumbers.filter((item) => item !== number));
      return;
    }

    if (selectedNumbers.length >= 5) {
      setMessage("You can select only 5 numbers.");
      return;
    }

    setSelectedNumbers([...selectedNumbers, number].sort((a, b) => a - b));
  };

  const generateNumbers = () => {
    const numbers = [];

    while (numbers.length < 5) {
      const number = Math.floor(Math.random() * 45) + 1;

      if (!numbers.includes(number)) {
        numbers.push(number);
      }
    }

    setSelectedNumbers(numbers.sort((a, b) => a - b));
    setMessage("");
  };

  const submitEntry = async () => {
    if (!user || !draw) {
      setMessage("Unable to submit draw entry.");
      return;
    }

    if (selectedNumbers.length !== 5) {
      setMessage("Select exactly 5 numbers before submitting.");
      return;
    }

    if (scores.length === 0) {
      setMessage("Add at least one Stableford score before entering the draw.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    const scoreValues = scores.map((item) => item.score);

    const scoreFrequency = scoreValues.reduce((frequency, score) => {
      frequency[score] = (frequency[score] || 0) + 1;

      return frequency;
    }, {});

    const entryPayload = {
      draw_id: draw.id,
      user_id: user.id,
      selected_numbers: selectedNumbers,
      score_snapshot: scoreValues,
      score_frequency: scoreFrequency,
    };

    const { data, error } = await supabase
      .from("draw_entries")
      .upsert(entryPayload, {
        onConflict: "draw_id,user_id",
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error("Draw entry error:", error.message);

      setMessage(`Unable to save your draw entry: ${error.message}`);
    } else if (!data) {
      console.error("Draw entry was not returned after saving.");

      setMessage(
        "The entry may have been saved, but Supabase did not return the saved record.",
      );
    } else {
      setExistingEntry(data);

      setSelectedNumbers(data.selected_numbers || selectedNumbers);

      setMessage("Your draw entry has been saved successfully.");
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <main className="draw-page">
        <p>Loading draw...</p>
      </main>
    );
  }

  if (!draw) {
    return (
      <main className="draw-page">
        <section className="draw-header">
          <span className="dashboard-eyebrow">MONTHLY DRAW</span>

          <h1>Monthly draw unavailable.</h1>

          <p>{message || "There is currently no active draw available."}</p>
        </section>
      </main>
    );
  }

  const drawMonth = new Date(draw.draw_month).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <main className="draw-page">
      <section className="draw-header">
        <span className="dashboard-eyebrow">MONTHLY DRAW</span>

        <h1>Choose your numbers.</h1>

        <p>
          Select 5 numbers from 1 to 45 for this month's Digital Heroes draw.
        </p>
      </section>

      <section className="draw-layout">
        <div className="draw-card">
          <div className="draw-card-header">
            <div>
              <span>{drawMonth.toUpperCase()}</span>

              <h2>Your numbers</h2>
            </div>

            <span className="draw-selection-count">
              {selectedNumbers.length} / 5
            </span>
          </div>

          <div className="draw-number-grid">
            {Array.from({ length: 45 }, (_, index) => {
              const number = index + 1;
              const selected = selectedNumbers.includes(number);

              return (
                <button
                  key={number}
                  type="button"
                  className={`draw-number ${selected ? "selected" : ""}`}
                  onClick={() => toggleNumber(number)}
                >
                  {number}
                </button>
              );
            })}
          </div>

          <div className="draw-actions">
            <button
              type="button"
              className="draw-secondary-button"
              onClick={generateNumbers}
            >
              Generate 5 Numbers
            </button>

            <button
              type="button"
              className="draw-primary-button"
              onClick={submitEntry}
              disabled={submitting || selectedNumbers.length !== 5}
            >
              {submitting ? "Saving..." : "Enter Draw"}
            </button>
          </div>

          {message && <p className="draw-message">{message}</p>}
        </div>

        <aside className="draw-side-card">
          <span>YOUR SCORE SNAPSHOT</span>

          <h2>{scores.length} / 5 scores</h2>

          {scores.length > 0 ? (
            <div className="draw-score-list">
              {scores.map((score) => (
                <div key={score.id}>
                  <strong>{score.score}</strong>

                  <span>
                    {new Date(score.score_date).toLocaleDateString("en-GB")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>Add your Stableford scores before entering the draw.</p>
          )}

          {existingEntry && (
            <div className="draw-existing-entry">
              <span>ENTRY SAVED</span>

              <strong>{existingEntry.selected_numbers.join(" · ")}</strong>
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}

export default Draw;
