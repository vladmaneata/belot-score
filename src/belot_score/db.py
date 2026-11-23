from datetime import datetime
from typing import Literal

from sqlalchemy import ForeignKey, create_engine, func
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from belot_score.config import settings


class Base(DeclarativeBase):
    pass


class PartyRow(Base):
    __tablename__ = "parties"

    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class PartyPlayerRow(Base):
    __tablename__ = "party_players"

    party_id: Mapped[int] = mapped_column(ForeignKey("parties.id"), primary_key=True)
    position: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]


class GameRow(Base):
    __tablename__ = "games"

    id: Mapped[int] = mapped_column(primary_key=True)
    party_id: Mapped[int] = mapped_column(ForeignKey("parties.id"))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class GamePlayerRow(Base):
    __tablename__ = "game_players"

    game_id: Mapped[int] = mapped_column(ForeignKey("games.id"), primary_key=True)
    position: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]


class HandRow(Base):
    __tablename__ = "hands"

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id"))
    position: Mapped[int] = mapped_column()
    declarer: Mapped[str | None]
    value: Mapped[int | None]
    kind: Mapped[Literal["hand", "skip", "penalty", "blind_hand"]]
    penalized_player: Mapped[str | None]


class HandPointRow(Base):
    __tablename__ = "hand_points"

    hand_id: Mapped[int] = mapped_column(ForeignKey("hands.id"), primary_key=True)
    player: Mapped[str] = mapped_column(primary_key=True)
    points: Mapped[int]
    no_tricks: Mapped[bool]


engine = create_engine(settings.database_url)


def create_tables() -> None:
    Base.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
