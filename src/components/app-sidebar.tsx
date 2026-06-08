import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  Users,
  Database,
  LogOut,
  GraduationCap,
  FileBarChart,
  Clock,
  AlertTriangle,
  CalendarDays,
  FolderOpen,
  UserCheck,
  Library,
  Mail,
  Building2,
  CalendarRange,
  Wallet,
  MessageSquare,
  Settings,
  ClipboardCheck,
  UserCog,
  Activity,
  ArrowLeftRight,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Presensi", url: "/presensi", icon: CalendarCheck },
  { title: "Laporan Presensi", url: "/laporan-presensi", icon: FileBarChart },
  { title: "Revisi Presensi", url: "/revisi-presensi", icon: FileBarChart },
  { title: "Keterlambatan", url: "/keterlambatan", icon: Clock },
  { title: "Surat Peringatan", url: "/sp", icon: AlertTriangle },
  { title: "Jadwal Pelajaran", url: "/jadwal", icon: CalendarDays },
  { title: "Berkas Pembelajaran", url: "/berkas", icon: FolderOpen },
  { title: "Izin Guru", url: "/guru-izin", icon: UserCheck },
  { title: "Perpustakaan", url: "/perpus", icon: Library },
  { title: "Persuratan", url: "/persuratan", icon: Mail },
  { title: "Sarpras", url: "/sarpras", icon: Building2 },
  { title: "Hari Efektif", url: "/hari-efektif", icon: CalendarRange },
  { title: "TPG", url: "/tpg", icon: Wallet },
  { title: "Notifikasi WA", url: "/notifikasi", icon: MessageSquare },
  { title: "Verval Siswa", url: "/verval", icon: ClipboardCheck },
  { title: "Mutasi Siswa", url: "/mutasi", icon: ArrowLeftRight },
  { title: "KBM", url: "/kbm", icon: BookOpen },
  { title: "Master Data", url: "/master", icon: Users },
  { title: "Manajemen User", url: "/users", icon: UserCog },
  { title: "Aktivitas / Log", url: "/aktivitas", icon: Activity },
  { title: "Impor Backup", url: "/import", icon: Database },
  { title: "Pengaturan", url: "/pengaturan", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Berhasil keluar");
    navigate({ to: "/auth", replace: true });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="font-bold text-sm">SUPREME</div>
              <div className="text-xs opacity-80">XPOES</div>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const active = pathname === item.url || pathname.startsWith(item.url + "/");
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              {!collapsed && <span>Keluar</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
