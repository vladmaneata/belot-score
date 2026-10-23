from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from belot_score.game import Game, Player

app = FastAPI()
games: dict[int, Game] = {}


class CreateGameRequest(BaseModel):
    players: list[str]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/games", status_code=201)
def create_game(request: CreateGameRequest) -> dict[str, int]:
    game_id = len(games) + 1
    games[game_id] = Game(players=[Player(name) for name in request.players])
    return {"game_id": game_id}


@app.get("/games/{game_id}")
def get_game(game_id: int) -> Game:
    if game_id not in games:
        raise HTTPException(status_code=404, detail="Game not found")
    return games[game_id]
