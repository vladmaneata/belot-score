from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from belot_score.config import settings
from belot_score.game import Game, GameOverError, Hand, Player

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
games: dict[int, Game] = {}


class CreateGameRequest(BaseModel):
    players: list[str]


class HandRequest(BaseModel):
    value: int
    declarer: str
    no_tricks: list[str]
    others: dict[str, int]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/games", status_code=201)
def create_game(request: CreateGameRequest) -> dict[str, int]:
    game_id = len(games) + 1
    try:
        games[game_id] = Game(
            players=[Player(name.strip()) for name in request.players]
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    return {"game_id": game_id}


@app.get("/games/{game_id}")
def get_game(game_id: int) -> Game:
    if game_id not in games:
        raise HTTPException(status_code=404, detail="Game not found")
    return games[game_id]


@app.post("/games/{game_id}/hands")
def add_hand(game_id: int, request: HandRequest) -> Game:
    if game_id not in games:
        raise HTTPException(status_code=404, detail="Game not found")
    game = games[game_id]
    try:
        hand = Hand(
            value=request.value,
            declarer=request.declarer,
            no_tricks=set(request.no_tricks),
            others=request.others,
        )
        game.play_hand(hand)
    except GameOverError:
        raise HTTPException(status_code=409, detail="Game is already over")
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    return game
