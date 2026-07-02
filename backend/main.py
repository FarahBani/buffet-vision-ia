# ============================================================
# MAIN.PY — Backend FastAPI — Buffet Vision IA
# ============================================================
# Ce fichier est le cœur du backend. Il gère :
# 1. La réception des images depuis le frontend
# 2. L'appel aux modèles IA (Groq ou Gemini)
# 3. La comparaison avec les standards hôteliers
# 4. La sauvegarde des analyses dans la base de données
# 5. La récupération de l'historique avec filtres
# ============================================================

# ------------------------------------------------------------
# IMPORTS — Bibliothèques nécessaires
# ------------------------------------------------------------
from fastapi import FastAPI, File, UploadFile, Form, Depends, Query
from fastapi.middleware.cors import CORSMiddleware  # Permet au frontend React de communiquer avec ce backend
from sqlalchemy.orm import Session                  # Pour interagir avec la base de données
from groq import Groq                               # Client API Groq (moteur IA principal)
from dotenv import load_dotenv                      # Pour charger les clés API depuis le fichier .env
from datetime import datetime                       # Pour horodater les analyses
import base64                                       # Pour encoder les images en base64 (requis par Groq)
import json                                         # Pour manipuler les données JSON
import os                                           # Pour lire les variables d'environnement

from database import init_db, get_db, Analyse       # Nos modèles et fonctions de base de données

# ------------------------------------------------------------
# INITIALISATION DE L'APPLICATION
# ------------------------------------------------------------

# Charger les clés API depuis le fichier .env
load_dotenv()

# Initialiser le client Groq (moteur IA de production)
# La clé est lue depuis GROQ_API_KEY dans le fichier .env
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Créer l'application FastAPI
app = FastAPI(title="Buffet Vision IA")

# Créer les tables de la base de données si elles n'existent pas encore
init_db()

# Configurer CORS : autoriser le frontend React (localhost:5173) à appeler ce backend
# Sans ça, le navigateur bloquerait les requêtes du frontend vers le backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# STANDARDS DE RÉFÉRENCE
# Dictionnaire contenant le nombre d'éléments requis
# par station, par type de buffet, et par classement (4★ ou 5★)
# Source : cahier des charges hôtelier tunisien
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
# Génère le texte envoyé à l'IA pour guider l'analyse
# Le prompt inclut le standard requis pour ce type/classement
# ============================================================
def construire_prompt(type_buffet: str, etoiles: str) -> str:
    # Récupérer le standard correspondant
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})

    # Construire la liste des stations requises en texte
    lignes_standard = "\n".join(
        [f"- {station} : {nb} éléments" for station, nb in standard.items()]
    )

    # Retourner le prompt complet
    return f"""
Tu es un expert en contrôle qualité de buffets hôteliers {etoiles} étoiles en Tunisie.

Voici le standard requis pour un buffet {type_buffet} {etoiles} étoiles :
{lignes_standard}

Regarde attentivement cette photo de buffet.
Pour chaque station visible, compte le nombre d'éléments présents.
Compare avec le standard ci-dessus.

Réponds UNIQUEMENT en JSON, dans ce format exact :
{{
  "type_buffet": "{type_buffet}",
  "classement": "{etoiles} étoiles",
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
  "observations": "remarques générales"
}}

Le champ statut peut valoir : conforme, insuffisant, ou exces.
"""

# ============================================================
# ENDPOINT 1 : ANALYSER UN BUFFET (MULTI-PHOTOS)
# POST /analyser
# Accepte plusieurs photos du même buffet
# Fusionne les résultats en gardant le maximum par station
# ============================================================
@app.post("/analyser")
async def analyser_buffet(
    images: list[UploadFile] = File(...),   # Liste de photos (1 à 5)
    type_buffet: str = Form(...),
    etoiles: str = Form(...),
    moteur: str = Query("groq"),
    db: Session = Depends(get_db)
):
    prompt = construire_prompt(type_buffet, etoiles)
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})

    # ------------------------------------------------------------
    # ANALYSER CHAQUE PHOTO SÉPARÉMENT
    # ------------------------------------------------------------
    tous_resultats = []  # Résultats de chaque photo

    for i, image in enumerate(images):
        contenu = await image.read()
        print(f"📸 Analyse photo {i+1}/{len(images)}...")

        try:
            if moteur == "gemini":
                try:
                    from google import genai
                    from google.genai import types
                    gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
                    response = gemini_client.models.generate_content(
                        model="gemini-2.0-flash",
                        contents=[
                            types.Part.from_bytes(data=contenu, mime_type="image/jpeg"),
                            prompt,
                        ],
                    )
                    texte = response.text
                except Exception as e:
                    print(f"⚠️ Gemini indisponible → fallback Groq")
                    image_base64 = base64.b64encode(contenu).decode("utf-8")
                    response = client.chat.completions.create(
                        model="meta-llama/llama-4-scout-17b-16e-instruct",
                        messages=[{"role": "user", "content": [
                            {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}},
                            {"type": "text", "text": prompt}
                        ]}],
                        temperature=0.1
                    )
                    texte = response.choices[0].message.content
            else:
                image_base64 = base64.b64encode(contenu).decode("utf-8")
                response = client.chat.completions.create(
                    model="meta-llama/llama-4-scout-17b-16e-instruct",
                    messages=[{"role": "user", "content": [
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}},
                        {"type": "text", "text": prompt}
                    ]}],
                    temperature=0.1
                )
                texte = response.choices[0].message.content

            # Parser le JSON retourné par l'IA
            texte_propre = texte.replace("```json", "").replace("```", "").strip()
            resultat = json.loads(texte_propre)
            tous_resultats.append(resultat)
            print(f"✅ Photo {i+1} analysée avec succès")

        except Exception as e:
            # Si une photo échoue, on continue avec les autres
            print(f"❌ Erreur photo {i+1} : {e}")
            continue

    # Si aucune photo n'a pu être analysée
    if not tous_resultats:
        return {"erreur": "Aucune photo n'a pu être analysée"}

    # ------------------------------------------------------------
    # FUSION DES RÉSULTATS
    # Pour chaque station, on garde le MAXIMUM détecté
    # sur toutes les photos → vision la plus complète du buffet
    # ------------------------------------------------------------
    stations_fusionnees = {}  # nom_station → meilleur résultat

    for resultat in tous_resultats:
        for station in resultat.get("stations", []):
            nom = station["nom"]
            presents = station.get("presents", 0)

            # Garder la photo où cette station avait le plus d'éléments
            if nom not in stations_fusionnees or presents > stations_fusionnees[nom]["presents"]:
                stations_fusionnees[nom] = station

    # ------------------------------------------------------------
    # COMPARER AVEC LE STANDARD COMPLET
    # Toutes les stations du standard apparaissent dans le rapport
    # ------------------------------------------------------------
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_fusionnees:
            stations_completes.append(stations_fusionnees[nom_station])
        else:
            # Station non vue sur aucune photo
            stations_completes.append({
                "nom": nom_station,
                "presents": 0,
                "requis": requis,
                "manquants": requis,
                "supplementaires": 0,
                "statut": "insuffisant"
            })

    # Calculer la conformité globale
    non_conformes = [s for s in stations_completes if s["statut"] != "conforme"]
    conformite = "conforme" if len(non_conformes) == 0 else "non conforme"

    # Fusionner les observations de toutes les photos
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
        "observations": observations,
        "nb_photos_analysees": len(tous_resultats),  # Info utile pour l'utilisateur
        "moteur_utilise": moteur
    }
# ============================================================
# ENDPOINT 2 : RÉCUPÉRER L'HISTORIQUE
# GET /historique
# Retourne toutes les analyses avec filtres optionnels
# Utilisé par le tableau historique du frontend
# ============================================================
@app.get("/historique")
def get_historique(
    type_buffet: str = Query(None),   # Filtre par type (optionnel)
    conformite: str = Query(None),    # Filtre par conformité (optionnel)
    date_debut: str = Query(None),    # Date début au format YYYY-MM-DD (optionnel)
    date_fin: str = Query(None),      # Date fin au format YYYY-MM-DD (optionnel)
    db: Session = Depends(get_db)
):
    # Démarrer une requête sur toutes les analyses
    query = db.query(Analyse)

    # Appliquer les filtres uniquement s'ils sont fournis
    if type_buffet:
        query = query.filter(Analyse.type_buffet == type_buffet)
    if conformite:
        query = query.filter(Analyse.conformite == conformite)
    if date_debut:
        query = query.filter(Analyse.date >= datetime.strptime(date_debut, "%Y-%m-%d"))
    if date_fin:
        query = query.filter(Analyse.date <= datetime.strptime(date_fin, "%Y-%m-%d"))

    # Trier par date décroissante (analyse la plus récente en premier)
    analyses = query.order_by(Analyse.date.desc()).all()

    # Formater et retourner les résultats
    return [
        {
            "id": a.id,
            "date": a.date.strftime("%d/%m/%Y"),
            "heure": a.date.strftime("%H:%M"),
            "type_buffet": a.type_buffet,
            "etoiles": a.etoiles,
            "conformite": a.conformite,
            "observations": a.observations,
            "stations": json.loads(a.stations_json)  # Désérialiser le JSON stocké
        }
        for a in analyses
    ]

# ============================================================
# ENDPOINT 3 : SUPPRIMER UNE ANALYSE
# DELETE /historique/{id}
# Supprime une analyse de l'historique par son identifiant
# ============================================================
@app.delete("/historique/{analyse_id}")
def supprimer_analyse(analyse_id: int, db: Session = Depends(get_db)):
    # Chercher l'analyse par son ID
    analyse = db.query(Analyse).filter(Analyse.id == analyse_id).first()

    # Si elle n'existe pas, retourner une erreur
    if not analyse:
        return {"erreur": "Analyse non trouvée"}

    # Supprimer et confirmer
    db.delete(analyse)
    db.commit()
    return {"message": "Analyse supprimée avec succès"}