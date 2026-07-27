# ============================================================
# MAIN.PY — Backend FastAPI — Buffet Vision IA v2
# ============================================================
# Endpoints :
#   POST /analyser-station  → Analyse un groupe de stations
#   POST /finaliser-analyse → Sauvegarde l'analyse complète
#   POST /analyser          → Ancien mode (compatibilité)
#   GET  /historique        → Récupère l'historique filtré
#   DELETE /historique/{id} → Supprime une analyse
# ============================================================

# ------------------------------------------------------------
# IMPORTS
# ------------------------------------------------------------
import re                        # Nettoyage balises <think> de Qwen
import base64                    # Encodage images pour Groq
import json                      # Manipulation JSON
import os                        # Variables d'environnement
import asyncio                   # Throttling entre appels IA
from datetime import datetime
from fastapi import FastAPI, File, UploadFile, Form, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from groq import Groq
from dotenv import load_dotenv
from database import init_db, get_db, Analyse

# ------------------------------------------------------------
# INITIALISATION
# ------------------------------------------------------------
load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))
app = FastAPI(title="Buffet Vision IA")
init_db()

# Autoriser le frontend React à communiquer avec ce backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# STANDARDS DE RÉFÉRENCE
# Nombre d'éléments requis par station, type et classement
# ============================================================
STANDARDS = {
    "petit-dejeuner": {
        "4": {
            "Charcuterie": 4, "Fromage": 4, "Confiture": 4,
            "Beurre": 1, "Yaourt": 3, "Fruits": 3,
            "Viennoiserie": 3, "Pain": 2, "Jus frais": 1, "Omelette": 4,
            "Salades crudités": 6, "Assaisonnements": 5, "Condiments": 8,
            "Salades de fruits": 1, "Jus concentrés": 2, "Cornflakes": 4,
            "Cake": 3, "Pain toast": 2, "Oeufs à la coque": 2,
            "Saucisse": 1, "Crêpes/Gaufres/Pancake": 3, "Sorgho": 1,
            "Fruits séchés": 4, "Coin tunisien": 4, "Entrées chaudes": 4,
            "Show cooking": 1, "Sandwich corner": 1, "Compotes": 0,
            "Salades composées": 0
        },
        "5": {
            "Charcuterie": 6, "Fromage": 5, "Confiture": 5,
            "Compotes": 2, "Beurre": 1, "Yaourt": 4, "Fruits": 3,
            "Viennoiserie": 4, "Pain": 3, "Jus frais": 3, "Omelette": 4,
            "Salades crudités": 6, "Salades composées": 2, "Assaisonnements": 5,
            "Condiments": 8, "Salades de fruits": 1, "Cornflakes": 5,
            "Cake": 3, "Pain toast": 2, "Oeufs à la coque": 2,
            "Saucisse": 1, "Crêpes/Gaufres/Pancake": 3, "Sorgho": 1,
            "Fruits séchés": 4, "Coin tunisien": 4, "Entrées chaudes": 4,
            "Show cooking": 2, "Sandwich corner": 1
        }
    },
    "dejeuner": {
        "4": {
            "Soupes": 2, "Entrées chaudes": 4, "Suites": 3,
            "Garnitures": 4, "Show cooking": 1, "Grillades": 2,
            "Spécialité tunisienne": 2, "Plats végétariens": 1,
            "Pizza": 3, "Pâtes": 2, "Salades crudités": 8,
            "Salades composées": 8, "Assaisonnements salades": 5,
            "Condiments": 8, "Fruits": 4, "Pain": 3,
            "Enfant": 3, "Pâtisserie": 9, "Sandwich corner": 1,
            "Découpage": 0
        },
        "5": {
            "Soupes": 2, "Entrées chaudes": 4, "Suites": 3,
            "Garnitures": 4, "Show cooking": 2, "Grillades": 2,
            "Spécialité tunisienne": 2, "Plats végétariens": 1,
            "Pizza": 3, "Pâtes": 3, "Salades crudités": 8,
            "Salades composées": 8, "Assaisonnements salades": 7,
            "Condiments": 8, "Fruits": 4, "Pain": 4,
            "Enfant": 3, "Pâtisserie": 12, "Sandwich corner": 1,
            "Découpage": 0
        }
    },
    "diner": {
        "4": {
            "Soupes": 2, "Entrées chaudes": 4, "Suites": 3,
            "Garnitures": 4, "Découpage": 1, "Show cooking": 3,
            "Grillades": 2, "Spécialité tunisienne": 3, "Plats végétariens": 1,
            "Pizza": 4, "Pâtes": 2, "Salades crudités": 8,
            "Salades composées": 10, "Assaisonnements salades": 5,
            "Condiments": 8, "Miroirs": 1, "Fruits": 5,
            "Pain": 4, "Enfant": 3, "Pâtisserie": 10, "Sandwich corner": 1,
            "Fromage": 0
        },
        "5": {
            "Soupes": 2, "Entrées chaudes": 4, "Suites": 3,
            "Garnitures": 4, "Découpage": 2, "Show cooking": 4,
            "Grillades": 2, "Spécialité tunisienne": 3, "Plats végétariens": 1,
            "Pizza": 4, "Pâtes": 3, "Salades crudités": 8,
            "Salades composées": 10, "Assaisonnements salades": 7,
            "Condiments": 10, "Miroirs": 2, "Fromage": 4, "Fruits": 6,
            "Pain": 5, "Enfant": 3, "Pâtisserie": 13, "Sandwich corner": 1
        }
    }
}

# ============================================================
# FONCTION : CONSTRUIRE LE PROMPT POUR UN GROUPE DE STATIONS
# L'IA sait exactement quelles stations analyser dans la photo
# ============================================================
def construire_prompt_groupe(stations_liste: list, standard: dict) -> str:
    lignes = "\n".join([
        f"- {s} : {standard.get(s, 0)} elements required"
        for s in stations_liste
    ])
    return f"""You are a hotel buffet quality control expert in Tunisia.

You are analyzing a buffet photo containing these stations:
{lignes}

For each station listed above, count the number of distinct elements visible.
A station with 0 visible elements should have presents = 0.

Reply ONLY in JSON, no thinking, no explanation:
{{
  "stations": [
    {{"nom": "Fromage", "presents": 4, "observations": "4 types of cheese visible"}},
    {{"nom": "Charcuterie", "presents": 3, "observations": "3 types of cold cuts"}}
  ]
}}

IMPORTANT:
- Include ALL stations listed above in your response, even if presents = 0
- Reply with JSON only, no text before or after
"""

# ============================================================
# FONCTION : CONSTRUIRE LE PROMPT GLOBAL (ancien mode)
# Conservé pour compatibilité avec l'endpoint /analyser
# ============================================================
def construire_prompt(type_buffet: str, etoiles: str) -> str:
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})
    lignes_standard = "\n".join(
        [f"- {station} : {nb} elements" for station, nb in standard.items()]
    )
    return f"""You are a hotel buffet quality control expert {etoiles} stars in Tunisia.

Standard required for {type_buffet} {etoiles} stars buffet:
{lignes_standard}

Look carefully at this buffet photo.
For each visible station, count the number of elements present.

Reply ONLY in JSON, no thinking, no explanation:
{{
  "type_buffet": "{type_buffet}",
  "classement": "{etoiles} etoiles",
  "stations": [
    {{
      "nom": "Fromage",
      "presents": 3,
      "requis": 4,
      "manquants": 1,
      "supplementaires": 0,
      "statut": "insuffisant"
    }}
  ],
  "conformite_globale": "non conforme",
  "observations": "general remarks"
}}

statut values: conforme, insuffisant, or exces.
IMPORTANT: Reply with JSON only, no text before or after.
"""

# ============================================================
# FONCTION : NETTOYER ET PARSER LE JSON
# Gère les balises <think> de Qwen et les backticks markdown
# ============================================================
def nettoyer_et_parser_json(texte: str) -> dict:
    # Étape 1 : Supprimer les balises <think>...</think> de Qwen
    texte_propre = re.sub(r'<think>.*?</think>', '', texte, flags=re.DOTALL)

    # Étape 2 : Si <think> non fermé, chercher le JSON directement
    if not texte_propre.strip() or texte_propre.strip().startswith('<think>'):
        match = re.search(r'\{.*\}', texte, flags=re.DOTALL)
        if match:
            texte_propre = match.group(0)

    # Étape 3 : Supprimer les backticks markdown
    texte_propre = texte_propre.replace("```json", "").replace("```", "").strip()

    # Étape 4 : Extraire le JSON entre accolades si du texte précède
    if not texte_propre.startswith('{'):
        match = re.search(r'\{.*\}', texte_propre, flags=re.DOTALL)
        if match:
            texte_propre = match.group(0)

    return json.loads(texte_propre)

# ============================================================
# FONCTION : APPEL IA (Gemini 3.5 Flash + fallback Groq/Qwen)
# Utilisée par tous les endpoints d'analyse
# ============================================================
async def appeler_ia(contenu: bytes, prompt: str) -> tuple[str, str]:
    """
    Retourne (texte_reponse, moteur_utilise)
    Essaie Gemini 3.5 Flash en priorité, Groq/Qwen en fallback
    """
    # TENTATIVE 1 : Gemini 3.5 Flash (prioritaire, plus précis)
    try:
        from google import genai
        from google.genai import types

        gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
        response = gemini_client.models.generate_content(
            model="gemini-3.5-flash",
            contents=[
                types.Part.from_bytes(data=contenu, mime_type="image/jpeg"),
                prompt,
            ],
            # Désactiver le thinking pour limiter la conso de tokens
            config=types.GenerateContentConfig(
                thinking_config=types.ThinkingConfig(thinking_budget=0)
            )
        )
        return response.text, "gemini"

    except Exception as e:
        print(f"⚠️ Gemini indisponible ({str(e)[:60]}) → Groq/Qwen")

    # TENTATIVE 2 : Groq + Qwen3.6 27B (fallback automatique)
    image_base64 = base64.b64encode(contenu).decode("utf-8")
    response = client.chat.completions.create(
        model="qwen/qwen3.6-27b",
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}
                },
                {"type": "text", "text": prompt}
            ]
        }],
        temperature=0.1,   # Basse température = réponses cohérentes
        max_tokens=4000    # Suffisant pour tous les groupes de stations
    )
    return response.choices[0].message.content, "groq"

# ============================================================
# ENDPOINT 1 : ANALYSER UN GROUPE DE STATIONS (wizard)
# POST /analyser-station
# Reçoit les photos d'un groupe + liste des stations du groupe
# Retourne les résultats pour chaque station du groupe
# ============================================================
@app.post("/analyser-station")
async def analyser_station(
    images: list[UploadFile] = File(...),
    type_buffet: str = Form(...),
    etoiles: str = Form(...),
    stations_groupe: str = Form(...),  # JSON liste des stations du groupe
):
    stations_liste = json.loads(stations_groupe)
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})

    # Construire le prompt ciblé sur ce groupe de stations
    prompt = construire_prompt_groupe(stations_liste, standard)

    print(f"📸 Analyse groupe {stations_liste} ({len(images)} photo(s))...")

    # Initialiser les meilleurs résultats pour chaque station du groupe
    meilleurs_presents = {s: 0 for s in stations_liste}
    meilleures_observations = {s: "" for s in stations_liste}
    moteur_final = None

    # Analyser chaque photo et garder le maximum par station
    for i, image in enumerate(images):
        contenu = await image.read()
        try:
            texte, moteur = await appeler_ia(contenu, prompt)
            moteur_final = moteur
            resultat = nettoyer_et_parser_json(texte)

            # Pour chaque station détectée, garder le maximum
            for station in resultat.get("stations", []):
                nom = station.get("nom", "")
                presents = station.get("presents", 0)
                if nom in meilleurs_presents and presents > meilleurs_presents[nom]:
                    meilleurs_presents[nom] = presents
                    meilleures_observations[nom] = station.get("observations", "")

            print(f"  ✅ Photo {i+1} analysée ({moteur})")

        except Exception as e:
            print(f"  ❌ Photo {i+1} échouée : {e}")
            continue

        # Throttling : 6 secondes entre chaque appel pour rester sous 10 RPM
        if i < len(images) - 1:
            await asyncio.sleep(6)

    # Construire les résultats finaux pour chaque station du groupe
    resultats = []
    for nom_station in stations_liste:
        requis = standard.get(nom_station, 0)
        presents = meilleurs_presents.get(nom_station, 0)

        # Calculer statut, manquants et supplémentaires
        if presents >= requis:
            statut = "conforme"
            manquants = 0
            supplementaires = presents - requis
        else:
            statut = "insuffisant"
            manquants = requis - presents
            supplementaires = 0

        resultats.append({
            "nom": nom_station,
            "presents": presents,
            "requis": requis,
            "manquants": manquants,
            "supplementaires": supplementaires,
            "statut": statut,
            "observations": meilleures_observations.get(nom_station, ""),
            "moteur_utilise": moteur_final
        })

    return resultats

# ============================================================
# ENDPOINT 2 : FINALISER L'ANALYSE COMPLÈTE (wizard)
# POST /finaliser-analyse
# Reçoit toutes les stations analysées depuis le frontend
# Complète les stations manquantes et sauvegarde en BDD
# ============================================================
@app.post("/finaliser-analyse")
async def finaliser_analyse(
    type_buffet: str = Form(...),
    etoiles: str = Form(...),
    stations_json: str = Form(...),  # JSON des stations déjà analysées
    db: Session = Depends(get_db)
):
    stations = json.loads(stations_json)
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})

    # Indexer les stations analysées par leur nom
    stations_par_nom = {s["nom"]: s for s in stations}

    # Compléter avec les stations non photographiées (sautées)
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_par_nom:
            # Station analysée → utiliser le résultat
            stations_completes.append(stations_par_nom[nom_station])
        else:
            # Station sautée → insuffisant par défaut
            stations_completes.append({
                "nom": nom_station,
                "presents": 0,
                "requis": requis,
                "manquants": requis,
                "supplementaires": 0,
                "statut": "insuffisant",
                "observations": "Station non photographiée"
            })

    # Calcul conformité globale et score
    non_conformes = [s for s in stations_completes if s["statut"] != "conforme"]
    conformite = "conforme" if len(non_conformes) == 0 else "non conforme"

    total = len(stations_completes)
    nb_conformes = len([s for s in stations_completes if s["statut"] == "conforme"])
    score = round((nb_conformes / total) * 100, 1) if total > 0 else 0

    # Fusionner les observations (ignorer les stations non photographiées)
    observations = " | ".join([
        s.get("observations", "") for s in stations_completes
        if s.get("observations") and s.get("observations") != "Station non photographiée"
    ])

    # Sauvegarder en base de données
    nouvelle_analyse = Analyse(
        date=datetime.now(),
        type_buffet=type_buffet,
        etoiles=etoiles,
        conformite=conformite,
        observations=observations,
        stations_json=json.dumps(stations_completes, ensure_ascii=False)
    )
    db.add(nouvelle_analyse)
    db.commit()
    db.refresh(nouvelle_analyse)

    return {
        "id": nouvelle_analyse.id,
        "type_buffet": type_buffet,
        "classement": f"{etoiles} étoiles",
        "stations": stations_completes,
        "conformite_globale": conformite,
        "score_conformite": score,
        "observations": observations,
        "nb_photos_analysees": len([s for s in stations if s.get("presents", 0) > 0])
    }

# ============================================================
# ENDPOINT 3 : ANALYSER TOUTES LES PHOTOS (ancien mode)
# POST /analyser — Conservé pour compatibilité
# ============================================================
@app.post("/analyser")
async def analyser_buffet(
    images: list[UploadFile] = File(...),
    type_buffet: str = Form(...),
    etoiles: str = Form(...),
    db: Session = Depends(get_db)
):
    prompt = construire_prompt(type_buffet, etoiles)
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})
    tous_resultats = []
    moteur_final = None

    for i, image in enumerate(images):
        contenu = await image.read()
        print(f"📸 Analyse photo {i+1}/{len(images)}...")

        try:
            texte, moteur = await appeler_ia(contenu, prompt)
            moteur_final = moteur
            resultat = nettoyer_et_parser_json(texte)
            tous_resultats.append(resultat)
            print(f"✅ Photo {i+1} parsée ({moteur})")
        except Exception as e:
            print(f"❌ Erreur photo {i+1} : {e}")
            continue

        # Throttling entre photos
        if i < len(images) - 1:
            await asyncio.sleep(6)

    if not tous_resultats:
        return {"erreur": "Aucune photo n'a pu être analysée. Réessayez."}

    # Fusion par maximum par station
    stations_fusionnees = {}
    for resultat in tous_resultats:
        for station in resultat.get("stations", []):
            nom = station["nom"]
            presents = station.get("presents", 0)
            if nom not in stations_fusionnees or presents > stations_fusionnees[nom]["presents"]:
                stations_fusionnees[nom] = station

    # Compléter avec le standard complet
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_fusionnees:
            stations_completes.append(stations_fusionnees[nom_station])
        else:
            stations_completes.append({
                "nom": nom_station, "presents": 0, "requis": requis,
                "manquants": requis, "supplementaires": 0, "statut": "insuffisant"
            })

    non_conformes = [s for s in stations_completes if s["statut"] != "conforme"]
    conformite = "conforme" if len(non_conformes) == 0 else "non conforme"

    total = len(stations_completes)
    nb_conformes = len([s for s in stations_completes if s["statut"] == "conforme"])
    score = round((nb_conformes / total) * 100, 1) if total > 0 else 0

    observations = " | ".join([
        r.get("observations", "") for r in tous_resultats if r.get("observations")
    ])

    nouvelle_analyse = Analyse(
        date=datetime.now(),
        type_buffet=type_buffet,
        etoiles=etoiles,
        conformite=conformite,
        observations=observations,
        stations_json=json.dumps(stations_completes, ensure_ascii=False)
    )
    db.add(nouvelle_analyse)
    db.commit()
    db.refresh(nouvelle_analyse)

    return {
        "id": nouvelle_analyse.id,
        "type_buffet": type_buffet,
        "classement": f"{etoiles} étoiles",
        "stations": stations_completes,
        "conformite_globale": conformite,
        "score_conformite": score,
        "observations": observations,
        "nb_photos_analysees": len(tous_resultats),
        "moteur_utilise": moteur_final
    }

# ============================================================
# ENDPOINT 4 : RÉCUPÉRER L'HISTORIQUE
# GET /historique — Avec filtres optionnels
# ============================================================
@app.get("/historique")
def get_historique(
    type_buffet: str = Query(None),
    conformite: str = Query(None),
    date_debut: str = Query(None),
    date_fin: str = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Analyse)

    if type_buffet:
        query = query.filter(Analyse.type_buffet == type_buffet)
    if conformite:
        query = query.filter(Analyse.conformite == conformite)
    if date_debut:
        query = query.filter(Analyse.date >= datetime.strptime(date_debut, "%Y-%m-%d"))
    if date_fin:
        query = query.filter(Analyse.date <= datetime.strptime(date_fin, "%Y-%m-%d"))

    analyses = query.order_by(Analyse.date.desc()).all()

    return [
        {
            "id": a.id,
            "date": a.date.strftime("%d/%m/%Y"),
            "heure": a.date.strftime("%H:%M"),
            "type_buffet": a.type_buffet,
            "etoiles": a.etoiles,
            "conformite": a.conformite,
            "observations": a.observations,
            "stations": json.loads(a.stations_json),
            "score_conformite": round(
                len([s for s in json.loads(a.stations_json) if s["statut"] == "conforme"]) /
                len(json.loads(a.stations_json)) * 100, 1
            ) if json.loads(a.stations_json) else 0
        }
        for a in analyses
    ]

# ============================================================
# ENDPOINT 5 : SUPPRIMER UNE ANALYSE
# DELETE /historique/{id}
# ============================================================
@app.delete("/historique/{analyse_id}")
def supprimer_analyse(analyse_id: int, db: Session = Depends(get_db)):
    analyse = db.query(Analyse).filter(Analyse.id == analyse_id).first()
    if not analyse:
        return {"erreur": "Analyse non trouvée"}
    db.delete(analyse)
    db.commit()
    return {"message": "Analyse supprimée avec succès"}