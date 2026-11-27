"""Store custom Studio prompt types independently of the browser origin."""

import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path
from typing import Annotated, Iterator, Literal

from fastapi import APIRouter, HTTPException, Path as PathParameter, Request, Response
from pydantic import BaseModel, StringConstraints


PromptLibrary = Literal["camera", "actions", "negative-prompts", "music"]
PromptTypeID = Annotated[int, PathParameter(gt=0, le=2**53 - 1)]
_DUPLICATE_NAME = "This category already has a type with that name."


class NewPromptType(BaseModel):
    category: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    direction: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=12000)]


class PromptType(NewPromptType):
    id: int


def _initialize_schema(connection: sqlite3.Connection) -> None:
    if connection.execute("PRAGMA user_version").fetchone()[0] != 0:
        return

    # Keep IDs stable across deletion, including for databases from the add-only library.
    connection.execute("BEGIN IMMEDIATE")
    if connection.execute("PRAGMA user_version").fetchone()[0] == 0:
        old_table = connection.execute(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'custom_prompt_types'"
        ).fetchone()
        if old_table:
            connection.execute("ALTER TABLE custom_prompt_types RENAME TO custom_prompt_types_old")
        connection.execute("""
            CREATE TABLE custom_prompt_types (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                library TEXT NOT NULL,
                category TEXT NOT NULL,
                name TEXT NOT NULL,
                name_key TEXT NOT NULL,
                direction TEXT NOT NULL,
                UNIQUE (library, category, name_key)
            )
        """)
        if old_table:
            connection.execute("""
                INSERT INTO custom_prompt_types (id, library, category, name, name_key, direction)
                SELECT id, library, category, name, name_key, direction FROM custom_prompt_types_old
            """)
            connection.execute("DROP TABLE custom_prompt_types_old")
        connection.execute("PRAGMA user_version = 1")
    connection.commit()


def _require_json(request: Request) -> None:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if content_type != "application/json":
        raise HTTPException(status_code=415, detail="Send the custom type as JSON.")


def create_prompt_library_router(path: Path) -> APIRouter:
    router = APIRouter(prefix="/api/v1/prompt-library")

    @contextmanager
    def connect() -> Iterator[sqlite3.Connection]:
        path.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(path)) as connection, connection:
            connection.row_factory = sqlite3.Row
            _initialize_schema(connection)
            yield connection

    @router.get("/{library}")
    def list_prompt_types(library: PromptLibrary) -> list[PromptType]:
        with connect() as connection:
            rows = connection.execute(
                """SELECT id, category, name, direction FROM custom_prompt_types
                   WHERE library = ? ORDER BY id DESC""",
                (library,),
            ).fetchall()
        return [PromptType(**dict(row)) for row in rows]

    @router.post("/{library}", status_code=201)
    def add_prompt_type(library: PromptLibrary, item: NewPromptType, request: Request) -> PromptType:
        _require_json(request)
        try:
            with connect() as connection:
                saved = connection.execute(
                    """INSERT INTO custom_prompt_types (library, category, name, name_key, direction)
                       VALUES (?, ?, ?, ?, ?) RETURNING id""",
                    (library, item.category, item.name, item.name.casefold(), item.direction),
                ).fetchone()
        except sqlite3.IntegrityError as error:
            raise HTTPException(status_code=409, detail=_DUPLICATE_NAME) from error
        return PromptType(id=saved["id"], **item.model_dump())

    @router.put("/{library}/{type_id}")
    def update_prompt_type(library: PromptLibrary, type_id: PromptTypeID, item: NewPromptType, request: Request) -> PromptType:
        _require_json(request)
        try:
            with connect() as connection:
                updated = connection.execute(
                    """UPDATE custom_prompt_types SET category = ?, name = ?, name_key = ?, direction = ?
                       WHERE library = ? AND id = ?""",
                    (item.category, item.name, item.name.casefold(), item.direction, library, type_id),
                ).rowcount
        except sqlite3.IntegrityError as error:
            raise HTTPException(status_code=409, detail=_DUPLICATE_NAME) from error
        if updated == 0:
            raise HTTPException(status_code=404, detail="This custom type no longer exists.")
        return PromptType(id=type_id, **item.model_dump())

    @router.delete("/{library}/{type_id}", status_code=204)
    def delete_prompt_type(library: PromptLibrary, type_id: PromptTypeID) -> Response:
        with connect() as connection:
            connection.execute("DELETE FROM custom_prompt_types WHERE library = ? AND id = ?", (library, type_id))
        return Response(status_code=204)

    return router
