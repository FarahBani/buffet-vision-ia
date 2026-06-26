import base64
import os
from groq import Groq
from dotenv import load_dotenv

# Charger la clé API
load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Charger et encoder l'image en base64
# (Groq n'accepte pas PIL directement, on encode l'image en base64)
with open("test_buffet.jpg", "rb") as f:
    image_data = base64.b64encode(f.read()).decode("utf-8")

# Le prompt
prompt = """
Tu es un expert en contrôle qualité de buffets hôteliers 4 étoiles en Tunisie.

Voici le standard requis pour un buffet PETIT-DÉJEUNER 4 étoiles :
- Charcuterie : 4 éléments
- Fromage : 4 éléments
- Confiture : 4 éléments
- Beurre : 1 élément
- Yaourt : 3 éléments
- Fruits : 3 éléments
- Viennoiserie : 3 éléments
- Pain : 2 éléments
- Jus frais : 1 élément
- Omelette : 4 éléments

Regarde attentivement cette photo de buffet.
Pour chaque station visible, compte le nombre d'éléments présents.
Compare avec le standard ci-dessus.

Réponds UNIQUEMENT en JSON, dans ce format exact :
{
  "type_buffet": "Petit-déjeuner",
  "classement": "4 étoiles",
  "stations": [
    {
      "nom": "Fromage",
      "presents": 3,
      "requis": 4,
      "manquants": 1,
      "supplementaires": 0,
      "statut": "insuffisant"
    }
  ],
  "conformite_globale": "non conforme",
  "observations": "remarques générales"
}

Le champ statut peut valoir : conforme, insuffisant, ou exces.
"""

# Appel à Groq avec LLaMA Vision
response = client.chat.completions.create(
    model="meta-llama/llama-4-scout-17b-16e-instruct",
    messages=[
        {
            "role": "user",
            "content": [
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:image/jpeg;base64,{image_data}"
                    }
                },
                {
                    "type": "text",
                    "text": prompt
                }
            ]
        }
    ],
    temperature=0.1  # Basse température = réponses plus précises et cohérentes
)

print(response.choices[0].message.content)