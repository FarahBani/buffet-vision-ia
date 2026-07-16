from groq import Groq
import os, base64, json
from dotenv import load_dotenv

load_dotenv()
client = Groq(api_key=os.getenv('GROQ_API_KEY'))

image_base64 = base64.b64encode(open('test_buffet.jpg', 'rb').read()).decode()

prompt = """You are a hotel buffet quality control expert 4 stars in Tunisia.

Standard required for PETIT-DEJEUNER 4 stars:
- Charcuterie : 4 elements
- Fromage : 4 elements
- Confiture : 4 elements
- Beurre : 1 element
- Yaourt : 3 elements
- Fruits : 3 elements
- Viennoiserie : 3 elements
- Pain : 2 elements
- Jus frais : 1 element
- Omelette : 4 elements

Look carefully at this buffet photo.
For each visible station, count the number of elements present.
Compare with the standard above.

Reply ONLY in JSON, exactly like this:
{
  "stations": [
    {"nom": "Fromage", "presents": 4, "requis": 4, "manquants": 0, "supplementaires": 0, "statut": "conforme"}
  ],
  "conformite_globale": "conforme",
  "observations": "general remarks"
}"""

response = client.chat.completions.create(
    model='qwen/qwen3.6-27b',
    messages=[{
        'role': 'user',
        'content': [
            {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{image_base64}'}},
            {'type': 'text', 'text': prompt}
        ]
    }],
    max_tokens=2000
)
print(response.choices[0].message.content)