"""Real-time updates for players via WebSockets."""

import asyncio
from collections import defaultdict

from fastapi import WebSocket

from .models import GameSession


def _has_content(content: dict) -> bool:
    return bool(content["text"].strip() or content["image"] or content["audio"])


def public_view(session: GameSession) -> dict:
    """What players may see: no answers and no unopened questions."""
    game = session.game
    state = session.state
    boards = [
        {
            "categories": [
                {
                    "name": cat["name"],
                    "questions": [
                        {"points": q["points"], "playable": _has_content(q["question"])}
                        for q in cat["questions"]
                    ],
                }
                for cat in board["categories"]
            ]
        }
        for board in game.boards
    ]

    current = None
    cur = state.get("current")
    if cur:
        category = game.boards[cur["board"]]["categories"][cur["c"]]
        question = category["questions"][cur["q"]]
        current = {
            **cur,
            "category": category["name"],
            "points": question["points"],
            "question": question["question"],
            # The answer is revealed together with the result
            "answer": question["answer"] if cur["phase"] == "done" else None,
        }

    return {
        "code": session.code,
        # Lets clients ignore an older state that arrives after a newer one
        "version": session.updated_at.isoformat(),
        "status": session.status,
        "name": game.name,
        "board_count": game.board_count,
        "scoring_mode": game.scoring_mode,
        "boards": boards,
        "teams": state.get("teams", []),
        "turn": state.get("turn", 0),
        "board": state.get("board", 0),
        "answered": state.get("answered", []),
        "current": current,
    }


class ConnectionManager:
    """Keeps track of the players connected to each game session (in memory)."""

    def __init__(self):
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, code: str, ws: WebSocket):
        self.rooms[code].add(ws)

    def disconnect(self, code: str, ws: WebSocket):
        room = self.rooms.get(code)
        if room is not None:
            room.discard(ws)
            if not room:
                del self.rooms[code]

    async def broadcast(self, code: str, message: dict):
        sockets = list(self.rooms.get(code, ()))
        results = await asyncio.gather(
            *(ws.send_json(message) for ws in sockets), return_exceptions=True
        )
        for ws, result in zip(sockets, results):
            if isinstance(result, Exception):
                self.disconnect(code, ws)

    async def close_room(self, code: str):
        """Tell all players the session is gone and disconnect them."""
        sockets = list(self.rooms.pop(code, ()))
        for ws in sockets:
            try:
                await ws.send_json({"type": "closed"})
                await ws.close(code=SESSION_CLOSED, reason="This game session was closed")
            except Exception:
                pass


# WebSocket close codes (4000-4999 are free for applications)
SESSION_NOT_FOUND = 4404
SESSION_CLOSED = 4410

manager = ConnectionManager()
