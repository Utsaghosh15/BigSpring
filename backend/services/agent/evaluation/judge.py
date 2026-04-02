from deepeval.models.base_model import DeepEvalBaseLLM

from config import eval_judge_llm


class GroqJudge(DeepEvalBaseLLM):
    """Groq judge — different provider from answer model."""

    def __init__(self):
        self.model = eval_judge_llm

    def load_model(self):
        return self.model

    def generate(self, prompt: str) -> str:
        return str(self.model.invoke(prompt).content)

    async def a_generate(self, prompt: str) -> str:
        return str((await self.model.ainvoke(prompt)).content)

    def get_model_name(self) -> str:
        return "llama-3.3-70b-versatile"
