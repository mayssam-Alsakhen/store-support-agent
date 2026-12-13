import { pool } from "../db";

export type MessageRole = "user" | "assistant" | "tool";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function createConversation(): Promise<string> {
  const result = await pool.query(
    "INSERT INTO conversations DEFAULT VALUES RETURNING id"
  );
  return result.rows[0].id;
}

export async function conversationExists(id: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM conversations WHERE id = $1",
    [id]
  );
  return result.rows.length > 0;
}

export async function saveMessage(
  conversationId: string,
  role: MessageRole,
  content: string
): Promise<void> {
  await pool.query(
    "INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)",
    [conversationId, role, content]
  );
}

// The last messages of a conversation, oldest first.
export async function getRecentMessages(
  conversationId: string,
  limit = 8
): Promise<ChatMessage[]> {
  const result = await pool.query(
    `SELECT role, content FROM (
       SELECT id, role, content
       FROM messages
       WHERE conversation_id = $1 AND role IN ('user', 'assistant')
       ORDER BY id DESC
       LIMIT $2
     ) recent
     ORDER BY id`,
    [conversationId, limit]
  );
  return result.rows;
}