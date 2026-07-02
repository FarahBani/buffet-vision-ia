// ============================================================
// APP.JSX — Frontend React — Buffet Vision IA
// ============================================================
// Ce fichier gère toute l'interface utilisateur :
// 1. Formulaire d'analyse avec upload multi-photos
// 2. Affichage du rapport de conformité
// 3. Export PDF et Excel
// 4. Tableau historique avec filtres et tri
// ============================================================

// ------------------------------------------------------------
// IMPORTS
// ------------------------------------------------------------
import { useState, useEffect } from "react";   // Gestion des états et effets
import axios from "axios";                      // Requêtes HTTP vers le backend
import jsPDF from "jspdf";                      // Génération de PDF
import autoTable from "jspdf-autotable";        // Tableaux dans les PDF
import * as XLSX from "xlsx";                   // Génération de fichiers Excel
import { saveAs } from "file-saver";            // Téléchargement de fichiers

// ============================================================
// COMPOSANT PRINCIPAL
// ============================================================
function App() {

  // ------------------------------------------------------------
  // ÉTATS — Variables réactives de l'application
  // ------------------------------------------------------------
  const [images, setImages] = useState([]);              // Liste des fichiers images sélectionnés
  const [apercus, setApercus] = useState([]);            // Liste des URLs d'aperçu
  const [typeBuffet, setTypeBuffet] = useState("petit-dejeuner"); // Type de buffet choisi
  const [etoiles, setEtoiles] = useState("4");           // Classement hôtel (4 ou 5 étoiles)
  const [moteur, setMoteur] = useState("groq");          // Moteur IA : groq (production) ou gemini (test)
  const [resultat, setResultat] = useState(null);        // Résultat JSON retourné par l'IA
  const [chargement, setChargement] = useState(false);   // true = analyse en cours
  const [erreur, setErreur] = useState(null);            // Message d'erreur à afficher
  const [vue, setVue] = useState("analyse");             // Vue active : "analyse" ou "historique"

  // États pour l'historique et les filtres
  const [historique, setHistorique] = useState([]);
  const [filtreType, setFiltreType] = useState("");
  const [filtreConformite, setFiltreConformite] = useState("");
  const [filtreDateDebut, setFiltreDateDebut] = useState("");
  const [filtreDateFin, setFiltreDateFin] = useState("");
  const [triColonne, setTriColonne] = useState("date");
  const [triOrdre, setTriOrdre] = useState("desc");

  // ------------------------------------------------------------
  // CHARGER L'HISTORIQUE DEPUIS LE BACKEND
  // Appelé automatiquement quand on ouvre la vue historique
  // ou quand un filtre change
  // ------------------------------------------------------------
  const chargerHistorique = async () => {
    try {
      const params = new URLSearchParams();
      if (filtreType)       params.append("type_buffet", filtreType);
      if (filtreConformite) params.append("conformite", filtreConformite);
      if (filtreDateDebut)  params.append("date_debut", filtreDateDebut);
      if (filtreDateFin)    params.append("date_fin", filtreDateFin);
      const response = await axios.get(`http://127.0.0.1:8000/historique?${params}`);
      setHistorique(response.data);
    } catch (err) {
      console.error("Erreur chargement historique", err);
    }
  };

  // Se déclenche automatiquement quand la vue ou les filtres changent
  useEffect(() => {
    if (vue === "historique") chargerHistorique();
  }, [vue, filtreType, filtreConformite, filtreDateDebut, filtreDateFin]);

  // ------------------------------------------------------------
  // SUPPRIMER UNE ANALYSE DE L'HISTORIQUE
  // ------------------------------------------------------------
  const supprimerAnalyse = async (id) => {
    if (!window.confirm("Supprimer cette analyse ?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/historique/${id}`);
      chargerHistorique();
    } catch (err) {
      console.error("Erreur suppression", err);
    }
  };

  // ------------------------------------------------------------
  // TRI DU TABLEAU HISTORIQUE
  // Permet de trier par n'importe quelle colonne
  // ------------------------------------------------------------
  const historiqueTrie = [...historique].sort((a, b) => {
    let valA = a[triColonne];
    let valB = b[triColonne];
    if (triColonne === "date") {
      valA = new Date(a.date + " " + a.heure);
      valB = new Date(b.date + " " + b.heure);
    }
    if (valA < valB) return triOrdre === "asc" ? -1 : 1;
    if (valA > valB) return triOrdre === "asc" ? 1 : -1;
    return 0;
  });

  const changerTri = (colonne) => {
    if (triColonne === colonne) {
      setTriOrdre(triOrdre === "asc" ? "desc" : "asc");
    } else {
      setTriColonne(colonne);
      setTriOrdre("asc");
    }
  };

  const iconeeTri = (colonne) => {
    if (triColonne !== colonne) return " ↕";
    return triOrdre === "asc" ? " ↑" : " ↓";
  };

  // ------------------------------------------------------------
  // GESTION DES IMAGES MULTIPLES
  // L'utilisateur peut sélectionner jusqu'à 5 photos
  // ------------------------------------------------------------
  const handleImages = (e) => {
    const fichiers = Array.from(e.target.files).slice(0, 5); // Max 5 photos
    setImages(fichiers);
    setApercus(fichiers.map(f => URL.createObjectURL(f)));   // Créer les aperçus locaux
    setResultat(null);
  };

  // Supprimer une photo spécifique de la sélection
  const supprimerPhoto = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    const newApercus = apercus.filter((_, i) => i !== index);
    setImages(newImages);
    setApercus(newApercus);
  };

  // ------------------------------------------------------------
  // ANALYSE DU BUFFET
  // Envoie toutes les photos au backend et récupère le résultat fusionné
  // ------------------------------------------------------------
  const analyser = async () => {
    if (images.length === 0) return;
    setChargement(true);
    setErreur(null);

    // FormData : format nécessaire pour envoyer des fichiers via HTTP
    const formData = new FormData();
    images.forEach(img => formData.append("images", img)); // Ajouter chaque image
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);

    try {
      // Le moteur choisi est passé en paramètre URL
      const response = await axios.post(
        `http://127.0.0.1:8000/analyser?moteur=${moteur}`,
        formData
      );
      setResultat(response.data);
    } catch (err) {
      setErreur("Erreur lors de l'analyse. Vérifiez que le backend est bien lancé.");
    } finally {
      setChargement(false);
    }
  };

  // ------------------------------------------------------------
  // COULEUR ET LABEL SELON LE STATUT D'UNE STATION
  // ------------------------------------------------------------
  const couleurStatut = (statut) => {
    if (statut === "conforme")    return { bg: "#dcfce7", color: "#16a34a", label: "✅ Conforme" };
    if (statut === "insuffisant") return { bg: "#fee2e2", color: "#dc2626", label: "❌ Insuffisant" };
    if (statut === "exces")       return { bg: "#ffedd5", color: "#ea580c", label: "⚠️ Excès" };
    return { bg: "#f1f5f9", color: "#64748b", label: statut };
  };

  // ------------------------------------------------------------
  // STATISTIQUES RAPIDES DU RÉSULTAT
  // ------------------------------------------------------------
  const stats = resultat ? {
    conformes:    resultat.stations.filter(s => s.statut === "conforme").length,
    insuffisants: resultat.stations.filter(s => s.statut === "insuffisant").length,
    exces:        resultat.stations.filter(s => s.statut === "exces").length,
  } : null;

  // ------------------------------------------------------------
  // EXPORT EXCEL
  // Exporte l'historique filtré en fichier .xlsx
  // ------------------------------------------------------------
  const exporterExcel = () => {
    const donnees = historiqueTrie.map((entry) => ({
      "Date": entry.date,
      "Heure": entry.heure,
      "Type de buffet": entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" :
                        entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner",
      "Classement": `${entry.etoiles} étoiles`,
      "Conformité": entry.conformite === "conforme" ? "Conforme" : "Non conforme",
      "Stations conformes": entry.stations.filter(s => s.statut === "conforme").length,
      "Stations insuffisantes": entry.stations.filter(s => s.statut === "insuffisant").length,
      "Stations en excès": entry.stations.filter(s => s.statut === "exces").length,
      "Observations": entry.observations,
    }));

    const ws = XLSX.utils.json_to_sheet(donnees);
    ws["!cols"] = [
      { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 14 },
      { wch: 15 }, { wch: 18 }, { wch: 22 }, { wch: 18 }, { wch: 50 }
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Historique Buffet");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(blob, `historique-buffet-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // ------------------------------------------------------------
  // EXPORT PDF
  // Génère un rapport PDF complet de l'analyse en cours
  // ------------------------------------------------------------
  const exporterPDF = () => {
    const doc = new jsPDF();

    // Titre
    doc.setFontSize(20);
    doc.setTextColor(30, 58, 95);
    doc.text("Buffet Vision IA — Rapport de conformité", 14, 20);

    // Informations générales
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Type de buffet : ${resultat.type_buffet}`, 14, 35);
    doc.text(`Classement : ${resultat.classement}`, 14, 43);
    doc.text(`Date : ${new Date().toLocaleDateString("fr-FR")}`, 14, 51);
    doc.text(`Nombre de photos analysées : ${resultat.nb_photos_analysees}`, 14, 59);

    // Statut global en couleur
    doc.setFontSize(14);
    doc.setTextColor(
      resultat.conformite_globale === "conforme" ? 22 : 220,
      resultat.conformite_globale === "conforme" ? 163 : 38,
      resultat.conformite_globale === "conforme" ? 74 : 38
    );
    doc.text(`Conformité globale : ${resultat.conformite_globale.toUpperCase()}`, 14, 70);

    // Observations
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Observations : ${resultat.observations}`, 14, 80, { maxWidth: 180 });

    // Tableau des stations
    autoTable(doc, {
      startY: 95,
      head: [["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"]],
      body: resultat.stations.map((s) => [
        s.nom, s.presents, s.requis, s.manquants, s.supplementaires, s.statut.toUpperCase(),
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [30, 58, 95], textColor: 255 },
      didParseCell: (data) => {
        if (data.column.index === 5 && data.section === "body") {
          const val = data.cell.raw;
          if (val === "CONFORME")    data.cell.styles.textColor = [22, 163, 74];
          if (val === "INSUFFISANT") data.cell.styles.textColor = [220, 38, 38];
          if (val === "EXCES")       data.cell.styles.textColor = [234, 88, 12];
        }
      },
    });

    // Pied de page
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text("Généré par Buffet Vision IA", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-buffet-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // ============================================================
  // RENDU — Interface utilisateur
  // ============================================================
  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f8", fontFamily: "'Segoe UI', sans-serif" }}>

      {/* --------------------------------------------------------
          HEADER — Titre + navigation
      -------------------------------------------------------- */}
      <div style={{ background: "linear-gradient(135deg, #1e3a5f, #2d6a9f)", padding: "1.5rem 2rem", color: "white" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.8rem" }}>🍽️ Buffet Vision IA</h1>
            <p style={{ margin: "0.3rem 0 0", opacity: 0.8, fontSize: "0.9rem" }}>
              Contrôle qualité de buffet hôtelier par intelligence artificielle
            </p>
          </div>
          <div style={{ display: "flex", gap: "1rem" }}>
            <button onClick={() => setVue("analyse")}
              style={{ padding: "0.6rem 1.5rem", background: vue === "analyse" ? "white" : "rgba(255,255,255,0.15)", color: vue === "analyse" ? "#1e3a5f" : "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem" }}>
              🔍 Nouvelle analyse
            </button>
            <button onClick={() => setVue("historique")}
              style={{ padding: "0.6rem 1.5rem", background: vue === "historique" ? "white" : "rgba(255,255,255,0.15)", color: vue === "historique" ? "#1e3a5f" : "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem" }}>
              📋 Historique
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1200px", margin: "2rem auto", padding: "0 1rem" }}>

        {vue === "historique" ? (
          /* --------------------------------------------------------
             VUE HISTORIQUE — Tableau professionnel style Excel
          -------------------------------------------------------- */
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h2 style={{ margin: 0, color: "#1e3a5f" }}>📋 Historique des analyses</h2>
              <div style={{ display: "flex", gap: "0.8rem" }}>
                <span style={{ color: "#6b7280", alignSelf: "center", fontSize: "0.9rem" }}>
                  {historiqueTrie.length} analyse(s) trouvée(s)
                </span>
                <button onClick={exporterExcel} disabled={historiqueTrie.length === 0}
                  style={{ padding: "0.6rem 1.2rem", background: historiqueTrie.length === 0 ? "#94a3b8" : "linear-gradient(135deg, #16a34a, #22c55e)", color: "white", border: "none", borderRadius: "8px", cursor: historiqueTrie.length === 0 ? "not-allowed" : "pointer", fontWeight: "600", fontSize: "0.9rem" }}>
                  📊 Exporter Excel
                </button>
              </div>
            </div>

            {/* FILTRES */}
            <div style={{ background: "white", borderRadius: "16px", padding: "1.5rem", marginBottom: "1.5rem", boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: "1rem", alignItems: "end" }}>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem", fontSize: "0.85rem" }}>Type de buffet</label>
                  <select value={filtreType} onChange={(e) => setFiltreType(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }}>
                    <option value="">Tous les types</option>
                    <option value="petit-dejeuner">🌅 Petit-déjeuner</option>
                    <option value="dejeuner">☀️ Déjeuner</option>
                    <option value="diner">🌙 Dîner</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem", fontSize: "0.85rem" }}>Conformité</label>
                  <select value={filtreConformite} onChange={(e) => setFiltreConformite(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }}>
                    <option value="">Tous</option>
                    <option value="conforme">✅ Conforme</option>
                    <option value="non conforme">❌ Non conforme</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem", fontSize: "0.85rem" }}>Date début</label>
                  <input type="date" value={filtreDateDebut} onChange={(e) => setFiltreDateDebut(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem", fontSize: "0.85rem" }}>Date fin</label>
                  <input type="date" value={filtreDateFin} onChange={(e) => setFiltreDateFin(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }} />
                </div>
                <button onClick={() => { setFiltreType(""); setFiltreConformite(""); setFiltreDateDebut(""); setFiltreDateFin(""); }}
                  style={{ padding: "0.6rem 1rem", background: "#f1f5f9", border: "1px solid #d1d5db", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", color: "#374151", whiteSpace: "nowrap" }}>
                  🔄 Réinitialiser
                </button>
              </div>
            </div>

            {/* TABLEAU STYLE EXCEL */}
            <div style={{ background: "white", borderRadius: "16px", overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                  <thead>
                    <tr style={{ background: "#1e3a5f", color: "white" }}>
                      {[
                        { label: "N°", col: "id" },
                        { label: "Date", col: "date" },
                        { label: "Heure", col: "heure" },
                        { label: "Type", col: "type_buffet" },
                        { label: "Étoiles", col: "etoiles" },
                        { label: "Conformité", col: "conformite" },
                        { label: "✅ Conformes", col: null },
                        { label: "❌ Insuffisants", col: null },
                        { label: "⚠️ Excès", col: null },
                        { label: "Observations", col: null },
                        { label: "Actions", col: null },
                      ].map((col, i) => (
                        <th key={i} onClick={() => col.col && changerTri(col.col)}
                          style={{ padding: "1rem 0.8rem", textAlign: "left", fontWeight: "600", fontSize: "0.85rem", cursor: col.col ? "pointer" : "default", whiteSpace: "nowrap", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
                          {col.label}{col.col && iconeeTri(col.col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {historiqueTrie.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ padding: "3rem", textAlign: "center", color: "#6b7280" }}>
                          Aucune analyse trouvée.
                        </td>
                      </tr>
                    ) : (
                      historiqueTrie.map((entry, index) => {
                        const conformes    = entry.stations.filter(s => s.statut === "conforme").length;
                        const insuffisants = entry.stations.filter(s => s.statut === "insuffisant").length;
                        const exces        = entry.stations.filter(s => s.statut === "exces").length;
                        return (
                          <tr key={entry.id} style={{ background: index % 2 === 0 ? "white" : "#f8faff", borderBottom: "1px solid #e5e7eb" }}>
                            <td style={{ padding: "0.8rem", color: "#6b7280", fontWeight: "600" }}>#{entry.id}</td>
                            <td style={{ padding: "0.8rem", whiteSpace: "nowrap", fontWeight: "500" }}>{entry.date}</td>
                            <td style={{ padding: "0.8rem", color: "#6b7280", whiteSpace: "nowrap" }}>{entry.heure}</td>
                            <td style={{ padding: "0.8rem", whiteSpace: "nowrap" }}>
                              {entry.type_buffet === "petit-dejeuner" ? "🌅 Petit-déjeuner" :
                               entry.type_buffet === "dejeuner" ? "☀️ Déjeuner" : "🌙 Dîner"}
                            </td>
                            <td style={{ padding: "0.8rem" }}>{"⭐".repeat(parseInt(entry.etoiles))}</td>
                            <td style={{ padding: "0.8rem" }}>
                              <span style={{ padding: "0.3rem 0.8rem", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "600", background: entry.conformite === "conforme" ? "#dcfce7" : "#fee2e2", color: entry.conformite === "conforme" ? "#16a34a" : "#dc2626", whiteSpace: "nowrap" }}>
                                {entry.conformite === "conforme" ? "✅ Conforme" : "❌ Non conforme"}
                              </span>
                            </td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#16a34a", fontWeight: "700" }}>{conformes}</td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#dc2626", fontWeight: "700" }}>{insuffisants}</td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#ea580c", fontWeight: "700" }}>{exces}</td>
                            <td style={{ padding: "0.8rem", color: "#6b7280", fontSize: "0.82rem", maxWidth: "250px" }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={entry.observations}>
                                {entry.observations}
                              </div>
                            </td>
                            <td style={{ padding: "0.8rem" }}>
                              <button onClick={() => supprimerAnalyse(entry.id)}
                                style={{ background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: "6px", padding: "0.3rem 0.7rem", cursor: "pointer", fontSize: "0.82rem" }}>
                                🗑️ Supprimer
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pied de tableau : résumé */}
              {historiqueTrie.length > 0 && (
                <div style={{ padding: "1rem 1.5rem", background: "#f8faff", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "#6b7280" }}>
                  <span>Total : <strong>{historiqueTrie.length}</strong> analyse(s)</span>
                  <span>
                    Conformes : <strong style={{ color: "#16a34a" }}>{historiqueTrie.filter(e => e.conformite === "conforme").length}</strong>
                    {" | "}
                    Non conformes : <strong style={{ color: "#dc2626" }}>{historiqueTrie.filter(e => e.conformite !== "conforme").length}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>

        ) : (
          /* --------------------------------------------------------
             VUE ANALYSE — Formulaire principal
          -------------------------------------------------------- */
          <div style={{ maxWidth: "900px", margin: "0 auto" }}>

            {/* CARTE FORMULAIRE */}
            <div style={{ background: "white", borderRadius: "16px", padding: "2rem", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", marginBottom: "2rem" }}>
              <h2 style={{ margin: "0 0 1.5rem", color: "#1e3a5f" }}>📋 Paramètres de contrôle</h2>

              {/* Sélecteurs type de buffet et classement */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem" }}>Type de buffet</label>
                  <select value={typeBuffet} onChange={(e) => setTypeBuffet(e.target.value)}
                    style={{ width: "100%", padding: "0.7rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "1rem", background: "#f9fafb" }}>
                    <option value="petit-dejeuner">🌅 Petit-déjeuner</option>
                    <option value="dejeuner">☀️ Déjeuner</option>
                    <option value="diner">🌙 Dîner</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: "600", color: "#374151", marginBottom: "0.4rem" }}>Classement hôtel</label>
                  <select value={etoiles} onChange={(e) => setEtoiles(e.target.value)}
                    style={{ width: "100%", padding: "0.7rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "1rem", background: "#f9fafb" }}>
                    <option value="4">⭐⭐⭐⭐ 4 étoiles</option>
                    <option value="5">⭐⭐⭐⭐⭐ 5 étoiles</option>
                  </select>
                </div>
              </div>

              {/* --------------------------------------------------------
                  SÉLECTEUR MOTEUR IA
                  Groq = production stable
                  Gemini = test avec fallback automatique vers Groq si indisponible
              -------------------------------------------------------- */}
              <div style={{ marginBottom: "1.5rem", padding: "1rem", background: "#fffbeb", borderRadius: "8px", border: "1px solid #fcd34d" }}>
                <label style={{ display: "block", fontWeight: "600", color: "#92400e", marginBottom: "0.6rem", fontSize: "0.85rem" }}>
                  🧪 Moteur IA (temporaire — pour comparaison)
                </label>
                <div style={{ display: "flex", gap: "2rem" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                    <input type="radio" value="groq" checked={moteur === "groq"} onChange={() => setMoteur("groq")} />
                    <span style={{ color: "#374151", fontWeight: "500" }}>⚡ Groq + LLaMA (production)</span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                    <input type="radio" value="gemini" checked={moteur === "gemini"} onChange={() => setMoteur("gemini")} />
                    <span style={{ color: "#374151", fontWeight: "500" }}>🧪 Gemini (test — fallback auto vers Groq)</span>
                  </label>
                </div>
                {moteur === "gemini" && (
                  <p style={{ margin: "0.5rem 0 0", fontSize: "0.8rem", color: "#92400e" }}>
                    ⚠️ Si Gemini est indisponible, Groq prend le relais automatiquement.
                  </p>
                )}
              </div>

              {/* --------------------------------------------------------
                  ZONE UPLOAD MULTI-PHOTOS
                  L'utilisateur peut uploader jusqu'à 5 photos
                  pour une meilleure couverture du buffet
              -------------------------------------------------------- */}
              <div style={{ marginBottom: "1.5rem" }}>
                {/* Zone de clic pour sélectionner les photos */}
                <div onClick={() => document.getElementById("fileInput").click()}
                  style={{ border: "2px dashed #93c5fd", borderRadius: "12px", padding: "2rem", textAlign: "center", cursor: "pointer", background: apercus.length > 0 ? "#f0f9ff" : "#f8faff", marginBottom: "1rem" }}>
                  {apercus.length === 0 ? (
                    <>
                      <div style={{ fontSize: "3rem" }}>📷</div>
                      <p style={{ color: "#6b7280", margin: "0.5rem 0 0", fontWeight: "600" }}>
                        Cliquez pour choisir 1 à 5 photos du buffet
                      </p>
                      <p style={{ color: "#9ca3af", margin: "0.3rem 0 0", fontSize: "0.85rem" }}>
                        Plusieurs photos = meilleure détection (différents angles du buffet)
                      </p>
                    </>
                  ) : (
                    <p style={{ color: "#2d6a9f", fontWeight: "600", margin: 0 }}>
                      ✅ {apercus.length} photo(s) sélectionnée(s) — cliquez pour changer
                    </p>
                  )}
                </div>

                {/* Input fichier caché — accepte plusieurs fichiers */}
                <input
                  id="fileInput"
                  type="file"
                  accept="image/*"
                  multiple                    // Permet la sélection multiple
                  onChange={handleImages}
                  style={{ display: "none" }}
                />

                {/* Grille d'aperçus des photos sélectionnées */}
                {apercus.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "0.8rem" }}>
                    {apercus.map((apercu, index) => (
                      <div key={index} style={{ position: "relative" }}>
                        {/* Aperçu de la photo */}
                        <img src={apercu} alt={`Photo ${index + 1}`}
                          style={{ width: "100%", height: "120px", objectFit: "cover", borderRadius: "8px", border: "2px solid #93c5fd" }} />
                        {/* Badge numéro de la photo */}
                        <span style={{ position: "absolute", top: "4px", left: "4px", background: "#1e3a5f", color: "white", borderRadius: "12px", padding: "0.1rem 0.5rem", fontSize: "0.75rem", fontWeight: "600" }}>
                          📷 {index + 1}
                        </span>
                        {/* Bouton supprimer cette photo */}
                        <button
                          onClick={(e) => { e.stopPropagation(); supprimerPhoto(index); }}
                          style={{ position: "absolute", top: "4px", right: "4px", background: "#dc2626", color: "white", border: "none", borderRadius: "50%", width: "22px", height: "22px", cursor: "pointer", fontSize: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bouton lancer l'analyse */}
              <button onClick={analyser} disabled={images.length === 0 || chargement}
                style={{ width: "100%", padding: "1rem", background: (images.length === 0 || chargement) ? "#94a3b8" : "linear-gradient(135deg, #1e3a5f, #2d6a9f)", color: "white", border: "none", borderRadius: "10px", fontSize: "1.1rem", fontWeight: "600", cursor: (images.length === 0 || chargement) ? "not-allowed" : "pointer" }}>
                {chargement
                  ? `⏳ Analyse de ${images.length} photo(s) en cours...`
                  : `🔍 Analyser le buffet (${images.length} photo(s))`}
              </button>
            </div>

            {/* Bouton export PDF — visible après une analyse */}
            {resultat && (
              <button onClick={exporterPDF}
                style={{ width: "100%", padding: "0.8rem", background: "linear-gradient(135deg, #16a34a, #22c55e)", color: "white", border: "none", borderRadius: "10px", fontSize: "1rem", fontWeight: "600", cursor: "pointer", marginBottom: "1.5rem" }}>
                📄 Exporter en PDF
              </button>
            )}

            {/* MESSAGE D'ERREUR */}
            {erreur && (
              <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", padding: "1rem", borderRadius: "10px", color: "#dc2626", marginBottom: "1.5rem" }}>
                ⚠️ {erreur}
              </div>
            )}

            {/* RÉSULTATS DE L'ANALYSE */}
            {resultat && (
              <div>
                {/* Bannière conformité globale */}
                <div style={{ background: resultat.conformite_globale === "conforme" ? "linear-gradient(135deg, #16a34a, #22c55e)" : "linear-gradient(135deg, #dc2626, #ef4444)", padding: "1.5rem 2rem", borderRadius: "16px", color: "white", marginBottom: "1.5rem", textAlign: "center" }}>
                  <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.6rem" }}>
                    {resultat.conformite_globale === "conforme" ? "✅ Buffet Conforme" : "❌ Buffet Non Conforme"}
                  </h2>
                  <p style={{ margin: 0, opacity: 0.9 }}>{resultat.observations}</p>
                  {/* Informations sur l'analyse */}
                  <p style={{ margin: "0.5rem 0 0", opacity: 0.7, fontSize: "0.85rem" }}>
                    {resultat.nb_photos_analysees} photo(s) analysée(s) •
                    Moteur : {resultat.moteur_utilise === "gemini" ? "🧪 Gemini" : resultat.moteur_utilise === "groq-fallback" ? "⚡ Groq (fallback)" : "⚡ Groq"}
                  </p>
                </div>

                {/* Stats rapides */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
                  {[
                    { label: "Conformes",    value: stats.conformes,    color: "#16a34a", bg: "#dcfce7" },
                    { label: "Insuffisants", value: stats.insuffisants, color: "#dc2626", bg: "#fee2e2" },
                    { label: "En excès",     value: stats.exces,        color: "#ea580c", bg: "#ffedd5" },
                  ].map((s, i) => (
                    <div key={i} style={{ background: s.bg, borderRadius: "12px", padding: "1.2rem", textAlign: "center" }}>
                      <div style={{ fontSize: "2rem", fontWeight: "700", color: s.color }}>{s.value}</div>
                      <div style={{ color: s.color, fontWeight: "600", fontSize: "0.9rem" }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Tableau détaillé par station */}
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
        )}
      </div>
    </div>
  );
}

export default App;