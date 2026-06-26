import { useState } from "react";
import axios from "axios";

function App() {
  const [image, setImage] = useState(null);
  const [apercu, setApercu] = useState(null);
  const [typeBuffet, setTypeBuffet] = useState("petit-dejeuner");
  const [etoiles, setEtoiles] = useState("4");
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

  const handleImage = (e) => {
    const fichier = e.target.files[0];
    setImage(fichier);
    setApercu(URL.createObjectURL(fichier));
    setResultat(null);
  };

  const analyser = async () => {
    if (!image) return;
    setChargement(true);
    setErreur(null);
    const formData = new FormData();
    formData.append("image", image);
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    try {
      const response = await axios.post("http://127.0.0.1:8000/analyser", formData);
      setResultat(response.data);
    } catch (err) {
      setErreur("Erreur lors de l'analyse. Vérifiez que le backend est bien lancé.");
    } finally {
      setChargement(false);
    }
  };

  const couleurStatut = (statut) => {
    if (statut === "conforme") return { bg: "#dcfce7", color: "#16a34a", label: "✅ Conforme" };
    if (statut === "insuffisant") return { bg: "#fee2e2", color: "#dc2626", label: "❌ Insuffisant" };
    if (statut === "exces") return { bg: "#ffedd5", color: "#ea580c", label: "⚠️ Excès" };
    return { bg: "#f1f5f9", color: "#64748b", label: statut };
  };

  const stats = resultat ? {
    total: resultat.stations.length,
    conformes: resultat.stations.filter(s => s.statut === "conforme").length,
    insuffisants: resultat.stations.filter(s => s.statut === "insuffisant").length,
    exces: resultat.stations.filter(s => s.statut === "exces").length,
  } : null;

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f8", fontFamily: "'Segoe UI', sans-serif" }}>
      
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1e3a5f, #2d6a9f)", padding: "2rem", textAlign: "center", color: "white" }}>
        <h1 style={{ margin: 0, fontSize: "2rem", letterSpacing: "1px" }}>🍽️ Buffet Vision IA</h1>
        <p style={{ margin: "0.5rem 0 0", opacity: 0.85, fontSize: "1rem" }}>
          Contrôle qualité de buffet hôtelier par intelligence artificielle
        </p>
      </div>

      <div style={{ maxWidth: "900px", margin: "2rem auto", padding: "0 1rem" }}>

        {/* Carte formulaire */}
        <div style={{ background: "white", borderRadius: "16px", padding: "2rem", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", marginBottom: "2rem" }}>
          <h2 style={{ margin: "0 0 1.5rem", color: "#1e3a5f", fontSize: "1.2rem" }}>📋 Paramètres de contrôle</h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
            {/* Type buffet */}
            <div>
              <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem" }}>
                Type de buffet
              </label>
              <select
                value={typeBuffet}
                onChange={(e) => setTypeBuffet(e.target.value)}
                style={{ width: "100%", padding: "0.7rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "1rem", background: "#f9fafb" }}
              >
                <option value="petit-dejeuner">🌅 Petit-déjeuner</option>
                <option value="dejeuner">☀️ Déjeuner</option>
                <option value="diner">🌙 Dîner</option>
              </select>
            </div>

            {/* Classement */}
            <div>
              <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem" }}>
                Classement hôtel
              </label>
              <select
                value={etoiles}
                onChange={(e) => setEtoiles(e.target.value)}
                style={{ width: "100%", padding: "0.7rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "1rem", background: "#f9fafb" }}
              >
                <option value="4">⭐⭐⭐⭐ 4 étoiles</option>
                <option value="5">⭐⭐⭐⭐⭐ 5 étoiles</option>
              </select>
            </div>
          </div>

          {/* Upload zone */}
          <div
            onClick={() => document.getElementById("fileInput").click()}
            style={{
              border: "2px dashed #93c5fd",
              borderRadius: "12px",
              padding: "2rem",
              textAlign: "center",
              cursor: "pointer",
              background: apercu ? "#f0f9ff" : "#f8faff",
              marginBottom: "1.5rem",
              transition: "all 0.2s"
            }}
          >
            {apercu ? (
              <img src={apercu} alt="aperçu" style={{ maxHeight: "250px", borderRadius: "8px", maxWidth: "100%" }} />
            ) : (
              <>
                <div style={{ fontSize: "3rem" }}>📷</div>
                <p style={{ color: "#6b7280", margin: "0.5rem 0 0" }}>Cliquez pour choisir une photo du buffet</p>
              </>
            )}
          </div>
          <input id="fileInput" type="file" accept="image/*" onChange={handleImage} style={{ display: "none" }} />

          {/* Bouton analyser */}
          <button
            onClick={analyser}
            disabled={!image || chargement}
            style={{
              width: "100%",
              padding: "1rem",
              background: (!image || chargement) ? "#94a3b8" : "linear-gradient(135deg, #1e3a5f, #2d6a9f)",
              color: "white",
              border: "none",
              borderRadius: "10px",
              fontSize: "1.1rem",
              fontWeight: "600",
              cursor: (!image || chargement) ? "not-allowed" : "pointer",
              letterSpacing: "0.5px"
            }}
          >
            {chargement ? "⏳ Analyse en cours..." : "🔍 Analyser le buffet"}
          </button>
        </div>

        {/* Erreur */}
        {erreur && (
          <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", padding: "1rem", borderRadius: "10px", color: "#dc2626", marginBottom: "1.5rem" }}>
            ⚠️ {erreur}
          </div>
        )}

        {/* Résultats */}
        {resultat && (
          <div>
            {/* Conformité globale */}
            <div style={{
              background: resultat.conformite_globale === "conforme" ? "linear-gradient(135deg, #16a34a, #22c55e)" : "linear-gradient(135deg, #dc2626, #ef4444)",
              padding: "1.5rem 2rem",
              borderRadius: "16px",
              color: "white",
              marginBottom: "1.5rem",
              textAlign: "center"
            }}>
              <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.6rem" }}>
                {resultat.conformite_globale === "conforme" ? "✅ Buffet Conforme" : "❌ Buffet Non Conforme"}
              </h2>
              <p style={{ margin: 0, opacity: 0.9 }}>{resultat.observations}</p>
            </div>

            {/* Stats rapides */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
              {[
                { label: "Conformes", value: stats.conformes, color: "#16a34a", bg: "#dcfce7" },
                { label: "Insuffisants", value: stats.insuffisants, color: "#dc2626", bg: "#fee2e2" },
                { label: "En excès", value: stats.exces, color: "#ea580c", bg: "#ffedd5" },
              ].map((s, i) => (
                <div key={i} style={{ background: s.bg, borderRadius: "12px", padding: "1.2rem", textAlign: "center" }}>
                  <div style={{ fontSize: "2rem", fontWeight: "700", color: s.color }}>{s.value}</div>
                  <div style={{ color: s.color, fontWeight: "600", fontSize: "0.9rem" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Tableau détaillé */}
            <div style={{ background: "white", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
              <div style={{ padding: "1.2rem 1.5rem", background: "#1e3a5f", color: "white" }}>
                <h3 style={{ margin: 0 }}>📊 Détail par station</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8faff" }}>
                    {["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"].map(h => (
                      <th key={h} style={{ padding: "0.9rem 1rem", textAlign: "center", color: "#374151", fontWeight: "600", fontSize: "0.9rem", borderBottom: "2px solid #e5e7eb" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resultat.stations.map((station, index) => {
                    const s = couleurStatut(station.statut);
                    return (
                      <tr key={index} style={{ background: index % 2 === 0 ? "white" : "#f9fafb", borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "0.9rem 1rem", fontWeight: "500", color: "#1f2937" }}>{station.nom}</td>
                        <td style={{ padding: "0.9rem 1rem", textAlign: "center", fontWeight: "600", color: "#1e3a5f" }}>{station.presents}</td>
                        <td style={{ padding: "0.9rem 1rem", textAlign: "center", color: "#6b7280" }}>{station.requis}</td>
                        <td style={{ padding: "0.9rem 1rem", textAlign: "center", color: station.manquants > 0 ? "#dc2626" : "#6b7280", fontWeight: station.manquants > 0 ? "600" : "400" }}>{station.manquants}</td>
                        <td style={{ padding: "0.9rem 1rem", textAlign: "center", color: station.supplementaires > 0 ? "#ea580c" : "#6b7280", fontWeight: station.supplementaires > 0 ? "600" : "400" }}>{station.supplementaires}</td>
                        <td style={{ padding: "0.9rem 1rem", textAlign: "center" }}>
                          <span style={{ background: s.bg, color: s.color, padding: "0.3rem 0.9rem", borderRadius: "20px", fontSize: "0.82rem", fontWeight: "600" }}>
                            {s.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;