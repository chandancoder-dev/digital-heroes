import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

function CharityManagement() {
  const [charities, setCharities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingCharity, setEditingCharity] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    image_url: "",
    website_url: "",
    events_text: "",
    is_active: true,
    is_featured: false,
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadCharities = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("charities")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("name", { ascending: true });

    if (error) {
      console.error("Charity loading error:", error.message);
      setError(`Unable to load charities: ${error.message}`);
      setLoading(false);
      return;
    }

    setCharities(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadCharities();
  }, []);

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
      image_url: "",
      website_url: "",
      events_text: "",
      is_active: true,
      is_featured: false,
    });

    setEditingCharity(null);
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const editCharity = (charity) => {
    setEditingCharity(charity.id);

    setForm({
      name: charity.name || "",
      description: charity.description || "",
      image_url: charity.image_url || "",
      website_url: charity.website_url || "",
      events_text: charity.events_text || "",
      is_active: charity.is_active ?? true,
      is_featured: charity.is_featured ?? false,
    });
  };

  const saveCharity = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Charity name is required.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    const charityData = {
      name: form.name.trim(),
      description: form.description.trim(),
      image_url: form.image_url.trim() || null,
      website_url: form.website_url.trim() || null,
      events_text: form.events_text.trim() || null,
      is_active: form.is_active,
      is_featured: form.is_featured,
    };

    let result;

    if (editingCharity) {
      result = await supabase
        .from("charities")
        .update(charityData)
        .eq("id", editingCharity);
    } else {
      result = await supabase.from("charities").insert(charityData);
    }

    if (result.error) {
      setError(`Unable to save charity: ${result.error.message}`);
      setSaving(false);
      return;
    }

    setMessage(
      editingCharity
        ? "Charity updated successfully."
        : "Charity added successfully.",
    );

    resetForm();
    await loadCharities();

    setSaving(false);
  };

  const toggleActive = async (charity) => {
    const { error } = await supabase
      .from("charities")
      .update({ is_active: !charity.is_active })
      .eq("id", charity.id);

    if (error) {
      setError(`Unable to update charity: ${error.message}`);
      return;
    }

    setMessage(
      `${charity.name} is now ${!charity.is_active ? "active" : "inactive"}.`,
    );

    await loadCharities();
  };

  const toggleFeatured = async (charity) => {
    const { error } = await supabase
      .from("charities")
      .update({ is_featured: !charity.is_featured })
      .eq("id", charity.id);

    if (error) {
      setError(`Unable to update featured status: ${error.message}`);
      return;
    }

    setMessage(
      `${charity.name} ${
        !charity.is_featured ? "marked as featured." : "removed from featured."
      }`,
    );

    await loadCharities();
  };

  const deleteCharity = async (charity) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${charity.name}"?`,
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("charities")
      .delete()
      .eq("id", charity.id);

    if (error) {
      setError(`Unable to delete charity: ${error.message}`);
      return;
    }

    setMessage("Charity deleted successfully.");

    if (editingCharity === charity.id) {
      resetForm();
    }

    await loadCharities();
  };

  return (
    <section className="admin-section">
      <div className="admin-section-header">
        <div>
          <span className="dashboard-eyebrow">CHARITY MANAGEMENT</span>
          <h2>Charities</h2>
        </div>

        <button
          type="button"
          className="admin-action-button"
          onClick={resetForm}
        >
          Add Charity
        </button>
      </div>

      {message && <p className="admin-message">{message}</p>}
      {error && <p className="winner-proof-error">{error}</p>}

      {loading ? (
        <p>Loading charities...</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Charity</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Website</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {charities.map((charity) => (
                <tr key={charity.id}>
                  <td>
                    <strong>{charity.name}</strong>
                    <p>{charity.description}</p>
                  </td>

                  <td>
                    <span className="admin-status">
                      {charity.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <span className="admin-status">
                      {charity.is_featured ? "Featured" : "Standard"}
                    </span>
                  </td>

                  <td>
                    {charity.website_url ? (
                      <a
                        href={charity.website_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Visit
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td>
                    <div className="admin-winner-actions">
                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={() => editCharity(charity)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={() => toggleActive(charity)}
                      >
                        {charity.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={() => toggleFeatured(charity)}
                      >
                        {charity.is_featured ? "Unfeature" : "Feature"}
                      </button>

                      <button
                        type="button"
                        className="admin-reject-button"
                        onClick={() => deleteCharity(charity)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="admin-charity-form">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">
              {editingCharity ? "EDIT CHARITY" : "ADD CHARITY"}
            </span>

            <h2>{editingCharity ? "Update Charity" : "Create Charity"}</h2>
          </div>
        </div>

        <form onSubmit={saveCharity}>
          <div className="admin-form-grid">
            <label>
              Charity Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter charity name"
                className="admin-input"
              />
            </label>

            <label>
              Website URL
              <input
                type="url"
                name="website_url"
                value={form.website_url}
                onChange={handleChange}
                placeholder="https://example.org"
                className="admin-input"
              />
            </label>

            <label>
              Image URL
              <input
                type="url"
                name="image_url"
                value={form.image_url}
                onChange={handleChange}
                placeholder="https://example.org/image.jpg"
                className="admin-input"
              />
            </label>

            <label>
              Events / Impact
              <input
                type="text"
                name="events_text"
                value={form.events_text}
                onChange={handleChange}
                placeholder="Events or impact information"
                className="admin-input"
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the charity"
                className="admin-input"
                rows="4"
              />
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleChange}
              />
              Active charity
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                name="is_featured"
                checked={form.is_featured}
                onChange={handleChange}
              />
              Featured charity
            </label>
          </div>

          <div className="admin-winner-actions">
            <button
              type="submit"
              className="admin-approve-button"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingCharity
                  ? "Update Charity"
                  : "Create Charity"}
            </button>

            {editingCharity && (
              <button
                type="button"
                className="admin-reject-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}

export default CharityManagement;
