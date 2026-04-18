import React from "react";
import { useListStaff } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Phone, MessageCircle, UserCircle2 } from "lucide-react";

export default function Staff() {
  const { data: staff, isLoading } = useListStaff();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Персонал</h1>
        <p className="text-muted-foreground">Штат школы Aqbobek</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1,2,3,4,5,6,7,8].map(i => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !staff || staff.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">Нет данных о персонале</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {staff.map(person => (
            <Card key={person.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg
                      ${person.isAvailable ? 'bg-primary' : 'bg-muted-foreground'}
                    `}>
                      {person.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-sm line-clamp-1" title={person.name}>{person.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{person.role}</div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 space-y-2">
                  <div className="text-xs">
                    <span className="font-medium">Предметы:</span> <span className="text-muted-foreground">{person.subjects || "—"}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 pt-2">
                    {person.phone && (
                      <a href={`tel:${person.phone}`} className="text-muted-foreground hover:text-primary transition-colors" title={person.phone}>
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {person.telegramHandle && (
                      <a href={`https://t.me/${person.telegramHandle.replace('@', '')}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-blue-500 transition-colors" title={person.telegramHandle}>
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 pt-3 border-t">
                  <Badge variant={person.isAvailable ? "default" : "secondary"} className={person.isAvailable ? "bg-green-500/10 text-green-700 hover:bg-green-500/20 border-green-500/20" : "bg-muted text-muted-foreground font-normal"}>
                    {person.isAvailable ? "В школе" : "Отсутствует"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
