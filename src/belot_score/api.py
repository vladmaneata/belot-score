from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from belot_score.config import settings
from belot_score.db import create_tables, get_session
from belot_score.game import Game, GameOverError, Hand, Player
from belot_score.repository import GameNotFoundError, add_hand, create_game, load_game

app = FastAPI()
create_tables()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
SessionDep = Annotated[Session, Depends(get_session)]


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
def start_game(request: CreateGameRequest, session: SessionDep) -> dict[str, int]:
    try:
        game = Game(players=[Player(name.strip()) for name in request.players])
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    players = [player.name for player in game.players]
    game_id = create_game(session, players)
    session.commit()
    return {"game_id": game_id}


@app.get("/games/{game_id}")
def get_game(game_id: int, session: SessionDep) -> Game:
    try:
        return load_game(session, game_id)
    except GameNotFoundError:
        raise HTTPException(status_code=404, detail="Game not found")


@app.post("/games/{game_id}/hands")
def play_hand(
    game_id: int,
    request: HandRequest,
    session: SessionDep,
) -> Game:
    try:
        game = load_game(session, game_id)
    except GameNotFoundError:
        raise HTTPException(status_code=404, detail="Game not found")
    try:
        hand = Hand(
            value=request.value,
            declarer=request.declarer,
            no_tricks=set(request.no_tricks),
            others=request.others,
        )
        game.play_hand(hand)
        add_hand(session, game_id, hand)
        session.commit()
    except GameOverError:
        raise HTTPException(status_code=409, detail="Game is already over")
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    return game
