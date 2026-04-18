import React from "react";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, CheckCircle2, MessageSquare, Users, BookOpen } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Не удалось загрузить данные</h2>
        <p className="text-muted-foreground">Попробуйте обновить страницу</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Сводка на сегодня</h1>
        <p className="text-muted-foreground mt-1">Опергруппа школы Aqbobek, хорошего дня.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Сотрудники</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.staffAvailable} / {summary.totalStaff}</div>
            <p className="text-xs text-muted-foreground mt-1">
              на рабочем месте
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-secondary hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Задачи</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.pendingTasks}</div>
            <p className="text-xs text-muted-foreground mt-1">
              в ожидании выполнения
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-destructive hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Инциденты</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.openIncidents}</div>
            <p className="text-xs text-muted-foreground mt-1">
              открытых происшествий
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500 hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Необработанные чаты</CardTitle>
            <MessageSquare className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.unprocessedMessages}</div>
            <p className="text-xs text-muted-foreground mt-1">
              ожидают ИИ-разбора
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Недавние задачи</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.recentTasks.length > 0 ? (
              <div className="space-y-4">
                {summary.recentTasks.map(task => (
                  <div key={task.id} className="flex flex-col space-y-1 pb-3 border-b border-border last:border-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{task.title}</span>
                      <span className="text-xs px-2 py-1 bg-secondary/20 text-secondary-foreground rounded-full">
                        {task.status === "pending" ? "Ожидает" : 
                         task.status === "in_progress" ? "В работе" : "Выполнено"}
                      </span>
                    </div>
                    {task.assignedToName && (
                      <span className="text-xs text-muted-foreground">Исполнитель: {task.assignedToName}</span>
                    )}
                  </div>
                ))}
                <Link href="/tasks" className="text-sm text-primary hover:underline mt-2 inline-block">
                  Все задачи →
                </Link>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">Нет недавних задач</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Недавние инциденты</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.recentIncidents.length > 0 ? (
              <div className="space-y-4">
                {summary.recentIncidents.map(incident => (
                  <div key={incident.id} className="flex flex-col space-y-1 pb-3 border-b border-border last:border-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium line-clamp-1">{incident.description}</span>
                      <span className="text-xs px-2 py-1 bg-destructive/10 text-destructive rounded-full whitespace-nowrap">
                        {incident.status === "open" ? "Открыт" : 
                         incident.status === "in_progress" ? "В работе" : "Решен"}
                      </span>
                    </div>
                    {incident.location && (
                      <span className="text-xs text-muted-foreground">{incident.location}</span>
                    )}
                  </div>
                ))}
                <Link href="/incidents" className="text-sm text-primary hover:underline mt-2 inline-block">
                  Все инциденты →
                </Link>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">Нет открытых инцидентов</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Сводка по питанию (столовая)</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Сегодня, {summary.todayAttendance.date}</p>
          </div>
          <BookOpen className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center mb-6">
            <div className="p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-primary">{summary.todayAttendance.totalPresent}</div>
              <div className="text-sm font-medium mt-1">Присутствуют</div>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-destructive">{summary.todayAttendance.totalAbsent}</div>
              <div className="text-sm font-medium mt-1">Отсутствуют</div>
            </div>
            <div className="p-4 bg-secondary/10 rounded-lg">
              <div className="text-3xl font-bold text-secondary-foreground">
                {summary.todayAttendance.totalStudents > 0 
                  ? Math.round((summary.todayAttendance.totalPresent / summary.todayAttendance.totalStudents) * 100) 
                  : 0}%
              </div>
              <div className="text-sm font-medium mt-1">Явка</div>
            </div>
          </div>
          <Link href="/attendance" className="text-sm text-primary hover:underline">
            Подробный отчет по классам →
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
