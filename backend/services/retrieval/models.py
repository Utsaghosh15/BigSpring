from typing import List, Optional

from pydantic import BaseModel


class RetrieveRequest(BaseModel):
    query: str
    company_id: str
    allowed_play_ids: List[str]
    selected_play_id: Optional[str] = None
    top_k: int = 10


class ChunkResult(BaseModel):
    chunk_id: str
    display_text: str
    metadata: dict
    score: float


class RetrieveResponse(BaseModel):
    chunks: List[ChunkResult]
