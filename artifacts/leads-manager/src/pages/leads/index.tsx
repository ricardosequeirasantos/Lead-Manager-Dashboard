import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useLeads, useDeleteLead } from "@/hooks/use-leads";
import { useComerciais } from "@/hooks/use-comerciais";
import { Link, useLocation } from "wouter";
import { Plus, Search, Filter, Edit2, Trash2, Mail, Phone } from "lucide-react";
import { getLeadStatusColor, getStatusLabel, formatDate, cn } from "@/lib/utils";
import type { ListLeadsStatus } from "@workspace/api-client-react/src/generated/api.schemas";

export default function LeadsList() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<ListLeadsStatus | undefined>(undefined);
  const [comercialFilter, setComercialFilter] = useState<number | undefined>(undefined);

  const { data: leads, isLoading } = useLeads({ status: statusFilter, comercialId: comercialFilter });
  const { data: comerciais } = useComerciais();
  const deleteMutation = useDeleteLead();

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Tem a certeza que deseja eliminar esta lead?")) {
      deleteMutation.mutate({ id });
    }
  };

  const handleRowClick = (id: number) => {
    setLocation(`/leads/${id}`);
  };

  return (
    <AppLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground mb-1">Gestão de Leads</h1>
          <p className="text-muted-foreground">Clique numa lead para editar. Visualize e gira todas as leads do sistema.</p>
        </div>
        <Link
          href="/leads/nova"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200"
        >
          <Plus className="w-5 h-5" />
          Nova Lead
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-card p-4 rounded-2xl border border-border/50 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center animate-in fade-in slide-in-from-bottom-6 duration-500 delay-100">
        <div className="flex items-center gap-2 text-muted-foreground mr-2 font-medium">
          <Filter className="w-4 h-4" /> Filtros:
        </div>

        <select
          className="w-full md:w-48 px-4 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          value={statusFilter || ""}
          onChange={(e) => setStatusFilter(e.target.value ? (e.target.value as ListLeadsStatus) : undefined)}
        >
          <option value="">Todos os Estados</option>
          <option value="nova">Nova</option>
          <option value="atribuida">Atribuída</option>
          <option value="contactada">Contactada</option>
          <option value="potencial">Potencial</option>
          <option value="perdida">Perdida</option>
        </select>

        <select
          className="w-full md:w-48 px-4 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          value={comercialFilter || ""}
          onChange={(e) => setComercialFilter(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">Todos os Comerciais</option>
          {comerciais?.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
      </div>

      {/* Leads Table Card */}
      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500 delay-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 font-medium">Contacto</th>
                <th className="px-6 py-4 font-medium">Empresa</th>
                <th className="px-6 py-4 font-medium">Estado</th>
                <th className="px-6 py-4 font-medium">Comercial</th>
                <th className="px-6 py-4 font-medium">Entrada</th>
                <th className="px-6 py-4 font-medium">Últ. Contacto</th>
                <th className="px-6 py-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    A carregar dados...
                  </td>
                </tr>
              ) : leads?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                      <Search className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-1">Nenhuma lead encontrada</h3>
                    <p className="text-muted-foreground">Tente ajustar os filtros ou crie uma nova lead.</p>
                  </td>
                </tr>
              ) : (
                leads?.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => handleRowClick(lead.id)}
                    className="hover:bg-primary/5 transition-colors cursor-pointer group border-l-4 border-l-transparent hover:border-l-primary"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{lead.nome}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {lead.email}</span>
                        {lead.telefone && (
                          <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {lead.telefone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-foreground/80 font-medium">{lead.empresa || "—"}</td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          "inline-flex px-3 py-1 rounded-full text-xs font-bold border shadow-sm",
                          getLeadStatusColor(lead.status, lead.diasSemContacto)
                        )}
                      >
                        {lead.diasSemContacto && lead.diasSemContacto > 5
                          ? "⚠️ S/ Contacto (+5d)"
                          : getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {lead.comercialNome ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                            {lead.comercialNome.charAt(0)}
                          </div>
                          <span className="font-medium text-foreground/80">{lead.comercialNome}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic px-2 py-1 bg-muted rounded-md text-xs">Não atribuído</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{formatDate(lead.dataEntrada)}</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{formatDate(lead.dataUltimoContacto)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/leads/${lead.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={(e) => handleDelete(e, lead.id)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded-lg transition-colors"
                          title="Eliminar"
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
