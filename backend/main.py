from fastapi import FastAPI

app = FastAPI(title="Market Evaluator AU API", version="1.0.0")

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/")
def root():
    return {"message": "Welcome to the Market Evaluator AU API!"}
