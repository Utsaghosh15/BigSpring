from typing import List

from pydantic import BaseModel


class HistoryRequest(BaseModel):
    query: str
    user_id: str
    company_id: str
    top_k: int = 10


class SubmissionChunk(BaseModel):
    chunk_id: str
    display_text: str
    metadata: dict
    score: float
    source: str


class HistoryResponse(BaseModel):
    chunks: List[SubmissionChunk]
