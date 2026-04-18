import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListIncidents, useUpdateIncident, useCreateIncident, getListIncidentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Clock, CheckCircle, Plus, MapPin, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function Incidents() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: incidents, isLoading } = useListIncidents();
  const updateIncident = useUpdateIncident();
  const createIncident = useCreateIncident();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newDesc, setNewDesc] = useState("");
  const [newLoc, setNewLoc] = useState("");

  const handleUpdateStatus = (id: number, status: string) => {
    updateIncident.mutate(
      { id, data: { status } },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() }),
        onError: () => toast({ title: "Ошибка", description: "Не удалось обновить статус", variant: "destructive" })
      }
    );
  };

  const handleCreate = () => {
    if (!newDesc.trim()) return;
    
    createIncident.mutate(
      { 
        data: { 
          description: newDesc,
          location: newLoc || undefined,
          status: "open",
          detectedFrom: "manual"
        } 
      },
      {
        onSuccess: () => {
          setIsDialogOpen(false);
          setNewDesc("");
          setNewLoc("");
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          toast({ title: "Инцидент создан" });
        }
      }
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open": return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "in_progress": return <Clock className="w-5 h-5 text-secondary" />;
      case "resolved": return <CheckCircle className="w-5 h-5 text-green-500" />;
      default: return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "open": return "Открыт";
      case "in_progress": return "В работе";
      case "resolved": return "Решен";
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Доска инцидентов</h1>
          <p className="text-muted-foreground">Контроль происшествий и оперативное реагирование</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              <Plus className="w-4 h-4 mr-2" />
              Добавить инцидент
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новый инцидент</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Описание проблемы</label>
                <Textarea 
                  value={newDesc} 
                  onChange={e => setNewDesc(e.target.value)} 
                  placeholder="Что произошло?"
                  className="resize-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Местоположение (опционально)</label>
                <Textarea 
                  value={newLoc} 
                  onChange={e => setNewLoc(e.target.value)} 
                  placeholder="Где?"
                  className="resize-none h-10"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Отмена</Button>
              <Button onClick={handleCreate} disabled={!newDesc.trim() || createIncident.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {createIncident.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Создать
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Open */}
        <Card className="border-t-4 border-t-destructive flex flex-col h-full bg-destructive/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Открытые
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              incidents?.filter(i => i.status === "open").map(incident => (
                <IncidentCard key={incident.id} incident={incident} onUpdate={handleUpdateStatus} isUpdating={updateIncident.isPending} />
              ))
            )}
            {incidents?.filter(i => i.status === "open").length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-4">Нет открытых инцидентов</div>
            )}
          </CardContent>
        </Card>

        {/* In Progress */}
        <Card className="border-t-4 border-t-secondary flex flex-col h-full bg-secondary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-secondary" />
              В работе
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              incidents?.filter(i => i.status === "in_progress").map(incident => (
                <IncidentCard key={incident.id} incident={incident} onUpdate={handleUpdateStatus} isUpdating={updateIncident.isPending} />
              ))
            )}
            {incidents?.filter(i => i.status === "in_progress").length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-4">Пусто</div>
            )}
          </CardContent>
        </Card>

        {/* Resolved */}
        <Card className="border-t-4 border-t-green-500 flex flex-col h-full bg-green-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              Решенные
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              incidents?.filter(i => i.status === "resolved").map(incident => (
                <IncidentCard key={incident.id} incident={incident} onUpdate={handleUpdateStatus} isUpdating={updateIncident.isPending} />
              ))
            )}
            {incidents?.filter(i => i.status === "resolved").length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-4">Пусто</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function IncidentCard({ incident, onUpdate, isUpdating }: { incident: any, onUpdate: (id: number, status: string) => void, isUpdating: boolean }) {
  return (
    <div className="bg-card p-4 rounded-lg border shadow-sm space-y-3">
      <div className="font-medium text-sm leading-snug">{incident.description}</div>
      
      {incident.location && (
        <div className="flex items-center text-xs text-muted-foreground">
          <MapPin className="w-3 h-3 mr-1 shrink-0" />
          <span className="truncate">{incident.location}</span>
        </div>
      )}
      
      <div className="flex items-center justify-between pt-2 border-t mt-2">
        <div className="text-[10px] text-muted-foreground">
          {format(new Date(incident.createdAt), "dd.MM HH:mm")}
        </div>
        
        <Select 
          value={incident.status} 
          onValueChange={(val) => onUpdate(incident.id, val)}
          disabled={isUpdating}
        >
          <SelectTrigger className="w-[120px] h-7 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Открыт</SelectItem>
            <SelectItem value="in_progress">В работе</SelectItem>
            <SelectItem value="resolved">Решен</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
