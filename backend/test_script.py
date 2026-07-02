import os
from pathlib import Path
from google import genai
from google.genai import types

MODEL = "gemini-2.5-flash-lite"
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))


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


image_bytes = Path("test_buffet.jpg").read_bytes()

response = client.models.generate_content(
    model=MODEL,
    contents=[
        types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
        prompt,
    ],
)

print(response.text)