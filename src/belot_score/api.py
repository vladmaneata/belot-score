from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from belot_score.config import settings
from belot_score.db import create_tables, get_session
from belot_score.game import Game, GameOverError, Hand, Player
from belot_score.repository import (
    GameNotFoundError,
    PartyNotFoundError,
    PartySummary,
    add_blind_hand,
    add_hand,
    create_game,
    create_party,
    delete_game,
    delete_party,
    get_parties,
    get_party,
    load_game,
    penalize,
    skip_hand,
    undo_last_hand,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()  # runs once, when the server starts
    yield  # the server runs here


app = FastAPI(lifespan=lifespan)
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


class PenalizeRequest(BaseModel):
    penalized_player: str


@dataclass
class GameDetail:
    game_id: int
    winner: str | None


@dataclass
class PartyGames:
    party_id: int
    games: list[GameDetail]
    players: list[str]


@app.exception_handler(ValueError)
def handle_some_error(request: Request, error: ValueError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(error)})


@app.exception_handler(GameOverError)
def handle_game_over_error(request: Request, error: GameOverError) -> JSONResponse:
    return JSONResponse(
        status_code=409, content={"detail": "Partida s-a încheiat deja"}
    )


@app.exception_handler(GameNotFoundError)
def handle_game_not_found_error(
    request: Request, error: GameNotFoundError
) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": "Partida nu a fost găsită"})


@app.exception_handler(PartyNotFoundError)
def handle_party_not_found_error(
    request: Request, error: PartyNotFoundError
) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": "Masa nu a fost găsită"})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/parties/", status_code=201)
def start_party(request: CreateGameRequest, session: SessionDep) -> dict[str, int]:
    game = Game(players=[Player(name.strip()) for name in request.players])
    players = [player.name for player in game.players]
    party_id = create_party(session, players)
    game_id = create_game(session, party_id)
    session.commit()
    return {"party_id": party_id, "game_id": game_id}


@app.post("/games", status_code=201)
def start_game(party_id: int, session: SessionDep) -> dict[str, int]:
    game_id = create_game(session, party_id)
    session.commit()
    return {"game_id": game_id}


@app.get("/parties/")
def list_parties(session: SessionDep) -> list[PartySummary]:
    return get_parties(session=session)


@app.get("/parties/{party_id}")
def get_party_route(party_id: int, session: SessionDep) -> PartyGames:
    party_detail = get_party(session, party_id)
    games = []
    for game_id in party_detail.game_ids:
        game = load_game(session, game_id)
        games.append(
            GameDetail(
                game_id=game_id,
                winner=(game.winner.name if game.winner is not None else None),
            )
        )
    return PartyGames(
        party_id=party_detail.party_id, games=games, players=party_detail.players
    )


@app.post("/parties/{party_id}/games", status_code=201)
def start_game_for_party(party_id: int, session: SessionDep) -> dict[str, int]:
    game_id = create_game(session, party_id)
    session.commit()
    return {"game_id": game_id}


@app.get("/games/{game_id}")
def get_game(game_id: int, session: SessionDep) -> Game:
    return load_game(session, game_id)


@app.post("/games/{game_id}/hands")
def play_hand(
    game_id: int,
    request: HandRequest,
    session: SessionDep,
) -> Game:
    game = load_game(session, game_id)
    hand = Hand(
        value=request.value,
        declarer=request.declarer,
        no_tricks=set(request.no_tricks),
        others=request.others,
    )
    game.play_hand(hand)
    add_hand(session, game_id, hand)
    session.commit()
    return game


@app.post("/games/{game_id}/blind-hands")
def play_blind_hand(
    game_id: int,
    request: HandRequest,
    session: SessionDep,
) -> Game:
    game = load_game(session, game_id)
    hand = Hand(
        value=request.value,
        declarer=request.declarer,
        no_tricks=set(request.no_tricks),
        others=request.others,
    )
    game.play_blind_hand(hand)
    add_blind_hand(session, game_id, hand)
    session.commit()
    return game


@app.post("/games/{game_id}/skip")
def handle_skip(game_id: int, session: SessionDep) -> Game:
    game = load_game(session, game_id)
    game.skip_hand()
    skip_hand(session, game_id)
    session.commit()
    return game


@app.post("/games/{game_id}/penalize")
def handle_penalize(
    game_id: int, request: PenalizeRequest, session: SessionDep
) -> Game:
    game = load_game(session, game_id)
    game.penalize(request.penalized_player)
    penalize(session, game_id, request.penalized_player)
    session.commit()
    return game


@app.post("/games/{game_id}/undo")
def handle_undo(game_id: int, session: SessionDep) -> Game:
    undo_last_hand(session, game_id)
    session.commit()
    return load_game(session, game_id)


@app.delete("/games/{game_id}", status_code=204)
def delete_game_route(game_id: int, session: SessionDep) -> None:
    delete_game(session, game_id)
    session.commit()


@app.delete("/parties/{party_id}", status_code=204)
def delete_party_route(party_id: int, session: SessionDep) -> None:
    delete_party(session, party_id)
    session.commit()
