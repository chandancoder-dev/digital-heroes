import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function Charities() {
  const [charities, setCharities] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        console.error("Charity loading error:", error.message);
        setError(error.message);
        setLoading(false);
        return;
      }

      setCharities(data || []);
      setLoading(false);
    };

    loadCharities();
  }, []);

  const filteredCharities = charities.filter((charity) => {
    const searchTerm = search.toLowerCase();

    return (
      charity.name.toLowerCase().includes(searchTerm) ||
      charity.description?.toLowerCase().includes(searchTerm)
    );
  });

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
        {loading && <p>Loading charities...</p>}

        {error && <p className="charity-error">{error}</p>}

        {!loading && !error && filteredCharities.length === 0 && (
          <p>No charities found.</p>
        )}

        {!loading && !error && filteredCharities.length > 0 && (
          <div className="charities-grid">
            {filteredCharities.map((charity) => (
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

                  <button className="charity-select-button">
                    Select Charity
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Charities;
