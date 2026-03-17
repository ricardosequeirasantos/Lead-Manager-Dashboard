import React, { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useCreateLead, useUpdateLead, useLead, useArquivarLead } from "@/hooks/use-leads";
import { useComerciais } from "@/hooks/use-comerciais";
import { useRoute, useLocation, Link } from "wouter";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Save, Building2, User, Mail, Phone, Clock, FileText, ClipboardPaste, X, Wand2, CheckCircle, Send, Archive, ArchiveRestore, ExternalLink, ShieldCheck, ShieldX, Euro, TrendingUp, TrendingDown, Eye } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "sonner";

// Portuguese NIF validation
function validateNIF(nif: string): boolean {
  const clean = nif.replace(/\s/g, "");
  if (!/^\d{9}$/.test(clean)) return false;
  if (!["1","2","3","5","6","7","8","9"].includes(clean[0])) return false;
  const weights = [9, 8, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((acc, w, i) => acc + w * parseInt(clean[i]), 0);
  const remainder = sum % 11;
  const checkDigit = remainder < 2 ? 0 : 11 - remainder;
  return checkDigit === parseInt(clean[8]);
}

function getRaciusUrl(nif?: string | null, empresa?: string | null): string {
  if (nif && /^\d{9}$/.test(nif.replace(/\s/g, ""))) {
    return `https://www.racius.com/empresas/${nif.replace(/\s/g, "")}/`;
  }
  if (empresa) {
    return `https://www.racius.com/pesquisa/?q=${encodeURIComponent(empresa)}`;
  }
  return `https://www.racius.com/pesquisa/`;
}

const leadSchema = z.object({
  nome: z.string().min(2, "Nome é obrigatório"),
  email: z.string().email("Email inválido"),
  telefone: z.string().optional().nullable(),
  empresa: z.string().optional().nullable(),
  nif: z.string().optional().nullable(),
  gamaMax: z.string().optional().nullable(),
  setorAtividade: z.string().optional().nullable(),
  volumeNegocios: z.string().optional().nullable(),
  numTrabalhadores: z.string().optional().nullable(),
  processarSalarios: z.string().optional().nullable(),
  contabilidadeInterna: z.string().optional().nullable(),
  numUtilizadores: z.string().optional().nullable(),
  pontosVenda: z.string().optional().nullable(),
  descricao: z.string().optional().nullable(),
  status: z.enum(["nova", "atribuida", "contactada", "potencial", "convertida", "perdida"]).default("nova"),
  origem: z.preprocess(
    (val) => (val === "" ? null : val),
    z.enum(["typeform", "anuncio", "comercial"]).optional().nullable()
  ),
  comercialId: z.preprocess(
    (val) => {
      if (val === "" || val == null) return null;
      const n = Number(val);
      return isNaN(n) || n === 0 ? null : n;
    },
    z.number().optional().nullable()
  ),
  dataEnvioComercial: z.string().optional().nullable(),
  dataUltimoContacto: z.string().optional().nullable(),
});

type LeadFormValues = z.infer<typeof leadSchema>;

interface ParsedLead {
  nome?: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  setorAtividade?: string;
  gamaMax?: string;
  volumeNegocios?: string;
  numTrabalhadores?: string;
  processarSalarios?: string;
  contabilidadeInterna?: string;
  numUtilizadores?: string;
  pontosVenda?: string;
  descricao?: string;
}

function parseEmailText(text: string): ParsedLead {
  const result: ParsedLead = {};
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  const emailRegex = /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/;
  const phoneRegex = /(\+?[\d\s\-().]{7,20})/;

  // Typeform question-label patterns: match the question line, value is the next line
  const typeformPatterns: Record<keyof ParsedLead, RegExp[]> = {
    nome: [
      /qual\s+[ée]?\s*(o\s+)?seu\s+nome/i,       // "Qual o seu nome?" / "Qual é o seu nome?"
      /^nome\s*completo/i,
    ],
    email: [
      /qual\s+[ée]?\s*(o\s+)?seu\s+e-?mail/i,    // "Qual o seu e-mail?"
      /endere[cç]o\s*de\s*e-?mail/i,
    ],
    telefone: [
      /qual\s+[ée]?\s*(o\s+)?seu\s+contacto/i,   // "Qual o seu contacto?"
      /n[uú]mero\s*de\s*(telefone|telem[oó]vel)/i,
      /^telefone$|^telem[oó]vel$/i,
    ],
    empresa: [
      /qual\s+[ée]\s+(a\s+)?sua\s+empresa/i,     // "Qual é a sua empresa?" (NOT setor de atividade)
      /^nome\s*da\s*empresa/i,
    ],
    setorAtividade: [
      /se[ct]or\s+d[ae]\s+a[ct]ividade/i,        // "Setor de/da atividade" / "Sector de/da actividade"
      /se[ct]or\s+de\s+neg[oó]cio/i,             // "Setor de negócio"
      /[aá]rea\s+d[ae]\s+neg[oó]cio/i,           // "Área de/da negócio"
      /[aá]rea\s+d[ae]\s+a[ct]ividade/i,         // "Área de/da atividade"
      /ramo\s+d[ae]\s+a[ct]ividade/i,             // "Ramo de/da atividade"
      /qual\s+[ée]\s+(o\s+)?se[ct]or/i,          // "Qual é o setor?"
      /ind[uú]stria\s+(ou\s+)?se[ct]or/i,
      /^se[ct]or$/i,                               // Só a palavra "Setor" como label
    ],
    gamaMax: [
      /^gama_max$/i,
      /gama\s*m[aá]xima?/i,
      /or[cç]amento\s*m[aá]ximo/i,
      /investimento\s*m[aá]ximo/i,
      /valor\s*m[aá]ximo/i,
      /budget\s*m[aá]ximo?/i,
    ],
    volumeNegocios: [
      /volume\s*de\s*neg[oó]cios/i,
      /volume\s*de\s*fatura[cç][aã]o/i,
      /fatura[cç][aã]o\s*anual/i,
    ],
    numTrabalhadores: [
      /quantos\s*trabalhadores/i,
      /n[uú]mero\s*de\s*trabalhadores/i,
      /quantos\s*funcion[aá]rios/i,
      /n[uú]mero\s*de\s*colaboradores/i,
    ],
    processarSalarios: [
      /processos?\s*de\s*sal[aá]rios/i,
      /sal[aá]rios\s*internos/i,
      /processamento\s*de\s*sal[aá]rios/i,
    ],
    contabilidadeInterna: [
      /contabilidade\s*interna/i,
      /integre\s*contabilidade/i,
    ],
    numUtilizadores: [
      /quantos\s*utilizadores/i,
      /n[uú]mero\s*de\s*utilizadores/i,
      /utilizadores.*software/i,
    ],
    pontosVenda: [
      /pontos?\s*de\s*venda/i,
      /t[eê]m\s*pontos?\s*de\s*venda/i,
      /POS/i,
    ],
    descricao: [
      /funcionalidades.*software/i,               // "Funcionalidades que o software deverá contemplar?"
      /que\s+software|qual.*software\s+pretende/i,
      /^mensagem$|^observa[cç][aã]o$|^descri[cç][aã]o$/i,
    ],
  };

  // Inline patterns: "campo: valor" on the same line
  const inlinePatterns: Record<keyof ParsedLead, RegExp[]> = {
    nome: [
      /^(?:nome|name|nome completo|full name)[:\s*]+(.+)/i,
    ],
    email: [
      /^(?:email|e-mail|correio)[:\s*]+(.+)/i,
    ],
    telefone: [
      /^(?:telefone|telef|tel|phone|telem[oó]vel|mobile|cel|celular|contacto)[:\s*]+(.+)/i,
    ],
    empresa: [
      /^(?:empresa|company|organiza[cç][aã]o|entidade|neg[oó]cio)[:\s*]+(.+)/i,
    ],
    setorAtividade: [
      /^(?:se[ct]or\s*(?:d[ae]\s*)?a[ct]ividade|se[ct]or\s*(?:de\s*)?neg[oó]cio|[aá]rea\s*d[ae]\s*neg[oó]cio|[aá]rea\s*d[ae]\s*a[ct]ividade|ramo\s*d[ae]\s*a[ct]ividade|se[ct]or|ind[uú]stria)[:\s*]+(.+)/i,
    ],
    gamaMax: [
      /^gama_max[:\s]+(.+)/i,
      /^(?:gama\s*m[aá]x(?:ima)?|or[cç]amento\s*m[aá]ximo|investimento\s*m[aá]ximo|valor\s*m[aá]ximo|budget)[:\s*]+(.+)/i,
    ],
    volumeNegocios: [
      /^(?:volume\s*de\s*neg[oó]cios|fatura[cç][aã]o)[:\s*]+(.+)/i,
    ],
    numTrabalhadores: [
      /^(?:n[uú]mero\s*de\s*trabalhadores|trabalhadores|funcion[aá]rios|colaboradores)[:\s*]+(.+)/i,
    ],
    processarSalarios: [
      /^(?:processos?\s*de\s*sal[aá]rios|sal[aá]rios\s*internos)[:\s*]+(.+)/i,
    ],
    contabilidadeInterna: [
      /^(?:contabilidade\s*interna|contabilidade)[:\s*]+(.+)/i,
    ],
    numUtilizadores: [
      /^(?:n[uú]mero\s*de\s*utilizadores|utilizadores)[:\s*]+(.+)/i,
    ],
    pontosVenda: [
      /^(?:pontos?\s*de\s*venda|POS)[:\s*]+(.+)/i,
    ],
    descricao: [
      /^(?:mensagem|message|notas|descri[cç][aã]o|assunto|interesse|pedido)[:\s*]+(.+)/i,
    ],
  };

  const usedLines = new Set<number>();

  // Pass 1: Typeform Q&A format (question on line i, answer on line i+1)
  for (const [field, patterns] of Object.entries(typeformPatterns) as [keyof ParsedLead, RegExp[]][]) {
    if (result[field]) continue;
    for (let i = 0; i < lines.length - 1; i++) {
      if (usedLines.has(i)) continue;
      for (const pattern of patterns) {
        if (pattern.test(lines[i])) {
          const answer = lines[i + 1]?.trim();
          if (answer && !usedLines.has(i + 1)) {
            result[field] = answer;
            usedLines.add(i);
            usedLines.add(i + 1);
            break;
          }
        }
      }
      if (result[field]) break;
    }
  }

  // Pass 2: Inline "campo: valor" format
  for (const [field, patterns] of Object.entries(inlinePatterns) as [keyof ParsedLead, RegExp[]][]) {
    if (result[field]) continue;
    for (let i = 0; i < lines.length; i++) {
      if (usedLines.has(i)) continue;
      for (const pattern of patterns) {
        const match = lines[i].match(pattern);
        if (match && match[1]?.trim()) {
          result[field] = match[1].trim();
          usedLines.add(i);
          break;
        }
      }
      if (result[field]) break;
    }
  }

  // Fallback: extract email from any line
  if (!result.email) {
    for (let i = 0; i < lines.length; i++) {
      if (usedLines.has(i)) continue;
      const emailMatch = lines[i].match(emailRegex);
      if (emailMatch) {
        result.email = emailMatch[0];
        usedLines.add(i);
        break;
      }
    }
  }

  // Fallback: extract phone from any line
  if (!result.telefone) {
    for (let i = 0; i < lines.length; i++) {
      if (usedLines.has(i)) continue;
      const line = lines[i];
      if (emailRegex.test(line)) continue;
      const phoneMatch = line.match(phoneRegex);
      if (phoneMatch && phoneMatch[1].replace(/\D/g, "").length >= 7) {
        const candidate = phoneMatch[1].trim();
        if (/\d{6,}/.test(candidate)) {
          result.telefone = candidate;
          usedLines.add(i);
          break;
        }
      }
    }
  }

  // Collect remaining non-header, non-used lines as description if no descricao found
  if (!result.descricao) {
    const remaining = lines
      .filter((_, i) => !usedLines.has(i))
      .filter((l) => l.length > 10 && !emailRegex.test(l) && !/^\*+$/.test(l))
      .filter((l) => !/^(new response|nova resposta|typeform|submitted|enviou|form:|formulário)/i.test(l))
      .join(" ");
    if (remaining) result.descricao = remaining.slice(0, 500);
  }

  return result;
}

function calcPotencial(gamaMax: string | null | undefined): "elevado" | "fraco" | null {
  if (!gamaMax) return null;
  const raw = gamaMax.replace(/[€\s.]/g, "").replace(",", ".");
  const n = parseFloat(raw);
  if (isNaN(n)) return null;
  return n >= 10000 ? "elevado" : "fraco";
}

function buildMailtoLink(lead: {
  nome: string;
  email: string;
  telefone?: string | null;
  empresa?: string | null;
  setorAtividade?: string | null;
  gamaMax?: string | null;
  volumeNegocios?: string | null;
  numTrabalhadores?: string | null;
  processarSalarios?: string | null;
  contabilidadeInterna?: string | null;
  numUtilizadores?: string | null;
  pontosVenda?: string | null;
  descricao?: string | null;
  dataEntrada?: string | null;
  dataEnvioComercial?: string | null;
}, comercialEmail: string, comercialNome: string): string {
  const potencial = calcPotencial(lead.gamaMax);
  const potencialLabel = potencial === "elevado" ? "Elevado ✅" : potencial === "fraco" ? "Fraco ⚠️" : null;

  const subject = encodeURIComponent(`Lead: ${lead.nome}${lead.empresa ? ` — ${lead.empresa}` : ""}`);
  const body = encodeURIComponent(
    `Olá ${comercialNome},\n\nFoi-te atribuída uma nova lead. Segue o resumo:\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 Nome: ${lead.nome}\n` +
    `📧 Email: ${lead.email}\n` +
    (lead.telefone ? `📞 Telefone: ${lead.telefone}\n` : "") +
    (lead.empresa ? `🏢 Empresa: ${lead.empresa}\n` : "") +
    (lead.setorAtividade ? `🏭 Setor de Atividade: ${lead.setorAtividade}\n` : "") +
    (lead.gamaMax ? `💶 Gama Máxima: ${lead.gamaMax}\n` : "") +
    (potencialLabel ? `📊 Potencial: ${potencialLabel}\n` : "") +
    (lead.volumeNegocios ? `💰 Volume de Negócios: ${lead.volumeNegocios}\n` : "") +
    (lead.numTrabalhadores ? `👥 N.º Trabalhadores: ${lead.numTrabalhadores}\n` : "") +
    (lead.processarSalarios ? `💳 Salários Internos: ${lead.processarSalarios}\n` : "") +
    (lead.contabilidadeInterna ? `📑 Contabilidade Interna: ${lead.contabilidadeInterna}\n` : "") +
    (lead.numUtilizadores ? `🖥️ N.º Utilizadores: ${lead.numUtilizadores}\n` : "") +
    (lead.pontosVenda ? `🏪 Pontos de Venda: ${lead.pontosVenda}\n` : "") +
    `📅 Data de Entrada: ${formatDate(lead.dataEntrada)}\n` +
    (lead.dataEnvioComercial ? `📤 Enviada em: ${formatDate(lead.dataEnvioComercial)}\n` : "") +
    (lead.descricao ? `\n📝 Notas:\n${lead.descricao}\n` : "") +
    `━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
    `Por favor, entra em contacto o mais brevemente possível.\n\nCumprimentos`
  );
  return `mailto:${comercialEmail}?cc=duarte.freitas%40anturio.com&subject=${subject}&body=${body}`;
}

function NifField({ nifValue, empresaValue, form }: { nifValue: string; empresaValue: string; form: ReturnType<typeof useForm<LeadFormValues>> }) {
  const nif = nifValue;
  const empresa = empresaValue;
  const hasNif = nif.replace(/\s/g, "").length > 0;
  const nifValid = hasNif && validateNIF(nif);
  const nifInvalid = hasNif && !nifValid;
  const raciusUrl = getRaciusUrl(nif || null, empresa || null);

  return (
    <div className="space-y-1">
      <label className="text-sm font-semibold text-foreground/80 flex items-center gap-1.5">
        NIF
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            {...form.register("nif")}
            className={cn(
              "w-full px-4 py-3 rounded-xl bg-background border-2 transition-all outline-none text-foreground placeholder:text-muted-foreground font-mono tracking-wider",
              nifValid && "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100",
              nifInvalid && "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100",
              !hasNif && "border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10",
            )}
            placeholder="000000000"
            maxLength={9}
          />
          {hasNif && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {nifValid
                ? <ShieldCheck className="w-5 h-5 text-green-500" />
                : <ShieldX className="w-5 h-5 text-red-500" />
              }
            </div>
          )}
        </div>
        <a
          href={raciusUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Consultar no Racius"
          className={cn(
            "flex items-center gap-1.5 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all whitespace-nowrap",
            (hasNif || empresa)
              ? "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
              : "border-border/50 text-muted-foreground hover:border-border hover:text-foreground"
          )}
        >
          <ExternalLink className="w-4 h-4" />
          Racius
        </a>
      </div>
      {nifInvalid && (
        <p className="text-xs text-red-500 mt-1">NIF inválido — verifique os 9 dígitos</p>
      )}
      {nifValid && (
        <p className="text-xs text-green-600 mt-1">NIF válido ✓</p>
      )}
    </div>
  );
}

function InputWrapper({ label, error, children, icon: Icon }: { label: string; error?: { message?: string }; children: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-foreground/80 flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
        {label}
      </label>
      {children}
      {error && (
        <span className="text-xs text-destructive mt-1 font-medium">{error.message}</span>
      )}
    </div>
  );
}

export default function LeadForm() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/leads/:id");
  const isEdit = match && params?.id !== "nova";
  const leadId = isEdit ? Number(params?.id) : null;
  const { isAdmin } = useAuth();
  const readOnly = !isAdmin;

  const [showImportModal, setShowImportModal] = useState(false);
  const [emailText, setEmailText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<ParsedLead | null>(null);

  const { data: leadData, isLoading: leadLoading } = useLead(leadId as number);
  const { data: comerciais } = useComerciais();

  const createMutation = useCreateLead();
  const updateMutation = useUpdateLead();
  const arquivarMutation = useArquivarLead();

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      nome: "",
      email: "",
      telefone: "",
      empresa: "",
      nif: "",
      gamaMax: "",
      setorAtividade: "",
      volumeNegocios: "",
      numTrabalhadores: "",
      processarSalarios: "",
      contabilidadeInterna: "",
      numUtilizadores: "",
      pontosVenda: "",
      descricao: "",
      status: "nova",
      origem: null,
      comercialId: null,
      dataEnvioComercial: "",
      dataUltimoContacto: "",
    },
  });

  useEffect(() => {
    if (isEdit && leadData) {
      form.reset({
        nome: leadData.nome,
        email: leadData.email,
        telefone: leadData.telefone || "",
        empresa: leadData.empresa || "",
        nif: (leadData as any).nif || "",
        gamaMax: (leadData as any).gamaMax || "",
        setorAtividade: (leadData as any).setorAtividade || "",
        volumeNegocios: (leadData as any).volumeNegocios || "",
        numTrabalhadores: (leadData as any).numTrabalhadores || "",
        processarSalarios: (leadData as any).processarSalarios || "",
        contabilidadeInterna: (leadData as any).contabilidadeInterna || "",
        numUtilizadores: (leadData as any).numUtilizadores || "",
        pontosVenda: (leadData as any).pontosVenda || "",
        descricao: leadData.descricao || "",
        status: leadData.status,
        origem: (leadData.origem as any) || null,
        comercialId: leadData.comercialId || null,
        dataEnvioComercial: leadData.dataEnvioComercial
          ? new Date(leadData.dataEnvioComercial).toISOString().slice(0, 16)
          : "",
        dataUltimoContacto: leadData.dataUltimoContacto
          ? new Date(leadData.dataUltimoContacto).toISOString().slice(0, 16)
          : "",
      });
    }
  }, [isEdit, leadData, form]);

  const watchedEmpresa = useWatch({ control: form.control, name: "empresa" }) || "";
  const watchedNif = useWatch({ control: form.control, name: "nif" }) || "";
  const watchedGamaMax = useWatch({ control: form.control, name: "gamaMax" }) || "";

  const gamaMaxNumerico = (() => {
    const raw = watchedGamaMax.replace(/[€\s.]/g, "").replace(",", ".");
    const n = parseFloat(raw);
    return isNaN(n) ? null : n;
  })();
  const gamaMaxPotencial = gamaMaxNumerico !== null
    ? gamaMaxNumerico >= 10000 ? "elevado" : "fraco"
    : null;

  const handleEmailParse = () => {
    const parsed = parseEmailText(emailText);
    setParsedPreview(parsed);
  };

  const handleApplyParsed = () => {
    if (!parsedPreview) return;
    if (parsedPreview.nome) form.setValue("nome", parsedPreview.nome);
    if (parsedPreview.email) form.setValue("email", parsedPreview.email);
    if (parsedPreview.telefone) form.setValue("telefone", parsedPreview.telefone);
    if (parsedPreview.empresa) form.setValue("empresa", parsedPreview.empresa);
    if (parsedPreview.setorAtividade) form.setValue("setorAtividade", parsedPreview.setorAtividade);
    if (parsedPreview.gamaMax) form.setValue("gamaMax", parsedPreview.gamaMax);
    if (parsedPreview.volumeNegocios) form.setValue("volumeNegocios", parsedPreview.volumeNegocios);
    if (parsedPreview.numTrabalhadores) form.setValue("numTrabalhadores", parsedPreview.numTrabalhadores);
    if (parsedPreview.processarSalarios) form.setValue("processarSalarios", parsedPreview.processarSalarios);
    if (parsedPreview.contabilidadeInterna) form.setValue("contabilidadeInterna", parsedPreview.contabilidadeInterna);
    if (parsedPreview.numUtilizadores) form.setValue("numUtilizadores", parsedPreview.numUtilizadores);
    if (parsedPreview.pontosVenda) form.setValue("pontosVenda", parsedPreview.pontosVenda);
    if (parsedPreview.descricao) form.setValue("descricao", parsedPreview.descricao);
    // Auto-set origem to typeform when importing from email
    form.setValue("origem", "typeform");
    setShowImportModal(false);
    setEmailText("");
    setParsedPreview(null);
  };

  const buildCleanData = (data: LeadFormValues) => ({
    ...data,
    telefone: data.telefone || null,
    empresa: data.empresa || null,
    descricao: data.descricao || null,
    origem: data.origem || null,
    nif: data.nif || null,
    gamaMax: data.gamaMax || null,
    setorAtividade: data.setorAtividade || null,
    volumeNegocios: data.volumeNegocios || null,
    numTrabalhadores: data.numTrabalhadores || null,
    processarSalarios: data.processarSalarios || null,
    contabilidadeInterna: data.contabilidadeInterna || null,
    numUtilizadores: data.numUtilizadores || null,
    pontosVenda: data.pontosVenda || null,
    dataEnvioComercial: data.dataEnvioComercial
      ? new Date(data.dataEnvioComercial).toISOString()
      : null,
    dataUltimoContacto: data.dataUltimoContacto
      ? new Date(data.dataUltimoContacto).toISOString()
      : null,
  });

  const onSubmit = async (data: LeadFormValues) => {
    try {
      const cleanData = buildCleanData(data);
      if (isEdit && leadId) {
        await updateMutation.mutateAsync({ id: leadId, data: cleanData });
        toast.success("Alterações guardadas com sucesso.");
      } else {
        const created = await createMutation.mutateAsync({ data: cleanData });
        setLocation(`/leads/${(created as any).id}`);
      }
    } catch (error) {
      console.error("Erro ao guardar:", error);
      toast.error("Ocorreu um erro ao guardar a lead.");
    }
  };

  const handleSendToComercial = async () => {
    if (!leadId || !selectedComercial) return;
    const now = new Date().toISOString().slice(0, 16);
    form.setValue("status", "atribuida");
    form.setValue("dataEnvioComercial", now);
    const currentData = form.getValues();
    const cleanData = buildCleanData({ ...currentData, status: "atribuida", dataEnvioComercial: now });
    try {
      await updateMutation.mutateAsync({ id: leadId, data: cleanData });
      const mailtoUrl = buildMailtoLink(
        {
          nome: currentData.nome,
          email: currentData.email,
          telefone: currentData.telefone,
          empresa: currentData.empresa,
          setorAtividade: currentData.setorAtividade,
          gamaMax: currentData.gamaMax,
          volumeNegocios: currentData.volumeNegocios,
          numTrabalhadores: currentData.numTrabalhadores,
          processarSalarios: currentData.processarSalarios,
          contabilidadeInterna: currentData.contabilidadeInterna,
          numUtilizadores: currentData.numUtilizadores,
          pontosVenda: currentData.pontosVenda,
          descricao: currentData.descricao,
          dataEntrada: leadData?.dataEntrada as string | undefined,
          dataEnvioComercial: now,
        },
        selectedComercial.email,
        selectedComercial.nome
      );
      window.open(mailtoUrl, "_blank");
      toast.success(`Lead enviada para ${selectedComercial.nome} — estado atualizado para Atribuída.`);
    } catch {
      toast.error("Erro ao guardar antes do envio.");
    }
  };

  const handleArquivar = async () => {
    if (!leadId || !leadData) return;
    const jaArquivada = leadData.arquivada;
    const msg = jaArquivada
      ? "Restaurar esta lead para a lista activa?"
      : "Arquivar esta lead? Deixará de aparecer no dashboard e na lista principal.";
    if (!confirm(msg)) return;
    try {
      await arquivarMutation.mutateAsync({ id: leadId, data: { arquivada: !jaArquivada } });
      setLocation("/leads");
    } catch {
      alert("Ocorreu um erro ao arquivar a lead.");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const watchedComercialId = form.watch("comercialId");
  const selectedComercial = comerciais?.find((c) => c.id === Number(watchedComercialId));

  if (isEdit && leadLoading) {
    return <AppLayout><div className="p-8 text-center">A carregar...</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8 animate-in fade-in slide-in-from-left-4 duration-500">
          <div className="flex items-center gap-4">
            <Link
              href="/leads"
              className="p-2 bg-card border border-border rounded-xl hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-muted-foreground" />
            </Link>
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground">
                {isEdit ? (readOnly ? "Detalhes da Lead" : "Editar Lead") : "Nova Lead"}
              </h1>
              <p className="text-muted-foreground">Preencha os detalhes do contacto comercial.</p>
            </div>
          </div>

          {!isEdit && !readOnly && (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 text-primary font-semibold hover:bg-primary/10 hover:border-primary/60 transition-all duration-200"
            >
              <ClipboardPaste className="w-5 h-5" />
              Importar do Email
            </button>
          )}
        </div>

        {readOnly && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400 mb-4 text-sm font-medium">
            <Eye className="w-4 h-4 shrink-0" />
            Modo de consulta — não tem permissão para editar.
          </div>
        )}

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700"
        >
          <div className="bg-card rounded-2xl border border-border/50 shadow-lg p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="md:col-span-2 pb-4 border-b border-border/50 mb-2">
                <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" /> Informação Principal
                </h3>
              </div>

              <InputWrapper label="Nome do Contacto *" error={form.formState.errors.nome}>
                <input
                  {...form.register("nome")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: João Silva"
                />
              </InputWrapper>

              <InputWrapper label="Email *" error={form.formState.errors.email} icon={Mail}>
                <input
                  {...form.register("email")}
                  type="email"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="joao.silva@empresa.com"
                />
              </InputWrapper>

              <InputWrapper label="Telefone" error={form.formState.errors.telefone} icon={Phone}>
                <input
                  {...form.register("telefone")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="+351 900 000 000"
                />
              </InputWrapper>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground/80 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-muted-foreground" /> Empresa
                </label>
                <div className="flex gap-2">
                  <input
                    {...form.register("empresa")}
                    className="flex-1 px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                    placeholder="Nome da Empresa Lda."
                  />
                  <a
                    href={getRaciusUrl(watchedNif || null, watchedEmpresa || null)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={watchedEmpresa ? `Pesquisar "${watchedEmpresa}" no Racius` : "Pesquisar no Racius"}
                    className={cn(
                      "flex items-center gap-1.5 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all whitespace-nowrap",
                      watchedEmpresa
                        ? "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
                        : "border-border/50 text-muted-foreground hover:border-border hover:text-foreground"
                    )}
                  >
                    <ExternalLink className="w-4 h-4" />
                    Racius
                  </a>
                </div>
              </div>

              <NifField nifValue={watchedNif} empresaValue={watchedEmpresa} form={form} />

              <InputWrapper label="Setor de Atividade" error={form.formState.errors.setorAtividade} icon={Building2}>
                <input
                  {...form.register("setorAtividade")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: Tecnologia, Construção, Saúde..."
                />
              </InputWrapper>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground/80 flex items-center gap-1.5">
                  <Euro className="w-4 h-4 text-muted-foreground" /> Gama Máxima
                </label>
                <input
                  {...form.register("gamaMax")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: 15000 ou 15k"
                />
                {gamaMaxPotencial === "elevado" && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-green-600 mt-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Potencial Elevado (≥ 10 000 €)
                  </p>
                )}
                {gamaMaxPotencial === "fraco" && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-500 mt-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Potencial Fraco (&lt; 10 000 €)
                  </p>
                )}
              </div>

              <div className="md:col-span-2 pt-6 pb-4 border-b border-border/50 mb-2 mt-4">
                <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" /> Dados do Typeform
                </h3>
              </div>

              <InputWrapper label="Volume de Negócios" error={form.formState.errors.volumeNegocios}>
                <input
                  {...form.register("volumeNegocios")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: 0 a 500k"
                />
              </InputWrapper>

              <InputWrapper label="N.º de Trabalhadores" error={form.formState.errors.numTrabalhadores}>
                <input
                  {...form.register("numTrabalhadores")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: 0 a 10"
                />
              </InputWrapper>

              <InputWrapper label="Salários Internos?" error={form.formState.errors.processarSalarios}>
                <select
                  {...form.register("processarSalarios")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não especificado</option>
                  <option value="Sim">Sim</option>
                  <option value="Não">Não</option>
                </select>
              </InputWrapper>

              <InputWrapper label="Contabilidade Interna?" error={form.formState.errors.contabilidadeInterna}>
                <select
                  {...form.register("contabilidadeInterna")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não especificado</option>
                  <option value="Sim">Sim</option>
                  <option value="Não">Não</option>
                </select>
              </InputWrapper>

              <InputWrapper label="N.º de Utilizadores" error={form.formState.errors.numUtilizadores}>
                <input
                  {...form.register("numUtilizadores")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: 1 a 2"
                />
              </InputWrapper>

              <InputWrapper label="Pontos de Venda?" error={form.formState.errors.pontosVenda}>
                <select
                  {...form.register("pontosVenda")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não especificado</option>
                  <option value="Sim">Sim</option>
                  <option value="Não">Não</option>
                </select>
              </InputWrapper>

              <div className="md:col-span-2 pt-6 pb-4 border-b border-border/50 mb-2 mt-4">
                <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" /> Estado e Atribuição
                </h3>
              </div>

              <InputWrapper label="Estado da Lead" error={form.formState.errors.status}>
                <select
                  {...form.register("status")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground font-medium"
                >
                  <option value="nova">Nova</option>
                  <option value="atribuida">Atribuída</option>
                  <option value="contactada">Contactada</option>
                  <option value="potencial">Potencial</option>
                  <option value="convertida">✅ Convertida</option>
                  <option value="perdida">Perdida</option>
                </select>
              </InputWrapper>

              <InputWrapper label="Origem da Lead" error={form.formState.errors.origem}>
                <select
                  {...form.register("origem")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não especificada</option>
                  <option value="typeform">Typeform</option>
                  <option value="anuncio">Anúncio</option>
                  <option value="comercial">Comercial</option>
                </select>
              </InputWrapper>

              <InputWrapper label="Comercial Atribuído" error={form.formState.errors.comercialId}>
                <select
                  {...form.register("comercialId")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não atribuído</option>
                  {comerciais?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </InputWrapper>

              <InputWrapper
                label="Data de Envio para Comercial"
                error={form.formState.errors.dataEnvioComercial}
              >
                <input
                  {...form.register("dataEnvioComercial")}
                  type="datetime-local"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                />
              </InputWrapper>

              <InputWrapper
                label="Data do Último Contacto"
                error={form.formState.errors.dataUltimoContacto}
              >
                <input
                  {...form.register("dataUltimoContacto")}
                  type="datetime-local"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                />
              </InputWrapper>

              <div className="md:col-span-2">
                <InputWrapper
                  label="Notas / Descrição"
                  error={form.formState.errors.descricao}
                  icon={FileText}
                >
                  <textarea
                    {...form.register("descricao")}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground resize-none"
                    placeholder="Adicione detalhes importantes sobre as necessidades da lead..."
                  />
                </InputWrapper>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4">
            <div className="flex items-center gap-3">
              {/* Archive / Restore button — shown when editing a perdida or already archived lead */}
              {isEdit && !readOnly && (leadData?.status === "perdida" || leadData?.arquivada) && (
                <button
                  type="button"
                  onClick={handleArquivar}
                  disabled={arquivarMutation.isPending}
                  className={cn(
                    "px-5 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200 border",
                    leadData?.arquivada
                      ? "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
                      : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                  )}
                >
                  {arquivarMutation.isPending ? (
                    <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  ) : leadData?.arquivada ? (
                    <ArchiveRestore className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                  {leadData?.arquivada ? "Restaurar Lead" : "Arquivar Lead"}
                </button>
              )}

              {isEdit && selectedComercial && (
                <button
                  type="button"
                  onClick={handleSendToComercial}
                  disabled={updateMutation.isPending}
                  title={`Guardar e enviar para ${selectedComercial.nome} (${selectedComercial.email})`}
                  className={cn(
                    "px-5 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200",
                    "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25",
                    "hover:bg-emerald-700 hover:shadow-xl hover:shadow-emerald-600/30 hover:-translate-y-0.5",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {updateMutation.isPending ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Enviar ao Comercial
                </button>
              )}
            </div>
            <div className="flex items-center gap-4">
            <Link
              href="/leads"
              className="px-6 py-3 rounded-xl font-medium text-foreground hover:bg-muted transition-colors"
            >
              {readOnly ? "Voltar" : "Cancelar"}
            </Link>
            {!readOnly && (
            <button
              type="submit"
              disabled={isPending}
              className={cn(
                "px-8 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200",
                "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/25",
                "hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              )}
            >
              {isPending ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {isEdit ? "Guardar Alterações" : "Criar Lead"}
            </button>
            )}
          </div>
          </div>
        </form>
      </div>

      {/* Import from Email Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => { setShowImportModal(false); setParsedPreview(null); setEmailText(""); }}
          />
          <div className="relative bg-card rounded-2xl border border-border shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
                  <ClipboardPaste className="w-5 h-5 text-primary" />
                  Importar do Email (Typeform)
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Cola o texto do email de notificação do Typeform abaixo.
                </p>
              </div>
              <button
                onClick={() => { setShowImportModal(false); setParsedPreview(null); setEmailText(""); }}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <textarea
                value={emailText}
                onChange={(e) => { setEmailText(e.target.value); setParsedPreview(null); }}
                rows={10}
                className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground resize-none font-mono text-sm"
                placeholder={`Cola aqui o texto do email do Typeform...\n\nExemplo:\nNome: João Silva\nEmail: joao@empresa.pt\nTelefone: +351 912 345 678\nEmpresa: TechCorp Lda\nMensagem: Tenho interesse em saber mais sobre...`}
              />

              {!parsedPreview && (
                <button
                  type="button"
                  onClick={handleEmailParse}
                  disabled={!emailText.trim()}
                  className={cn(
                    "w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all duration-200",
                    "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground",
                    "hover:shadow-lg hover:shadow-primary/25 disabled:opacity-40 disabled:cursor-not-allowed"
                  )}
                >
                  <Wand2 className="w-5 h-5" />
                  Extrair Dados Automaticamente
                </button>
              )}

              {parsedPreview && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                    <p className="text-sm font-semibold text-green-700 dark:text-green-400 flex items-center gap-2 mb-3">
                      <CheckCircle className="w-4 h-4" />
                      Dados extraídos com sucesso! Confirme antes de aplicar:
                    </p>
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      {parsedPreview.nome && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Nome:</span>
                          <span className="text-foreground">{parsedPreview.nome}</span>
                        </div>
                      )}
                      {parsedPreview.email && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Email:</span>
                          <span className="text-foreground">{parsedPreview.email}</span>
                        </div>
                      )}
                      {parsedPreview.telefone && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Telefone:</span>
                          <span className="text-foreground">{parsedPreview.telefone}</span>
                        </div>
                      )}
                      {parsedPreview.empresa && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Empresa:</span>
                          <span className="text-foreground">{parsedPreview.empresa}</span>
                        </div>
                      )}
                      {parsedPreview.setorAtividade && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Setor:</span>
                          <span className="text-foreground">{parsedPreview.setorAtividade}</span>
                        </div>
                      )}
                      {parsedPreview.gamaMax && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Gama Máx:</span>
                          <span className="text-foreground">{parsedPreview.gamaMax}</span>
                        </div>
                      )}
                      {parsedPreview.volumeNegocios && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Vol. Negócios:</span>
                          <span className="text-foreground">{parsedPreview.volumeNegocios}</span>
                        </div>
                      )}
                      {parsedPreview.numTrabalhadores && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Trabalhadores:</span>
                          <span className="text-foreground">{parsedPreview.numTrabalhadores}</span>
                        </div>
                      )}
                      {parsedPreview.processarSalarios && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Salários Int.:</span>
                          <span className="text-foreground">{parsedPreview.processarSalarios}</span>
                        </div>
                      )}
                      {parsedPreview.contabilidadeInterna && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Contabilidade:</span>
                          <span className="text-foreground">{parsedPreview.contabilidadeInterna}</span>
                        </div>
                      )}
                      {parsedPreview.numUtilizadores && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Utilizadores:</span>
                          <span className="text-foreground">{parsedPreview.numUtilizadores}</span>
                        </div>
                      )}
                      {parsedPreview.pontosVenda && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">P. de Venda:</span>
                          <span className="text-foreground">{parsedPreview.pontosVenda}</span>
                        </div>
                      )}
                      {parsedPreview.descricao && (
                        <div className="flex gap-2">
                          <span className="font-semibold text-muted-foreground w-24 shrink-0">Notas:</span>
                          <span className="text-foreground line-clamp-3">{parsedPreview.descricao}</span>
                        </div>
                      )}
                      {!parsedPreview.nome && !parsedPreview.email && (
                        <p className="text-amber-600 dark:text-amber-400">
                          Não foi possível extrair dados. Verifica se o texto está no formato correto.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => { setParsedPreview(null); }}
                      className="flex-1 py-3 rounded-xl border border-border font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Tentar Novamente
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyParsed}
                      disabled={!parsedPreview.nome && !parsedPreview.email}
                      className={cn(
                        "flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all",
                        "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground",
                        "hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
                      )}
                    >
                      <CheckCircle className="w-5 h-5" />
                      Aplicar ao Formulário
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
