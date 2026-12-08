import { apiRequest } from "./client";
import { authApi } from "./auth.api";
export type ChatMessage = { id: string; conversation_id: string; role: string; content: string; created_at: string };
export const chatApi = {
  read(id: string, token: string) { return apiRequest<{status:string;messages:ChatMessage[];handoverLabel:string}>(`/chat?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`); },
  send(body: unknown) { return apiRequest<{conversationId:string;status:string;ai_enabled:boolean;assistantMessage:string|null}>("/chat", { method:"POST", body:JSON.stringify(body) }); },
  handover(body: unknown) { return apiRequest<{ok:boolean;ref:string}>("/chat/handover", { method:"POST", body:JSON.stringify(body) }); },
  conversations() { return authApi.admin<{data:{id:string;status:string;page:string|null;created_at:string;last_message_at:string}[]}>('/chat/conversations'); },
  messages(id: string) { return authApi.admin<{data:ChatMessage[]}>(`/chat/conversations/${encodeURIComponent(id)}/messages`); },
  status(id: string, status: string) { return authApi.admin(`/chat/conversations/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({status})}); },
  reply(id: string, content: string) { return authApi.admin(`/chat/conversations/${encodeURIComponent(id)}/messages`,{method:'POST',body:JSON.stringify({content})}); },
};
