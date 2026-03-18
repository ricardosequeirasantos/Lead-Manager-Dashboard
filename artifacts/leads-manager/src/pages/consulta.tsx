import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { AnturioLogo } from "@/components/AnturioLogo";
import { getLeadStatusColor, getStatusLabel, formatDate, cn, getPotencialFromVolume } from "@/lib/utils";
import { Mail, Phone, Building2, FileText, Calendar, Tag, Save, CheckCircle, Loader2 } from "lucide-react";

interface ConsultaLead {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  empresa: string | null;
  nif: string | null;
  setorAtividade: string | null;
  volumeNegocios: string | null;
  numTrabalhadores: string | null;
  processarSalarios: string | null;
  contabilidadeInterna: string | null;
  numUtilizadores: string | null;
  pontosVenda: string | null;
  descricao: string | null;
  notas: string | null;
  status: string;
  origem: string | null;
  dataEntrada: string;
  dataEnvioComercial: string | null;
  dataUltimoContacto: string | null;
}

interface ConsultaData {
  comercial: { id: number; nome: string; email: string };
  leads: ConsultaLead[];
}

const statusOptions = [
  { value: "nova", label: "Nova" },
  { value: "atribuida", label: "Atribuída" },
  { value: "contactada", label: "Contactada" },
  { value: "potencial", label: "Potencial" },
  { value: "convertida", label: "Convertida" },
  { value: "perdida", label: "Perdida" },
];

export default function ConsultaPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ConsultaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [editedLeads, setEditedLeads] = useState<Record<number, { status?: string; dataUltimoContacto?: string; notas?: string }>>({});

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    fetch(`${baseUrl}/api/consulta/${token}`, { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Link inválido ou expirado.");
        return r.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handleFieldChange = (leadId: number, field: "status" | "dataUltimoContacto" | "notas", value: string) => {
    setEditedLeads((prev) => ({
      ...prev,
      [leadId]: { ...prev[leadId], [field]: value },
    }));
  };

  const hasChanges = (lead: ConsultaLead) => {
    const edits = editedLeads[lead.id];
    if (!edits) return false;
    const statusChanged = edits.status !== undefined && edits.status !== lead.status;
    const dateChanged = edits.dataUltimoContacto !== undefined &&
      edits.dataUltimoContacto !== toLocalDatetime(lead.dataUltimoContacto);
    const notasChanged = edits.notas !== undefined && edits.notas !== (lead.notas || "");
    return statusChanged || dateChanged || notasChanged;
  };

  const handleSave = async (leadId: number) => {
    const edits = editedLeads[leadId];
    if (!edits) return;

    if (edits.status === "perdida") {
      const confirmed = window.confirm(
        "Ao marcar esta lead como \"Perdida\", ela será arquivada e deixará de aparecer na sua lista.\n\nTem a certeza?"
      );
      if (!confirmed) return;
    }

    setSavingId(leadId);
    try {
      const body: Record<string, any> = {};
      if (edits.status !== undefined) body.status = edits.status;
      if (edits.dataUltimoContacto !== undefined) {
        body.dataUltimoContacto = edits.dataUltimoContacto || null;
      }
      if (edits.notas !== undefined) body.notas = edits.notas;

      const res = await fetch(`${baseUrl}/api/consulta/${token}/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Erro ao guardar");

      if (edits.status === "perdida") {
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            leads: prev.leads.filter((l) => l.id !== leadId),
          };
        });
        setExpandedId(null);
      } else {
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            leads: prev.leads.map((l) => {
              if (l.id !== leadId) return l;
              const updated = { ...l };
              if (edits.status !== undefined) updated.status = edits.status;
              if (edits.dataUltimoContacto !== undefined) {
                updated.dataUltimoContacto = edits.dataUltimoContacto || null;
              }
              if (edits.notas !== undefined) updated.notas = edits.notas || null;
              return updated;
            }),
          };
        });
      }

      setEditedLeads((prev) => {
        const next = { ...prev };
        delete next[leadId];
        return next;
      });

      setSavedId(edits.status === "perdida" ? null : leadId);
      if (edits.status !== "perdida") {
        setTimeout(() => setSavedId(null), 2000);
      }
    } catch {
      alert("Erro ao guardar as alterações. Tente novamente.");
    } finally {
      setSavingId(null);
    }
  };

  const getCurrentStatus = (lead: ConsultaLead) =>
    editedLeads[lead.id]?.status ?? lead.status;

  const toLocalDatetime = (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const getCurrentDate = (lead: ConsultaLead) =>
    editedLeads[lead.id]?.dataUltimoContacto ?? toLocalDatetime(lead.dataUltimoContacto);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <div className="text-muted-foreground">A carregar...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <div className="bg-card rounded-2xl border border-border shadow-xl p-8 max-w-md text-center">
          <AnturioLogo className="h-8 mx-auto mb-4" color="#D14242" />
          <h1 className="text-xl font-display font-bold text-foreground mb-2">Link Inválido</h1>
          <p className="text-muted-foreground">{error || "Este link de consulta não é válido."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <AnturioLogo className="h-7" color="#D14242" />
          <div className="text-right">
            <p className="text-sm font-semibold text-foreground">{data.comercial.nome}</p>
            <p className="text-xs text-muted-foreground">Consulta de Leads Atribuídas</p>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">As Suas Leads</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {data.leads.length} lead{data.leads.length !== 1 ? "s" : ""} atribuída{data.leads.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
            Modo consulta
          </div>
        </div>

        {data.leads.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border p-12 text-center">
            <p className="text-muted-foreground">Não tem leads atribuídas de momento.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.leads.map((lead) => (
              <div
                key={lead.id}
                className="bg-card rounded-xl border border-border/50 shadow-sm hover:shadow-md transition-all overflow-hidden"
              >
                <div
                  className="px-4 py-3 flex items-center gap-4 cursor-pointer"
                  onClick={() => setExpandedId(expandedId === lead.id ? null : lead.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground">{lead.nome}</span>
                      {lead.empresa && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> {lead.empresa}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {lead.email}</span>
                      {lead.telefone && (
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {lead.telefone}</span>
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex px-2.5 py-1 rounded-full text-xs font-bold border shadow-sm whitespace-nowrap shrink-0",
                      getLeadStatusColor(getCurrentStatus(lead))
                    )}
                  >
                    {getStatusLabel(getCurrentStatus(lead))}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                    {formatDate(lead.dataEntrada)}
                  </span>
                </div>

                {expandedId === lead.id && (
                  <div className="px-4 pb-4 pt-2 border-t border-border/30 bg-muted/20 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estado da Lead</label>
                        <select
                          value={getCurrentStatus(lead)}
                          onChange={(e) => handleFieldChange(lead.id, "status", e.target.value)}
                          className={cn(
                            "w-full px-3 py-2 rounded-lg bg-background border-2 text-sm font-medium transition-all outline-none",
                            hasChanges(lead) ? "border-primary/50 ring-2 ring-primary/10" : "border-border/50"
                          )}
                        >
                          {statusOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Data do Último Contacto</label>
                        <input
                          type="datetime-local"
                          value={getCurrentDate(lead)}
                          onChange={(e) => handleFieldChange(lead.id, "dataUltimoContacto", e.target.value)}
                          className={cn(
                            "w-full px-3 py-2 rounded-lg bg-background border-2 text-sm transition-all outline-none",
                            hasChanges(lead) ? "border-primary/50 ring-2 ring-primary/10" : "border-border/50"
                          )}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Notas do Comercial</label>
                        <textarea
                          value={editedLeads[lead.id]?.notas !== undefined ? editedLeads[lead.id].notas! : (lead.notas || "")}
                          onChange={(e) => handleFieldChange(lead.id, "notas", e.target.value)}
                          rows={3}
                          className={cn(
                            "w-full px-3 py-2 rounded-lg bg-background border-2 text-sm transition-all outline-none resize-none",
                            hasChanges(lead) ? "border-primary/50 ring-2 ring-primary/10" : "border-border/50"
                          )}
                          placeholder="Adicione observações sobre esta lead..."
                        />
                      </div>
                    </div>

                    {hasChanges(lead) && (
                      <div className="mb-4">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleSave(lead.id); }}
                          disabled={savingId === lead.id}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20 transition-all disabled:opacity-60"
                        >
                          {savingId === lead.id ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> A guardar...</>
                          ) : (
                            <><Save className="w-4 h-4" /> Guardar Alterações</>
                          )}
                        </button>
                      </div>
                    )}

                    {savedId === lead.id && (
                      <div className="mb-4 flex items-center gap-2 text-sm text-green-600 font-medium">
                        <CheckCircle className="w-4 h-4" /> Alterações guardadas com sucesso!
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      {lead.nif && (
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">NIF:</span>
                          <span className="font-medium text-foreground">{lead.nif}</span>
                        </div>
                      )}
                      {lead.setorAtividade && (
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Setor:</span>
                          <span className="font-medium text-foreground">{lead.setorAtividade}</span>
                        </div>
                      )}
                      {lead.volumeNegocios && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Vol. Negócios:</span>
                          <span className="font-medium text-foreground">{lead.volumeNegocios}</span>
                          {(() => {
                            const pot = getPotencialFromVolume(lead.volumeNegocios);
                            if (pot === "excelente") return <span className="ml-2 text-xs font-semibold text-green-600">🌟 Excelente</span>;
                            if (pot === "bom") return <span className="ml-2 text-xs font-semibold text-blue-600">✅ Bom Potencial</span>;
                            if (pot === "baixo") return <span className="ml-2 text-xs font-semibold text-orange-500">⚠️ Potencial Baixo</span>;
                            return null;
                          })()}
                        </div>
                      )}
                      {lead.numTrabalhadores && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Trabalhadores:</span>
                          <span className="font-medium text-foreground">{lead.numTrabalhadores}</span>
                        </div>
                      )}
                      {lead.processarSalarios && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Salários Internos:</span>
                          <span className="font-medium text-foreground">{lead.processarSalarios}</span>
                        </div>
                      )}
                      {lead.contabilidadeInterna && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Contabilidade:</span>
                          <span className="font-medium text-foreground">{lead.contabilidadeInterna}</span>
                        </div>
                      )}
                      {lead.numUtilizadores && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Utilizadores:</span>
                          <span className="font-medium text-foreground">{lead.numUtilizadores}</span>
                        </div>
                      )}
                      {lead.pontosVenda && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Pontos de Venda:</span>
                          <span className="font-medium text-foreground">{lead.pontosVenda}</span>
                        </div>
                      )}
                      {lead.origem && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Origem:</span>
                          <span className="font-medium text-foreground">{lead.origem}</span>
                        </div>
                      )}
                      {lead.dataEnvioComercial && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Enviada em:</span>
                          <span className="font-medium text-foreground">{formatDate(lead.dataEnvioComercial)}</span>
                        </div>
                      )}
                    </div>
                    {lead.descricao && (
                      <div className="mt-3 p-3 bg-background rounded-lg border border-border/50 text-sm text-foreground/80 whitespace-pre-wrap">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Descrição</span>
                        {lead.descricao}
                      </div>
                    )}
                    {lead.notas && (
                      <div className="mt-2 p-3 bg-primary/5 rounded-lg border border-primary/20 text-sm text-foreground/80 whitespace-pre-wrap">
                        <span className="text-xs font-semibold text-primary/70 uppercase tracking-wider block mb-1">Notas do Comercial</span>
                        {lead.notas}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <footer className="mt-12 text-center text-xs text-muted-foreground">
          Anturio — Gestão de Leads Comerciais
        </footer>
      </div>
    </div>
  );
}
