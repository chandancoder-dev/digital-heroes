import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function WinnerProof() {
  const { user } = useAuth();

  const [winner, setWinner] = useState(null);
  const [proof, setProof] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadWinnerData = async () => {
      if (!user) return;

      setLoading(true);
      setError("");
      setMessage("");

      const { data: winnerData, error: winnerError } = await supabase
        .from("winners")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (winnerError) {
        console.error("Winner loading error:", winnerError.message);
        setError("Unable to load your winner information.");
        setLoading(false);
        return;
      }

      if (!winnerData) {
        setWinner(null);
        setLoading(false);
        return;
      }

      setWinner(winnerData);

      const { data: proofData, error: proofError } = await supabase
        .from("winner_proofs")
        .select("*")
        .eq("winner_id", winnerData.id)
        .eq("user_id", user.id)
        .order("submitted_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (proofError) {
        console.error("Proof loading error:", proofError.message);
      } else {
        setProof(proofData || null);
      }

      setLoading(false);
    };

    loadWinnerData();
  }, [user]);

  const handleFileChange = (event) => {
    setError("");
    setMessage("");

    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null);
      setError("Please select a PNG, JPG, or WebP image.");
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      setSelectedFile(null);
      setError("File size must be 5 MB or smaller.");
      return;
    }

    setSelectedFile(file);
  };

  const uploadProof = async () => {
    if (!user || !winner) {
      setError("You are not eligible to upload winner proof.");
      return;
    }

    if (!selectedFile) {
      setError("Please select a screenshot first.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const fileExtension = selectedFile.name.split(".").pop().toLowerCase();

      const fileName = `proof-${Date.now()}.${fileExtension}`;

      const filePath = `${user.id}/${winner.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("winner-proofs")
        .upload(filePath, selectedFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: selectedFile.type,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data: proofData, error: proofInsertError } = await supabase
        .from("winner_proofs")
        .insert({
          winner_id: winner.id,
          user_id: user.id,
          file_url: filePath,
        })
        .select()
        .single();

      if (proofInsertError) {
        await supabase.storage.from("winner-proofs").remove([filePath]);

        throw new Error(proofInsertError.message);
      }

      setProof(proofData);
      setSelectedFile(null);
      setMessage(
        "Your proof has been uploaded successfully and is pending admin review.",
      );
    } catch (uploadError) {
      console.error("Winner proof upload error:", uploadError);
      setError(`Upload failed: ${uploadError.message}`);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <main className="winner-proof-page">
        <p>Loading winner information...</p>
      </main>
    );
  }

  if (!winner) {
    return (
      <main className="winner-proof-page">
        <section className="winner-proof-header">
          <span className="dashboard-eyebrow">WINNER VERIFICATION</span>

          <h1>No winner proof required.</h1>

          <p>
            Winner proof upload is available only for users who have won a
            monthly draw.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="winner-proof-page">
      <section className="winner-proof-header">
        <span className="dashboard-eyebrow">WINNER VERIFICATION</span>

        <h1>Verify your winning entry.</h1>

        <p>
          Upload a screenshot of your golf-platform scores for admin
          verification.
        </p>
      </section>

      <section className="winner-proof-card">
        <div className="winner-proof-summary">
          <div>
            <span>MATCH TYPE</span>
            <strong>
              {winner.match_type
                ?.replace("_", " ")
                .replace(/\b\w/g, (letter) => letter.toUpperCase())}
            </strong>
          </div>

          <div>
            <span>PRIZE</span>
            <strong>
              ₹{Number(winner.prize_amount || 0).toLocaleString()}
            </strong>
          </div>

          <div>
            <span>STATUS</span>
            <strong>{winner.verification_status}</strong>
          </div>
        </div>

        {proof ? (
          <div className="winner-proof-existing">
            <span>PROOF SUBMITTED</span>

            <h2>Your proof is under review.</h2>

            <p>
              Your screenshot has been submitted to the Digital Heroes admin
              team.
            </p>

            <div className="winner-proof-status">
              {winner.verification_status}
            </div>
          </div>
        ) : (
          <div className="winner-proof-upload">
            <label htmlFor="winner-proof-file">Upload score screenshot</label>

            <input
              id="winner-proof-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
            />

            {selectedFile && (
              <div className="winner-proof-file">
                <strong>{selectedFile.name}</strong>

                <span>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            )}

            <button
              type="button"
              className="draw-primary-button"
              onClick={uploadProof}
              disabled={uploading || !selectedFile}
            >
              {uploading ? "Uploading..." : "Upload Proof"}
            </button>
          </div>
        )}

        {message && <p className="winner-proof-message">{message}</p>}

        {error && <p className="winner-proof-error">{error}</p>}
      </section>
    </main>
  );
}

export default WinnerProof;
