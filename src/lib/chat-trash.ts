import { supabase } from "../integrations/supabase/client";

export async function loadChats(trashed: boolean) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const query = supabase.from("chats").select("id,title,updated_at,deleted_at")
      .order("updated_at", { ascending: false }).order("id").range(from, from + 999);
    const { data, error } = await (trashed ? query.not("deleted_at", "is", null) : query.is("deleted_at", null));
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export async function loadChatMessages(chatId: string) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("chat_messages").select("*")
      .eq("chat_id", chatId).order("created_at").order("id").range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export async function moveChatToTrash(id: string) {
  const { data, error } = await supabase.from("chats")
    .update({ deleted_at: new Date().toISOString() }).eq("id", id)
    .is("deleted_at", null).select("id").single();
  if (error) throw error;
  return data;
}

export async function restoreChat(id: string) {
  const { data, error } = await supabase.from("chats")
    .update({ deleted_at: null }).eq("id", id)
    .not("deleted_at", "is", null).select("id").single();
  if (error) throw error;
  return data;
}

export async function permanentlyDeleteChat(id: string) {
  const { data, error } = await supabase.from("chats").delete().eq("id", id)
    .not("deleted_at", "is", null).select("id").single();
  if (error) throw error;
  return data;
}