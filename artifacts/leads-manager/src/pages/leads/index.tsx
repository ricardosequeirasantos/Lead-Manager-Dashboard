import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useLeads, useDeleteLead, useArquivarLead } from "@/hooks/use-leads";
import { useComerciais } from "@/hooks/use-comerciais";
import { Link, useLocation, useSearch } from "wouter";
import { Plus, Search, Filter, Edit2, Trash2, Mail, Phone, Archive, ArchiveRestore, Eye, FileSpreadsheet, ChevronUp, ChevronDown, ChevronsUpDown, X, Calendar } from "lucide-react";
import { getLeadStatusColor, getStatusLabel, formatDate, cn, getPotencialFromVolume, getPotencialLabel, getPotencialOrder } from "@/lib/utils";
import type { ListLeadsParams } from "@workspace/api-client-react/src/generated/api.schemas";
import { useAuth } from "@/contexts/auth-context";
import * as XLSX from "xlsx";

export default function LeadsList() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [comercialFilter, setComercialFilter] = useState<number | undefined>(undefined);
  const [setorFilter, setSetorFilter] = useState<string | undefined>(undefined);
  const [urlComercialId, setUrlComercialId] = useState<number | undefined>(undefined);
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [dataInicio, setDataInicio] = useState<string>("");
  const [dataFim, setDataFim] = useState<string>("");
  const { isAdmin } = useAuth();

  useEffect(() => {
    const p = new URLSearchParams(searchString);
    const setor = p.get("setor");
    setSetorFilter(setor ? decodeURIComponent(setor) : undefined);
    const cid = p.get("comercialId");
    if (cid !== null) {
      const idNum = Number(cid);
      setUrlComercialId(idNum);
      setComercialFilter(idNum > 0 ? idNum : undefined);
    } else {
      setUrlComercialId(undefined);
      setComercialFilter(undefined);
    }
  }, [searchString]);

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortCol !== col) return <ChevronsUpDown className="w-3.5 h-3.5 opacity-40" />;
    return sortDir === "asc"
      ? <ChevronUp className="w-3.5 h-3.5 text-primary" />
      : <ChevronDown className="w-3.5 h-3.5 text-primary" />;
  };

  const params: ListLeadsParams = {
    status: statusFilter as any,
    comercialId: comercialFilter,
    incluirArquivadas: mostrarArquivadas || undefined,
  };

  const { data: leads, isLoading } = useLeads(params);
  const { data: comerciais } = useComerciais();
  const deleteMutation = useDeleteLead();
  const arquivarMutation = useArquivarLead();

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Tem a certeza que deseja eliminar esta lead?")) {
      deleteMutation.mutate({ id });
    }
  };

  const handleArquivar = (e: React.MouseEvent, id: number, arquivada: boolean) => {
    e.stopPropagation();
    arquivarMutation.mutate({ id, data: { arquivada: !arquivada } });
  };

  const handleRowClick = (id: number) => {
    setLocation(`/leads/${id}`);
  };

  const leadsBase = (mostrarArquivadas ? leads : leads?.filter((l) => !l.arquivada))
    ?.filter((l) => !setorFilter || (l as any).setorAtividade === setorFilter)
    ?.filter((l) => urlComercialId !== 0 || !l.comercialId)
    ?.filter((l) => {
      if (!dataInicio && !dataFim) return true;
      const d = l.dataEntrada ? new Date(l.dataEntrada).getTime() : 0;
      if (!d) return false;
      if (dataInicio && d < new Date(dataInicio).getTime()) return false;
      if (dataFim && d > new Date(dataFim + "T23:59:59").getTime()) return false;
      return true;
    });

  const leadsVisiveis = (() => {
    if (!leadsBase || !sortCol) return leadsBase;
    return [...leadsBase].sort((a, b) => {
      let va: string | number = "";
      let vb: string | number = "";
      if (sortCol === "nome") { va = a.nome?.toLowerCase() ?? ""; vb = b.nome?.toLowerCase() ?? ""; }
      else if (sortCol === "empresa") { va = (a.empresa ?? "").toLowerCase(); vb = (b.empresa ?? "").toLowerCase(); }
      else if (sortCol === "potencial") {
        va = getPotencialOrder(getPotencialFromVolume((a as any).volumeNegocios));
        vb = getPotencialOrder(getPotencialFromVolume((b as any).volumeNegocios));
      }
      else if (sortCol === "status") { va = a.status ?? ""; vb = b.status ?? ""; }
      else if (sortCol === "comercial") { va = (a.comercialNome ?? "").toLowerCase(); vb = (b.comercialNome ?? "").toLowerCase(); }
      else if (sortCol === "entrada") { va = a.dataEntrada ? new Date(a.dataEntrada).getTime() : 0; vb = b.dataEntrada ? new Date(b.dataEntrada).getTime() : 0; }
      else if (sortCol === "contacto") { va = a.dataUltimoContacto ? new Date(a.dataUltimoContacto).getTime() : 0; vb = b.dataUltimoContacto ? new Date(b.dataUltimoContacto).getTime() : 0; }
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  })();

  const arquivadasCount = leads?.filter((l) => l.arquivada).length ?? 0;

  const exportarExcel = () => {
    const allLeads = leads?.filter((l) => !l.arquivada) ?? [];
    const workbook = XLSX.utils.book_new();

    const semComercial = allLeads.filter((l) => !l.comercialId);
    const comerciaisComLeads = comerciais?.filter((c) =>
      allLeads.some((l) => l.comercialId === c.id)
    ) ?? [];

    const buildRows = (lista: typeof allLeads) =>
      lista.map((l) => ({
        "Nome": l.nome,
        "Email": l.email,
        "Telefone": (l as any).telefone || "",
        "Empresa": l.empresa || "",
        "Setor de Atividade": (l as any).setorAtividade || "",
        "Volume de Negócios": (l as any).volumeNegocios || "",
        "Potencial": getPotencialLabel(getPotencialFromVolume((l as any).volumeNegocios)),
        "N.º Trabalhadores": (l as any).numTrabalhadores || "",
        "Salários Internos": (l as any).processarSalarios || "",
        "Contabilidade Interna": (l as any).contabilidadeInterna || "",
        "N.º Utilizadores": (l as any).numUtilizadores || "",
        "Pontos de Venda": (l as any).pontosVenda || "",
        "Estado": getStatusLabel(l.status),
        "Origem": l.origem || "",
        "Data de Entrada": l.dataEntrada ? formatDate(l.dataEntrada) : "",
        "Último Contacto": l.dataUltimoContacto ? formatDate(l.dataUltimoContacto) : "",
        "Enviado ao Comercial": l.dataEnvioComercial ? formatDate(l.dataEnvioComercial) : "",
        "Descrição": l.descricao || "",
      }));

    for (const comercial of comerciaisComLeads) {
      const leadsDoComercial = allLeads.filter((l) => l.comercialId === comercial.id);
      const ws = XLSX.utils.json_to_sheet(buildRows(leadsDoComercial));
      const sheetName = comercial.nome.slice(0, 31);
      XLSX.utils.book_append_sheet(workbook, ws, sheetName);
    }

    if (semComercial.length > 0) {
      const ws = XLSX.utils.json_to_sheet(buildRows(semComercial));
      XLSX.utils.book_append_sheet(workbook, ws, "Não Atribuídas");
    }

    if (workbook.SheetNames.length === 0) {
      const ws = XLSX.utils.json_to_sheet([]);
      XLSX.utils.book_append_sheet(workbook, ws, "Leads");
    }

    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `leads_${today}.xlsx`);
  };

  return (
    <AppLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground mb-1">Gestão de Leads</h1>
          <p className="text-muted-foreground">Clique numa lead para editar. Visualize e gira todas as leads do sistema.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={exportarExcel}
            disabled={!leads || leads.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium border-2 border-green-600 text-green-700 bg-green-50 hover:bg-green-100 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed dark:border-green-500 dark:text-green-400 dark:bg-green-900/20"
            title="Exportar leads em Excel por comercial"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Exportar Excel
          </button>
          {isAdmin && (
            <Link
              href="/leads/nova"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200"
            >
              <Plus className="w-5 h-5" />
              Nova Lead
            </Link>
          )}
        </div>
      </div>

      {/* Active filter badges */}
      {(setorFilter || urlComercialId !== undefined || dataInicio || dataFim) && (
        <div className="flex flex-wrap items-center gap-2 mb-4 animate-in fade-in duration-300">
          {setorFilter && (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-100 text-indigo-800 border border-indigo-200 text-sm font-medium dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
              <Filter className="w-4 h-4" />
              Setor: <strong>{setorFilter}</strong>
              <button
                onClick={() => setLocation("/leads")}
                className="ml-1 p-0.5 rounded hover:bg-indigo-200 dark:hover:bg-indigo-800 transition-colors"
                title="Limpar filtro de setor"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          {urlComercialId !== undefined && (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-100 text-cyan-800 border border-cyan-200 text-sm font-medium dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800">
              <Filter className="w-4 h-4" />
              Comercial: <strong>
                {urlComercialId === 0
                  ? "Não atribuído"
                  : (comerciais?.find((c) => c.id === urlComercialId)?.nome ?? `#${urlComercialId}`)}
              </strong>
              <button
                onClick={() => setLocation("/leads")}
                className="ml-1 p-0.5 rounded hover:bg-cyan-200 dark:hover:bg-cyan-800 transition-colors"
                title="Limpar filtro de comercial"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          {(dataInicio || dataFim) && (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-100 text-orange-800 border border-orange-200 text-sm font-medium dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800">
              <Calendar className="w-4 h-4" />
              Datas: <strong>{dataInicio || "..."} a {dataFim || "..."}</strong>
              <button
                onClick={() => { setDataInicio(""); setDataFim(""); }}
                className="ml-1 p-0.5 rounded hover:bg-orange-200 dark:hover:bg-orange-800 transition-colors"
                title="Limpar filtro de datas"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          <span className="text-sm text-muted-foreground">
            {leadsBase?.length ?? 0} lead{(leadsBase?.length ?? 0) !== 1 ? "s" : ""}
          </span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-card p-4 rounded-2xl border border-border/50 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center animate-in fade-in slide-in-from-bottom-6 duration-500 delay-100">
        <div className="flex items-center gap-2 text-muted-foreground mr-2 font-medium">
          <Filter className="w-4 h-4" /> Filtros:
        </div>

        <select
          className="w-full md:w-48 px-4 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          value={statusFilter || ""}
          onChange={(e) => setStatusFilter(e.target.value || undefined)}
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

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            className="w-full md:w-40 px-3 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            placeholder="De"
            title="Data de entrada desde"
          />
          <span className="text-muted-foreground text-sm">a</span>
          <input
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            className="w-full md:w-40 px-3 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            placeholder="Até"
            title="Data de entrada até"
          />
          {(dataInicio || dataFim) && (
            <button
              onClick={() => { setDataInicio(""); setDataFim(""); }}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              title="Limpar filtro de datas"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Toggle arquivadas */}
        <button
          onClick={() => setMostrarArquivadas(!mostrarArquivadas)}
          className={cn(
            "ml-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all",
            mostrarArquivadas
              ? "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
              : "bg-background border-border text-muted-foreground hover:border-amber-300 hover:text-amber-700"
          )}
        >
          <Archive className="w-4 h-4" />
          {mostrarArquivadas ? "Ocultar Arquivadas" : "Ver Arquivadas"}
          {!mostrarArquivadas && arquivadasCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
              {arquivadasCount}
            </span>
          )}
        </button>
      </div>

      {/* Leads Table */}
      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500 delay-200">
        {mostrarArquivadas && (
          <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-sm text-amber-700 font-medium">
            <Archive className="w-4 h-4" />
            A mostrar leads arquivadas. Clique em <ArchiveRestore className="w-4 h-4 inline" /> para restaurar.
          </div>
        )}
        <div>
          <table className="w-full text-sm text-left table-fixed">
            <colgroup>
              <col className="w-[20%]" />
              <col className="w-[16%]" />
              <col className="w-[10%]" />
              <col className="w-[13%]" />
              <col className="w-[14%]" />
              <col className="w-[9%]" />
              <col className="w-[10%]" />
              <col className="w-[8%]" />
            </colgroup>
            <thead className="bg-muted/30 text-muted-foreground uppercase text-xs tracking-wider">
              <tr>
                {[
                  { key: "nome", label: "Contacto" },
                  { key: "empresa", label: "Empresa / Setor" },
                  { key: "potencial", label: "Potencial" },
                  { key: "status", label: "Estado" },
                  { key: "comercial", label: "Comercial" },
                  { key: "entrada", label: "Entrada" },
                  { key: "contacto", label: "Últ. Contacto" },
                ].map(({ key, label }) => (
                  <th
                    key={key}
                    className="px-3 py-3 font-medium cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort(key)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {label}
                      <SortIcon col={key} />
                    </span>
                  </th>
                ))}
                <th className="px-3 py-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-muted-foreground">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    A carregar dados...
                  </td>
                </tr>
              ) : leadsVisiveis?.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                      <Search className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-1">Nenhuma lead encontrada</h3>
                    <p className="text-muted-foreground">Tente ajustar os filtros ou crie uma nova lead.</p>
                  </td>
                </tr>
              ) : (
                leadsVisiveis?.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => handleRowClick(lead.id)}
                    className={cn(
                      "transition-colors cursor-pointer group border-l-4 border-l-transparent",
                      lead.arquivada
                        ? "opacity-60 bg-muted/20 hover:opacity-80 hover:bg-amber-50/50 hover:border-l-amber-400"
                        : "hover:bg-primary/5 hover:border-l-primary"
                    )}
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        {lead.arquivada && <Archive className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">{lead.nome}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground truncate">
                            <span className="flex items-center gap-1 truncate"><Mail className="w-3 h-3 shrink-0" /> <span className="truncate">{lead.email}</span></span>
                            {lead.telefone && (
                              <span className="flex items-center gap-1 shrink-0"><Phone className="w-3 h-3" /> {lead.telefone}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-foreground/80 truncate">{lead.empresa || "—"}</div>
                      {(lead as any).setorAtividade && (
                        <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1 truncate">
                          <span className="text-sm leading-none shrink-0">🏭</span>
                          <span className="truncate">{(lead as any).setorAtividade}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {(() => {
                        const pot = getPotencialFromVolume((lead as any).volumeNegocios);
                        if (!pot) return <span className="text-muted-foreground">—</span>;
                        if (pot === "excelente") return (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            🌟 Excelente
                          </span>
                        );
                        if (pot === "bom") return (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                            ✅ Bom Potencial
                          </span>
                        );
                        return (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                            ⚠️ Potencial Baixo
                          </span>
                        );
                      })()}
                      {(lead as any).volumeNegocios && (
                        <div className="text-xs text-muted-foreground mt-0.5 truncate">{(lead as any).volumeNegocios}</div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex px-2 py-0.5 rounded-full text-xs font-bold border shadow-sm whitespace-nowrap",
                          lead.arquivada
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : getLeadStatusColor(lead.status, lead.diasSemContacto)
                        )}
                      >
                        {lead.arquivada
                          ? "Arquivada"
                          : lead.diasSemContacto && lead.diasSemContacto > 5
                          ? "⚠️ S/ Contacto"
                          : getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {lead.comercialNome ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                            {lead.comercialNome.charAt(0)}
                          </div>
                          <span className="font-medium text-foreground/80 text-xs truncate">{lead.comercialNome}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic px-1.5 py-0.5 bg-muted rounded text-xs">N/A</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDate(lead.dataEntrada)}</td>
                    <td className="px-3 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDate(lead.dataUltimoContacto)}</td>
                    <td className="px-2 py-3 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Link
                          href={`/leads/${lead.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        {/* Archive / Restore button — admin only */}
                        {isAdmin && (lead.status === "perdida" || lead.arquivada) && (
                          <button
                            onClick={(e) => handleArquivar(e, lead.id, lead.arquivada)}
                            className={cn(
                              "p-1.5 rounded-lg transition-colors",
                              lead.arquivada
                                ? "text-amber-600 hover:bg-amber-50"
                                : "text-slate-500 hover:bg-slate-100"
                            )}
                            title={lead.arquivada ? "Restaurar Lead" : "Arquivar Lead"}
                            disabled={arquivarMutation.isPending}
                          >
                            {lead.arquivada ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        {isAdmin && (
                        <button
                          onClick={(e) => handleDelete(e, lead.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded-lg transition-colors"
                          title="Eliminar"
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        )}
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
