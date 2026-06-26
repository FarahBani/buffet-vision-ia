# 🍽️ Buffet Vision IA

Application web intelligente de contrôle qualité de buffet hôtelier par vision IA.

## 🎯 Concept

Un responsable hôtelier prend une photo du buffet → l'upload dans l'application → 
le système détecte automatiquement si le buffet est conforme au standard 4★ ou 5★.

## 🛠️ Stack technique

| Couche | Technologie |
|---|---|
| Frontend | React + Vite |
| Backend | FastAPI (Python) |
| Vision IA | LLaMA 4 Vision via Groq API |

## 🚀 Lancer le projet

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 📋 Fonctionnalités

- Analyse de photos de buffet par IA
- Détection automatique des stations et comptage des éléments
- Comparaison avec les standards 4★ et 5★
- Support des 3 types de buffet : Petit-déjeuner, Déjeuner, Dîner
- Rapport de conformité détaillé par station

## 👩‍💻 Auteur

Farah Bani — Stage d'été 2026