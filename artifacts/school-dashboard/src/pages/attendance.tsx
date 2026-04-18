import React, { useState } from "react";
import { useGetTodayAttendanceSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { AlertCircle, Calendar as CalendarIcon, FileSpreadsheet, Utensils } from "lucide-react";

export default function Attendance() {
  const { data: summary, isLoading, isError } = useGetTodayAttendanceSummary();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Нет данных о посещаемости</h2>
        <p className="text-muted-foreground">Или произошла ошибка при загрузке. Проверьте чат на наличие новых отчетов.</p>
      </div>
    );
  }

  const attendanceRate = summary.totalStudents > 0 
    ? Math.round((summary.totalPresent / summary.totalStudents) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Сводка для столовой</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <CalendarIcon className="w-4 h-4" />
            {format(new Date(summary.date), "d MMMM yyyy", { locale: ru })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-md">
          <FileSpreadsheet className="w-4 h-4" />
          Последнее обновление: {format(new Date(summary.lastUpdated), "HH:mm")}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium opacity-80">Порций готовить</p>
                <div className="text-4xl font-bold mt-2">{summary.totalPresent}</div>
              </div>
              <Utensils className="w-8 h-8 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-muted-foreground">Всего учеников</p>
            <div className="text-3xl font-bold mt-2">{summary.totalStudents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-destructive">Отсутствуют</p>
            <div className="text-3xl font-bold mt-2 text-destructive">{summary.totalAbsent}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-muted-foreground">Процент явки</p>
            <div className="text-3xl font-bold mt-2">{attendanceRate}%</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Разнарядка по классам</CardTitle>
          <CardDescription>Сгенерировано автоматически из сообщений классных руководителей</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[200px]">Класс</TableHead>
                  <TableHead className="text-right">Всего по списку</TableHead>
                  <TableHead className="text-right text-primary font-bold">Присутствуют (порций)</TableHead>
                  <TableHead className="text-right text-destructive">Отсутствуют</TableHead>
                  <TableHead className="text-right">Явка</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.classBreakdown.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Нет данных по классам на сегодня
                    </TableCell>
                  </TableRow>
                ) : (
                  summary.classBreakdown.map((row) => (
                    <TableRow key={row.className}>
                      <TableCell className="font-medium">{row.className}</TableCell>
                      <TableCell className="text-right">{row.total}</TableCell>
                      <TableCell className="text-right font-bold text-primary">{row.present}</TableCell>
                      <TableCell className="text-right text-destructive">{row.absent > 0 ? row.absent : "-"}</TableCell>
                      <TableCell className="text-right">
                        {row.total > 0 ? Math.round((row.present / row.total) * 100) : 0}%
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
