from groq import Groq
import os, base64, json
from dotenv import load_dotenv

load_dotenv()
client = Groq(api_key=os.getenv('GROQ_API_KEY'))

image_base64 = base64.b64encode(open('test_buffet.jpg', 'rb').read()).decode()

response = client.chat.completions.create(
    model="qwen/qwen3.6-27b",
    messages=[{
        "role": "user",
        "content": [
            {
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}
            },
            {
                "type": "text",
                "text": """Count the elements in this buffet photo.
Reply ONLY in JSON:
{
  "stations": [
    {"nom": "Fromage", "presents": 4},
    {"nom": "Charcuterie", "presents": 3}
  ],
  "observations": "general remarks"
}"""
            }
        ]
    }],
    max_tokens=1000
)

print(response.choices[0].message.content)