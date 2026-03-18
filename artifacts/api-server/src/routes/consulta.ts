import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { leadsTable, comerciaisTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const VALID_STATUSES = ["nova", "atribuida", "contactada", "potencial", "convertida", "perdida"];

const router: IRouter = Router();

router.get("/consulta/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const comercial = await db
      .select({
        id: comerciaisTable.id,
        nome: comerciaisTable.nome,
        email: comerciaisTable.email,
      })
      .from(comerciaisTable)
      .where(eq(comerciaisTable.tokenConsulta, token))
      .limit(1);

    if (comercial.length === 0) {
      return res.status(404).json({ error: "Link de consulta inválido." });
    }

    const c = comercial[0];

    const leads = await db
      .select({
        id: leadsTable.id,
        nome: leadsTable.nome,
        email: leadsTable.email,
        telefone: leadsTable.telefone,
        empresa: leadsTable.empresa,
        nif: leadsTable.nif,
        gamaMax: leadsTable.gamaMax,
        setorAtividade: leadsTable.setorAtividade,
        volumeNegocios: leadsTable.volumeNegocios,
        numTrabalhadores: leadsTable.numTrabalhadores,
        processarSalarios: leadsTable.processarSalarios,
        contabilidadeInterna: leadsTable.contabilidadeInterna,
        numUtilizadores: leadsTable.numUtilizadores,
        pontosVenda: leadsTable.pontosVenda,
        descricao: leadsTable.descricao,
        notas: leadsTable.notas,
        status: leadsTable.status,
        origem: leadsTable.origem,
        dataEntrada: leadsTable.dataEntrada,
        dataEnvioComercial: leadsTable.dataEnvioComercial,
        dataUltimoContacto: leadsTable.dataUltimoContacto,
      })
      .from(leadsTable)
      .where(and(eq(leadsTable.comercialId, c.id), eq(leadsTable.arquivada, false)))
      .orderBy(leadsTable.dataEntrada);

    return res.json({ comercial: c, leads });
  } catch (err) {
    console.error("Erro consulta:", err);
    return res.status(500).json({ error: "Erro interno." });
  }
});

router.patch("/consulta/:token/leads/:leadId", async (req, res) => {
  try {
    const { token, leadId } = req.params;
    const id = parseInt(leadId);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido." });

    const comercial = await db
      .select({ id: comerciaisTable.id })
      .from(comerciaisTable)
      .where(eq(comerciaisTable.tokenConsulta, token))
      .limit(1);

    if (comercial.length === 0) {
      return res.status(404).json({ error: "Link de consulta inválido." });
    }

    const lead = await db
      .select({ id: leadsTable.id, comercialId: leadsTable.comercialId })
      .from(leadsTable)
      .where(eq(leadsTable.id, id))
      .limit(1);

    if (lead.length === 0 || lead[0].comercialId !== comercial[0].id) {
      return res.status(403).json({ error: "Sem permissão para alterar esta lead." });
    }

    const { status, dataUltimoContacto, notas } = req.body;
    const updateData: Record<string, any> = {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Estado inválido." });
      }
      updateData.status = status;
      if (status === "perdida") {
        updateData.arquivada = true;
      }
    }
    if (dataUltimoContacto !== undefined) {
      if (dataUltimoContacto) {
        const parsed = new Date(dataUltimoContacto);
        if (isNaN(parsed.getTime())) {
          return res.status(400).json({ error: "Data inválida." });
        }
        updateData.dataUltimoContacto = parsed;
      } else {
        updateData.dataUltimoContacto = null;
      }
    }

    if (notas !== undefined) {
      updateData.notas = notas || null;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "Nenhum campo para atualizar." });
    }

    const [updated] = await db
      .update(leadsTable)
      .set(updateData)
      .where(eq(leadsTable.id, id))
      .returning();

    return res.json(updated);
  } catch (err) {
    console.error("Erro consulta update:", err);
    return res.status(500).json({ error: "Erro interno." });
  }
});

export default router;
