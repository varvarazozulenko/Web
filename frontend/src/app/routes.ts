import { BarChart3, BookOpen, ClipboardList, FileArchive, FileText, GraduationCap, MessageSquare, Play } from "lucide-react";

export const workloadPath = "/workload";
export const navigation = [
  { title: "Документооборот", items: [
    { path: workloadPath, label: "Нагрузка", title: "Нагрузка преподавателей", icon: FileArchive },
    { path: "/documents", label: "Документы", title: "Генерация документов", icon: FileText },
    { path: "/scripts", label: "Скрипты", title: "Скрипты", icon: Play },
  ] },
  { title: "Учебный процесс", items: [
    { path: "/attendance", label: "Посещаемость", title: "Журнал посещаемости", icon: ClipboardList },
    { path: "/grades", label: "Успеваемость", title: "Успеваемость", icon: GraduationCap },
    { path: "/statistics", label: "Статистика", title: "Статистика", icon: BarChart3 },
    { path: "/comments", label: "Наблюдения", title: "Наблюдения преподавателей", icon: MessageSquare },
  ] },
  { title: "Справка", items: [{ path: "/knowledge", label: "Инструкции", title: "База инструкций", icon: BookOpen }] },
];
