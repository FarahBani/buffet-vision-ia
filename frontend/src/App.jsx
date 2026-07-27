// ============================================================
// APP.JSX — Frontend React — Buffet Vision IA v3 (Design Pro)
// Wizard par groupes de stations + historique
// Design : palette médina Hotels & Resorts (bleu marine / or)
// ============================================================

import { useState, useEffect } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

// ============================================================
// PALETTE DE COULEURS — Identité médina Hotels & Resorts
// ============================================================
const COLORS = {
  navy: "#1B3A6B",       // Bleu marine principal (marque)
  navyDark: "#142D54",   // Bleu marine hover
  navyLight: "#f0f4f9",  // Fond bleu très clair
  gold: "#B08D57",       // Or/beige (accent luxe, étoiles)
  goldLight: "#faf7f2",  // Fond or très clair
  slate900: "#0f172a",
  slate700: "#334155",
  slate600: "#475569",
  slate500: "#64748b",
  slate400: "#94a3b8",
  slate300: "#cbd5e1",
  slate200: "#e2e8f0",
  slate100: "#f1f5f9",
  slate50: "#f8fafc",
  white: "#ffffff",
  green: "#16a34a",
  greenBg: "#dcfce7",
  red: "#dc2626",
  redBg: "#fee2e2",
  orange: "#ea580c",
  orangeBg: "#ffedd5",
};

// ============================================================
// ICÔNES VECTORIELLES SVG — remplacent les emojis
// ============================================================
const IconSparkles = ({ size = 16, style = {} }) => (
  <svg style={{ width: size, height: size, marginRight: 8, verticalAlign: "middle", display: "inline-block", ...style }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z" />
  </svg>
);

const IconCamera = ({ size = 32, color = COLORS.slate400 }) => (
  <svg style={{ width: size, height: size, color, marginBottom: 8 }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);

const IconHistory = ({ size = 15 }) => (
  <svg style={{ width: size, height: size, marginRight: 6, verticalAlign: "middle", display: "inline-block" }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </svg>
);

const IconStar = ({ filled, size = 14 }) => (
  <svg style={{ width: size, height: size, color: filled ? COLORS.gold : COLORS.slate300, fill: filled ? COLORS.gold : "none", marginRight: 2 }}
    viewBox="0 0 24 24">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const IconCheck = ({ size = 16, color = COLORS.green }) => (
  <svg style={{ width: size, height: size, color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconX = ({ size = 16, color = COLORS.red }) => (
  <svg style={{ width: size, height: size, color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconArrowRight = ({ size = 16 }) => (
  <svg style={{ width: size, height: size, marginLeft: 6, verticalAlign: "middle", display: "inline-block" }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
  </svg>
);

const IconFlag = ({ size = 16 }) => (
  <svg style={{ width: size, height: size, marginRight: 6, verticalAlign: "middle", display: "inline-block" }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

const IconDownload = ({ size = 16 }) => (
  <svg style={{ width: size, height: size, marginRight: 6, verticalAlign: "middle", display: "inline-block" }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const IconEye = ({ size = 15 }) => (
  <svg style={{ width: size, height: size }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
  </svg>
);

const IconTrash = ({ size = 15 }) => (
  <svg style={{ width: size, height: size }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const IconRefresh = ({ size = 14 }) => (
  <svg style={{ width: size, height: size, marginRight: 6, verticalAlign: "middle", display: "inline-block" }}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

// ============================================================
// GROUPES DE STATIONS PAR TYPE DE BUFFET
// Chaque groupe = une étape du wizard avec ses stations
// ============================================================
const GROUPES_PAR_TYPE = {
  "petit-dejeuner": [
    { nom: "Froid & Charcuterie",   stations: ["Charcuterie", "Fromage", "Beurre"] },
    { nom: "Confitures & Laitiers", stations: ["Confiture", "Yaourt", "Compotes"] },
    { nom: "Boulangerie",           stations: ["Pain", "Pain toast", "Viennoiserie", "Cake"] },
    { nom: "Chaud",                 stations: ["Omelette", "Oeufs à la coque", "Saucisse", "Entrées chaudes"] },
    { nom: "Salades & Crudités",    stations: ["Salades crudités", "Salades composées", "Assaisonnements"] },
    { nom: "Boissons & Fruits",     stations: ["Jus frais", "Jus concentrés", "Fruits", "Salades de fruits"] },
    { nom: "Céréales & Divers",     stations: ["Cornflakes", "Sorgho", "Fruits séchés", "Coin tunisien"] },
    { nom: "Show & Corner",         stations: ["Show cooking", "Sandwich corner", "Crêpes/Gaufres/Pancake"] },
  ],
  "dejeuner": [
    { nom: "Entrées",          stations: ["Soupes", "Entrées chaudes"] },
    { nom: "Plats chauds",     stations: ["Suites", "Garnitures", "Grillades", "Spécialité tunisienne"] },
    { nom: "Show & Spécial",   stations: ["Show cooking", "Découpage", "Plats végétariens"] },
    { nom: "Fast",             stations: ["Pizza", "Pâtes", "Sandwich corner", "Enfant"] },
    { nom: "Salades",          stations: ["Salades crudités", "Salades composées", "Assaisonnements salades", "Condiments"] },
    { nom: "Desserts",         stations: ["Pâtisserie", "Fruits", "Pain"] },
  ],
  "diner": [
    { nom: "Entrées",          stations: ["Soupes", "Entrées chaudes"] },
    { nom: "Plats chauds",     stations: ["Suites", "Garnitures", "Grillades", "Spécialité tunisienne"] },
    { nom: "Show & Spécial",   stations: ["Show cooking", "Découpage", "Plats végétariens"] },
    { nom: "Fast",             stations: ["Pizza", "Pâtes", "Sandwich corner", "Enfant"] },
    { nom: "Salades",          stations: ["Salades crudités", "Salades composées", "Assaisonnements salades", "Condiments", "Miroirs"] },
    { nom: "Fromages",         stations: ["Fromage"] },
    { nom: "Desserts",         stations: ["Pâtisserie", "Fruits", "Pain"] },
  ]
};

// ============================================================
// COMPOSANT PRINCIPAL
// ============================================================
function App() {

  // ------------------------------------------------------------
  // ÉTATS GLOBAUX
  // ------------------------------------------------------------
  const [vue, setVue] = useState("accueil");      // accueil / wizard / resultats / historique
  const [typeBuffet, setTypeBuffet] = useState("petit-dejeuner");
  const [etoiles, setEtoiles] = useState("4");

  // ------------------------------------------------------------
  // ÉTATS WIZARD
  // ------------------------------------------------------------
  const [etapeActuelle, setEtapeActuelle] = useState(0);        // Index groupe actuel
  const [stationsAnalysees, setStationsAnalysees] = useState({}); // {nom: résultat}
  const [imagesGroupe, setImagesGroupe] = useState([]);          // Photos groupe actuel
  const [apercusGroupe, setApercusGroupe] = useState([]);        // Aperçus groupe actuel
  const [analyseEnCours, setAnalyseEnCours] = useState(false);   // IA en cours
  const [groupeAnalyse, setGroupeAnalyse] = useState(false);     // Groupe OK
  const [totalPhotos, setTotalPhotos] = useState(0);             // Compteur total photos

  // ------------------------------------------------------------
  // ÉTATS RÉSULTATS ET ERREURS
  // ------------------------------------------------------------
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

  // ------------------------------------------------------------
  // ÉTATS HISTORIQUE ET FILTRES
  // ------------------------------------------------------------
  const [historique, setHistorique] = useState([]);
  const [filtreType, setFiltreType] = useState("");
  const [filtreConformite, setFiltreConformite] = useState("");
  const [filtreDateDebut, setFiltreDateDebut] = useState("");
  const [filtreDateFin, setFiltreDateFin] = useState("");
  const [triColonne, setTriColonne] = useState("date");
  const [triOrdre, setTriOrdre] = useState("desc");
  const [analyseDetail, setAnalyseDetail] = useState(null);     // Modal détail

  // Groupes et groupe courant selon le type de buffet
  const groupes = GROUPES_PAR_TYPE[typeBuffet] || [];
  const groupeCourant = groupes[etapeActuelle];
  const progression = Math.round((etapeActuelle / groupes.length) * 100);

  // ------------------------------------------------------------
  // CHARGER L'HISTORIQUE DEPUIS LE BACKEND
  // Appelé quand on ouvre la vue historique ou change un filtre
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
  // DÉMARRER LE WIZARD
  // Réinitialise tous les états du wizard
  // ------------------------------------------------------------
  const demarrerWizard = () => {
    setEtapeActuelle(0);
    setStationsAnalysees({});
    setImagesGroupe([]);
    setApercusGroupe([]);
    setTotalPhotos(0);
    setGroupeAnalyse(false);
    setErreur(null);
    setVue("wizard");
  };

  // ------------------------------------------------------------
  // GESTION DES IMAGES DU GROUPE COURANT
  // ------------------------------------------------------------
  const handleImagesGroupe = (e) => {
    const fichiers = Array.from(e.target.files);
    setImagesGroupe(prev => [...prev, ...fichiers]);
    setApercusGroupe(prev => [...prev, ...fichiers.map(f => URL.createObjectURL(f))]);
    setGroupeAnalyse(false); // Réinitialiser si on ajoute des photos
  };

  const supprimerPhotoGroupe = (index) => {
    setImagesGroupe(imagesGroupe.filter((_, i) => i !== index));
    setApercusGroupe(apercusGroupe.filter((_, i) => i !== index));
  };

  // ------------------------------------------------------------
  // ANALYSER LE GROUPE COURANT
  // Envoie les photos + liste des stations au backend
  // ------------------------------------------------------------
  const analyserGroupe = async () => {
    if (imagesGroupe.length === 0) return;

    setAnalyseEnCours(true);
    setErreur(null);

    const formData = new FormData();
    imagesGroupe.forEach(img => formData.append("images", img));
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    formData.append("stations_groupe", JSON.stringify(groupeCourant.stations));

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/analyser-station",
        formData
      );

      // Sauvegarder les résultats de toutes les stations du groupe
      const nouveauxResultats = {};
      response.data.forEach(stationResultat => {
        nouveauxResultats[stationResultat.nom] = stationResultat;
      });

      setStationsAnalysees(prev => ({ ...prev, ...nouveauxResultats }));
      setTotalPhotos(prev => prev + imagesGroupe.length);
      setGroupeAnalyse(true);

    } catch (err) {
      setErreur(`Erreur analyse ${groupeCourant.nom}. Réessayez.`);
    } finally {
      setAnalyseEnCours(false);
    }
  };

  // ------------------------------------------------------------
  // PASSER UN GROUPE (sans photo)
  // La station apparaîtra comme insuffisante dans le rapport
  // ------------------------------------------------------------
  const passerGroupe = () => allerGroupeSuivant();

  // ------------------------------------------------------------
  // ALLER AU GROUPE SUIVANT OU FINALISER
  // ------------------------------------------------------------
  const allerGroupeSuivant = () => {
    setImagesGroupe([]);
    setApercusGroupe([]);
    setGroupeAnalyse(false);
    setErreur(null);

    if (etapeActuelle < groupes.length - 1) {
      setEtapeActuelle(prev => prev + 1);
    } else {
      finaliserAnalyse();
    }
  };

  // ------------------------------------------------------------
  // FINALISER L'ANALYSE COMPLÈTE
  // Envoie toutes les stations analysées au backend pour sauvegarde
  // ------------------------------------------------------------
  const finaliserAnalyse = async () => {
    setChargement(true);
    setErreur(null);

    const formData = new FormData();
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    formData.append("stations_json", JSON.stringify(Object.values(stationsAnalysees)));

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/finaliser-analyse",
        formData
      );
      setResultat(response.data);
      setVue("resultats");
    } catch (err) {
      setErreur("Erreur lors de la finalisation. Réessayez.");
    } finally {
      setChargement(false);
    }
  };

  // ------------------------------------------------------------
  // COULEUR ET LABEL SELON LE STATUT D'UNE STATION
  // ------------------------------------------------------------
  const couleurStatut = (statut) => {
    if (statut === "conforme")    return { bg: COLORS.greenBg, color: COLORS.green, label: "Conforme" };
    if (statut === "insuffisant") return { bg: COLORS.redBg, color: COLORS.red, label: "Insuffisant" };
    if (statut === "exces")       return { bg: COLORS.orangeBg, color: COLORS.orange, label: "Excès" };
    return { bg: COLORS.slate100, color: COLORS.slate500, label: statut };
  };

  // Statistiques rapides du résultat
  const stats = resultat && resultat.stations ? {
    conformes:    resultat.stations.filter(s => s.statut === "conforme").length,
    insuffisants: resultat.stations.filter(s => s.statut === "insuffisant").length,
    exces:        resultat.stations.filter(s => s.statut === "exces").length,
  } : null;

  // ------------------------------------------------------------
  // EXPORT PDF — Résultat de l'analyse en cours
  // ------------------------------------------------------------
  const exporterPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(27, 58, 107);
    doc.text("Buffet Vision IA — Rapport de conformité", 14, 20);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Type : ${resultat.type_buffet} | Classement : ${resultat.classement}`, 14, 35);
    doc.text(`Date : ${new Date().toLocaleDateString("fr-FR")}`, 14, 43);
    doc.setFontSize(14);
    doc.setTextColor(
      resultat.conformite_globale === "conforme" ? 22 : 220,
      resultat.conformite_globale === "conforme" ? 163 : 38,
      resultat.conformite_globale === "conforme" ? 74 : 38
    );
    doc.text(`Conformité : ${resultat.conformite_globale.toUpperCase()} — ${resultat.score_conformite}%`, 14, 55);
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Observations : ${resultat.observations}`, 14, 63, { maxWidth: 180 });
    autoTable(doc, {
      startY: 75,
      head: [["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"]],
      body: resultat.stations.map(s => [
        s.nom, s.presents, s.requis, s.manquants, s.supplementaires, s.statut.toUpperCase()
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [27, 58, 107], textColor: 255 },
      didParseCell: (data) => {
        if (data.column.index === 5 && data.section === "body") {
          const val = data.cell.raw;
          if (val === "CONFORME")    data.cell.styles.textColor = [22, 163, 74];
          if (val === "INSUFFISANT") data.cell.styles.textColor = [220, 38, 38];
          if (val === "EXCES")       data.cell.styles.textColor = [234, 88, 12];
        }
      },
    });
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("Généré par Buffet Vision IA — médina Hotels & Resorts", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-buffet-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // ------------------------------------------------------------
  // EXPORT PDF — Depuis l'historique
  // ------------------------------------------------------------
  const exporterPDFHistorique = (entry) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(27, 58, 107);
    doc.text("Buffet Vision IA — Rapport de conformité", 14, 20);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Type : ${entry.type_buffet} | ${entry.etoiles} étoiles`, 14, 35);
    doc.text(`Date : ${entry.date} à ${entry.heure}`, 14, 43);
    doc.setFontSize(14);
    doc.setTextColor(
      entry.conformite === "conforme" ? 22 : 220,
      entry.conformite === "conforme" ? 163 : 38,
      entry.conformite === "conforme" ? 74 : 38
    );
    doc.text(`Conformité : ${entry.conformite.toUpperCase()} — ${entry.score_conformite}%`, 14, 55);
    autoTable(doc, {
      startY: 68,
      head: [["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"]],
      body: entry.stations.map(s => [
        s.nom, s.presents, s.requis, s.manquants, s.supplementaires, s.statut.toUpperCase()
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [27, 58, 107], textColor: 255 },
    });
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("Généré par Buffet Vision IA — médina Hotels & Resorts", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-${entry.id}-${entry.date}.pdf`);
  };

  // ------------------------------------------------------------
  // EXPORT EXCEL — Historique filtré
  // ------------------------------------------------------------
  const exporterExcel = () => {
    const donnees = historiqueTrie.map(entry => ({
      "N°": entry.id,
      "Date": entry.date,
      "Heure": entry.heure,
      "Type": entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" :
              entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner",
      "Classement": `${entry.etoiles} étoiles`,
      "Conformité": entry.conformite === "conforme" ? "Conforme" : "Non conforme",
      "Score %": entry.score_conformite,
      "Conformes": entry.stations.filter(s => s.statut === "conforme").length,
      "Insuffisants": entry.stations.filter(s => s.statut === "insuffisant").length,
      "Observations": entry.observations,
    }));
    const ws = XLSX.utils.json_to_sheet(donnees);
    ws["!cols"] = [
      { wch: 5 }, { wch: 12 }, { wch: 10 }, { wch: 15 }, { wch: 12 },
      { wch: 14 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 50 }
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Historique Buffet");
    saveAs(
      new Blob([XLSX.write(wb, { bookType: "xlsx", type: "array" })], { type: "application/octet-stream" }),
      `historique-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  // ------------------------------------------------------------
  // STYLE COMMUN — Boutons de sélection (type buffet / étoiles)
  // ------------------------------------------------------------
  const btnType = (actif) => ({
    padding: "0.6rem 1rem",
    borderRadius: "8px",
    fontSize: "0.8rem",
    fontWeight: "600",
    cursor: "pointer",
    textAlign: "center",
    border: actif ? `1px solid ${COLORS.navy}` : `1px solid ${COLORS.slate200}`,
    background: actif ? COLORS.navyLight : COLORS.white,
    color: actif ? COLORS.navy : COLORS.slate700,
    transition: "all 0.15s",
  });

  // Label de section (petits titres en majuscules)
  const sectionLabel = {
    display: "block", fontSize: "0.7rem", fontWeight: "700", color: COLORS.slate500,
    textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.6rem",
  };

  // Carte blanche standard
  const card = {
    background: COLORS.white,
    border: `1px solid ${COLORS.slate200}`,
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
  };

  // ============================================================
  // RENDU — Interface utilisateur
  // ============================================================
  return (
    <div style={{ minHeight: "100vh", background: COLORS.slate50, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", color: COLORS.slate900 }}>

      {/* --------------------------------------------------------
          HEADER — Logo médina Hotels & Resorts + Navigation
      -------------------------------------------------------- */}
      <header style={{
        background: COLORS.white, borderBottom: `1px solid ${COLORS.slate200}`,
        padding: "1rem 2rem", display: "flex", alignItems: "center",
        justifyContent: "space-between", position: "sticky", top: 0, zIndex: 50,
      }}>
        {/* Logo officiel + séparateur + badge produit */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <img
            src="/logo-medina.png"
            alt="médina Hotels & Resorts"
            style={{ height: "62px", width: "auto", objectFit: "contain" }}
          />
          <div style={{ height: "24px", width: "1px", background: COLORS.slate200 }} />
          <span style={{
            background: COLORS.slate100, border: `1px solid ${COLORS.slate300}`,
            color: COLORS.slate700, fontSize: "0.68rem", fontWeight: "600",
            padding: "0.25rem 0.6rem", borderRadius: "6px",
          }}>
            Buffet Vision IA
          </span>
        </div>

        {/* Navigation */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <button
            onClick={() => setVue("accueil")}
            style={{
              padding: "0.5rem 1rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "600",
              cursor: "pointer",
              border: ["accueil", "wizard", "resultats"].includes(vue) ? `1px solid ${COLORS.navy}` : `1px solid ${COLORS.slate300}`,
              background: ["accueil", "wizard", "resultats"].includes(vue) ? COLORS.navy : COLORS.white,
              color: ["accueil", "wizard", "resultats"].includes(vue) ? COLORS.white : COLORS.slate700,
              transition: "all 0.15s",
            }}>
            + Nouvelle analyse
          </button>
          <button
            onClick={() => setVue("historique")}
            style={{
              padding: "0.5rem 1rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "600",
              cursor: "pointer", display: "flex", alignItems: "center",
              border: vue === "historique" ? `1px solid ${COLORS.navy}` : `1px solid ${COLORS.slate300}`,
              background: vue === "historique" ? COLORS.navy : COLORS.white,
              color: vue === "historique" ? COLORS.white : COLORS.slate700,
            }}>
            <IconHistory />
            Historique
          </button>
        </div>
      </header>

      <div style={{ maxWidth: "1300px", margin: "2rem auto", padding: "0 1.5rem" }}>

        {/* ======================================================
            VUE ACCUEIL — Choix type buffet + classement
        ====================================================== */}
        {vue === "accueil" && (
          <div style={{ maxWidth: "700px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <h1 style={{ fontSize: "1.3rem", fontWeight: "700", color: COLORS.slate900, margin: "0 0 0.25rem" }}>
                Nouvelle Analyse de Buffet
              </h1>
              <p style={{ fontSize: "0.8rem", color: COLORS.slate500, margin: 0 }}>
                Sélectionnez la prestation et le niveau d'exigence avant de commencer l'inspection
              </p>
            </div>

            <div style={card}>

              {/* 1. Type de buffet */}
              <div style={{ marginBottom: "1.3rem" }}>
                <span style={sectionLabel}>1. Type de buffet</span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.6rem" }}>
                  {[
                    { val: "petit-dejeuner", label: "Petit-déjeuner" },
                    { val: "dejeuner",       label: "Déjeuner" },
                    { val: "diner",          label: "Dîner" },
                  ].map(opt => (
                    <button key={opt.val} onClick={() => setTypeBuffet(opt.val)} style={btnType(typeBuffet === opt.val)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Classement (étoiles) */}
              <div style={{ marginBottom: "1.3rem" }}>
                <span style={sectionLabel}>2. Norme d'établissement</span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem" }}>
                  {[
                    { val: "4", label: "4 Étoiles", count: 4 },
                    { val: "5", label: "5 Étoiles Luxe", count: 5 },
                  ].map(item => (
                    <button
                      key={item.val}
                      onClick={() => setEtoiles(item.val)}
                      style={{
                        padding: "0.75rem", borderRadius: "8px", cursor: "pointer", textAlign: "left",
                        border: etoiles === item.val ? `1px solid ${COLORS.gold}` : `1px solid ${COLORS.slate200}`,
                        background: etoiles === item.val ? COLORS.goldLight : COLORS.white,
                      }}>
                      <div style={{ display: "flex", marginBottom: "0.25rem" }}>
                        {[...Array(item.count)].map((_, i) => <IconStar key={i} filled />)}
                      </div>
                      <div style={{ fontSize: "0.78rem", fontWeight: "700", color: etoiles === item.val ? COLORS.navy : COLORS.slate700 }}>
                        {item.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Résumé des groupes à analyser */}
              <div style={{ marginBottom: "1.5rem" }}>
                <span style={sectionLabel}>3. Périmètre du contrôle ({groupes.length} groupes)</span>
                <div style={{ background: COLORS.slate50, border: `1px solid ${COLORS.slate200}`, borderRadius: "8px", padding: "0.9rem 1.1rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                    {groupes.map((g, i) => (
                      <div key={i} style={{ fontSize: "0.72rem", color: COLORS.slate600 }}>
                        <span style={{ fontWeight: "600", color: COLORS.slate900 }}>{i + 1}. {g.nom} : </span>
                        {g.stations.join(", ")}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bouton démarrer */}
              <button
                onClick={demarrerWizard}
                style={{
                  width: "100%", padding: "0.85rem", background: COLORS.navy, color: COLORS.white,
                  border: "none", borderRadius: "8px", fontSize: "0.85rem", fontWeight: "600",
                  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                <IconSparkles />
                Démarrer l'analyse groupe par groupe
              </button>
            </div>
          </div>
        )}

        {/* ======================================================
            VUE WIZARD — Groupe par groupe
        ====================================================== */}
        {vue === "wizard" && groupeCourant && (
          <div style={{ maxWidth: "780px", margin: "0 auto" }}>

            {/* Barre d'onglets horizontale — un onglet par groupe, soulignement sur l'étape active */}
            <div style={{ display: "flex", gap: "1.8rem", borderBottom: `1px solid ${COLORS.slate200}`, marginBottom: "1.5rem", overflowX: "auto" }}>
              {groupes.map((g, i) => (
                <div
                  key={i}
                  title={g.nom}
                  style={{
                    paddingBottom: "0.7rem",
                    whiteSpace: "nowrap",
                    fontSize: "0.78rem",
                    fontWeight: i === etapeActuelle ? "700" : "500",
                    color: i === etapeActuelle ? COLORS.navy : COLORS.slate400,
                    borderBottom: i === etapeActuelle ? `2px solid ${COLORS.navy}` : "2px solid transparent",
                    marginBottom: "-1px",
                    cursor: "default",
                  }}>
                  {i + 1}. {g.nom}
                </div>
              ))}
            </div>

            {/* Garde-fou rate limit */}
            {totalPhotos >= 12 && (
              <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: "8px", padding: "0.7rem 1rem", marginBottom: "1rem" }}>
                <p style={{ margin: 0, color: "#92400e", fontSize: "0.78rem", fontWeight: "600" }}>
                  {totalPhotos} photos analysées — vous approchez la limite de requêtes IA par minute. L'analyse peut prendre plus de temps.
                </p>
              </div>
            )}

            {/* Carte du groupe courant */}
            <div style={card}>

              {/* Titre et badges de stations */}
              <div style={{ textAlign: "center", marginBottom: "1.3rem" }}>
                <span style={{
                  background: COLORS.navyLight, color: COLORS.navy, fontSize: "0.65rem", fontWeight: "700",
                  padding: "0.2rem 0.55rem", borderRadius: "4px", textTransform: "uppercase",
                }}>
                  Étape {etapeActuelle + 1} sur {groupes.length}
                </span>
                <h2 style={{ fontSize: "1.15rem", fontWeight: "700", color: COLORS.slate900, margin: "0.5rem 0 0.25rem" }}>
                  Inspection : Groupe {groupeCourant.nom}
                </h2>
                <p style={{ fontSize: "0.78rem", color: COLORS.slate500, margin: "0 0 0.6rem" }}>
                  Stations requises pour la conformité :
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", justifyContent: "center" }}>
                  {groupeCourant.stations.map(s => (
                    <span key={s} style={{
                      background: COLORS.slate100, border: `1px solid ${COLORS.slate300}`, color: COLORS.slate700,
                      fontSize: "0.72rem", fontWeight: "500", padding: "0.2rem 0.55rem", borderRadius: "4px",
                    }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Résultats après analyse du groupe */}
              {groupeAnalyse && (
                <div style={{ marginBottom: "1.3rem" }}>
                  {groupeCourant.stations.map(nomStation => {
                    const res = stationsAnalysees[nomStation];
                    if (!res) return null;
                    const s = couleurStatut(res.statut);
                    return (
                      <div key={nomStation} style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        padding: "0.55rem 0.9rem", background: s.bg, borderRadius: "8px", marginBottom: "0.4rem"
                      }}>
                        <span style={{ fontWeight: "600", color: COLORS.slate900, fontSize: "0.82rem" }}>{nomStation}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                          <span style={{ color: COLORS.slate500, fontSize: "0.75rem" }}>{res.presents}/{res.requis} éléments</span>
                          <span style={{
                            display: "flex", alignItems: "center", gap: "4px",
                            background: s.color, color: "white", padding: "0.18rem 0.55rem", borderRadius: "12px",
                            fontSize: "0.7rem", fontWeight: "700",
                          }}>
                            {res.statut === "conforme" ? <IconCheck size={11} color="white" /> : <IconX size={11} color="white" />}
                            {s.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Zone upload photos (visible avant analyse) */}
              {!groupeAnalyse && (
                <div style={{ marginBottom: "1.3rem" }}>

                  {/* Aperçus déjà ajoutés */}
                  {apercusGroupe.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: "0.55rem", marginBottom: "0.8rem" }}>
                      {apercusGroupe.map((apercu, index) => (
                        <div key={index} style={{ position: "relative" }}>
                          <img src={apercu} alt={`Photo ${index + 1}`}
                            style={{ width: "100%", height: "80px", objectFit: "cover", borderRadius: "6px", border: `1px solid ${COLORS.slate300}` }} />
                          <button onClick={() => supprimerPhotoGroupe(index)}
                            style={{ position: "absolute", top: "3px", right: "3px", background: COLORS.red, color: "white", border: "none", borderRadius: "50%", width: "18px", height: "18px", cursor: "pointer", fontSize: "0.65rem" }}>
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dropzone */}
                  <div
                    onClick={() => document.getElementById("fileInputGroupe").click()}
                    style={{
                      border: `2px dashed ${COLORS.slate300}`, borderRadius: "8px", padding: "1.6rem",
                      textAlign: "center", background: COLORS.slate50, cursor: "pointer",
                    }}>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <IconCamera />
                    </div>
                    <div style={{ fontSize: "0.78rem", fontWeight: "600", color: COLORS.slate700 }}>
                      Glissez vos photos ici ou cliquez pour parcourir
                    </div>
                    <div style={{ fontSize: "0.68rem", color: COLORS.slate400, marginTop: "0.25rem" }}>
                      Prenez plusieurs angles des stations pour maximiser la précision IA (JPG, PNG)
                    </div>
                  </div>
                  <input id="fileInputGroupe" type="file" accept="image/*" multiple onChange={handleImagesGroupe} style={{ display: "none" }} />
                </div>
              )}

              {/* Message d'erreur */}
              {erreur && (
                <div style={{ background: COLORS.redBg, padding: "0.7rem", borderRadius: "8px", color: COLORS.red, marginBottom: "1rem", fontSize: "0.78rem" }}>
                  {erreur}
                </div>
              )}

              {/* Boutons d'action */}
              <div style={{ display: "flex", gap: "0.7rem" }}>

                {/* Bouton analyser ce groupe */}
                {!groupeAnalyse && (
                  <button
                    onClick={analyserGroupe}
                    disabled={imagesGroupe.length === 0 || analyseEnCours}
                    style={{
                      flex: 1, padding: "0.75rem",
                      background: (imagesGroupe.length === 0 || analyseEnCours) ? COLORS.slate400 : COLORS.navy,
                      color: "white", border: "none", borderRadius: "8px",
                      fontSize: "0.82rem", fontWeight: "600",
                      cursor: (imagesGroupe.length === 0 || analyseEnCours) ? "not-allowed" : "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                    {analyseEnCours ? "Analyse en cours..." : `Lancer l'analyse du Groupe ${groupeCourant.nom}`}
                  </button>
                )}

                {/* Bouton groupe suivant (après analyse) */}
                {groupeAnalyse && (
                  <button onClick={allerGroupeSuivant}
                    style={{
                      flex: 1, padding: "0.75rem", background: COLORS.green, color: "white", border: "none",
                      borderRadius: "8px", fontSize: "0.82rem", fontWeight: "600", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                    {etapeActuelle < groupes.length - 1 ? <>Groupe suivant<IconArrowRight /></> : "Voir le rapport final"}
                  </button>
                )}

                {/* Bouton passer ce groupe */}
                {!groupeAnalyse && (
                  <button onClick={passerGroupe}
                    style={{
                      padding: "0.75rem 1.3rem", background: COLORS.white, border: `1px solid ${COLORS.slate300}`,
                      borderRadius: "8px", cursor: "pointer", color: COLORS.slate600, fontSize: "0.8rem", fontWeight: "600",
                      whiteSpace: "nowrap",
                    }}>
                    Passer ce groupe
                  </button>
                )}
              </div>

              {/* Récapitulatif des stations déjà analysées */}
              {Object.keys(stationsAnalysees).length > 0 && (
                <div style={{ marginTop: "1.3rem", borderTop: `1px solid ${COLORS.slate100}`, paddingTop: "0.9rem" }}>
                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.68rem", fontWeight: "700", color: COLORS.slate500, textTransform: "uppercase" }}>
                    Stations analysées ({Object.keys(stationsAnalysees).length})
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                    {Object.entries(stationsAnalysees).map(([nom, res]) => (
                      <span key={nom} style={{
                        display: "flex", alignItems: "center", gap: "4px",
                        padding: "0.2rem 0.55rem", borderRadius: "12px", fontSize: "0.7rem", fontWeight: "600",
                        background: res.statut === "conforme" ? COLORS.greenBg : COLORS.redBg,
                        color: res.statut === "conforme" ? COLORS.green : COLORS.red,
                      }}>
                        {res.statut === "conforme" ? <IconCheck size={10} /> : <IconX size={10} />}
                        {nom}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================
            VUE RÉSULTATS — Rapport de conformité final
        ====================================================== */}
        {vue === "resultats" && resultat && (
          <div style={{ maxWidth: "900px", margin: "0 auto" }}>

            {/* Bannière conformité + 3 compteurs */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "stretch" }}>
              <div style={{
                background: resultat.conformite_globale === "conforme" ? COLORS.green : COLORS.red,
                padding: "1.2rem 1.5rem", borderRadius: "12px", color: "white"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "1.1rem", fontWeight: "700" }}>
                  {resultat.conformite_globale === "conforme" ? <IconCheck color="white" /> : <IconX color="white" />}
                  {resultat.conformite_globale === "conforme" ? "Conforme" : "Non Conforme"}
                </div>
                <div style={{ fontSize: "2.3rem", fontWeight: "800", margin: "0.3rem 0" }}>
                  {resultat.score_conformite}%
                </div>
                <div style={{ opacity: 0.85, fontSize: "0.8rem" }}>{resultat.observations}</div>
              </div>

              {stats && [
                { label: "Conformes",    value: stats.conformes,    color: COLORS.green,  bg: COLORS.greenBg },
                { label: "Insuffisants", value: stats.insuffisants, color: COLORS.red,     bg: COLORS.redBg },
                { label: "En excès",     value: stats.exces,        color: COLORS.orange,  bg: COLORS.orangeBg },
              ].map((s, i) => (
                <div key={i} style={{ background: s.bg, borderRadius: "12px", padding: "1rem 1.4rem", textAlign: "center", minWidth: "90px" }}>
                  <div style={{ fontSize: "1.8rem", fontWeight: "800", color: s.color }}>{s.value}</div>
                  <div style={{ color: s.color, fontWeight: "600", fontSize: "0.78rem" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Boutons export et nouvelle analyse */}
            <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
              <button onClick={exporterPDF}
                style={{
                  flex: 1, padding: "0.75rem", background: COLORS.navy, color: "white", border: "none",
                  borderRadius: "8px", fontSize: "0.85rem", fontWeight: "600", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                <IconDownload />Exporter PDF
              </button>
              <button onClick={() => setVue("accueil")}
                style={{
                  flex: 1, padding: "0.75rem", background: COLORS.white, border: `1px solid ${COLORS.slate300}`,
                  borderRadius: "8px", fontSize: "0.85rem", fontWeight: "600", cursor: "pointer", color: COLORS.slate700,
                }}>
                Nouvelle analyse
              </button>
            </div>

            {/* Tableau détaillé par station */}
            <div style={{ background: COLORS.white, borderRadius: "12px", overflow: "hidden", border: `1px solid ${COLORS.slate200}` }}>
              <div style={{ padding: "0.9rem 1.4rem", background: COLORS.navy, color: "white" }}>
                <h3 style={{ margin: 0, fontSize: "0.9rem" }}>Détail par station</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: COLORS.slate50 }}>
                    {["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"].map(h => (
                      <th key={h} style={{ padding: "0.7rem 0.9rem", textAlign: "center", color: COLORS.slate700, fontWeight: "600", fontSize: "0.78rem", borderBottom: `2px solid ${COLORS.slate200}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resultat.stations.map((station, index) => {
                    const s = couleurStatut(station.statut);
                    return (
                      <tr key={index} style={{ background: index % 2 === 0 ? "white" : COLORS.slate50, borderBottom: `1px solid ${COLORS.slate100}` }}>
                        <td style={{ padding: "0.65rem 0.9rem", fontWeight: "500", color: COLORS.slate900 }}>{station.nom}</td>
                        <td style={{ padding: "0.65rem", textAlign: "center", fontWeight: "700", color: COLORS.navy }}>{station.presents}</td>
                        <td style={{ padding: "0.65rem", textAlign: "center", color: COLORS.slate500 }}>{station.requis}</td>
                        <td style={{ padding: "0.65rem", textAlign: "center", color: station.manquants > 0 ? COLORS.red : COLORS.slate500, fontWeight: station.manquants > 0 ? "700" : "400" }}>{station.manquants}</td>
                        <td style={{ padding: "0.65rem", textAlign: "center", color: station.supplementaires > 0 ? COLORS.orange : COLORS.slate500 }}>{station.supplementaires}</td>
                        <td style={{ padding: "0.65rem", textAlign: "center" }}>
                          <span style={{ background: s.bg, color: s.color, padding: "0.22rem 0.7rem", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "700" }}>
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

        {/* ======================================================
            VUE HISTORIQUE — Tableau style Excel
        ====================================================== */}
        {vue === "historique" && (
          <div>
            {/* Barre d'outils */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h2 style={{ margin: 0, color: COLORS.slate900, fontSize: "1.1rem" }}>Historique des analyses</h2>
              <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
                <span style={{ color: COLORS.slate500, fontSize: "0.82rem" }}>
                  {historiqueTrie.length} analyse(s)
                </span>
                <button onClick={exporterExcel} disabled={historiqueTrie.length === 0}
                  style={{
                    padding: "0.55rem 1.1rem", background: historiqueTrie.length === 0 ? COLORS.slate400 : COLORS.green,
                    color: "white", border: "none", borderRadius: "8px",
                    cursor: historiqueTrie.length === 0 ? "not-allowed" : "pointer", fontWeight: "600", fontSize: "0.8rem",
                    display: "flex", alignItems: "center",
                  }}>
                  <IconDownload />Exporter Excel
                </button>
              </div>
            </div>

            {/* Filtres */}
            <div style={{ background: COLORS.white, border: `1px solid ${COLORS.slate200}`, borderRadius: "12px", padding: "1.3rem", marginBottom: "1.5rem", display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
              <div>
                <label style={sectionLabel}>Type</label>
                <select value={filtreType} onChange={e => setFiltreType(e.target.value)}
                  style={{ padding: "0.45rem 0.7rem", borderRadius: "8px", border: `1px solid ${COLORS.slate300}`, fontSize: "0.82rem" }}>
                  <option value="">Tous</option>
                  <option value="petit-dejeuner">Petit-déjeuner</option>
                  <option value="dejeuner">Déjeuner</option>
                  <option value="diner">Dîner</option>
                </select>
              </div>
              <div>
                <label style={sectionLabel}>Conformité</label>
                <select value={filtreConformite} onChange={e => setFiltreConformite(e.target.value)}
                  style={{ padding: "0.45rem 0.7rem", borderRadius: "8px", border: `1px solid ${COLORS.slate300}`, fontSize: "0.82rem" }}>
                  <option value="">Tous</option>
                  <option value="conforme">Conforme</option>
                  <option value="non conforme">Non conforme</option>
                </select>
              </div>
              <div>
                <label style={sectionLabel}>Date début</label>
                <input type="date" value={filtreDateDebut} onChange={e => setFiltreDateDebut(e.target.value)}
                  style={{ padding: "0.45rem 0.7rem", borderRadius: "8px", border: `1px solid ${COLORS.slate300}`, fontSize: "0.82rem" }} />
              </div>
              <div>
                <label style={sectionLabel}>Date fin</label>
                <input type="date" value={filtreDateFin} onChange={e => setFiltreDateFin(e.target.value)}
                  style={{ padding: "0.45rem 0.7rem", borderRadius: "8px", border: `1px solid ${COLORS.slate300}`, fontSize: "0.82rem" }} />
              </div>
              <button onClick={() => { setFiltreType(""); setFiltreConformite(""); setFiltreDateDebut(""); setFiltreDateFin(""); }}
                style={{
                  padding: "0.45rem 0.9rem", background: COLORS.slate100, border: `1px solid ${COLORS.slate300}`,
                  borderRadius: "8px", cursor: "pointer", fontSize: "0.78rem", color: COLORS.slate700,
                  display: "flex", alignItems: "center",
                }}>
                <IconRefresh />Réinitialiser
              </button>
            </div>

            {/* Tableau historique */}
            <div style={{ background: COLORS.white, borderRadius: "12px", overflow: "hidden", border: `1px solid ${COLORS.slate200}` }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ background: COLORS.navy, color: "white" }}>
                      {[
                        { label: "N°",         col: "id" },
                        { label: "Date",        col: "date" },
                        { label: "Heure",       col: "heure" },
                        { label: "Type",        col: "type_buffet" },
                        { label: "Étoiles",     col: "etoiles" },
                        { label: "Conformité",  col: "conformite" },
                        { label: "Score",       col: null },
                        { label: "OK",          col: null },
                        { label: "KO",          col: null },
                        { label: "Observations",col: null },
                        { label: "Actions",     col: null },
                      ].map((col, i) => (
                        <th key={i} onClick={() => col.col && changerTri(col.col)}
                          style={{ padding: "0.85rem 0.8rem", textAlign: "left", fontWeight: "600", fontSize: "0.78rem", cursor: col.col ? "pointer" : "default", whiteSpace: "nowrap", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
                          {col.label}{col.col && iconeeTri(col.col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {historiqueTrie.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ padding: "3rem", textAlign: "center", color: COLORS.slate400 }}>
                          Aucune analyse trouvée.
                        </td>
                      </tr>
                    ) : (
                      historiqueTrie.map((entry, index) => {
                        const conformes    = entry.stations.filter(s => s.statut === "conforme").length;
                        const insuffisants = entry.stations.filter(s => s.statut === "insuffisant").length;
                        return (
                          <tr key={entry.id} style={{ background: index % 2 === 0 ? "white" : COLORS.slate50, borderBottom: `1px solid ${COLORS.slate100}` }}>
                            <td style={{ padding: "0.75rem", color: COLORS.slate400, fontWeight: "600" }}>#{entry.id}</td>
                            <td style={{ padding: "0.75rem", fontWeight: "500" }}>{entry.date}</td>
                            <td style={{ padding: "0.75rem", color: COLORS.slate500 }}>{entry.heure}</td>
                            <td style={{ padding: "0.75rem", whiteSpace: "nowrap" }}>
                              {entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" :
                               entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner"}
                            </td>
                            <td style={{ padding: "0.75rem" }}>
                              <div style={{ display: "flex" }}>
                                {[...Array(parseInt(entry.etoiles))].map((_, i) => <IconStar key={i} filled size={11} />)}
                              </div>
                            </td>
                            <td style={{ padding: "0.75rem" }}>
                              <span style={{
                                padding: "0.22rem 0.7rem", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "700",
                                background: entry.conformite === "conforme" ? COLORS.greenBg : COLORS.redBg,
                                color: entry.conformite === "conforme" ? COLORS.green : COLORS.red
                              }}>
                                {entry.conformite === "conforme" ? "Conforme" : "Non conforme"}
                              </span>
                            </td>
                            <td style={{ padding: "0.75rem", textAlign: "center", fontWeight: "700", color: entry.score_conformite >= 80 ? COLORS.green : COLORS.red }}>
                              {entry.score_conformite}%
                            </td>
                            <td style={{ padding: "0.75rem", textAlign: "center", color: COLORS.green, fontWeight: "700" }}>{conformes}</td>
                            <td style={{ padding: "0.75rem", textAlign: "center", color: COLORS.red, fontWeight: "700" }}>{insuffisants}</td>
                            <td style={{ padding: "0.75rem", color: COLORS.slate500, fontSize: "0.78rem", maxWidth: "200px" }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={entry.observations}>
                                {entry.observations}
                              </div>
                            </td>
                            <td style={{ padding: "0.75rem" }}>
                              <div style={{ display: "flex", gap: "0.4rem" }}>
                                <button onClick={() => setAnalyseDetail(entry)} title="Voir détail"
                                  style={{ background: "#eff6ff", color: "#2563eb", border: "none", borderRadius: "6px", padding: "0.35rem 0.5rem", cursor: "pointer", display: "flex", alignItems: "center" }}>
                                  <IconEye />
                                </button>
                                <button onClick={() => exporterPDFHistorique(entry)} title="Télécharger PDF"
                                  style={{ background: COLORS.greenBg, color: COLORS.green, border: "none", borderRadius: "6px", padding: "0.35rem 0.5rem", cursor: "pointer", display: "flex", alignItems: "center" }}>
                                  <IconDownload size={14} style={{ margin: 0 }} />
                                </button>
                                <button onClick={() => supprimerAnalyse(entry.id)} title="Supprimer"
                                  style={{ background: COLORS.redBg, color: COLORS.red, border: "none", borderRadius: "6px", padding: "0.35rem 0.5rem", cursor: "pointer", display: "flex", alignItems: "center" }}>
                                  <IconTrash />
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

              {/* Pied de tableau résumé */}
              {historiqueTrie.length > 0 && (
                <div style={{ padding: "0.75rem 1.4rem", background: COLORS.slate50, borderTop: `1px solid ${COLORS.slate200}`, display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: COLORS.slate500 }}>
                  <span>Total : <strong>{historiqueTrie.length}</strong> analyse(s)</span>
                  <span>
                    Conformes : <strong style={{ color: COLORS.green }}>{historiqueTrie.filter(e => e.conformite === "conforme").length}</strong>
                    {" | "}
                    Non conformes : <strong style={{ color: COLORS.red }}>{historiqueTrie.filter(e => e.conformite !== "conforme").length}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* --------------------------------------------------------
          MODAL DÉTAIL — Vue détaillée d'une analyse historique
      -------------------------------------------------------- */}
      {analyseDetail && (
        <div
          style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
          onClick={() => setAnalyseDetail(null)}>
          <div
            style={{ background: "white", borderRadius: "14px", padding: "1.8rem", maxWidth: "800px", width: "90%", maxHeight: "80vh", overflow: "auto" }}
            onClick={e => e.stopPropagation()}>

            {/* En-tête modal */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.3rem" }}>
              <div>
                <h3 style={{ margin: 0, color: COLORS.slate900, fontSize: "1rem" }}>Analyse #{analyseDetail.id} — {analyseDetail.date}</h3>
                <p style={{ margin: "0.25rem 0 0", color: COLORS.slate500, fontSize: "0.82rem" }}>
                  {analyseDetail.type_buffet} • {analyseDetail.etoiles} étoiles • Score : <strong>{analyseDetail.score_conformite}%</strong>
                </p>
              </div>
              <button onClick={() => setAnalyseDetail(null)}
                style={{ background: COLORS.slate100, border: "none", borderRadius: "8px", padding: "0.45rem 0.9rem", cursor: "pointer", fontSize: "0.82rem" }}>
                Fermer
              </button>
            </div>

            {/* Tableau détaillé dans la modal */}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: COLORS.navy, color: "white" }}>
                  {["Station", "Présents", "Requis", "Manquants", "Statut"].map(h => (
                    <th key={h} style={{ padding: "0.65rem 0.75rem", textAlign: "center", fontWeight: "600" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analyseDetail.stations.map((station, index) => {
                  const s = couleurStatut(station.statut);
                  return (
                    <tr key={index} style={{ background: index % 2 === 0 ? "white" : COLORS.slate50, borderBottom: `1px solid ${COLORS.slate100}` }}>
                      <td style={{ padding: "0.55rem 0.75rem", fontWeight: "500" }}>{station.nom}</td>
                      <td style={{ padding: "0.55rem", textAlign: "center", fontWeight: "700", color: COLORS.navy }}>{station.presents}</td>
                      <td style={{ padding: "0.55rem", textAlign: "center", color: COLORS.slate500 }}>{station.requis}</td>
                      <td style={{ padding: "0.55rem", textAlign: "center", color: station.manquants > 0 ? COLORS.red : COLORS.slate500 }}>{station.manquants}</td>
                      <td style={{ padding: "0.55rem", textAlign: "center" }}>
                        <span style={{ background: s.bg, color: s.color, padding: "0.2rem 0.55rem", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "700" }}>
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