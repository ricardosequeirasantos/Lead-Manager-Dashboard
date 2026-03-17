import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { AnturioLogo } from "@/components/AnturioLogo";
import { getLeadStatusColor, getStatusLabel, formatDate, cn } from "@/lib/utils";
import { Mail, Phone, Building2, FileText, Calendar, Tag } from "lucide-react";

interface ConsultaLead {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  empresa: string | null;
  nif: string | null;
  gamaMax: string | null;
  setorAtividade: string | null;
  volumeNegocios: string | null;
  numTrabalhadores: string | null;
  processarSalarios: string | null;
  contabilidadeInterna: string | null;
  numUtilizadores: string | null;
  pontosVenda: string | null;
  descricao: string | null;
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

export default function ConsultaPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ConsultaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
    fetch(`${baseUrl}/api/consulta/${token}`, { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Link inválido ou expirado.");
        return r.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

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
                      getLeadStatusColor(lead.status)
                    )}
                  >
                    {getStatusLabel(lead.status)}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                    {formatDate(lead.dataEntrada)}
                  </span>
                </div>

                {expandedId === lead.id && (
                  <div className="px-4 pb-4 pt-2 border-t border-border/30 bg-muted/20 animate-in fade-in duration-200">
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
                      {lead.gamaMax && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Gama Máx:</span>
                          <span className="font-medium text-foreground">{lead.gamaMax}</span>
                        </div>
                      )}
                      {lead.volumeNegocios && (
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Vol. Negócios:</span>
                          <span className="font-medium text-foreground">{lead.volumeNegocios}</span>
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
                      {lead.dataUltimoContacto && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Últ. contacto:</span>
                          <span className="font-medium text-foreground">{formatDate(lead.dataUltimoContacto)}</span>
                        </div>
                      )}
                    </div>
                    {lead.descricao && (
                      <div className="mt-3 p-3 bg-background rounded-lg border border-border/50 text-sm text-foreground/80 whitespace-pre-wrap">
                        {lead.descricao}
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
