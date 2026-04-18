import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListMessages, useCreateMessage, useProcessMessages, getListMessagesQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Bot, Send, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export default function Messages() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  
  const { data: messages, isLoading } = useListMessages();
  const createMessage = useCreateMessage();
  const processMessages = useProcessMessages();

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    createMessage.mutate(
      { 
        data: { 
          content: newMessage,
          senderName: "Директор",
          senderRole: "director"
        } 
      },
      {
        onSuccess: () => {
          setNewMessage("");
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
        onError: () => {
          toast({ title: "Ошибка", description: "Не удалось отправить сообщение", variant: "destructive" });
        }
      }
    );
  };

  const handleProcess = () => {
    processMessages.mutate(undefined, {
      onSuccess: (result) => {
        toast({
          title: "Обработка завершена",
          description: result.summary,
        });
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: () => {
        toast({ title: "Ошибка", description: "Не удалось обработать сообщения", variant: "destructive" });
      }
    });
  };

  return (
    <div className="h-full flex flex-col max-h-[calc(100vh-2rem)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Чат школы (Aqbobek Team)</h1>
          <p className="text-muted-foreground">Имитация рабочего чата в Telegram</p>
        </div>
        <Button 
          onClick={handleProcess} 
          disabled={processMessages.isPending || !messages?.some(m => !m.isParsed)}
          className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
        >
          {processMessages.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Bot className="w-4 h-4 mr-2" />}
          Обработать с ИИ
        </Button>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-border bg-[#0e1621] text-[#f5f5f5]">
        <CardHeader className="bg-[#17212b] border-b border-[#242f3d] py-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold text-white">
              AT
            </div>
            <div>
              <CardTitle className="text-base text-white">Aqbobek Teachers</CardTitle>
              <CardDescription className="text-xs text-[#7f91a4]">20 участников</CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col-reverse relative bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-opacity-5">
          {isLoading ? (
            <div className="space-y-4 w-full">
              <Skeleton className="h-16 w-3/4 max-w-md bg-[#182533]" />
              <Skeleton className="h-16 w-3/4 max-w-md ml-auto bg-[#2b5278]" />
              <Skeleton className="h-16 w-1/2 max-w-md bg-[#182533]" />
            </div>
          ) : messages?.length === 0 ? (
            <div className="text-center text-[#7f91a4] my-auto">Нет сообщений</div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages?.slice().reverse().map((msg) => {
                const isMe = msg.senderRole === "director";
                return (
                  <div key={msg.id} className={`flex flex-col max-w-[85%] md:max-w-[70%] ${isMe ? "self-end" : "self-start"}`}>
                    <div 
                      className={`px-3 py-2 rounded-2xl relative ${
                        isMe 
                          ? "bg-[#2b5278] text-white rounded-br-sm" 
                          : "bg-[#182533] text-white rounded-bl-sm"
                      } ${!msg.isParsed && !isMe ? "ring-1 ring-blue-500/50" : ""}`}
                    >
                      {!isMe && (
                        <div className="text-xs font-semibold text-[#5eb5f7] mb-1">
                          {msg.senderName}
                        </div>
                      )}
                      <div className="text-[15px] leading-snug whitespace-pre-wrap">
                        {msg.content}
                      </div>
                      <div className="text-[11px] text-[#7f91a4] text-right mt-1 float-right ml-2 flex items-center gap-1">
                        {format(new Date(msg.timestamp), "HH:mm")}
                        {isMe && <span className="text-[#5eb5f7]">✓</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>

        <CardFooter className="bg-[#17212b] border-t border-[#242f3d] p-3 shrink-0">
          <form onSubmit={handleSend} className="flex w-full items-center gap-2">
            <Input 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Написать сообщение..." 
              className="flex-1 bg-[#242f3d] border-none text-white focus-visible:ring-1 focus-visible:ring-[#2b5278]"
              disabled={createMessage.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="rounded-full bg-[#2b5278] hover:bg-[#326190] text-white"
              disabled={!newMessage.trim() || createMessage.isPending}
            >
              {createMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
