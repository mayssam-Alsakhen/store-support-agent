import type { Request, Response } from "express";
import { answerQuestion } from "../services/agentService";
import {
  conversationExists,
  createConversation,
  getRecentMessages,
  saveMessage,
} from "../services/conversationService";
import type { ChatMessage } from "../services/conversationService";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MESSAGE_LENGTH = 1000;

export async function chat(req: Request, res: Response) {
  const { conversationId, message } = req.body ?? {};

  if (typeof message !== "string" || message.trim().length === 0) {
    res.status(400).json({ error: "message is required" });
    return;
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    res
      .status(400)
      .json({ error: `message must be at most ${MAX_MESSAGE_LENGTH} characters` });
    return;
  }
  if (
    conversationId !== undefined &&
    (typeof conversationId !== "string" || !UUID_PATTERN.test(conversationId))
  ) {
    res.status(400).json({ error: "conversationId is not valid" });
    return;
  }

  try {
    let id: string;
    let history: ChatMessage[] = [];

    if (conversationId) {
      if (!(await conversationExists(conversationId))) {
        res.status(404).json({ error: "conversation not found" });
        return;
      }
      id = conversationId;
      // Read the earlier messages BEFORE saving the new one,
      // so the new question is not counted twice.
      history = await getRecentMessages(id);
    } else {
      id = await createConversation();
    }

    const text = message.trim();
    await saveMessage(id, "user", text);

    const { answer, sources } = await answerQuestion(text, history);
    await saveMessage(id, "assistant", answer);

    res.json({ conversationId: id, answer, sources });
  } catch (error) {
    console.error(error);
    res.status(503).json({
      error:
        "The assistant is temporarily unavailable. Please try again in a few minutes.",
    });
  }
}