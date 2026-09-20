import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function Charities() {
  const { user } = useAuth();

  const [charities, setCharities] = useState([]);
  const [selectedCharity, setSelectedCharity] = useState(null);
  const [contribution, setContribution] = useState(10);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadCharities = async () => {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("charities")
        .select("*")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setCharities(data || []);
      setLoading(false);
    };

    loadCharities();
  }, []);

  useEffect(() => {
    const loadSelection = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("user_charities")
        .select("charity_id, contribution_percentage")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Charity selection loading error:", error.message);
        return;
      }

      if (data) {
        setSelectedCharity(data.charity_id);
        setContribution(data.contribution_percentage);
      }
    };

    loadSelection();
  }, [user]);

  const filteredCharities = charities.filter((charity) => {
    const searchTerm = search.toLowerCase();

    return (
      charity.name.toLowerCase().includes(searchTerm) ||
      charity.description?.toLowerCase().includes(searchTerm)
    );
  });

  const handleSelectCharity = async (charity) => {
    setError("");
    setMessage("");

    if (!user) {
      setError("Please log in to select a charity.");
      return;
    }

    if (contribution < 10 || contribution > 100) {
      setError("Contribution percentage must be between 10% and 100%.");
      return;
    }

    setSaving(true);

    const { data: existingSelection, error: existingError } = await supabase
      .from("user_charities")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingError) {
      setError(existingError.message);
      setSaving(false);
      return;
    }

    let saveError = null;

    if (existingSelection) {
      const { error } = await supabase
        .from("user_charities")
        .update({
          charity_id: charity.id,
          contribution_percentage: contribution,
        })
        .eq("user_id", user.id);

      saveError = error;
    } else {
      const { error } = await supabase.from("user_charities").insert({
        user_id: user.id,
        charity_id: charity.id,
        contribution_percentage: contribution,
      });

      saveError = error;
    }

    if (saveError) {
      setError(saveError.message);
      setSaving(false);
      return;
    }

    setSelectedCharity(charity.id);
    setMessage(`${charity.name} selected successfully.`);
    setSaving(false);
  };

  return (
    <main className="charities-page">
      <section className="charities-header">
        <span>CHARITY IMPACT</span>

        <h1>Choose where your impact goes.</h1>

        <p>
          Explore charities supported through Digital Heroes and choose a cause
          that matters to you.
        </p>

        <div className="charity-search">
          <input
            type="text"
            placeholder="Search charities..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </section>

      <section className="charities-content">
        <div className="contribution-card">
          <div>
            <span>YOUR CONTRIBUTION</span>

            <h2>{contribution}%</h2>

            <p>
              Choose the percentage of your subscription contribution that goes
              to your selected charity.
            </p>
          </div>

          <input
            type="number"
            min="10"
            max="100"
            value={contribution}
            onChange={(event) => setContribution(Number(event.target.value))}
          />
        </div>

        {error && <p className="charity-error">{error}</p>}

        {message && <p className="charity-success">{message}</p>}

        {loading && <p>Loading charities...</p>}

        {!loading && !error && filteredCharities.length === 0 && (
          <p>No charities found.</p>
        )}

        {!loading && filteredCharities.length > 0 && (
          <div className="charities-grid">
            {filteredCharities.map((charity) => {
              const isSelected = selectedCharity === charity.id;

              return (
                <article className="charity-card" key={charity.id}>
                  {charity.image_url && (
                    <img
                      src={charity.image_url}
                      alt={charity.name}
                      className="charity-card-image"
                    />
                  )}

                  <div className="charity-card-content">
                    {charity.is_featured && (
                      <span className="charity-featured">FEATURED</span>
                    )}

                    <h2>{charity.name}</h2>

                    <p>{charity.description}</p>

                    <button
                      className={`charity-select-button ${
                        isSelected ? "selected" : ""
                      }`}
                      onClick={() => handleSelectCharity(charity)}
                      disabled={saving}
                    >
                      {saving && isSelected
                        ? "Saving..."
                        : isSelected
                          ? "Selected"
                          : "Select Charity"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Charities;
