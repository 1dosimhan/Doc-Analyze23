import React, { useState } from "react";
import { useAiTranslateOrder, useCreateTask } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { FileText, Wand2, ArrowRight, CheckSquare, Loader2, Bookmark } from "lucide-react";

const MOCK_ORDERS = [
  {
    label: "Приказ №76 (МОН)",
    content: "В соответствии с приказом Министра образования и науки Республики Казахстан от 15 апреля 2020 года № 145... руководителям организаций образования необходимо обеспечить организацию горячего питания обучающихся 1-4 классов с соблюдением санитарно-эпидемиологических требований, провести ревизию пищеблоков до 25.09 текущего года и предоставить отчет в районный отдел образования."
  },
  {
    label: "Приказ №110 (ГОЧС)",
    content: "На основании телефонограммы Департамента по ЧС от 12.11.2023... в связи с резким ухудшением погодных условий и усилением ветра до 25 м/с, поручаю: 1. Отменить занятия для учащихся предшколы и 1-4 классов второй смены. 2. Классным руководителям немедленно оповестить родителей. 3. Завхозу проверить надежность крепления оконных рам на верхних этажах. Исполнение доложить к 14:00."
  }
];

export default function Orders() {
  const { toast } = useToast();
  const translateOrder = useAiTranslateOrder();
  const createTask = useCreateTask();

  const [orderText, setOrderText] = useState("");
  const [result, setResult] = useState<any>(null);

  const handleTranslate = () => {
    if (!orderText.trim()) return;
    
    translateOrder.mutate(
      { data: { orderText } },
      {
        onSuccess: (data) => {
          setResult(data);
          toast({ title: "Перевод завершен", description: "Документ преобразован в понятный список задач." });
        },
        onError: () => toast({ title: "Ошибка", description: "Не удалось обработать приказ", variant: "destructive" })
      }
    );
  };

  const handleCreateTasks = () => {
    if (!result) return;
    
    let saved = 0;
    result.checklist.forEach((item: string) => {
      createTask.mutate(
        {
          data: {
            title: item,
            description: `Из приказа: ${result.title}`,
            createdBy: "Директор",
            status: "pending"
          }
        },
        {
          onSuccess: () => {
            saved++;
            if (saved === result.checklist.length) {
              toast({ title: "Задачи созданы", description: `Создано задач: ${saved}. Проверьте раздел "Задачи".` });
            }
          }
        }
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight mb-2">Переводчик приказов (Бюрократ → Человек)</h1>
        <p className="text-muted-foreground mb-6">
          Вставьте сложный бюрократический текст из WhatsApp или почты. ИИ вытащит суть, сроки и превратит это в чек-лист.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="flex flex-col h-[600px]">
            <CardHeader className="pb-3 shrink-0">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Оригинал документа
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4 min-h-0">
              <div className="flex flex-wrap gap-2">
                {MOCK_ORDERS.map((mock, i) => (
                  <BadgeButton key={i} onClick={() => setOrderText(mock.content)}>
                    {mock.label}
                  </BadgeButton>
                ))}
              </div>
              <Textarea 
                value={orderText}
                onChange={e => setOrderText(e.target.value)}
                placeholder="Вставьте текст приказа сюда..."
                className="flex-1 resize-none"
              />
            </CardContent>
            <CardFooter className="shrink-0 border-t pt-4">
              <Button 
                onClick={handleTranslate} 
                disabled={!orderText.trim() || translateOrder.isPending} 
                className="w-full bg-primary text-primary-foreground"
              >
                {translateOrder.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                Расшифровать приказ
              </Button>
            </CardFooter>
          </Card>

          <Card className="flex flex-col h-[600px] border-secondary border-2 bg-secondary/5 relative overflow-hidden">
            <CardHeader className="pb-3 shrink-0 bg-background border-b border-border z-10">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-secondary" />
                Понятный чек-лист
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0 relative z-10">
              {!result ? (
                <div className="flex items-center justify-center h-full text-muted-foreground/50 p-6 text-center">
                  <ArrowRight className="w-12 h-12 mb-4 hidden md:block opacity-20 mx-auto" />
                  <p>Здесь появится расшифровка приказа и готовые задачи</p>
                </div>
              ) : (
                <div className="p-6 space-y-6">
                  <div>
                    <h3 className="font-bold text-lg text-primary">{result.title}</h3>
                    <p className="text-sm mt-2 text-muted-foreground">{result.summary}</p>
                  </div>

                  {result.keyDeadlines && result.keyDeadlines.length > 0 && (
                    <div className="bg-destructive/10 border border-destructive/20 p-3 rounded-md">
                      <h4 className="font-semibold text-sm text-destructive flex items-center gap-1.5 mb-2">
                        <Bookmark className="w-4 h-4" /> Важные сроки
                      </h4>
                      <ul className="list-disc pl-5 text-sm space-y-1">
                        {result.keyDeadlines.map((dl: string, i: number) => <li key={i}>{dl}</li>)}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h4 className="font-semibold text-sm mb-3 text-secondary-foreground">Конкретные поручения:</h4>
                    <div className="space-y-3">
                      {result.checklist.map((item: string, i: number) => (
                        <div key={i} className="flex gap-3 bg-background p-3 rounded-md border border-border shadow-sm">
                          <div className="mt-0.5 w-4 h-4 rounded border shrink-0 border-primary/30" />
                          <span className="text-sm font-medium">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
            {result && (
              <CardFooter className="shrink-0 border-t pt-4 bg-background z-10">
                <Button 
                  onClick={handleCreateTasks} 
                  disabled={createTask.isPending}
                  className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground"
                >
                  {createTask.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                  Отправить в Задачи ({result.checklist.length})
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function BadgeButton({ children, onClick }: { children: React.ReactNode, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="text-xs bg-muted hover:bg-muted/80 text-muted-foreground px-3 py-1.5 rounded-full transition-colors border border-border"
    >
      {children}
    </button>
  );
}
