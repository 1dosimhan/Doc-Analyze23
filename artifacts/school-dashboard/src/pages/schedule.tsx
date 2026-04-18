import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetTodaySchedule, 
  useListStaff, 
  useAiFindSubstitution,
  useUpdateScheduleSlot,
  getGetTodayScheduleQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Calendar, Loader2, RefreshCw, UserMinus, MessageSquare } from "lucide-react";
import { format } from "date-fns";

export default function Schedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: schedule, isLoading } = useGetTodaySchedule();
  const { data: staff } = useListStaff();
  
  const findSub = useAiFindSubstitution();
  const updateSlot = useUpdateScheduleSlot();

  const [subDialog, setSubDialog] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [subResult, setSubResult] = useState<any>(null);

  const handleFindSub = () => {
    if (!selectedTeacherId) return;
    
    findSub.mutate(
      { 
        data: { 
          absentTeacherId: parseInt(selectedTeacherId),
          date: new Date().toISOString()
        } 
      },
      {
        onSuccess: (data) => {
          setSubResult(data);
          toast({ title: "Замена найдена" });
        },
        onError: () => toast({ title: "Ошибка", description: "Не удалось найти замену", variant: "destructive" })
      }
    );
  };

  const handleApplySub = () => {
    if (!subResult) return;
    
    let completed = 0;
    const total = subResult.affectedSlots.length;
    
    if (total === 0) {
      setSubDialog(false);
      setSubResult(null);
      setSelectedTeacherId("");
      return;
    }

    subResult.affectedSlots.forEach((slot: any) => {
      updateSlot.mutate(
        { 
          id: slot.id, 
          data: { substituteTeacherId: subResult.substituteTeacher.id } 
        },
        {
          onSuccess: () => {
            completed++;
            if (completed === total) {
              queryClient.invalidateQueries({ queryKey: getGetTodayScheduleQueryKey() });
              setSubDialog(false);
              setSubResult(null);
              setSelectedTeacherId("");
              toast({ title: "Замены применены", description: "Расписание обновлено" });
            }
          }
        }
      );
    });
  };

  // Group schedule by period (row) and room/class (cols) - simple display for now
  // Assuming periods 1-6
  const periods = [1, 2, 3, 4, 5, 6];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Расписание на сегодня</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <Calendar className="w-4 h-4" />
            {format(new Date(), "dd.MM.yyyy")}
          </p>
        </div>
        
        <Button onClick={() => setSubDialog(true)} className="bg-primary text-primary-foreground">
          <RefreshCw className="w-4 h-4 mr-2" />
          Умная замена (ИИ)
        </Button>
      </div>

      <Dialog open={subDialog} onOpenChange={setSubDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Поиск замены отсутствующему учителю</DialogTitle>
          </DialogHeader>
          
          {!subResult ? (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Кто отсутствует?</label>
                <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите учителя..." />
                  </SelectTrigger>
                  <SelectContent>
                    {staff?.map(s => (
                      <SelectItem key={s.id} value={s.id.toString()}>{s.name} ({s.subjects})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button 
                className="w-full" 
                onClick={handleFindSub} 
                disabled={!selectedTeacherId || findSub.isPending}
              >
                {findSub.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UserMinus className="w-4 h-4 mr-2" />}
                Найти подходящую замену
              </Button>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="bg-muted p-4 rounded-lg border">
                <h4 className="font-semibold mb-1">Предлагаемая замена:</h4>
                <p className="text-primary font-medium">{subResult.substituteTeacher.name}</p>
                <p className="text-sm text-muted-foreground mt-2">{subResult.summary}</p>
              </div>
              
              <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg">
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-400">
                  <MessageSquare className="w-4 h-4" />
                  Текст уведомления
                </h4>
                <p className="text-sm whitespace-pre-wrap">{subResult.notificationMessage}</p>
              </div>

              <div className="text-sm font-medium">Уроков для замены: {subResult.affectedSlots.length}</div>
            </div>
          )}

          {subResult && (
            <DialogFooter>
              <Button variant="outline" onClick={() => setSubResult(null)}>Отмена</Button>
              <Button onClick={handleApplySub} disabled={updateSlot.isPending}>
                {updateSlot.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Применить замены
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !schedule || schedule.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Нет расписания на сегодня
            </div>
          ) : (
            <table className="w-full min-w-[800px] text-sm text-left border-collapse">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium border-b w-20 text-center">Урок</th>
                  <th className="px-4 py-3 font-medium border-b w-32">Класс</th>
                  <th className="px-4 py-3 font-medium border-b">Предмет</th>
                  <th className="px-4 py-3 font-medium border-b">Учитель</th>
                  <th className="px-4 py-3 font-medium border-b">Кабинет</th>
                </tr>
              </thead>
              <tbody>
                {schedule.sort((a,b) => a.period - b.period).map(slot => (
                  <tr key={slot.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-center font-medium bg-muted/10">{slot.period}</td>
                    <td className="px-4 py-3 font-semibold">{slot.className}</td>
                    <td className="px-4 py-3">{slot.subject}</td>
                    <td className="px-4 py-3">
                      {slot.substituteTeacherName ? (
                        <div className="flex flex-col">
                          <span className="line-through text-muted-foreground text-xs">{slot.teacherName}</span>
                          <span className="text-secondary-foreground font-medium flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" /> {slot.substituteTeacherName}
                          </span>
                        </div>
                      ) : (
                        <span>{slot.teacherName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{slot.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
