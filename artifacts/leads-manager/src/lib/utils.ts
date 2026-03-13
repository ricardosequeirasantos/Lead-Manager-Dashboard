import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "N/D";
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-PT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch (e) {
    return dateString;
  }
}

export function getLeadStatusColor(status: string, diasSemContacto?: number | null) {
  // Overrides based on business logic
  if (diasSemContacto !== undefined && diasSemContacto !== null && diasSemContacto > 5) {
    return "bg-red-50 text-red-700 border-red-200 ring-red-100";
  }
  
  switch (status) {
    case 'perdida':
      return "bg-slate-100 text-slate-700 border-slate-200 ring-slate-100";
    case 'potencial':
      return "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-100";
    case 'convertida':
      return "bg-green-50 text-green-700 border-green-200 ring-green-100";
    case 'nova':
      return "bg-blue-50 text-blue-700 border-blue-200 ring-blue-100";
    case 'atribuida':
      return "bg-indigo-50 text-indigo-700 border-indigo-200 ring-indigo-100";
    case 'contactada':
      return "bg-amber-50 text-amber-700 border-amber-200 ring-amber-100";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200 ring-gray-100";
  }
}

export function getStatusLabel(status: string) {
  const map: Record<string, string> = {
    'nova': 'Nova',
    'atribuida': 'Atribuída',
    'contactada': 'Contactada',
    'potencial': 'Potencial',
    'convertida': '✅ Convertida',
    'perdida': 'Perdida'
  };
  return map[status] || status;
}
