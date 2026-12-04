import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { restoreChat } from "@/lib/chat-trash";

export function TrashedChat({ chatId, title, messages }: {
  chatId: string;
  title: string;
  messages: { id: string; role: string; content: string }[];
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function restore() {
    setBusy(true);
    try {
      await restoreChat(chatId);
      await Promise.all(["chats", "search-chats", "chat"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success("Conversa restaurada.");
    } catch {
      toast.error("Não foi possível restaurar. Tente novamente.");
    } finally { setBusy(false); }
  }
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3">
        <Button asChild size="icon" variant="ghost" aria-label="Voltar às conversas">
          <Link to="/chat"><ArrowLeft className="size-4" /></Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Na lixeira · Somente leitura</p>
        </div>
        <Button disabled={busy} onClick={() => void restore()}><RotateCcw className="size-4" /> Restaurar</Button>
      </header>
      <main aria-label="Histórico na lixeira" className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        {messages.length === 0 && <p className="text-muted-foreground">Esta conversa não contém mensagens.</p>}
        {messages.map((message) => (
          <article key={message.id} className="border-b border-border pb-6">
            <p className="mb-2 text-xs text-muted-foreground">{message.role === "user" ? "Você" : "Personagem"}</p>
            <div className="prose-story break-words"><ReactMarkdown>{message.content}</ReactMarkdown></div>
          </article>
        ))}
      </main>
    </div>
  );
}