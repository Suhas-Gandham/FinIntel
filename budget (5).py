from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from google import genai
from app.config import settings

router = APIRouter(prefix="/api", tags=["chat"])

# ── Pydantic models ──────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str          # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []

class ChatResponse(BaseModel):
    reply: str


def fallback_finance_reply(message: str, reason: str) -> str:
    text = (message or "").strip()
    lowered = text.lower()

    if any(k in lowered for k in ["budget", "save", "saving", "spend", "expense"]):
        advice = (
            "Here is a quick money plan you can use today:\n"
            "1. Split income using 50/30/20 (needs/wants/savings).\n"
            "2. Set a weekly spending cap for non-essentials.\n"
            "3. Automate savings on payday, even a small fixed amount.\n"
            "4. Review top 3 spending categories every Sunday and cut one by 10%."
        )
    elif any(k in lowered for k in ["debt", "loan", "credit card", "emi"]):
        advice = (
            "Debt payoff starter plan:\n"
            "1. List balances with APR and minimum payments.\n"
            "2. Always pay minimums on all debts.\n"
            "3. Put extra money toward highest APR first (avalanche).\n"
            "4. Avoid new debt until utilization drops below 30%."
        )
    elif any(k in lowered for k in ["invest", "investment", "sip", "mutual fund", "stock"]):
        advice = (
            "Simple investing checklist:\n"
            "1. Build an emergency fund (3-6 months) first.\n"
            "2. Invest monthly using diversified index funds.\n"
            "3. Keep fees low and rebalance yearly.\n"
            "4. Match risk level to your time horizon."
        )
    else:
        advice = (
            "I can help with budgeting, saving, debt payoff, and investing.\n"
            "Tell me your monthly income, fixed expenses, and current savings goal, and I will create a practical plan."
        )

    return (
        "AI provider is temporarily unavailable ("
        f"{reason}"
        "). I switched to a built-in finance assistant so you can continue.\n\n"
        f"{advice}"
    )

# ── System prompt — makes it a finance expert ────────────────────
SYSTEM_PROMPT = """You are FinIntel AI — a friendly, concise, and expert personal finance assistant.

Your role:
• Help users with budgeting, saving, investing, debt management, and financial planning.
• Give actionable, practical advice tailored to the user's questions.
• When possible, use numbered steps or bullet points.
• Keep responses concise — ideally under 150 words unless detail is needed.
• If a question is outside finance, politely redirect the conversation back to finance.

Tone: Professional yet approachable. Think of yourself as a knowledgeable friend who happens to be a CFP (Certified Financial Planner).
"""

# ── Chat endpoint ────────────────────────────────────────────────
@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not settings.GEMINI_API_KEY:
        return ChatResponse(reply=fallback_finance_reply(req.message, "missing GEMINI_API_KEY"))

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Build conversation history for Gemini
        contents = []
        for msg in req.history:
            contents.append(
                genai.types.Content(
                    role="user" if msg.role == "user" else "model",
                    parts=[genai.types.Part(text=msg.content)],
                )
            )
        # Add the new user message
        contents.append(
            genai.types.Content(
                role="user",
                parts=[genai.types.Part(text=req.message)],
            )
        )

        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=genai.types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.7,
                max_output_tokens=1024,
            ),
        )

        reply_text = response.text or "I'm sorry, I couldn't generate a response. Please try again."
        return ChatResponse(reply=reply_text)

    except Exception as e:
        err_text = str(e)
        if "RESOURCE_EXHAUSTED" in err_text or "quota" in err_text.lower() or "429" in err_text:
            return ChatResponse(reply=fallback_finance_reply(req.message, "provider quota exceeded"))
        raise HTTPException(status_code=500, detail=f"AI service error: {err_text}")
