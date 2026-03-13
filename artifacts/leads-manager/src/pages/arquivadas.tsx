import { AppLayout } from "@/components/layout/AppLayout";
import { useLeads, useArquivarLead, useDeleteLead } from "@/hooks/use-leads";
import { useLocation } from "wouter";
import { Archive, ArchiveRestore, Trash2, Mail, Phone, Search } from "lucide-react";
import { getStatusLabel, formatDate, cn } from "@/lib/utils";

export default function ArquivadasPage() {
  const [, setLocation] = useLocation();
  const { data: leads, isLoading } = useLeads({ incluirArquivadas: true });
  const arquivarMutation = useArquivarLead();
  const deleteMutation = useDeleteLead();

  const arquivadas = leads?.filter((l) => l.arquivada) ?? [];

  const handleRestore = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    arquivarMutation.mutate({ id, data: { arquivada: false } });
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Eliminar esta lead permanentemente?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <Archive className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground">Leads Arquivadas</h1>
          </div>
          <p className="text-muted-foreground">Leads perdidas que foram arquivadas. Pode restaurá-las a qualquer momento.</p>
        </div>
        {arquivadas.length > 0 && (
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-semibold text-sm">
            {arquivadas.length} {arquivadas.length === 1 ? "lead arquivada" : "leads arquivadas"}
          </div>
        )}
      </div>

      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-amber-50/60 text-muted-foreground uppercase text-xs tracking-wider border-b border-amber-100">
              <tr>
                <th className="px-6 py-4 font-medium">Contacto</th>
                <th className="px-6 py-4 font-medium">Empresa</th>
                <th className="px-6 py-4 font-medium">Estado</th>
                <th className="px-6 py-4 font-medium">Origem</th>
                <th className="px-6 py-4 font-medium">Comercial</th>
                <th className="px-6 py-4 font-medium">Entrada</th>
                <th className="px-6 py-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground">
                    <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    A carregar...
                  </td>
                </tr>
              ) : arquivadas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-16 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-50 mb-4">
                      <Archive className="w-8 h-8 text-amber-400" />
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-1">Sem leads arquivadas</h3>
                    <p className="text-muted-foreground">Quando arquivar uma lead perdida, aparecerá aqui.</p>
                  </td>
                </tr>
              ) : (
                arquivadas.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => setLocation(`/leads/${lead.id}`)}
                    className="hover:bg-amber-50/50 transition-colors cursor-pointer group opacity-80 hover:opacity-100 border-l-4 border-l-transparent hover:border-l-amber-400"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-foreground group-hover:text-amber-700 transition-colors">{lead.nome}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{lead.email}</span>
                        {lead.telefone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{lead.telefone}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-foreground/70">{lead.empresa || "—"}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                        {getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {lead.origem ? (
                        <span className={cn(
                          "inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border",
                          lead.origem === "typeform" ? "bg-violet-50 text-violet-700 border-violet-200" :
                          lead.origem === "anuncio" ? "bg-blue-50 text-blue-700 border-blue-200" :
                          "bg-emerald-50 text-emerald-700 border-emerald-200"
                        )}>
                          {lead.origem === "typeform" ? "Typeform" : lead.origem === "anuncio" ? "Anúncio" : "Comercial"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-foreground/70 text-sm">
                      {lead.comercialNome || <span className="text-muted-foreground italic text-xs">Não atribuído</span>}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{formatDate(lead.dataEntrada)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => handleRestore(e, lead.id)}
                          className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                          title="Restaurar Lead"
                          disabled={arquivarMutation.isPending}
                        >
                          <ArchiveRestore className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, lead.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar permanentemente"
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
