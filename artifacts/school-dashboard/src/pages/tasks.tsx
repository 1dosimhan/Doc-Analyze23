import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListTasks, 
  useCreateTask, 
  useUpdateTask, 
  useDeleteTask, 
  useAiVoiceToTasks,
  getListTasksQueryKey,
  useListStaff
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckSquare, Loader2, Mic, Plus, Calendar as CalendarIcon, Trash2 } from "lucide-react";

export default function Tasks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: tasks, isLoading } = useListTasks();
  const { data: staff } = useListStaff();
  
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const voiceToTasks = useAiVoiceToTasks();

  const [voiceText, setVoiceText] = useState("");
  const [extractedTasks, setExtractedTasks] = useState<any[]>([]);

  const handleVoiceExtract = () => {
    if (!voiceText.trim()) return;
    
    voiceToTasks.mutate(
      { data: { text: voiceText } },
      {
        onSuccess: (data) => {
          setExtractedTasks(data.tasks);
          toast({
            title: "Задачи распознаны",
            description: data.summary,
          });
        },
        onError: () => {
          toast({ title: "Ошибка", description: "Не удалось распознать задачи", variant: "destructive" });
        }
      }
    );
  };

  const handleSaveExtractedTasks = () => {
    let savedCount = 0;
    let expectedCount = extractedTasks.length;

    extractedTasks.forEach(task => {
      createTask.mutate(
        { 
          data: { 
            title: task.title,
            description: task.description,
            assignedToId: task.assignedToId,
            dueDate: task.dueDate,
            createdBy: "Директор",
            status: "pending"
          } 
        },
        {
          onSuccess: () => {
            savedCount++;
            if (savedCount === expectedCount) {
              queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
              setExtractedTasks([]);
              setVoiceText("");
              toast({ title: "Успех", description: `Сохранено задач: ${expectedCount}` });
            }
          }
        }
      );
    });
  };

  const toggleTaskStatus = (task: any) => {
    const newStatus = task.status === "completed" ? "pending" : "completed";
    updateTask.mutate(
      { id: task.id, data: { status: newStatus } },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() })
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteTask.mutate(
      { id },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() })
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Задачи</h1>
          <p className="text-muted-foreground">Управление поручениями для персонала</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Список задач</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : !tasks || tasks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
                  <CheckSquare className="w-12 h-12 mb-4 opacity-20" />
                  <p>Нет активных задач</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tasks.map(task => (
                    <div 
                      key={task.id} 
                      className={`flex items-start justify-between p-4 border rounded-lg transition-colors ${
                        task.status === "completed" ? "bg-muted/50 border-border/50" : "bg-card border-border"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button 
                          onClick={() => toggleTaskStatus(task)}
                          disabled={updateTask.isPending}
                          className={`mt-1 w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                            task.status === "completed" 
                              ? "bg-primary border-primary text-primary-foreground" 
                              : "border-input bg-background"
                          }`}
                        >
                          {task.status === "completed" && <CheckSquare className="w-3 h-3" />}
                        </button>
                        <div>
                          <div className={`font-medium ${task.status === "completed" ? "line-through text-muted-foreground" : ""}`}>
                            {task.title}
                          </div>
                          {task.description && (
                            <div className="text-sm text-muted-foreground mt-1">{task.description}</div>
                          )}
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            {task.assignedToName && (
                              <Badge variant="outline" className="text-xs font-normal">
                                Исп: {task.assignedToName}
                              </Badge>
                            )}
                            {task.dueDate && (
                              <div className="flex items-center text-xs text-muted-foreground">
                                <CalendarIcon className="w-3 h-3 mr-1" />
                                {new Date(task.dueDate).toLocaleDateString("ru-RU")}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive shrink-0" onClick={() => handleDelete(task.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Mic className="w-5 h-5 text-primary" />
                Голосовой ввод задач
              </CardTitle>
              <CardDescription>
                Напишите поручения сплошным текстом, ИИ разобьет их на отдельные задачи.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea 
                placeholder="Пример: Айгерим подготовь зал к собранию, Назкен закажи воду в учительскую..."
                className="min-h-[100px] resize-none"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                disabled={voiceToTasks.isPending}
              />
              <Button 
                onClick={handleVoiceExtract} 
                disabled={!voiceText.trim() || voiceToTasks.isPending}
                className="w-full"
              >
                {voiceToTasks.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mic className="w-4 h-4 mr-2" />}
                Извлечь задачи
              </Button>
            </CardContent>
          </Card>

          {extractedTasks.length > 0 && (
            <Card className="border-secondary border-2 shadow-sm animate-in slide-in-from-top-4 fade-in duration-300">
              <CardHeader className="pb-2 bg-secondary/10">
                <CardTitle className="text-sm font-semibold">Распознанные задачи ({extractedTasks.length})</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {extractedTasks.map((task, i) => (
                  <div key={i} className="text-sm border-b pb-2 last:border-0 last:pb-0">
                    <div className="font-medium">{task.title}</div>
                    <div className="text-muted-foreground text-xs mt-1">
                      Исп: {task.assigneeName || "Не указан"}
                    </div>
                  </div>
                ))}
                <Button 
                  className="w-full mt-2 bg-secondary hover:bg-secondary/90 text-secondary-foreground" 
                  onClick={handleSaveExtractedTasks}
                  disabled={createTask.isPending}
                >
                  <CheckSquare className="w-4 h-4 mr-2" />
                  Сохранить все
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
