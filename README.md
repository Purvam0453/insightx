# InsightX chalane ka tareeka

Chahiye: Python 3.10+ aur Node.js 20.19+ (ya 22.12+). Do terminal kholo.

## Terminal 1: Backend
    cd backend
    python -m venv venv
    venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
    pip install -r requirements.txt
    python main.py

## Terminal 2: Frontend
    cd frontend
    npm install
    npm run dev

Browser mein http://localhost:5173 kholo. Test ke liye sample_data.csv upload karo.

Note: data server ki memory mein rehta hai. Backend restart karne par dobara upload karna hoga,
aur sabhi users ek hi dataset dekhte hain.
