// ============================================================
// APP.JSX — Frontend React — Buffet Vision IA
// Design professionnel inspiré de la maquette mëdina Group
// ============================================================

import { useState, useEffect } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

function App() {

  // ------------------------------------------------------------
  // ÉTATS
  // ------------------------------------------------------------
  const [images, setImages] = useState([]);
  const [apercus, setApercus] = useState([]);
  const [typeBuffet, setTypeBuffet] = useState("petit-dejeuner");
  const [etoiles, setEtoiles] = useState("4");
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [vue, setVue] = useState("analyse");
  const [historique, setHistorique] = useState([]);
  const [filtreType, setFiltreType] = useState("");
  const [filtreConformite, setFiltreConformite] = useState("");
  const [filtreDateDebut, setFiltreDateDebut] = useState("");
  const [filtreDateFin, setFiltreDateFin] = useState("");
  const [triColonne, setTriColonne] = useState("date");
  const [triOrdre, setTriOrdre] = useState("desc");
  const [analyseDetail, setAnalyseDetail] = useState(null); // Pour la modal détail

  // ------------------------------------------------------------
  // HISTORIQUE
  // ------------------------------------------------------------
  const chargerHistorique = async () => {
    try {
      const params = new URLSearchParams();
      if (filtreType) params.append("type_buffet", filtreType);
      if (filtreConformite) params.append("conformite", filtreConformite);
      if (filtreDateDebut) params.append("date_debut", filtreDateDebut);
      if (filtreDateFin) params.append("date_fin", filtreDateFin);
      const response = await axios.get(`http://127.0.0.1:8000/historique?${params}`);
      setHistorique(response.data);
    } catch (err) {
      console.error("Erreur chargement historique", err);
    }
  };

  useEffect(() => {
    if (vue === "historique") chargerHistorique();
  }, [vue, filtreType, filtreConformite, filtreDateDebut, filtreDateFin]);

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
  // TRI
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
  // GESTION IMAGES
  // ------------------------------------------------------------
  const handleImages = (e) => {
    const fichiers = Array.from(e.target.files);
    setImages(prev => [...prev, ...fichiers]);
    setApercus(prev => [...prev, ...fichiers.map(f => URL.createObjectURL(f))]);
  };

  const supprimerPhoto = (index) => {
    setImages(images.filter((_, i) => i !== index));
    setApercus(apercus.filter((_, i) => i !== index));
  };

  // ------------------------------------------------------------
  // ANALYSE
  // ------------------------------------------------------------
  const analyser = async () => {
    if (images.length === 0) return;
    setChargement(true);
    setErreur(null);
    const formData = new FormData();
    images.forEach(img => formData.append("images", img));
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    try {
      const response = await axios.post(


        `http://127.0.0.1:8000/analyser`,  // Sans ?moteur=...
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
  // COULEUR STATUT
  // ------------------------------------------------------------
  const couleurStatut = (statut) => {
    if (statut === "conforme") return { bg: "#dcfce7", color: "#16a34a", label: "Conforme" };
    if (statut === "insuffisant") return { bg: "#fee2e2", color: "#dc2626", label: "Insuffisant" };
    if (statut === "exces") return { bg: "#ffedd5", color: "#ea580c", label: "Excès" };
    return { bg: "#f1f5f9", color: "#64748b", label: statut };
  };

  const stats = resultat && resultat.stations ? {
    conformes:    resultat.stations.filter(s => s.statut === "conforme").length,
    insuffisants: resultat.stations.filter(s => s.statut === "insuffisant").length,
    exces:        resultat.stations.filter(s => s.statut === "exces").length,
} : null;

  // ------------------------------------------------------------
  // EXPORT PDF D'UNE ANALYSE DE L'HISTORIQUE
  // ------------------------------------------------------------
  const exporterPDFHistorique = (entry) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(30, 58, 95);
    doc.text("Buffet Vision IA — Rapport de conformité", 14, 20);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Type de buffet : ${entry.type_buffet}`, 14, 35);
    doc.text(`Classement : ${entry.etoiles} étoiles`, 14, 43);
    doc.text(`Date : ${entry.date} à ${entry.heure}`, 14, 51);
    doc.setFontSize(14);
    doc.setTextColor(entry.conformite === "conforme" ? 22 : 220, entry.conformite === "conforme" ? 163 : 38, entry.conformite === "conforme" ? 74 : 38);
    doc.text(`Conformité : ${entry.conformite.toUpperCase()}`, 14, 63);
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Observations : ${entry.observations}`, 14, 73, { maxWidth: 180 });
    autoTable(doc, {
      startY: 90,
      head: [["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"]],
      body: entry.stations.map((s) => [s.nom, s.presents, s.requis, s.manquants, s.supplementaires, s.statut.toUpperCase()]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [30, 58, 95], textColor: 255 },
    });
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text("Généré par Buffet Vision IA — mëdina Group", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-buffet-${entry.date}-${entry.id}.pdf`);
  };

  // ------------------------------------------------------------
  // EXPORT PDF RÉSULTAT ANALYSE EN COURS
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
    doc.text(`Photos analysées : ${resultat.nb_photos_analysees}`, 14, 59);

    // Statut + score
    doc.setFontSize(14);
    doc.setTextColor(
      resultat.conformite_globale === "conforme" ? 22 : 220,
      resultat.conformite_globale === "conforme" ? 163 : 38,
      resultat.conformite_globale === "conforme" ? 74 : 38
    );
    doc.text(`Conformité : ${resultat.conformite_globale.toUpperCase()}`, 14, 70);
    doc.text(`Score de conformité : ${resultat.score_conformite}%`, 14, 78);

    // Observations
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Observations : ${resultat.observations}`, 14, 86, { maxWidth: 180 });

   // --------------------------------------------------------
// TOUTES LES PHOTOS DU BUFFET
// Chaque photo est ajoutée sur une nouvelle page
// --------------------------------------------------------
let startY = 100;
if (apercus.length > 0) {
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 95);
  doc.text(`Photos du buffet (${apercus.length}) :`, 14, startY);
  startY += 5;

  // Afficher les photos 2 par ligne
  let x = 14;
  let y = startY;
  const largeur = 85;
  const hauteur = 60;
  const espacement = 5;

  apercus.forEach((apercu, index) => {
    try {
      doc.addImage(apercu, "JPEG", x, y, largeur, hauteur);

      // Numéro de la photo
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(`Photo ${index + 1}`, x, y + hauteur + 4);

      // 2 photos par ligne
      if (index % 2 === 0) {
        x = 14 + largeur + espacement; // Passer à droite
      } else {
        x = 14;                         // Revenir à gauche
        y += hauteur + 10;              // Descendre d'une ligne

        // Nouvelle page si on dépasse
        if (y > 250) {
          doc.addPage();
          y = 20;
        }
      }
    } catch (e) {
      console.error(`Erreur photo ${index + 1}`, e);
    }
  });

  // Ajuster startY après les photos pour le tableau
  startY = y + hauteur + 15;

  // Nouvelle page pour le tableau si nécessaire
  if (startY > 220) {
    doc.addPage();
    startY = 20;
  }
}

    // Tableau des stations
    autoTable(doc, {
      startY: startY,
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
    doc.text("Généré par Buffet Vision IA — mëdina Group", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-buffet-${new Date().toISOString().slice(0, 10)}.pdf`);
};

  // ------------------------------------------------------------
  // EXPORT EXCEL
  // ------------------------------------------------------------
  const exporterExcel = () => {
    const donnees = historiqueTrie.map((entry) => ({
      "N°": entry.id,
      "Date": entry.date,
      "Heure": entry.heure,
      "Type de buffet": entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" : entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner",
      "Classement": `${entry.etoiles} étoiles`,
      "Conformité": entry.conformite === "conforme" ? "Conforme" : "Non conforme",
      "Stations conformes": entry.stations.filter(s => s.statut === "conforme").length,
      "Insuffisants": entry.stations.filter(s => s.statut === "insuffisant").length,
      "Excès": entry.stations.filter(s => s.statut === "exces").length,
      "Observations": entry.observations,
    }));
    const ws = XLSX.utils.json_to_sheet(donnees);
    ws["!cols"] = [{ wch: 5 }, { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 14 }, { wch: 15 }, { wch: 18 }, { wch: 12 }, { wch: 8 }, { wch: 50 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Historique Buffet");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([excelBuffer], { type: "application/octet-stream" }), `historique-buffet-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // ============================================================
  // STYLES COMMUNS
  // ============================================================
  const btnType = (actif) => ({
    padding: "0.6rem 1.4rem",
    borderRadius: "20px",
    border: actif ? "2px solid #1e3a5f" : "2px solid #d1d5db",
    background: actif ? "#1e3a5f" : "white",
    color: actif ? "white" : "#374151",
    cursor: "pointer",
    fontWeight: "700",       // ← plus gras
    fontSize: "0.95rem",     // ← plus grand
    transition: "all 0.2s"
  });

  const btnEtoile = (val) => ({
    padding: "0.5rem 1.2rem",
    borderRadius: "20px",
    border: etoiles === val ? "2px solid #1e3a5f" : "2px solid #d1d5db",
    background: etoiles === val ? "#1e3a5f" : "white",
    color: etoiles === val ? "white" : "#374151",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.9rem"
  });

  // ============================================================
  // RENDU
  // ============================================================
  return (
    <div style={{ minHeight: "100vh", background: "#f5f7fa", fontFamily: "'Segoe UI', sans-serif", fontWeight: "400" }}>

      {/* --------------------------------------------------------
          HEADER — Logo mëdina Group + Navigation
      -------------------------------------------------------- */}
      <div style={{ background: "white", borderBottom: "1px solid #e5e7eb", padding: "1rem 2rem" }}>
        <div style={{ maxWidth: "1300px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>

          {/* Logo stylé */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.8rem" }}>🍽️</span>
            <div>
              <span style={{ fontSize: "1.6rem", fontWeight: "900", color: "#1e3a5f", fontStyle: "italic", letterSpacing: "-0.5px" }}>
                më<span style={{ fontWeight: "400" }}>dina</span>
              </span>
              <span style={{ fontSize: "1.6rem", fontWeight: "300", color: "#1e3a5f" }}> Group</span>
              <div style={{ fontSize: "0.72rem", color: "#6b7280", letterSpacing: "2px", textTransform: "uppercase", fontWeight: "600" }}>
                Buffet Vision IA
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button onClick={() => setVue("analyse")}
              style={{ padding: "0.6rem 1.5rem", background: vue === "analyse" ? "#1e3a5f" : "transparent", color: vue === "analyse" ? "white" : "#374151", border: vue === "analyse" ? "none" : "1px solid #d1d5db", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem" }}>
              🔍 Nouvelle analyse
            </button>
            <button onClick={() => setVue("historique")}
              style={{ padding: "0.6rem 1.5rem", background: vue === "historique" ? "#1e3a5f" : "transparent", color: vue === "historique" ? "white" : "#374151", border: vue === "historique" ? "none" : "1px solid #d1d5db", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem" }}>
              📋 Historique
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1300px", margin: "2rem auto", padding: "0 1.5rem" }}>

        {vue === "historique" ? (
          /* --------------------------------------------------------
             VUE HISTORIQUE
          -------------------------------------------------------- */
          <div>
            <h2 style={{ color: "#1e3a5f", marginBottom: "1.5rem", fontSize: "1.4rem" }}>📋 Historique des analyses</h2>

            {/* FILTRES */}
            <div style={{ background: "white", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", color: "#6b7280", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Type de buffet</label>
                <select value={filtreType} onChange={(e) => setFiltreType(e.target.value)}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem", background: "white" }}>
                  <option value="">Tous</option>
                  <option value="petit-dejeuner">Petit-déjeuner</option>
                  <option value="dejeuner">Déjeuner</option>
                  <option value="diner">Dîner</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", color: "#6b7280", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Conformité</label>
                <select value={filtreConformite} onChange={(e) => setFiltreConformite(e.target.value)}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem", background: "white" }}>
                  <option value="">Tous</option>
                  <option value="conforme">Conforme</option>
                  <option value="non conforme">Non conforme</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", color: "#6b7280", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Date début</label>
                <input type="date" value={filtreDateDebut} onChange={(e) => setFiltreDateDebut(e.target.value)}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", color: "#6b7280", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Date fin</label>
                <input type="date" value={filtreDateFin} onChange={(e) => setFiltreDateFin(e.target.value)}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "0.9rem" }} />
              </div>
              <button onClick={() => { setFiltreType(""); setFiltreConformite(""); setFiltreDateDebut(""); setFiltreDateFin(""); }}
                style={{ padding: "0.5rem 1rem", background: "#f1f5f9", border: "1px solid #d1d5db", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", color: "#374151" }}>
                🔄 Réinitialiser
              </button>
              <button onClick={exporterExcel} disabled={historiqueTrie.length === 0}
                style={{ padding: "0.5rem 1.2rem", background: historiqueTrie.length === 0 ? "#94a3b8" : "#16a34a", color: "white", border: "none", borderRadius: "8px", cursor: historiqueTrie.length === 0 ? "not-allowed" : "pointer", fontWeight: "600", fontSize: "0.85rem", marginLeft: "auto" }}>
                📊 Exporter Excel
              </button>
            </div>

            {/* TABLEAU */}
            <div style={{ background: "white", borderRadius: "12px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                  <thead>
                    <tr style={{ background: "#1e3a5f", color: "white" }}>
                      {[
                        { label: "N°", col: "id" },
                        { label: "Date", col: "date" },
                        { label: "Heure", col: "heure" },
                        { label: "Type", col: "type_buffet" },
                        { label: "Étoiles", col: "etoiles" },
                        { label: "Conformité", col: "conformite" },
                        { label: "Stations conformes", col: null },
                        { label: "Insuffisants", col: null },
                        { label: "Excès", col: null },
                        { label: "Observations", col: null },
                        { label: "Actions", col: null },
                      ].map((col, i) => (
                        <th key={i} onClick={() => col.col && changerTri(col.col)}
                          style={{ padding: "0.9rem 0.8rem", textAlign: "left", fontWeight: "600", fontSize: "0.82rem", cursor: col.col ? "pointer" : "default", whiteSpace: "nowrap", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
                          {col.label}{col.col && iconeeTri(col.col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {historiqueTrie.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ padding: "3rem", textAlign: "center", color: "#9ca3af" }}>
                          Aucune analyse trouvée.
                        </td>
                      </tr>
                    ) : (
                      historiqueTrie.map((entry, index) => {
                        const conformes = entry.stations.filter(s => s.statut === "conforme").length;
                        const insuffisants = entry.stations.filter(s => s.statut === "insuffisant").length;
                        const exces = entry.stations.filter(s => s.statut === "exces").length;
                        return (
                          <tr key={entry.id} style={{ background: index % 2 === 0 ? "white" : "#fafbfc", borderBottom: "1px solid #f3f4f6" }}>
                            <td style={{ padding: "0.8rem", color: "#9ca3af", fontWeight: "600" }}>#{entry.id}</td>
                            <td style={{ padding: "0.8rem", fontWeight: "500" }}>{entry.date}</td>
                            <td style={{ padding: "0.8rem", color: "#6b7280" }}>{entry.heure}</td>
                            <td style={{ padding: "0.8rem" }}>
                              {entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" :
                                entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner"}
                            </td>
                            <td style={{ padding: "0.8rem" }}>{"⭐".repeat(parseInt(entry.etoiles))}</td>
                            <td style={{ padding: "0.8rem" }}>
                              <span style={{ padding: "0.25rem 0.75rem", borderRadius: "20px", fontSize: "0.78rem", fontWeight: "700", background: entry.conformite === "conforme" ? "#dcfce7" : "#fee2e2", color: entry.conformite === "conforme" ? "#16a34a" : "#dc2626" }}>
                                {entry.conformite === "conforme" ? "Conforme" : "Insuffisant"}
                              </span>
                            </td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#16a34a", fontWeight: "700" }}>{conformes}</td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#dc2626", fontWeight: "700" }}>{insuffisants}</td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: "#ea580c", fontWeight: "700" }}>{exces}</td>
                            <td style={{ padding: "0.8rem", color: "#6b7280", fontSize: "0.82rem", maxWidth: "200px" }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={entry.observations}>
                                {entry.observations}
                              </div>
                            </td>
                            <td style={{ padding: "0.8rem" }}>
                              <div style={{ display: "flex", gap: "0.4rem" }}>
                                {/* Bouton voir le détail */}
                                <button
                                  onClick={() => setAnalyseDetail(entry)}
                                  title="Voir le détail"
                                  style={{ background: "#eff6ff", color: "#2563eb", border: "none", borderRadius: "6px", padding: "0.3rem 0.6rem", cursor: "pointer", fontSize: "1rem" }}>
                                  👁️
                                </button>
                                {/* Bouton télécharger PDF */}
                                <button
                                  onClick={() => exporterPDFHistorique(entry)}
                                  title="Télécharger PDF"
                                  style={{ background: "#f0fdf4", color: "#16a34a", border: "none", borderRadius: "6px", padding: "0.3rem 0.6rem", cursor: "pointer", fontSize: "1rem" }}>
                                  📄
                                </button>
                                {/* Bouton supprimer */}
                                <button
                                  onClick={() => supprimerAnalyse(entry.id)}
                                  title="Supprimer"
                                  style={{ background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: "6px", padding: "0.3rem 0.6rem", cursor: "pointer", fontSize: "1rem" }}>
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pied de tableau */}
              {historiqueTrie.length > 0 && (
                <div style={{ padding: "0.8rem 1.5rem", background: "#f8faff", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "#6b7280" }}>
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
             VUE ANALYSE
          -------------------------------------------------------- */
          <div style={{ maxWidth: "850px", margin: "0 auto" }}>
            <h2 style={{ color: "#1e3a5f", marginBottom: "1.5rem", fontSize: "1.5rem", fontWeight: "800", textAlign: "center" }}>Nouvelle Analyse</h2>

            <div style={{ background: "white", borderRadius: "16px", padding: "2rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", marginBottom: "1.5rem" }}>

              {/* TYPE DE BUFFET — boutons radio style pills */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "700", color: "#1e3a5f", marginBottom: "0.6rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Type de buffet
                </label>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  {[
                    { val: "petit-dejeuner", label: "Petit-déjeuner" },
                    { val: "dejeuner", label: "Déjeuner" },
                    { val: "diner", label: "Dîner" },
                  ].map(opt => (
                    <button key={opt.val} onClick={() => setTypeBuffet(opt.val)} style={btnType(typeBuffet === opt.val)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* CLASSEMENT — boutons 4★ / 5★ */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "700", color: "#1e3a5f", marginBottom: "0.6rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Classement
                </label>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button onClick={() => setEtoiles("4")} style={btnEtoile("4")}>4★</button>
                  <button onClick={() => setEtoiles("5")} style={btnEtoile("5")}>5★</button>
                </div>
              </div>


              {/* ZONE UPLOAD MULTI-PHOTOS */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "700", color: "#1e3a5f", marginBottom: "0.6rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Photos du buffet
                </label>

                {/* Grille de photos + bouton ajouter */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "0.6rem" }}>
                  {/* Photos déjà sélectionnées */}
                  {apercus.map((apercu, index) => (
                    <div key={index} style={{ position: "relative" }}>
                      <img src={apercu} alt={`Photo ${index + 1}`}
                        style={{ width: "100%", height: "100px", objectFit: "cover", borderRadius: "8px", border: "2px solid #93c5fd" }} />
                      <span style={{ position: "absolute", top: "4px", left: "4px", background: "rgba(30,58,95,0.85)", color: "white", borderRadius: "10px", padding: "0.1rem 0.4rem", fontSize: "0.7rem", fontWeight: "600" }}>
                        {index + 1}
                      </span>
                      <button onClick={() => supprimerPhoto(index)}
                        style={{ position: "absolute", top: "4px", right: "4px", background: "#dc2626", color: "white", border: "none", borderRadius: "50%", width: "20px", height: "20px", cursor: "pointer", fontSize: "0.7rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        ✕
                      </button>
                    </div>
                  ))}

                  {/* Bouton + pour ajouter des photos — sans limite */}

                  <div onClick={() => document.getElementById("fileInput").click()}
                    style={{ height: "100px", border: "2px dashed #93c5fd", borderRadius: "8px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", background: "#f8faff", color: "#6b7280", gap: "0.3rem" }}>
                    <span style={{ fontSize: "1.5rem" }}>+</span>
                    <span style={{ fontSize: "0.75rem" }}>Ajouter</span>
                  </div>
                </div>

                <input id="fileInput" type="file" accept="image/*" multiple onChange={handleImages} style={{ display: "none" }} />

                {apercus.length === 0 && (
                  <p style={{ color: "#6b7280", fontSize: "0.85rem", marginTop: "0.5rem", fontWeight: "500" }}>
                    Prenez plusieurs photos sous différents angles pour une meilleure détection
                  </p>
                )}
              </div>

              {/* BOUTON ANALYSER */}
              <button onClick={analyser} disabled={images.length === 0 || chargement}
                style={{ width: "100%", padding: "1rem", background: (images.length === 0 || chargement) ? "#94a3b8" : "linear-gradient(135deg, #1e3a5f, #2d6a9f)", color: "white", border: "none", borderRadius: "10px", fontSize: "1rem", fontWeight: "600", cursor: (images.length === 0 || chargement) ? "not-allowed" : "pointer", letterSpacing: "0.3px" }}>
                {chargement ? `⏳ Analyse de ${images.length} photo(s) en cours...` : `🔍 Analyser le buffet`}
              </button>
            </div>

            {/* ERREUR */}
            {erreur && (
              <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", padding: "1rem", borderRadius: "10px", color: "#dc2626", marginBottom: "1.5rem" }}>
                ⚠️ {erreur}
              </div>
            )}

            {/* RÉSULTATS */}
            {resultat && (
              <div>
                {/* Bannière + stats côte à côte comme la maquette */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "stretch" }}>

                  {/* Bannière conformité */}
                  <div style={{ background: resultat.conformite_globale === "conforme" ? "#16a34a" : "#dc2626", padding: "1.2rem 1.5rem", borderRadius: "12px", color: "white" }}>
                    <div style={{ fontSize: "1.3rem", fontWeight: "700" }}>
                      {resultat.conformite_globale === "conforme" ? "✅ Conforme" : "❌ Non Conforme"}
                    </div>
                    {/* Score de conformité */}
                    <div style={{ fontSize: "2.5rem", fontWeight: "900", margin: "0.3rem 0" }}>
                      {resultat.score_conformite}%
                    </div>
                    <div style={{ opacity: 0.85, fontSize: "0.82rem" }}>{resultat.observations}</div>
                    <div style={{ opacity: 0.7, fontSize: "0.75rem", marginTop: "0.3rem" }}>
                      {resultat.nb_photos_analysees} photo(s) analysée(s)
                    </div>
                  </div>


                  {/* 3 compteurs */}
                  {stats && [
                    { label: "Conformes",    value: stats.conformes,    color: "#16a34a", bg: "#dcfce7" },
                    { label: "Insuffisants", value: stats.insuffisants, color: "#dc2626", bg: "#fee2e2" },
                    { label: "En excès",     value: stats.exces,        color: "#ea580c", bg: "#ffedd5" },
                  ].map((s, i) => (
                    <div key={i} style={{ background: s.bg, borderRadius: "12px", padding: "1rem 1.5rem", textAlign: "center", minWidth: "90px" }}>
                      <div style={{ fontSize: "2rem", fontWeight: "800", color: s.color }}>{s.value}</div>
                      <div style={{ color: s.color, fontWeight: "600", fontSize: "0.82rem" }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Bouton PDF */}
                <button onClick={exporterPDF}
                  style={{ width: "100%", padding: "0.8rem", background: "linear-gradient(135deg, #1e3a5f, #2d6a9f)", color: "white", border: "none", borderRadius: "10px", fontSize: "0.95rem", fontWeight: "600", cursor: "pointer", marginBottom: "1.5rem" }}>
                  📄 Exporter en PDF
                </button>

                {/* Tableau détaillé */}
                <div style={{ background: "white", borderRadius: "12px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
                  <div style={{ padding: "1rem 1.5rem", background: "#1e3a5f", color: "white" }}>
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>📊 Détail par station</h3>
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                    <thead>
                      <tr style={{ background: "#f8faff" }}>
                        {["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"].map(h => (
                          <th key={h} style={{ padding: "0.8rem 1rem", textAlign: "center", color: "#374151", fontWeight: "600", fontSize: "0.82rem", borderBottom: "2px solid #e5e7eb" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {resultat.stations && resultat.stations.map((station, index) => {
                        const s = couleurStatut(station.statut);
                        return (
                          <tr key={index} style={{ background: index % 2 === 0 ? "white" : "#fafbfc", borderBottom: "1px solid #f3f4f6" }}>
                            <td style={{ padding: "0.7rem 1rem", fontWeight: "500", color: "#1f2937" }}>{station.nom}</td>
                            <td style={{ padding: "0.7rem", textAlign: "center", fontWeight: "700", color: "#1e3a5f" }}>{station.presents}</td>
                            <td style={{ padding: "0.7rem", textAlign: "center", color: "#6b7280" }}>{station.requis}</td>
                            <td style={{ padding: "0.7rem", textAlign: "center", color: station.manquants > 0 ? "#dc2626" : "#6b7280", fontWeight: station.manquants > 0 ? "700" : "400" }}>{station.manquants}</td>
                            <td style={{ padding: "0.7rem", textAlign: "center", color: station.supplementaires > 0 ? "#ea580c" : "#6b7280", fontWeight: station.supplementaires > 0 ? "700" : "400" }}>{station.supplementaires}</td>
                            <td style={{ padding: "0.7rem", textAlign: "center" }}>
                              <span style={{ background: s.bg, color: s.color, padding: "0.25rem 0.75rem", borderRadius: "20px", fontSize: "0.78rem", fontWeight: "700" }}>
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

      {/* --------------------------------------------------------
          MODAL DÉTAIL D'UNE ANALYSE (icône 👁️)
      -------------------------------------------------------- */}
      {analyseDetail && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
          onClick={() => setAnalyseDetail(null)}>
          <div style={{ background: "white", borderRadius: "16px", padding: "2rem", maxWidth: "800px", width: "90%", maxHeight: "80vh", overflow: "auto" }}
            onClick={e => e.stopPropagation()}>

            {/* En-tête modal */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ margin: 0, color: "#1e3a5f" }}>
                  Analyse #{analyseDetail.id} — {analyseDetail.date} à {analyseDetail.heure}
                </h3>
                <p style={{ margin: "0.3rem 0 0", color: "#6b7280", fontSize: "0.9rem" }}>
                  {analyseDetail.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" :
                    analyseDetail.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner"} •
                  {"⭐".repeat(parseInt(analyseDetail.etoiles))}
                </p>
              </div>
              <button onClick={() => setAnalyseDetail(null)}
                style={{ background: "#f1f5f9", border: "none", borderRadius: "8px", padding: "0.5rem 1rem", cursor: "pointer", fontSize: "1rem" }}>
                ✕ Fermer
              </button>
            </div>

            {/* Statut */}
            <div style={{ background: analyseDetail.conformite === "conforme" ? "#dcfce7" : "#fee2e2", padding: "0.8rem 1rem", borderRadius: "8px", marginBottom: "1rem", color: analyseDetail.conformite === "conforme" ? "#16a34a" : "#dc2626", fontWeight: "600" }}>
              {analyseDetail.conformite === "conforme" ? "✅ Conforme" : "❌ Non conforme"} — {analyseDetail.observations}
            </div>

            {/* Tableau des stations */}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
              <thead>
                <tr style={{ background: "#1e3a5f", color: "white" }}>
                  {["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"].map(h => (
                    <th key={h} style={{ padding: "0.7rem 0.8rem", textAlign: "center", fontWeight: "600", fontSize: "0.82rem" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analyseDetail.stations.map((station, index) => {
                  const s = couleurStatut(station.statut);
                  return (
                    <tr key={index} style={{ background: index % 2 === 0 ? "white" : "#fafbfc", borderBottom: "1px solid #f3f4f6" }}>
                      <td style={{ padding: "0.6rem 0.8rem", fontWeight: "500" }}>{station.nom}</td>
                      <td style={{ padding: "0.6rem", textAlign: "center", fontWeight: "700", color: "#1e3a5f" }}>{station.presents}</td>
                      <td style={{ padding: "0.6rem", textAlign: "center", color: "#6b7280" }}>{station.requis}</td>
                      <td style={{ padding: "0.6rem", textAlign: "center", color: station.manquants > 0 ? "#dc2626" : "#6b7280", fontWeight: station.manquants > 0 ? "700" : "400" }}>{station.manquants}</td>
                      <td style={{ padding: "0.6rem", textAlign: "center", color: station.supplementaires > 0 ? "#ea580c" : "#6b7280" }}>{station.supplementaires}</td>
                      <td style={{ padding: "0.6rem", textAlign: "center" }}>
                        <span style={{ background: s.bg, color: s.color, padding: "0.2rem 0.6rem", borderRadius: "20px", fontSize: "0.78rem", fontWeight: "700" }}>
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
  );
}

export default App;