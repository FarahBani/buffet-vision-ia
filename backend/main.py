# ============================================================
# MAIN.PY — Backend FastAPI — Buffet Vision IA
# ============================================================
# Ce fichier est le cœur du backend. Il gère :
# 1. La réception des images depuis le frontend
# 2. L'appel aux modèles IA (Gemini prioritaire, Groq fallback)
# 3. La comparaison avec les standards hôteliers
# 4. La sauvegarde des analyses dans la base de données
# 5. La récupération de l'historique avec filtres
# ============================================================

# ------------------------------------------------------------
# IMPORTS
# ------------------------------------------------------------
import re                                           # Pour nettoyer les balises <think> de Qwen
import base64                                       # Pour encoder les images en base64
import json                                         # Pour manipuler les données JSON
import os                                           # Pour lire les variables d'environnement
from datetime import datetime                       # Pour horodater les analyses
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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# STANDARDS DE RÉFÉRENCE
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
            "Show cooking": 1, "Sandwich corner": 1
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
            "Enfant": 3, "Pâtisserie": 9, "Sandwich corner": 1
        },
        "5": {
            "Soupes": 2, "Entrées chaudes": 4, "Suites": 3,
            "Garnitures": 4, "Show cooking": 2, "Grillades": 2,
            "Spécialité tunisienne": 2, "Plats végétariens": 1,
            "Pizza": 3, "Pâtes": 3, "Salades crudités": 8,
            "Salades composées": 8, "Assaisonnements salades": 7,
            "Condiments": 8, "Fruits": 4, "Pain": 4,
            "Enfant": 3, "Pâtisserie": 12, "Sandwich corner": 1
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
            "Pain": 4, "Enfant": 3, "Pâtisserie": 10, "Sandwich corner": 1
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
# FONCTION : CONSTRUIRE LE PROMPT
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
Compare with the standard above.

Reply ONLY in JSON, exactly like this format, no thinking, no explanation:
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

    # Étape 4 : Chercher le JSON entre accolades si encore du texte avant
    if not texte_propre.startswith('{'):
        match = re.search(r'\{.*\}', texte_propre, flags=re.DOTALL)
        if match:
            texte_propre = match.group(0)

    return json.loads(texte_propre)

# ============================================================
# ENDPOINT 1 : ANALYSER UN BUFFET (MULTI-PHOTOS)
# POST /analyser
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

        texte = None
        moteur_utilise = None

        # --------------------------------------------------------
        # TENTATIVE 1 : Gemini (prioritaire)
        # --------------------------------------------------------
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
            )
            texte = response.text
            moteur_utilise = "gemini"
            print(f"✅ Photo {i+1} analysée avec Gemini")

        except Exception as e:
            # --------------------------------------------------------
            # TENTATIVE 2 : Groq + Qwen (fallback automatique)
            # --------------------------------------------------------
            print(f"⚠️ Gemini indisponible ({str(e)[:60]}) → Groq/Qwen")
            try:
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
                    temperature=0.1,
                    max_tokens=4000
                )
                texte = response.choices[0].message.content
                moteur_utilise = "groq"
                print(f"✅ Photo {i+1} analysée avec Groq/Qwen (fallback)")

            except Exception as e2:
                print(f"❌ Photo {i+1} : Groq aussi indisponible ({e2})")
                continue

        moteur_final = moteur_utilise

        # --------------------------------------------------------
        # PARSER LE JSON RETOURNÉ PAR L'IA
        # --------------------------------------------------------
        try:
            resultat = nettoyer_et_parser_json(texte)
            tous_resultats.append(resultat)
            print(f"✅ Photo {i+1} parsée avec succès")
        except Exception as e:
            print(f"❌ Erreur parsing JSON photo {i+1} : {e}")
            print(f"   Texte reçu : {texte[:200]}")
            continue

    # Si aucune photo n'a pu être analysée
    if not tous_resultats:
        return {"erreur": "Aucune photo n'a pu être analysée. Réessayez."}

    # ------------------------------------------------------------
    # FUSION DES RÉSULTATS (stratégie du maximum par station)
    # ------------------------------------------------------------
    stations_fusionnees = {}
    for resultat in tous_resultats:
        for station in resultat.get("stations", []):
            nom = station["nom"]
            presents = station.get("presents", 0)
            if nom not in stations_fusionnees or presents > stations_fusionnees[nom]["presents"]:
                stations_fusionnees[nom] = station

    # ------------------------------------------------------------
    # COMPARER AVEC LE STANDARD COMPLET
    # ------------------------------------------------------------
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_fusionnees:
            stations_completes.append(stations_fusionnees[nom_station])
        else:
            stations_completes.append({
                "nom": nom_station,
                "presents": 0,
                "requis": requis,
                "manquants": requis,
                "supplementaires": 0,
                "statut": "insuffisant"
            })

    # ------------------------------------------------------------
    # CALCUL CONFORMITÉ ET SCORE
    # ------------------------------------------------------------
    non_conformes = [s for s in stations_completes if s["statut"] != "conforme"]
    conformite = "conforme" if len(non_conformes) == 0 else "non conforme"

    total_stations = len(stations_completes)
    nb_conformes = len([s for s in stations_completes if s["statut"] == "conforme"])
    score_conformite = round((nb_conformes / total_stations) * 100, 1) if total_stations > 0 else 0

    observations = " | ".join([
        r.get("observations", "") for r in tous_resultats if r.get("observations")
    ])

    # ------------------------------------------------------------
    # SAUVEGARDER EN BASE DE DONNÉES
    # ------------------------------------------------------------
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
        "score_conformite": score_conformite,
        "observations": observations,
        "nb_photos_analysees": len(tous_resultats),
        "moteur_utilise": moteur_final
    }

# ============================================================
# ENDPOINT 2 : RÉCUPÉRER L'HISTORIQUE
# GET /historique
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
# ENDPOINT 3 : SUPPRIMER UNE ANALYSE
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