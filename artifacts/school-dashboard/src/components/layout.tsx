import React from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  MessageSquare, 
  ClipboardCheck, 
  CheckSquare, 
  AlertTriangle, 
  Calendar, 
  Users, 
  FileText 
} from "lucide-react";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { title: "Главная", icon: LayoutDashboard, url: "/" },
  { title: "Сообщения (Чат)", icon: MessageSquare, url: "/messages" },
  { title: "Посещаемость", icon: ClipboardCheck, url: "/attendance" },
  { title: "Задачи", icon: CheckSquare, url: "/tasks" },
  { title: "Инциденты", icon: AlertTriangle, url: "/incidents" },
  { title: "Расписание", icon: Calendar, url: "/schedule" },
  { title: "Сотрудники", icon: Users, url: "/staff" },
  { title: "Приказы", icon: FileText, url: "/orders" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-border bg-card">
          <SidebarHeader className="p-4 border-b border-border">
            <div className="flex items-center gap-2 font-bold text-xl text-primary">
              <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center text-secondary-foreground font-bold">
                A
              </div>
              AI-Завуч
            </div>
            <div className="text-xs text-muted-foreground mt-1">Школа "Aqbobek"</div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu className="p-2 gap-1">
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url} className="flex items-center gap-3 w-full p-2">
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                Д
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium">Директор</span>
                <span className="text-xs text-muted-foreground">Admin</span>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col min-h-[100dvh] overflow-hidden">
          <header className="h-14 flex items-center px-4 border-b border-border bg-card lg:hidden shrink-0">
            <SidebarTrigger />
            <span className="ml-4 font-medium">AI-Завуч</span>
          </header>
          <div className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
