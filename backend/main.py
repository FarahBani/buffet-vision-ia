from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from dotenv import load_dotenv
import base64
import json
import os

# Charger les variables d'environnement
load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Initialiser l'application FastAPI
app = FastAPI(title="Buffet Vision IA")

# Autoriser le frontend React à communiquer avec ce backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Les standards de référence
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

def construire_prompt(type_buffet: str, etoiles: str) -> str:
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})
    lignes_standard = "\n".join(
        [f"- {station} : {nb} éléments" for station, nb in standard.items()]
    )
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
@app.post("/analyser")
async def analyser_buffet(
    image: UploadFile = File(...),
    type_buffet: str = Form(...),
    etoiles: str = Form(...)
):
    # Lire et encoder l'image en base64
    contenu = await image.read()
    image_base64 = base64.b64encode(contenu).decode("utf-8")

    # Construire le prompt
    prompt = construire_prompt(type_buffet, etoiles)

    # Appeler Groq
    response = client.chat.completions.create(
        model="meta-llama/llama-4-scout-17b-16e-instruct",
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_base64}"
                        }
                    },
                    {
                        "type": "text",
                        "text": prompt
                    }
                ]
            }
        ],
        temperature=0.1
    )

    # Nettoyer et parser le JSON
    texte = response.choices[0].message.content
    texte_propre = texte.replace("```json", "").replace("```", "").strip()
    resultat = json.loads(texte_propre)

    # Récupérer le standard complet
    standard = STANDARDS.get(type_buffet, {}).get(etoiles, {})

    # Construire un dict des stations détectées par l'IA
    stations_ia = {s["nom"]: s for s in resultat.get("stations", [])}

    # Fusionner : toutes les stations du standard apparaissent
    stations_completes = []
    for nom_station, requis in standard.items():
        if nom_station in stations_ia:
            # Station détectée par l'IA
            s = stations_ia[nom_station]
            stations_completes.append(s)
        else:
            # Station non vue par l'IA → présents = 0
            manquants = requis
            stations_completes.append({
                "nom": nom_station,
                "presents": 0,
                "requis": requis,
                "manquants": manquants,
                "supplementaires": 0,
                "statut": "insuffisant"
            })

    # Recalculer la conformité globale
    non_conformes = [s for s in stations_completes if s["statut"] != "conforme"]
    conformite = "conforme" if len(non_conformes) == 0 else "non conforme"

    return {
        "type_buffet": type_buffet,
        "classement": f"{etoiles} étoiles",
        "stations": stations_completes,
        "conformite_globale": conformite,
        "observations": resultat.get("observations", "")
    }