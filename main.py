from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI(title="Maxime API")

@app.get("/")
async def root():
    return {"message": "Welcome to Maxime API", "status": "running"}

@app.get("/health")
async def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)