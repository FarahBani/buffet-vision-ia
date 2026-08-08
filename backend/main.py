# ============================================================
# MAIN.PY — Backend FastAPI — Buffet Vision IA v2 (corrigé)
# ============================================================
# Endpoints :
#   POST   /analyser-station  → Analyse un groupe de stations (wizard)
#   POST   /finaliser-analyse → Sauvegarde l'analyse complète
#   POST   /analyser          → Ancien mode (compatibilité)
#   GET    /historique        → Récupère l'historique filtré
#   DELETE /historique/{id}   → Supprime une analyse
#   GET    /dashboard         → Statistiques et graphiques
#
# CORRECTIFS APPLIQUÉS DANS CETTE VERSION :
#   1. Prompt IA : règle de comptage explicite pour éviter que
#      plusieurs bols/plats identiques soient comptés en double
#      (ex : 3 bols de la même soupe = 1 élément, pas 3)
#   2. Calcul du statut : distinction claire entre "conforme"
#      (présents == requis) et "exces" (présents > requis),
#      qui étaient auparavant tous les deux classés "conforme"
# ============================================================

# ------------------------------------------------------------
# IMPORTS
# ------------------------------------------------------------
import re                        # Nettoyage balises <think> de Qwen
import base64                    # Encodage images pour Groq
import json                      # Manipulation JSON
import os                        # Variables d'environnement
import asyncio                   # Throttling entre appels IA
from datetime import datetime, timedelta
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
# Nombre d'éléments requis par station, type de buffet et
# classement (4 ou 5 étoiles)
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
# Utilisée par le wizard (endpoint /analyser-station)
#
# CORRECTIF : ajout d'une règle de comptage explicite pour que
# l'IA ne confonde pas "nombre de contenants/bols" avec
# "nombre de recettes distinctes". Sans cette règle, l'IA
# hésitait entre compter 1 ou 3 pour 3 bols de la même soupe.
# ============================================================
def construire_prompt_groupe(stations_liste: list, standard: dict) -> str:
    lignes = "\n".join([
        f"- {s} : {standard.get(s, 0)} elements required"
        for s in stations_liste
    ])
    return f"""You are a hotel buffet quality control expert in Tunisia.

You are analyzing a buffet photo containing these stations:
{lignes}

For each station listed above, count the number of DISTINCT food preparations/recipes visible.

CRITICAL COUNTING RULE — READ CAREFULLY:
- Count DISTINCT recipes/varieties, NOT the number of bowls, plates, trays or containers.
- If the SAME dish/recipe appears in multiple bowls, plates or containers (e.g., three bowls of the same lentil soup, two trays of the same salad), count it as ONE (1) element, not multiple.
- Only count as SEPARATE elements when the food is visually a DIFFERENT recipe/preparation (different color, different visible ingredients, different sauce, different dish entirely).
- Example: three bowls all containing the same green lentil-spinach soup = 1 element (Soupes).
- Example: one bowl of lentil soup + one bowl of tomato soup = 2 elements (Soupes).
- Duplicated servings of an identical dish for buffet refill purposes must never be double-counted.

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
# Même règle de comptage ajoutée pour rester cohérent avec
# le prompt du wizard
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
For each visible station, count the number of DISTINCT food preparations/recipes present.

CRITICAL COUNTING RULE — READ CAREFULLY:
- Count DISTINCT recipes/varieties, NOT the number of bowls, plates, trays or containers.
- If the SAME dish/recipe appears in multiple bowls or containers, count it as ONE (1) element, not multiple.
- Only count as SEPARATE elements when the food is visually a DIFFERENT recipe/preparation.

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

statut values: conforme (presents == requis), insuffisant (presents < requis), or exces (presents > requis).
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
# FONCTION : CALCULER LE STATUT D'UNE STATION
# CORRECTIF : distingue désormais 3 cas au lieu de 2.
# Avant : presents >= requis → toujours "conforme" (bug : un
# excès de produits n'était jamais détecté comme "exces").
# Maintenant :
#   - presents == requis → conforme
#   - presents >  requis → exces
#   - presents <  requis → insuffisant
# ============================================================
def calculer_statut(presents: int, requis: int) -> dict:
    if presents == requis:
        return {"statut": "conforme", "manquants": 0, "supplementaires": 0}
    elif presents > requis:
        return {"statut": "exces", "manquants": 0, "supplementaires": presents - requis}
    else:
        return {"statut": "insuffisant", "manquants": requis - presents, "supplementaires": 0}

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
            # Désactiver le thinking + basse température pour des
            # réponses stables et cohérentes d'un appel à l'autre
            config=types.GenerateContentConfig(
                thinking_config=types.ThinkingConfig(thinking_budget=0),
                temperature=0.1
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

        # CORRECTIF : calcul du statut via la fonction dédiée,
        # qui distingue bien "conforme" / "exces" / "insuffisant"
        statut_info = calculer_statut(presents, requis)

        resultats.append({
            "nom": nom_station,
            "presents": presents,
            "requis": requis,
            "manquants": statut_info["manquants"],
            "supplementaires": statut_info["supplementaires"],
            "statut": statut_info["statut"],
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
            # Station sautée → insuffisant par défaut (0 présent)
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
    # Un buffet est "conforme" seulement si TOUTES les stations
    # sont conformes (ni insuffisantes, ni en excès)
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

    # Compléter avec le standard complet et RECALCULER le statut
    # via la même fonction que le wizard, pour garantir la
    # cohérence entre les deux modes d'analyse
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_fusionnees:
            station = stations_fusionnees[nom_station]
            presents = station.get("presents", 0)
            statut_info = calculer_statut(presents, requis)
            stations_completes.append({
                "nom": nom_station,
                "presents": presents,
                "requis": requis,
                "manquants": statut_info["manquants"],
                "supplementaires": statut_info["supplementaires"],
                "statut": statut_info["statut"],
                "observations": station.get("observations", "")
            })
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

# ============================================================
# ENDPOINT 6 : DASHBOARD — Statistiques globales
# GET /dashboard
# Retourne tous les KPIs et données pour les graphiques
# Paramètres optionnels : periode (7/30/90), type_buffet, etoiles
# ============================================================
@app.get("/dashboard")
def get_dashboard(
    periode: int = Query(30),              # Nombre de jours (7, 30, 90)
    type_buffet: str = Query(None),        # Filtre type buffet
    etoiles: str = Query(None),            # Filtre classement
    db: Session = Depends(get_db)
):
    # Calculer la date de début selon la période choisie
    date_debut = datetime.now() - timedelta(days=periode)

    # ------------------------------------------------------------
    # REQUÊTE DE BASE — Filtres appliqués
    # ------------------------------------------------------------
    query = db.query(Analyse).filter(Analyse.date >= date_debut)
    if type_buffet:
        query = query.filter(Analyse.type_buffet == type_buffet)
    if etoiles:
        query = query.filter(Analyse.etoiles == etoiles)

    analyses = query.order_by(Analyse.date.asc()).all()

    # Si aucune analyse → retourner des données vides
    if not analyses:
        return {
            "kpis": {
                "total_analyses": 0,
                "taux_conformite": 0,
                "score_moyen": 0,
                "tendance": 0
            },
            "evolution": [],
            "par_type_buffet": [],
            "stations_problematiques": [],
            "repartition": {"conforme": 0, "non_conforme": 0},
            "par_jour_semaine": []
        }

    # ------------------------------------------------------------
    # KPI 1 : Total analyses
    # ------------------------------------------------------------
    total = len(analyses)

    # ------------------------------------------------------------
    # KPI 2 : Taux de conformité global (%)
    # ------------------------------------------------------------
    nb_conformes = len([a for a in analyses if a.conformite == "conforme"])
    taux_conformite = round((nb_conformes / total) * 100, 1)

    # ------------------------------------------------------------
    # KPI 3 : Score moyen de conformité
    # ------------------------------------------------------------
    scores = []
    for a in analyses:
        stations = json.loads(a.stations_json)
        if stations:
            score = round(
                len([s for s in stations if s["statut"] == "conforme"]) /
                len(stations) * 100, 1
            )
            scores.append(score)
    score_moyen = round(sum(scores) / len(scores), 1) if scores else 0

    # ------------------------------------------------------------
    # KPI 4 : Tendance (comparaison première moitié vs deuxième moitié)
    # Positif = amélioration, Négatif = dégradation
    # ------------------------------------------------------------
    moitie = len(analyses) // 2
    if moitie > 0:
        scores_debut = scores[:moitie]
        scores_fin = scores[moitie:]
        moy_debut = sum(scores_debut) / len(scores_debut) if scores_debut else 0
        moy_fin = sum(scores_fin) / len(scores_fin) if scores_fin else 0
        tendance = round(moy_fin - moy_debut, 1)
    else:
        tendance = 0

    # ------------------------------------------------------------
    # GRAPHIQUE 1 : Évolution du score dans le temps
    # Groupé par jour
    # ------------------------------------------------------------
    evolution_par_jour = {}
    for a, score in zip(analyses, scores):
        jour = a.date.strftime("%d/%m")
        if jour not in evolution_par_jour:
            evolution_par_jour[jour] = []
        evolution_par_jour[jour].append(score)

    evolution = [
        {
            "date": jour,
            "score": round(sum(vals) / len(vals), 1),
            "nb_analyses": len(vals)
        }
        for jour, vals in evolution_par_jour.items()
    ]

    # ------------------------------------------------------------
    # GRAPHIQUE 2 : Conformité par type de buffet
    # ------------------------------------------------------------
    types = ["petit-dejeuner", "dejeuner", "diner"]
    par_type = []
    for t in types:
        analyses_type = [a for a in analyses if a.type_buffet == t]
        if analyses_type:
            scores_type = []
            for a in analyses_type:
                stations = json.loads(a.stations_json)
                if stations:
                    s = round(len([s for s in stations if s["statut"] == "conforme"]) / len(stations) * 100, 1)
                    scores_type.append(s)
            par_type.append({
                "type": "Petit-déjeuner" if t == "petit-dejeuner" else "Déjeuner" if t == "dejeuner" else "Dîner",
                "score_moyen": round(sum(scores_type) / len(scores_type), 1) if scores_type else 0,
                "nb_analyses": len(analyses_type),
                "taux_conformite": round(len([a for a in analyses_type if a.conformite == "conforme"]) / len(analyses_type) * 100, 1)
            })

    # ------------------------------------------------------------
    # GRAPHIQUE 3 : Top 10 stations les plus souvent insuffisantes
    # ------------------------------------------------------------
    compteur_stations = {}
    for a in analyses:
        stations = json.loads(a.stations_json)
        for s in stations:
            nom = s["nom"]
            if nom not in compteur_stations:
                compteur_stations[nom] = {"insuffisant": 0, "total": 0}
            compteur_stations[nom]["total"] += 1
            if s["statut"] == "insuffisant":
                compteur_stations[nom]["insuffisant"] += 1

    stations_problematiques = sorted([
        {
            "nom": nom,
            "nb_insuffisant": vals["insuffisant"],
            "taux_insuffisance": round(vals["insuffisant"] / vals["total"] * 100, 1) if vals["total"] > 0 else 0
        }
        for nom, vals in compteur_stations.items()
        if vals["insuffisant"] > 0
    ], key=lambda x: x["taux_insuffisance"], reverse=True)[:10]

    # ------------------------------------------------------------
    # GRAPHIQUE 4 : Répartition conforme / non conforme
    # ------------------------------------------------------------
    repartition = {
        "conforme": nb_conformes,
        "non_conforme": total - nb_conformes
    }

    # ------------------------------------------------------------
    # GRAPHIQUE 5 : Score moyen par jour de la semaine
    # ------------------------------------------------------------
    jours_semaine = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]
    scores_par_jour = {j: [] for j in jours_semaine}

    for a, score in zip(analyses, scores):
        jour = jours_semaine[a.date.weekday()]
        scores_par_jour[jour].append(score)

    par_jour_semaine = [
        {
            "jour": jour,
            "score_moyen": round(sum(vals) / len(vals), 1) if vals else None,
            "nb_analyses": len(vals)
        }
        for jour, vals in scores_par_jour.items()
    ]

    # ------------------------------------------------------------
    # RETOURNER TOUTES LES DONNÉES DU DASHBOARD
    # ------------------------------------------------------------
    return {
        "kpis": {
            "total_analyses": total,
            "taux_conformite": taux_conformite,
            "score_moyen": score_moyen,
            "tendance": tendance
        },
        "evolution": evolution,
        "par_type_buffet": par_type,
        "stations_problematiques": stations_problematiques,
        "repartition": repartition,
        "par_jour_semaine": par_jour_semaine
    }