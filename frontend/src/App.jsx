// ============================================================
// APP.JSX — Frontend React — Buffet Vision IA
// Design professionnel mëdina Group — sans emojis
// ============================================================

import { useState, useEffect } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import logoMedina from "./assets/logo-medina.png";

// ============================================================
// GROUPES DE STATIONS PAR TYPE DE BUFFET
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
    { nom: "Entrées",        stations: ["Soupes", "Entrées chaudes"] },
    { nom: "Plats chauds",   stations: ["Suites", "Garnitures", "Grillades", "Spécialité tunisienne"] },
    { nom: "Show & Spécial", stations: ["Show cooking", "Découpage", "Plats végétariens"] },
    { nom: "Fast & Kids",    stations: ["Pizza", "Pâtes", "Sandwich corner", "Enfant"] },
    { nom: "Salades",        stations: ["Salades crudités", "Salades composées", "Assaisonnements salades", "Condiments"] },
    { nom: "Desserts",       stations: ["Pâtisserie", "Fruits", "Pain"] },
  ],
  "diner": [
    { nom: "Entrées",        stations: ["Soupes", "Entrées chaudes"] },
    { nom: "Plats chauds",   stations: ["Suites", "Garnitures", "Grillades", "Spécialité tunisienne"] },
    { nom: "Show & Spécial", stations: ["Show cooking", "Découpage", "Plats végétariens"] },
    { nom: "Fast & Kids",    stations: ["Pizza", "Pâtes", "Sandwich corner", "Enfant"] },
    { nom: "Salades",        stations: ["Salades crudités", "Salades composées", "Assaisonnements salades", "Condiments", "Miroirs"] },
    { nom: "Fromages",       stations: ["Fromage"] },
    { nom: "Desserts",       stations: ["Pâtisserie", "Fruits", "Pain"] },
  ]
};

// ============================================================
// CHARTE GRAPHIQUE mëdina
// ============================================================
const C = {
  bleu:      "#1B2B4B",
  bleuClair: "#2D4A7A",
  or:        "#C9A84C",
  orClair:   "#E8C96A",
  gris:      "#6B7280",
  grisClair: "#F5F6FA",
  blanc:     "#FFFFFF",
  vert:      "#16a34a",
  rouge:     "#dc2626",
  orange:    "#ea580c",
};

// ============================================================
// ICÔNES SVG — Remplacent les emojis
// ============================================================
const Icon = {
  // Navigation
  plus:      () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  historique:() => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  dashboard: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>,

  // Type buffet
  soleil:    () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  couvert:   () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>,
  lune:      () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,

  // Actions
  camera:    () => <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  check:     () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>,
  close:     () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  eye:       () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  pdf:       () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  trash:     () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  excel:     () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  arrow:     () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  star:      (filled) => <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? C.or : "none"} stroke={C.or} strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
};

// Badge numéroté pour les sections
const BadgeNum = ({ n }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: "26px", height: "26px", borderRadius: "50%",
    background: C.or, color: C.blanc,
    fontSize: "0.8rem", fontWeight: "800", flexShrink: 0
  }}>{n}</span>
);

// ============================================================
// COMPOSANT PRINCIPAL
// ============================================================
function App() {

  // ------------------------------------------------------------
  // ÉTATS
  // ------------------------------------------------------------
  const [vue, setVue] = useState("accueil");
  const [typeBuffet, setTypeBuffet] = useState("petit-dejeuner");
  const [etoiles, setEtoiles] = useState("4");

  // Wizard
  const [etapeActuelle, setEtapeActuelle] = useState(0);
  const [stationsAnalysees, setStationsAnalysees] = useState({});
  const [imagesGroupe, setImagesGroupe] = useState([]);
  const [apercusGroupe, setApercusGroupe] = useState([]);
  const [analyseEnCours, setAnalyseEnCours] = useState(false);
  const [groupeAnalyse, setGroupeAnalyse] = useState(false);
  const [totalPhotos, setTotalPhotos] = useState(0);

  // Résultats
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

  // Historique
  const [historique, setHistorique] = useState([]);
  const [filtreType, setFiltreType] = useState("");
  const [filtreConformite, setFiltreConformite] = useState("");
  const [filtreDateDebut, setFiltreDateDebut] = useState("");
  const [filtreDateFin, setFiltreDateFin] = useState("");
  const [triColonne, setTriColonne] = useState("date");
  const [triOrdre, setTriOrdre] = useState("desc");
  const [analyseDetail, setAnalyseDetail] = useState(null);

  // Dashboard
  const [dashData, setDashData] = useState(null);
  const [dashPeriode, setDashPeriode] = useState(30);
  const [dashType, setDashType] = useState("");
  const [dashChargement, setDashChargement] = useState(false);

  const groupes = GROUPES_PAR_TYPE[typeBuffet] || [];
  const groupeCourant = groupes[etapeActuelle];
  const progression = Math.round((etapeActuelle / groupes.length) * 100);

  // ------------------------------------------------------------
  // HISTORIQUE
  // ------------------------------------------------------------
  const chargerHistorique = async () => {
    try {
      const params = new URLSearchParams();
      if (filtreType)       params.append("type_buffet", filtreType);
      if (filtreConformite) params.append("conformite", filtreConformite);
      if (filtreDateDebut)  params.append("date_debut", filtreDateDebut);
      if (filtreDateFin)    params.append("date_fin", filtreDateFin);
      const res = await axios.get(`http://127.0.0.1:8000/historique?${params}`);
      setHistorique(res.data);
    } catch (err) { console.error("Erreur historique", err); }
  };

  useEffect(() => {
    if (vue === "historique") chargerHistorique();
  }, [vue, filtreType, filtreConformite, filtreDateDebut, filtreDateFin]);

  const supprimerAnalyse = async (id) => {
    if (!window.confirm("Supprimer cette analyse ?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/historique/${id}`);
      chargerHistorique();
    } catch (err) { console.error(err); }
  };

  // ------------------------------------------------------------
  // DASHBOARD
  // ------------------------------------------------------------
  const chargerDashboard = async () => {
    setDashChargement(true);
    try {
      const params = new URLSearchParams();
      params.append("periode", dashPeriode);
      if (dashType) params.append("type_buffet", dashType);
      const res = await axios.get(`http://127.0.0.1:8000/dashboard?${params}`);
      setDashData(res.data);
    } catch (err) { console.error(err); }
    finally { setDashChargement(false); }
  };

  useEffect(() => {
    if (vue === "dashboard") chargerDashboard();
  }, [vue, dashPeriode, dashType]);

  // ------------------------------------------------------------
  // TRI HISTORIQUE
  // ------------------------------------------------------------
  const historiqueTrie = [...historique].sort((a, b) => {
    let valA = triColonne === "date" ? new Date(a.date + " " + a.heure) : a[triColonne];
    let valB = triColonne === "date" ? new Date(b.date + " " + b.heure) : b[triColonne];
    if (valA < valB) return triOrdre === "asc" ? -1 : 1;
    if (valA > valB) return triOrdre === "asc" ? 1 : -1;
    return 0;
  });

  const changerTri = (col) => {
    if (triColonne === col) setTriOrdre(triOrdre === "asc" ? "desc" : "asc");
    else { setTriColonne(col); setTriOrdre("asc"); }
  };

  const icTri = (col) => triColonne !== col ? " ↕" : triOrdre === "asc" ? " ↑" : " ↓";

  // ------------------------------------------------------------
  // WIZARD
  // ------------------------------------------------------------
  const demarrerWizard = () => {
    setEtapeActuelle(0); setStationsAnalysees({});
    setImagesGroupe([]); setApercusGroupe([]);
    setTotalPhotos(0); setGroupeAnalyse(false);
    setErreur(null); setVue("wizard");
  };

  const handleImagesGroupe = (e) => {
    const f = Array.from(e.target.files);
    setImagesGroupe(p => [...p, ...f]);
    setApercusGroupe(p => [...p, ...f.map(x => URL.createObjectURL(x))]);
    setGroupeAnalyse(false);
  };

  const supprimerPhotoGroupe = (i) => {
    setImagesGroupe(imagesGroupe.filter((_, j) => j !== i));
    setApercusGroupe(apercusGroupe.filter((_, j) => j !== i));
  };

  const analyserGroupe = async () => {
    if (imagesGroupe.length === 0) return;
    setAnalyseEnCours(true); setErreur(null);
    const formData = new FormData();
    imagesGroupe.forEach(img => formData.append("images", img));
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    formData.append("stations_groupe", JSON.stringify(groupeCourant.stations));
    try {
      const response = await axios.post("http://127.0.0.1:8000/analyser-station", formData);
      const res = {};
      response.data.forEach(s => { res[s.nom] = s; });
      setStationsAnalysees(p => ({ ...p, ...res }));
      setTotalPhotos(p => p + imagesGroupe.length);
      setGroupeAnalyse(true);
    } catch (err) {
      setErreur(`Erreur lors de l'analyse. Réessayez.`);
    } finally { setAnalyseEnCours(false); }
  };

  const allerGroupeSuivant = () => {
    setImagesGroupe([]); setApercusGroupe([]);
    setGroupeAnalyse(false); setErreur(null);
    if (etapeActuelle < groupes.length - 1) setEtapeActuelle(p => p + 1);
    else finaliserAnalyse();
  };

  const finaliserAnalyse = async () => {
    setChargement(true); setErreur(null);
    const formData = new FormData();
    formData.append("type_buffet", typeBuffet);
    formData.append("etoiles", etoiles);
    formData.append("stations_json", JSON.stringify(Object.values(stationsAnalysees)));
    try {
      const response = await axios.post("http://127.0.0.1:8000/finaliser-analyse", formData);
      setResultat(response.data); setVue("resultats");
    } catch (err) { setErreur("Erreur lors de la finalisation."); }
    finally { setChargement(false); }
  };

  // ------------------------------------------------------------
  // UTILITAIRES
  // ------------------------------------------------------------
  const couleurStatut = (statut) => {
    if (statut === "conforme")    return { bg: "#DCFCE7", color: C.vert,   label: "Conforme",    border: C.vert };
    if (statut === "insuffisant") return { bg: "#FEE2E2", color: C.rouge,  label: "Insuffisant", border: C.rouge };
    if (statut === "exces")       return { bg: "#FFEDD5", color: C.orange, label: "Excès",       border: C.orange };
    return { bg: "#F1F5F9", color: C.gris, label: statut, border: C.gris };
  };

  const stats = resultat?.stations ? {
    conformes:    resultat.stations.filter(s => s.statut === "conforme").length,
    insuffisants: resultat.stations.filter(s => s.statut === "insuffisant").length,
    exces:        resultat.stations.filter(s => s.statut === "exces").length,
  } : null;

  // ------------------------------------------------------------
  // EXPORTS
  // ------------------------------------------------------------
  const exporterPDF = (data, isHistorique = false) => {
    const doc = new jsPDF();
    const d = isHistorique ? data : resultat;
    doc.setFontSize(18); doc.setTextColor(27, 43, 75);
    doc.text("Buffet Vision IA — Rapport de conformité", 14, 20);
    doc.setFontSize(10); doc.setTextColor(100, 100, 100);
    doc.text("mëdina Hotels & Resorts", 14, 28);
    doc.setFontSize(11); doc.setTextColor(0, 0, 0);
    doc.text(`Type : ${isHistorique ? d.type_buffet : d.type_buffet} | ${isHistorique ? d.etoiles + " étoiles" : d.classement}`, 14, 38);
    doc.text(`Date : ${isHistorique ? d.date + " à " + d.heure : new Date().toLocaleDateString("fr-FR")}`, 14, 45);
    const conformite = isHistorique ? d.conformite : d.conformite_globale;
    const score = isHistorique ? d.score_conformite : d.score_conformite;
    doc.setFontSize(13);
    doc.setTextColor(conformite === "conforme" ? 22 : 220, conformite === "conforme" ? 163 : 38, conformite === "conforme" ? 74 : 38);
    doc.text(`${conformite === "conforme" ? "CONFORME" : "NON CONFORME"} — ${score}%`, 14, 55);
    autoTable(doc, {
      startY: 65,
      head: [["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"]],
      body: d.stations.map(s => [s.nom, s.presents, s.requis, s.manquants, s.supplementaires, s.statut.toUpperCase()]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [27, 43, 75], textColor: 255 },
      didParseCell: (cell) => {
        if (cell.column.index === 5 && cell.section === "body") {
          const v = cell.cell.raw;
          if (v === "CONFORME")    cell.cell.styles.textColor = [22, 163, 74];
          if (v === "INSUFFISANT") cell.cell.styles.textColor = [220, 38, 38];
        }
      },
    });
    doc.setFontSize(8); doc.setTextColor(150, 150, 150);
    doc.text("mëdina Hotels & Resorts — Buffet Vision IA", 14, doc.internal.pageSize.height - 10);
    doc.save(`rapport-buffet-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const exporterExcel = () => {
    const donnees = historiqueTrie.map(e => ({
      "N°": e.id, "Date": e.date, "Heure": e.heure,
      "Type": e.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" : e.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner",
      "Classement": `${e.etoiles} étoiles`,
      "Conformité": e.conformite === "conforme" ? "Conforme" : "Non conforme",
      "Score %": e.score_conformite,
      "Conformes": e.stations.filter(s => s.statut === "conforme").length,
      "Insuffisants": e.stations.filter(s => s.statut === "insuffisant").length,
      "Observations": e.observations,
    }));
    const ws = XLSX.utils.json_to_sheet(donnees);
    ws["!cols"] = [{ wch: 5 }, { wch: 12 }, { wch: 10 }, { wch: 15 }, { wch: 12 }, { wch: 14 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 50 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Historique");
    saveAs(new Blob([XLSX.write(wb, { bookType: "xlsx", type: "array" })], { type: "application/octet-stream" }), `historique-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // ============================================================
  // RENDU
  // ============================================================
  return (
    <div style={{ minHeight: "100vh", background: C.grisClair, fontFamily: "'Segoe UI', sans-serif" }}>

      {/* --------------------------------------------------------
          HEADER
      -------------------------------------------------------- */}
      <header style={{ background: C.bleu, height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem", boxShadow: "0 2px 8px rgba(0,0,0,0.25)" }}>

        {/* Logo + séparateur + titre */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <img src={logoMedina} alt="mëdina" style={{ height: "52px", objectFit: "contain" }} />
          <div style={{ width: "1px", height: "36px", background: "rgba(255,255,255,0.2)" }} />
          <span style={{ color: C.orClair, fontSize: "0.72rem", letterSpacing: "2.5px", textTransform: "uppercase", fontWeight: "600" }}>
            Buffet Vision IA
          </span>
        </div>

        {/* Navigation */}
        <nav style={{ display: "flex", gap: "0.4rem" }}>
          {[
            { id: "accueil",    label: "Nouvelle analyse", icon: <Icon.plus />,       vues: ["accueil", "wizard", "resultats"] },
            { id: "historique", label: "Historique",       icon: <Icon.historique />, vues: ["historique"] },
            { id: "dashboard",  label: "Dashboard",        icon: <Icon.dashboard />,  vues: ["dashboard"] },
          ].map(item => {
            const actif = item.vues.includes(vue);
            return (
              <button key={item.id} onClick={() => setVue(item.id)}
                style={{
                  display: "flex", alignItems: "center", gap: "0.4rem",
                  padding: "0.45rem 1rem",
                  background: actif ? C.blanc : "rgba(255,255,255,0.08)",
                  color: actif ? C.bleu : "rgba(255,255,255,0.85)",
                  border: actif ? "none" : "1px solid rgba(255,255,255,0.15)",
                  borderRadius: "6px", cursor: "pointer",
                  fontWeight: "600", fontSize: "0.82rem",
                  transition: "all 0.15s"
                }}>
                {item.icon} {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>

        {/* ====================================================
            VUE ACCUEIL
        ==================================================== */}
        {vue === "accueil" && (
          <div style={{ maxWidth: "680px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "2rem" }}>
              <h1 style={{ color: C.bleu, fontSize: "1.7rem", fontWeight: "800", margin: "0 0 0.5rem" }}>
                Nouvelle Analyse de Buffet
              </h1>
              <p style={{ color: C.gris, margin: 0, fontSize: "0.95rem" }}>
                Sélectionnez la prestation et le niveau d'exigence avant de commencer l'inspection
              </p>
            </div>

            <div style={{ background: C.blanc, borderRadius: "14px", padding: "2.5rem", boxShadow: "0 2px 12px rgba(27,43,75,0.08)" }}>

              {/* Section 1 : Type de buffet */}
              <div style={{ marginBottom: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1rem" }}>
                  <BadgeNum n="1" />
                  <label style={{ fontSize: "0.72rem", fontWeight: "700", color: C.bleu, textTransform: "uppercase", letterSpacing: "1.5px" }}>
                    Type de buffet
                  </label>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.8rem" }}>
                  {[
                    { val: "petit-dejeuner", label: "Petit-déjeuner", icon: <Icon.soleil /> },
                    { val: "dejeuner",       label: "Déjeuner",       icon: <Icon.couvert /> },
                    { val: "diner",          label: "Dîner",          icon: <Icon.lune /> },
                  ].map(opt => {
                    const actif = typeBuffet === opt.val;
                    return (
                      <button key={opt.val} onClick={() => setTypeBuffet(opt.val)}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                          padding: "0.9rem",
                          background: actif ? C.bleu : C.blanc,
                          color: actif ? C.blanc : C.bleu,
                          border: `2px solid ${actif ? C.bleu : "#E5E7EB"}`,
                          borderRadius: "8px", cursor: "pointer",
                          fontWeight: "600", fontSize: "0.88rem",
                          transition: "all 0.15s"
                        }}>
                        {opt.icon} {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2 : Norme établissement */}
              <div style={{ marginBottom: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1rem" }}>
                  <BadgeNum n="2" />
                  <label style={{ fontSize: "0.72rem", fontWeight: "700", color: C.bleu, textTransform: "uppercase", letterSpacing: "1.5px" }}>
                    Norme d'établissement
                  </label>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem" }}>
                  {[
                    { val: "4", label: "4 Étoiles",        nb: 4 },
                    { val: "5", label: "5 Étoiles", nb: 5 },
                  ].map(opt => {
                    const actif = etoiles === opt.val;
                    return (
                      <button key={opt.val} onClick={() => setEtoiles(opt.val)}
                        style={{
                          padding: "1rem 1.2rem", textAlign: "left",
                          background: actif ? C.bleu : C.blanc,
                          border: `2px solid ${actif ? C.bleu : "#E5E7EB"}`,
                          borderRadius: "8px", cursor: "pointer",
                          transition: "all 0.15s"
                        }}>
                        <div style={{ display: "flex", gap: "2px", marginBottom: "0.4rem" }}>
                          {Array.from({ length: opt.nb }).map((_, i) => (
                            <Icon.star key={i} filled={actif} />
                          ))}
                        </div>
                        <div style={{ fontWeight: "700", fontSize: "0.9rem", color: actif ? C.blanc : C.bleu }}>
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3 : Périmètre */}
              <div style={{ marginBottom: "2rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1rem" }}>
                  <BadgeNum n="3" />
                  <label style={{ fontSize: "0.72rem", fontWeight: "700", color: C.bleu, textTransform: "uppercase", letterSpacing: "1.5px" }}>
                    Périmètre du contrôle ({groupes.length} groupes)
                  </label>
                </div>
                <div style={{ background: C.grisClair, borderRadius: "8px", overflow: "hidden", border: "1px solid #E5E7EB" }}>
                  {groupes.map((g, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", padding: "0.7rem 1rem", borderBottom: i < groupes.length - 1 ? "1px solid #E5E7EB" : "none", background: C.blanc }}>
                      <span style={{ color: C.or, fontWeight: "800", fontSize: "0.82rem", minWidth: "18px" }}>{i + 1}.</span>
                      <span style={{ color: C.bleu, fontWeight: "700", fontSize: "0.85rem", minWidth: "160px" }}>{g.nom} :</span>
                      <span style={{ color: C.gris, fontSize: "0.82rem" }}>{g.stations.join(", ")}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bouton démarrer */}
              <button onClick={demarrerWizard}
                style={{
                  width: "100%", padding: "1rem",
                  background: C.bleu, color: C.blanc,
                  border: "none", borderRadius: "8px",
                  fontSize: "0.95rem", fontWeight: "700",
                  cursor: "pointer", display: "flex",
                  alignItems: "center", justifyContent: "center", gap: "0.6rem",
                  letterSpacing: "0.3px"
                }}>
                Démarrer l'analyse par étape <Icon.arrow />
              </button>
            </div>
          </div>
        )}

        {/* ====================================================
            VUE WIZARD
        ==================================================== */}
        {vue === "wizard" && groupeCourant && (
          <div style={{ maxWidth: "680px", margin: "0 auto" }}>

            {/* Stepper */}
            <div style={{ background: C.blanc, borderRadius: "10px", padding: "0 1rem", marginBottom: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflowX: "auto" }}>
              <div style={{ display: "flex", borderBottom: "none", minWidth: "max-content" }}>
                {groupes.map((g, i) => {
                  const fait = i < etapeActuelle;
                  const actif = i === etapeActuelle;
                  return (
                    <div key={i} style={{
                      padding: "1rem 1rem",
                      borderBottom: actif ? `3px solid ${C.bleu}` : fait ? `3px solid ${C.vert}` : "3px solid transparent",
                      color: actif ? C.bleu : fait ? C.vert : C.gris,
                      fontWeight: actif ? "700" : "500",
                      fontSize: "0.78rem", whiteSpace: "nowrap",
                      display: "flex", alignItems: "center", gap: "0.3rem"
                    }}>
                      {fait && <span style={{ color: C.vert, fontWeight: "800" }}>✓</span>}
                      {i + 1}. {g.nom}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Avertissement rate limit */}
            {totalPhotos >= 12 && (
              <div style={{ background: "#FFFBEB", border: "1px solid #FCD34D", borderRadius: "8px", padding: "0.8rem 1rem", marginBottom: "1rem" }}>
                <p style={{ margin: 0, color: "#92400E", fontSize: "0.82rem", fontWeight: "600" }}>
                  Attention : {totalPhotos} photos traitées. L'analyse peut prendre plus de temps en raison des limites de l'API.
                </p>
              </div>
            )}

            {/* Carte groupe */}
            <div style={{ background: C.blanc, borderRadius: "12px", padding: "2.5rem", boxShadow: "0 2px 12px rgba(27,43,75,0.08)" }}>

              {/* Badge étape */}
              <div style={{ textAlign: "center", marginBottom: "1.2rem" }}>
                <span style={{ background: C.bleu, color: C.blanc, padding: "0.25rem 1rem", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "700", letterSpacing: "1px", textTransform: "uppercase" }}>
                  Étape {etapeActuelle + 1} sur {groupes.length}
                </span>
              </div>

              {/* Titre */}
              <h2 style={{ textAlign: "center", color: C.bleu, fontSize: "1.4rem", fontWeight: "800", margin: "0 0 0.3rem" }}>
                Inspection : Groupe {groupeCourant.nom}
              </h2>
              <p style={{ textAlign: "center", color: C.gris, fontSize: "0.85rem", margin: "0 0 1.2rem" }}>
                Stations requises pour la conformité :
              </p>

              {/* Badges stations */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center", marginBottom: "1.8rem" }}>
                {groupeCourant.stations.map(s => {
                  const res = stationsAnalysees[s];
                  return (
                    <span key={s} style={{
                      display: "flex", alignItems: "center", gap: "0.3rem",
                      padding: "0.3rem 0.9rem", borderRadius: "20px",
                      background: res ? (res.statut === "conforme" ? "#DCFCE7" : "#FEE2E2") : "#EFF6FF",
                      color: res ? (res.statut === "conforme" ? C.vert : C.rouge) : C.bleu,
                      fontSize: "0.82rem", fontWeight: "600",
                      border: `1px solid ${res ? (res.statut === "conforme" ? "#BBF7D0" : "#FECACA") : "#BFDBFE"}`
                    }}>
                      {res && (res.statut === "conforme"
                        ? <span style={{ color: C.vert }}><Icon.check /></span>
                        : <span style={{ color: C.rouge }}><Icon.close /></span>
                      )}
                      {s}
                    </span>
                  );
                })}
              </div>

              {/* Résultats après analyse */}
              {groupeAnalyse && (
                <div style={{ marginBottom: "1.5rem" }}>
                  {groupeCourant.stations.map(nomStation => {
                    const res = stationsAnalysees[nomStation];
                    if (!res) return null;
                    const s = couleurStatut(res.statut);
                    return (
                      <div key={nomStation} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.65rem 1rem", background: s.bg, borderRadius: "8px", marginBottom: "0.4rem", border: `1px solid ${s.border}22` }}>
                        <span style={{ fontWeight: "600", color: C.bleu, fontSize: "0.88rem" }}>{nomStation}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                          <span style={{ color: C.gris, fontSize: "0.82rem" }}>{res.presents} / {res.requis} éléments</span>
                          <span style={{ background: s.color, color: C.blanc, padding: "0.2rem 0.65rem", borderRadius: "12px", fontSize: "0.75rem", fontWeight: "700" }}>
                            {s.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Zone upload */}
              {!groupeAnalyse && (
                <div style={{ marginBottom: "1.5rem" }}>
                  {apercusGroupe.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: "0.5rem", marginBottom: "0.8rem" }}>
                      {apercusGroupe.map((apercu, i) => (
                        <div key={i} style={{ position: "relative" }}>
                          <img src={apercu} alt={`Photo ${i + 1}`}
                            style={{ width: "100%", height: "80px", objectFit: "cover", borderRadius: "6px", border: `2px solid ${C.bleu}44` }} />
                          <button onClick={() => supprimerPhotoGroupe(i)}
                            style={{ position: "absolute", top: "3px", right: "3px", background: C.rouge, color: C.blanc, border: "none", borderRadius: "50%", width: "18px", height: "18px", cursor: "pointer", fontSize: "0.6rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Icon.close />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Zone drag & drop */}
                  <div onClick={() => document.getElementById("fileInputGroupe").click()}
                    style={{ border: "2px dashed #CBD5E1", borderRadius: "10px", padding: "2.5rem 1.5rem", textAlign: "center", cursor: "pointer", background: "#FAFBFC" }}>
                    <div style={{ color: C.gris, marginBottom: "0.6rem", display: "flex", justifyContent: "center" }}>
                      <Icon.camera />
                    </div>
                    <p style={{ margin: 0, color: C.bleu, fontWeight: "600", fontSize: "0.9rem" }}>
                      Glissez vos photos ici ou cliquez pour parcourir
                    </p>
                    <p style={{ margin: "0.4rem 0 0", color: C.gris, fontSize: "0.78rem" }}>
                      Prenez plusieurs angles des stations pour maximiser la précision (Format JPG, PNG)
                    </p>
                  </div>
                  <input id="fileInputGroupe" type="file" accept="image/*" multiple onChange={handleImagesGroupe} style={{ display: "none" }} />
                </div>
              )}

              {/* Erreur */}
              {erreur && (
                <div style={{ background: "#FEE2E2", padding: "0.8rem 1rem", borderRadius: "8px", color: C.rouge, marginBottom: "1rem", fontSize: "0.85rem", fontWeight: "500" }}>
                  {erreur}
                </div>
              )}

              {/* Boutons */}
              <div style={{ display: "flex", gap: "0.8rem" }}>
                {!groupeAnalyse ? (
                  <>
                    <button onClick={analyserGroupe}
                      disabled={imagesGroupe.length === 0 || analyseEnCours}
                      style={{
                        flex: 1, padding: "0.9rem",
                        background: (imagesGroupe.length === 0 || analyseEnCours) ? "#94A3B8" : C.bleu,
                        color: C.blanc, border: "none", borderRadius: "8px",
                        fontSize: "0.9rem", fontWeight: "700",
                        cursor: (imagesGroupe.length === 0 || analyseEnCours) ? "not-allowed" : "pointer"
                      }}>
                      {analyseEnCours ? "Analyse en cours..." : `Lancer l'analyse — Groupe ${groupeCourant.nom}`}
                    </button>
                    <button onClick={allerGroupeSuivant}
                      style={{ padding: "0.9rem 1.2rem", background: C.blanc, border: "1px solid #D1D5DB", borderRadius: "8px", cursor: "pointer", color: C.gris, fontSize: "0.85rem", fontWeight: "600" }}>
                      Passer ce groupe
                    </button>
                  </>
                ) : (
                  <button onClick={allerGroupeSuivant}
                    style={{ flex: 1, padding: "0.9rem", background: C.vert, color: C.blanc, border: "none", borderRadius: "8px", fontSize: "0.9rem", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                    {etapeActuelle < groupes.length - 1 ? <>Groupe suivant <Icon.arrow /></> : "Voir le rapport final"}
                  </button>
                )}
              </div>

              {/* Récap stations */}
              {Object.keys(stationsAnalysees).length > 0 && (
                <div style={{ marginTop: "1.5rem", paddingTop: "1rem", borderTop: "1px solid #F3F4F6" }}>
                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.7rem", fontWeight: "700", color: C.gris, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Progression — {Object.keys(stationsAnalysees).length} station(s) analysée(s)
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                    {Object.entries(stationsAnalysees).map(([nom, res]) => (
                      <span key={nom} style={{
                        display: "flex", alignItems: "center", gap: "0.25rem",
                        padding: "0.15rem 0.5rem", borderRadius: "10px", fontSize: "0.72rem", fontWeight: "600",
                        background: res.statut === "conforme" ? "#DCFCE7" : "#FEE2E2",
                        color: res.statut === "conforme" ? C.vert : C.rouge
                      }}>
                        {res.statut === "conforme" ? <Icon.check /> : <Icon.close />} {nom}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================
            VUE RÉSULTATS
        ==================================================== */}
        {vue === "resultats" && resultat && (
          <div style={{ maxWidth: "900px", margin: "0 auto" }}>
            <h1 style={{ color: C.bleu, fontSize: "1.5rem", fontWeight: "800", marginBottom: "1.5rem" }}>
              Rapport de Conformité
            </h1>

            {/* Bannière résultat */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: "1rem", marginBottom: "1.5rem" }}>
              <div style={{ background: resultat.conformite_globale === "conforme" ? C.vert : C.rouge, padding: "1.5rem", borderRadius: "10px", color: C.blanc }}>
                <p style={{ margin: "0 0 0.3rem", fontSize: "0.72rem", fontWeight: "700", opacity: 0.85, textTransform: "uppercase", letterSpacing: "0.8px" }}>Résultat global</p>
                <p style={{ margin: "0 0 0.2rem", fontSize: "1.2rem", fontWeight: "800" }}>
                  {resultat.conformite_globale === "conforme" ? "Conforme" : "Non Conforme"}
                </p>
                <p style={{ margin: 0, fontSize: "2.5rem", fontWeight: "900", lineHeight: 1 }}>{resultat.score_conformite}%</p>
              </div>
              {stats && [
                { label: "Conformes",    value: stats.conformes,    color: C.vert,   bg: "#DCFCE7" },
                { label: "Insuffisants", value: stats.insuffisants, color: C.rouge,  bg: "#FEE2E2" },
                { label: "En excès",     value: stats.exces,        color: C.orange, bg: "#FFEDD5" },
              ].map((s, i) => (
                <div key={i} style={{ background: s.bg, borderRadius: "10px", padding: "1.2rem 1.5rem", textAlign: "center", minWidth: "90px" }}>
                  <p style={{ margin: "0 0 0.2rem", fontSize: "2rem", fontWeight: "900", color: s.color }}>{s.value}</p>
                  <p style={{ margin: 0, color: s.color, fontWeight: "600", fontSize: "0.78rem" }}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Boutons */}
            <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
              <button onClick={() => exporterPDF(null, false)}
                style={{ flex: 1, padding: "0.8rem", background: C.bleu, color: C.blanc, border: "none", borderRadius: "8px", fontSize: "0.88rem", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                <Icon.pdf /> Exporter PDF
              </button>
              <button onClick={() => setVue("accueil")}
                style={{ flex: 1, padding: "0.8rem", background: C.blanc, border: "1px solid #D1D5DB", borderRadius: "8px", fontSize: "0.88rem", fontWeight: "600", cursor: "pointer", color: C.bleu, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                <Icon.plus /> Nouvelle analyse
              </button>
            </div>

            {/* Tableau */}
            <div style={{ background: C.blanc, borderRadius: "10px", overflow: "hidden", boxShadow: "0 1px 6px rgba(27,43,75,0.08)" }}>
              <div style={{ padding: "1rem 1.5rem", background: C.bleu }}>
                <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: "700", color: C.blanc }}>Détail par station</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.87rem" }}>
                <thead>
                  <tr style={{ background: "#F8FAFF" }}>
                    {["Station", "Présents", "Requis", "Manquants", "Supplémentaires", "Statut"].map(h => (
                      <th key={h} style={{ padding: "0.8rem 1rem", textAlign: "center", color: C.bleu, fontWeight: "700", fontSize: "0.78rem", borderBottom: "2px solid #E5E7EB", textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resultat.stations.map((st, i) => {
                    const s = couleurStatut(st.statut);
                    return (
                      <tr key={i} style={{ background: i % 2 === 0 ? C.blanc : "#FAFBFC", borderBottom: "1px solid #F3F4F6" }}>
                        <td style={{ padding: "0.75rem 1rem", fontWeight: "600", color: C.bleu }}>{st.nom}</td>
                        <td style={{ padding: "0.75rem", textAlign: "center", fontWeight: "700", color: C.bleu }}>{st.presents}</td>
                        <td style={{ padding: "0.75rem", textAlign: "center", color: C.gris }}>{st.requis}</td>
                        <td style={{ padding: "0.75rem", textAlign: "center", color: st.manquants > 0 ? C.rouge : C.gris, fontWeight: st.manquants > 0 ? "700" : "400" }}>{st.manquants}</td>
                        <td style={{ padding: "0.75rem", textAlign: "center", color: st.supplementaires > 0 ? C.orange : C.gris }}>{st.supplementaires}</td>
                        <td style={{ padding: "0.75rem", textAlign: "center" }}>
                          <span style={{ background: s.bg, color: s.color, padding: "0.25rem 0.7rem", borderRadius: "20px", fontSize: "0.75rem", fontWeight: "700" }}>{s.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================
            VUE HISTORIQUE
        ==================================================== */}
        {vue === "historique" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
              <div>
                <h1 style={{ color: C.bleu, fontSize: "1.5rem", fontWeight: "800", margin: "0 0 0.2rem" }}>Historique des analyses</h1>
                <p style={{ color: C.gris, margin: 0, fontSize: "0.87rem" }}>{historiqueTrie.length} analyse(s) trouvée(s)</p>
              </div>
              <button onClick={exporterExcel} disabled={historiqueTrie.length === 0}
                style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.6rem 1.2rem", background: historiqueTrie.length === 0 ? "#94A3B8" : C.vert, color: C.blanc, border: "none", borderRadius: "7px", cursor: historiqueTrie.length === 0 ? "not-allowed" : "pointer", fontWeight: "600", fontSize: "0.85rem" }}>
                <Icon.excel /> Exporter Excel
              </button>
            </div>

            {/* Filtres */}
            <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.2rem 1.5rem", marginBottom: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)", display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
              {[
                { label: "Type de buffet", value: filtreType, setter: setFiltreType, options: [["", "Tous les types"], ["petit-dejeuner", "Petit-déjeuner"], ["dejeuner", "Déjeuner"], ["diner", "Dîner"]] },
                { label: "Conformité", value: filtreConformite, setter: setFiltreConformite, options: [["", "Tous"], ["conforme", "Conforme"], ["non conforme", "Non conforme"]] },
              ].map(f => (
                <div key={f.label}>
                  <label style={{ display: "block", fontSize: "0.7rem", fontWeight: "700", color: C.gris, marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>{f.label}</label>
                  <select value={f.value} onChange={e => f.setter(e.target.value)}
                    style={{ padding: "0.5rem 0.8rem", borderRadius: "6px", border: "1px solid #D1D5DB", fontSize: "0.85rem", color: C.bleu }}>
                    {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              ))}
              {[
                { label: "Date début", value: filtreDateDebut, setter: setFiltreDateDebut },
                { label: "Date fin",   value: filtreDateFin,   setter: setFiltreDateFin },
              ].map(f => (
                <div key={f.label}>
                  <label style={{ display: "block", fontSize: "0.7rem", fontWeight: "700", color: C.gris, marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>{f.label}</label>
                  <input type="date" value={f.value} onChange={e => f.setter(e.target.value)}
                    style={{ padding: "0.5rem 0.8rem", borderRadius: "6px", border: "1px solid #D1D5DB", fontSize: "0.85rem" }} />
                </div>
              ))}
              <button onClick={() => { setFiltreType(""); setFiltreConformite(""); setFiltreDateDebut(""); setFiltreDateFin(""); }}
                style={{ padding: "0.5rem 1rem", background: C.grisClair, border: "1px solid #D1D5DB", borderRadius: "6px", cursor: "pointer", fontSize: "0.82rem", color: C.bleu, fontWeight: "600" }}>
                Réinitialiser
              </button>
            </div>

            {/* Tableau */}
            <div style={{ background: C.blanc, borderRadius: "10px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ background: C.bleu, color: C.blanc }}>
                      {[
                        { label: "N°", col: "id" }, { label: "Date", col: "date" }, { label: "Heure", col: "heure" },
                        { label: "Type", col: "type_buffet" }, { label: "Étoiles", col: "etoiles" },
                        { label: "Conformité", col: "conformite" }, { label: "Score", col: null },
                        { label: "Conformes", col: null }, { label: "Insuffisants", col: null },
                        { label: "Observations", col: null }, { label: "Actions", col: null },
                      ].map((col, i) => (
                        <th key={i} onClick={() => col.col && changerTri(col.col)}
                          style={{ padding: "0.85rem 0.8rem", textAlign: "left", fontWeight: "600", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.4px", cursor: col.col ? "pointer" : "default", whiteSpace: "nowrap", borderRight: "1px solid rgba(255,255,255,0.08)" }}>
                          {col.label}{col.col && icTri(col.col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {historiqueTrie.length === 0 ? (
                      <tr><td colSpan={11} style={{ padding: "3rem", textAlign: "center", color: C.gris }}>Aucune analyse trouvée.</td></tr>
                    ) : (
                      historiqueTrie.map((entry, index) => {
                        const conformes    = entry.stations.filter(s => s.statut === "conforme").length;
                        const insuffisants = entry.stations.filter(s => s.statut === "insuffisant").length;
                        return (
                          <tr key={entry.id} style={{ background: index % 2 === 0 ? C.blanc : "#FAFBFC", borderBottom: "1px solid #F3F4F6" }}>
                            <td style={{ padding: "0.8rem", color: "#9CA3AF", fontWeight: "600", fontSize: "0.8rem" }}>#{entry.id}</td>
                            <td style={{ padding: "0.8rem", fontWeight: "600", color: C.bleu }}>{entry.date}</td>
                            <td style={{ padding: "0.8rem", color: C.gris }}>{entry.heure}</td>
                            <td style={{ padding: "0.8rem", color: C.bleu }}>
                              {entry.type_buffet === "petit-dejeuner" ? "Petit-déjeuner" : entry.type_buffet === "dejeuner" ? "Déjeuner" : "Dîner"}
                            </td>
                            <td style={{ padding: "0.8rem", color: C.or, letterSpacing: "2px" }}>{"★".repeat(parseInt(entry.etoiles))}</td>
                            <td style={{ padding: "0.8rem" }}>
                              <span style={{ padding: "0.25rem 0.7rem", borderRadius: "20px", fontSize: "0.75rem", fontWeight: "700", background: entry.conformite === "conforme" ? "#DCFCE7" : "#FEE2E2", color: entry.conformite === "conforme" ? C.vert : C.rouge }}>
                                {entry.conformite === "conforme" ? "Conforme" : "Non conforme"}
                              </span>
                            </td>
                            <td style={{ padding: "0.8rem", textAlign: "center", fontWeight: "700", color: entry.score_conformite >= 80 ? C.vert : C.rouge }}>
                              {entry.score_conformite}%
                            </td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: C.vert, fontWeight: "700" }}>{conformes}</td>
                            <td style={{ padding: "0.8rem", textAlign: "center", color: C.rouge, fontWeight: "700" }}>{insuffisants}</td>
                            <td style={{ padding: "0.8rem", color: C.gris, fontSize: "0.8rem", maxWidth: "160px" }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={entry.observations}>{entry.observations}</div>
                            </td>
                            <td style={{ padding: "0.8rem" }}>
                              <div style={{ display: "flex", gap: "0.4rem" }}>
                                <button onClick={() => setAnalyseDetail(entry)} title="Voir le détail"
                                  style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#EFF6FF", color: "#2563EB", border: "none", borderRadius: "5px", padding: "0.4rem 0.6rem", cursor: "pointer" }}>
                                  <Icon.eye />
                                </button>
                                <button onClick={() => exporterPDF(entry, true)} title="Télécharger PDF"
                                  style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#F0FDF4", color: C.vert, border: "none", borderRadius: "5px", padding: "0.4rem 0.6rem", cursor: "pointer" }}>
                                  <Icon.pdf />
                                </button>
                                <button onClick={() => supprimerAnalyse(entry.id)} title="Supprimer"
                                  style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#FEE2E2", color: C.rouge, border: "none", borderRadius: "5px", padding: "0.4rem 0.6rem", cursor: "pointer" }}>
                                  <Icon.trash />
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
              {historiqueTrie.length > 0 && (
                <div style={{ padding: "0.8rem 1.5rem", background: "#F8FAFF", borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "space-between", fontSize: "0.82rem", color: C.gris }}>
                  <span>Total : <strong style={{ color: C.bleu }}>{historiqueTrie.length}</strong> analyse(s)</span>
                  <span>
                    Conformes : <strong style={{ color: C.vert }}>{historiqueTrie.filter(e => e.conformite === "conforme").length}</strong>
                    {" — "}
                    Non conformes : <strong style={{ color: C.rouge }}>{historiqueTrie.filter(e => e.conformite !== "conforme").length}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================
            VUE DASHBOARD
        ==================================================== */}
        {vue === "dashboard" && (
          <div>
            {/* En-tête */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h1 style={{ color: C.bleu, fontSize: "1.5rem", fontWeight: "800", margin: "0 0 0.2rem" }}>Dashboard</h1>
                <p style={{ color: C.gris, margin: 0, fontSize: "0.87rem" }}>Vue d'ensemble de la qualité des buffets</p>
              </div>
              <div style={{ display: "flex", gap: "0.8rem" }}>
                <select value={dashPeriode} onChange={e => setDashPeriode(Number(e.target.value))}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "6px", border: "1px solid #D1D5DB", fontSize: "0.85rem", color: C.bleu, fontWeight: "600" }}>
                  <option value={7}>7 derniers jours</option>
                  <option value={30}>30 derniers jours</option>
                  <option value={90}>3 derniers mois</option>
                </select>
                <select value={dashType} onChange={e => setDashType(e.target.value)}
                  style={{ padding: "0.5rem 0.8rem", borderRadius: "6px", border: "1px solid #D1D5DB", fontSize: "0.85rem", color: C.bleu }}>
                  <option value="">Tous les buffets</option>
                  <option value="petit-dejeuner">Petit-déjeuner</option>
                  <option value="dejeuner">Déjeuner</option>
                  <option value="diner">Dîner</option>
                </select>
              </div>
            </div>

            {dashChargement ? (
              <div style={{ textAlign: "center", padding: "4rem", color: C.gris, background: C.blanc, borderRadius: "12px" }}>
                Chargement des données...
              </div>
            ) : !dashData || dashData.kpis.total_analyses === 0 ? (
              <div style={{ textAlign: "center", padding: "4rem", background: C.blanc, borderRadius: "12px", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                <p style={{ color: C.gris, fontSize: "0.95rem", marginBottom: "1rem" }}>Aucune analyse sur cette période.</p>
                <button onClick={() => setVue("accueil")}
                  style={{ padding: "0.7rem 1.5rem", background: C.bleu, color: C.blanc, border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}>
                  Lancer une première analyse
                </button>
              </div>
            ) : (
              <>
                {/* KPI Cards */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
                  {[
                    { label: "Analyses effectuées", value: dashData.kpis.total_analyses, suffix: "",  color: C.bleu,  border: C.bleu },
                    { label: "Taux de conformité",  value: dashData.kpis.taux_conformite, suffix: "%", color: dashData.kpis.taux_conformite >= 70 ? C.vert : C.rouge, border: dashData.kpis.taux_conformite >= 70 ? C.vert : C.rouge },
                    { label: "Score moyen",          value: dashData.kpis.score_moyen,     suffix: "%", color: dashData.kpis.score_moyen >= 70 ? C.vert : C.rouge,    border: dashData.kpis.score_moyen >= 70 ? C.vert : C.rouge },
                    { label: "Tendance",             value: dashData.kpis.tendance > 0 ? `+${dashData.kpis.tendance}` : dashData.kpis.tendance, suffix: "%", color: dashData.kpis.tendance >= 0 ? C.vert : C.rouge, border: dashData.kpis.tendance >= 0 ? C.vert : C.rouge },
                  ].map((kpi, i) => (
                    <div key={i} style={{ background: C.blanc, borderRadius: "10px", padding: "1.3rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)", borderTop: `3px solid ${kpi.border}` }}>
                      <p style={{ margin: "0 0 0.5rem", fontSize: "0.7rem", fontWeight: "700", color: C.gris, textTransform: "uppercase", letterSpacing: "0.8px" }}>{kpi.label}</p>
                      <p style={{ margin: 0, fontSize: "2rem", fontWeight: "900", color: kpi.color }}>
                        {kpi.value}{kpi.suffix}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Graphiques ligne 1 */}
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1rem", marginBottom: "1rem" }}>

                  {/* Évolution score */}
                  <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ margin: "0 0 1.2rem", color: C.bleu, fontSize: "0.88rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Évolution du score de conformité
                    </h3>
                    <ResponsiveContainer width="100%" height={210}>
                      <LineChart data={dashData.evolution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.gris }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: C.gris }} unit="%" />
                        <Tooltip formatter={v => [`${v}%`, "Score"]} contentStyle={{ borderRadius: "8px", border: `1px solid #E5E7EB`, fontSize: "0.82rem" }} />
                        <Line type="monotone" dataKey="score" stroke={C.bleu} strokeWidth={2.5} dot={{ fill: C.bleu, r: 4, strokeWidth: 0 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Répartition */}
                  <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ margin: "0 0 1.2rem", color: C.bleu, fontSize: "0.88rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Répartition
                    </h3>
                    <ResponsiveContainer width="100%" height={210}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Conforme",     value: dashData.repartition.conforme },
                            { name: "Non conforme", value: dashData.repartition.non_conforme },
                          ]}
                          cx="50%" cy="50%" outerRadius={75} innerRadius={35}
                          dataKey="value"
                          paddingAngle={3}
                        >
                          <Cell fill={C.vert} />
                          <Cell fill={C.rouge} />
                        </Pie>
                        <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: "8px", fontSize: "0.82rem" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: "flex", justifyContent: "center", gap: "1.2rem" }}>
                      {[{ label: "Conforme", color: C.vert }, { label: "Non conforme", color: C.rouge }].map(l => (
                        <div key={l.label} style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: C.gris }}>
                          <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: l.color }} />
                          {l.label}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Graphiques ligne 2 */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>

                  {/* Par type */}
                  <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ margin: "0 0 1.2rem", color: C.bleu, fontSize: "0.88rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Score par type de buffet
                    </h3>
                    <ResponsiveContainer width="100%" height={190}>
                      <BarChart data={dashData.par_type_buffet} barSize={40}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                        <XAxis dataKey="type" tick={{ fontSize: 10, fill: C.gris }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: C.gris }} unit="%" />
                        <Tooltip formatter={v => [`${v}%`, "Score moyen"]} contentStyle={{ borderRadius: "8px", fontSize: "0.82rem" }} />
                        <Bar dataKey="score_moyen" fill={C.bleu} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Stations insuffisantes */}
                  <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ margin: "0 0 1.2rem", color: C.bleu, fontSize: "0.88rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Stations les plus insuffisantes
                    </h3>
                    {dashData.stations_problematiques.length === 0 ? (
                      <p style={{ color: C.gris, textAlign: "center", padding: "2rem 0", fontSize: "0.88rem" }}>Aucune station insuffisante sur la période.</p>
                    ) : (
                      <div style={{ overflowY: "auto", maxHeight: "190px" }}>
                        {dashData.stations_problematiques.slice(0, 8).map((s, i) => (
                          <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.8rem", marginBottom: "0.7rem" }}>
                            <span style={{ fontSize: "0.72rem", color: C.gris, minWidth: "16px", textAlign: "right", fontWeight: "600" }}>{i + 1}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                                <span style={{ fontSize: "0.78rem", fontWeight: "600", color: C.bleu }}>{s.nom}</span>
                                <span style={{ fontSize: "0.75rem", color: C.rouge, fontWeight: "700" }}>{s.taux_insuffisance}%</span>
                              </div>
                              <div style={{ background: "#FEE2E2", borderRadius: "4px", height: "5px" }}>
                                <div style={{ background: C.rouge, borderRadius: "4px", height: "5px", width: `${s.taux_insuffisance}%`, transition: "width 0.3s" }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Par jour de la semaine */}
                <div style={{ background: C.blanc, borderRadius: "10px", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                  <h3 style={{ margin: "0 0 1.2rem", color: C.bleu, fontSize: "0.88rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Score moyen par jour de la semaine
                  </h3>
                  <ResponsiveContainer width="100%" height={170}>
                    <BarChart data={dashData.par_jour_semaine.filter(j => j.score_moyen !== null)} barSize={36}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                      <XAxis dataKey="jour" tick={{ fontSize: 10, fill: C.gris }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: C.gris }} unit="%" />
                      <Tooltip formatter={v => [`${v}%`, "Score moyen"]} contentStyle={{ borderRadius: "8px", fontSize: "0.82rem" }} />
                      <Bar dataKey="score_moyen" radius={[4, 4, 0, 0]}>
                        {dashData.par_jour_semaine.filter(j => j.score_moyen !== null).map((entry, i) => (
                          <Cell key={i} fill={entry.score_moyen >= 80 ? C.vert : entry.score_moyen >= 60 ? C.or : C.rouge} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* ====================================================
          MODAL DÉTAIL HISTORIQUE
      ==================================================== */}
      {analyseDetail && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
          onClick={() => setAnalyseDetail(null)}>
          <div style={{ background: C.blanc, borderRadius: "14px", padding: "2rem", maxWidth: "780px", width: "90%", maxHeight: "80vh", overflow: "auto", boxShadow: "0 8px 32px rgba(27,43,75,0.18)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ margin: "0 0 0.3rem", color: C.bleu, fontWeight: "800", fontSize: "1.1rem" }}>
                  Analyse #{analyseDetail.id} — {analyseDetail.date}
                </h3>
                <p style={{ margin: 0, color: C.gris, fontSize: "0.85rem" }}>
                  {analyseDetail.type_buffet} — {"★".repeat(parseInt(analyseDetail.etoiles))} — Score : <strong style={{ color: C.bleu }}>{analyseDetail.score_conformite}%</strong>
                </p>
              </div>
              <button onClick={() => setAnalyseDetail(null)}
                style={{ background: C.grisClair, border: "none", borderRadius: "6px", padding: "0.5rem 1rem", cursor: "pointer", color: C.bleu, fontWeight: "600", fontSize: "0.85rem" }}>
                Fermer
              </button>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: C.bleu, color: C.blanc }}>
                  {["Station", "Présents", "Requis", "Manquants", "Statut"].map(h => (
                    <th key={h} style={{ padding: "0.7rem 0.8rem", textAlign: "center", fontWeight: "600", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.4px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analyseDetail.stations.map((st, i) => {
                  const s = couleurStatut(st.statut);
                  return (
                    <tr key={i} style={{ background: i % 2 === 0 ? C.blanc : "#FAFBFC", borderBottom: "1px solid #F3F4F6" }}>
                      <td style={{ padding: "0.65rem 0.8rem", fontWeight: "600", color: C.bleu }}>{st.nom}</td>
                      <td style={{ padding: "0.65rem", textAlign: "center", fontWeight: "700", color: C.bleu }}>{st.presents}</td>
                      <td style={{ padding: "0.65rem", textAlign: "center", color: C.gris }}>{st.requis}</td>
                      <td style={{ padding: "0.65rem", textAlign: "center", color: st.manquants > 0 ? C.rouge : C.gris, fontWeight: st.manquants > 0 ? "700" : "400" }}>{st.manquants}</td>
                      <td style={{ padding: "0.65rem", textAlign: "center" }}>
                        <span style={{ background: s.bg, color: s.color, padding: "0.2rem 0.65rem", borderRadius: "20px", fontSize: "0.73rem", fontWeight: "700" }}>{s.label}</span>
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