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

export type PotencialLevel = "baixo" | "bom" | "excelente" | null;

export function getPotencialFromVolume(volumeNegocios: string | null | undefined): PotencialLevel {
  if (!volumeNegocios) return null;
  const v = volumeNegocios.toLowerCase();
  if (/acima\s*de\s*1/i.test(volumeNegocios) || /mais\s*de\s*1/i.test(volumeNegocios) || /superior\s*a\s*1/i.test(volumeNegocios)) return "excelente";
  if (/500\s*k?\s*a\s*1/i.test(volumeNegocios) || /de\s*500.*1/i.test(volumeNegocios)) return "bom";
  if (/0\s*a\s*500/i.test(volumeNegocios) || /abaixo.*500/i.test(volumeNegocios) || /menos.*500/i.test(volumeNegocios) || /até.*500/i.test(volumeNegocios) || /inferior.*500/i.test(volumeNegocios)) return "baixo";
  const raw = volumeNegocios.replace(/[€\s.]/g, "").replace(",", ".").replace(/k$/i, "000").replace(/m$/i, "000000");
  const n = parseFloat(raw);
  if (isNaN(n)) return null;
  if (n > 1000000) return "excelente";
  if (n >= 500000) return "bom";
  return "baixo";
}

export function getPotencialLabel(potencial: PotencialLevel): string {
  switch (potencial) {
    case "excelente": return "Excelente";
    case "bom": return "Bom Potencial";
    case "baixo": return "Potencial Baixo";
    default: return "";
  }
}

export function getPotencialOrder(potencial: PotencialLevel): number {
  switch (potencial) {
    case "excelente": return 3;
    case "bom": return 2;
    case "baixo": return 1;
    default: return 0;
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
