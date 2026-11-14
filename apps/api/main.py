from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Workout App API",
    version="1.0.0",
    description="Backend API for the home-first Nigerian workout app."
)

# Enable CORS for local development (Expo Web / React Native)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "online", "message": "Workout App FastAPI server is running."}

@app.get("/v1/content/bundle")
def get_content_bundle():
    """Serves the exercise library and rules to the client app (offline-first sync)."""
    return {
        "version": "1.0.0",
        "exercises_count": 4,
        "exercises": [
            {
                "id": "chair_squat",
                "name": "Chair Squat",
                "primaryArea": "Thighs & Glutes",
                "equipment": ["sturdy_chair"],
                "level": "Beginner / Gentle"
            },
            {
                "id": "wall_push_up",
                "name": "Wall Push-up",
                "primaryArea": "Chest & Shoulders",
                "equipment": ["wall"],
                "level": "Beginner / Gentle"
            },
            {
                "id": "glute_bridge",
                "name": "Glute Bridge",
                "primaryArea": "Glutes & Lower Back",
                "equipment": ["none"],
                "level": "All Levels"
            },
            {
                "id": "march_in_place",
                "name": "March in Place",
                "primaryArea": "Cardio & Stamina",
                "equipment": ["none"],
                "level": "Gentle"
            }
        ]
    }