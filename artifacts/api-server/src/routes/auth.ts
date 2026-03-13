import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { signToken, requireAuth, requireAdmin, type AuthUser } from "../middleware/auth";

const router: IRouter = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: "Email e password são obrigatórios" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase().trim()))
      .limit(1);

    if (!user) {
      res.status(401).json({ message: "Email ou password incorretos" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ message: "Email ou password incorretos" });
      return;
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      nome: user.nome,
    };

    const token = signToken(authUser);
    res.cookie("auth_token", token, COOKIE_OPTIONS);
    res.json({ id: user.id, email: user.email, role: user.role, nome: user.nome });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Erro interno" });
  }
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie("auth_token", { path: "/" });
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, (req, res) => {
  const user = (req as any).user as AuthUser;
  res.json({ id: user.id, email: user.email, role: user.role, nome: user.nome });
});

router.get("/auth/users", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const users = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        nome: usersTable.nome,
        role: usersTable.role,
        criadoEm: usersTable.criadoEm,
      })
      .from(usersTable)
      .orderBy(usersTable.criadoEm);
    res.json(users);
  } catch (err) {
    console.error("List users error:", err);
    res.status(500).json({ message: "Erro interno" });
  }
});

router.post("/auth/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, password, nome } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: "Email e password são obrigatórios" });
      return;
    }

    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase().trim()))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ message: "Este email já existe" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const role = email.toLowerCase().trim() === "ricardo.sequeira@anturio.com" ? "admin" : "viewer";

    const [created] = await db
      .insert(usersTable)
      .values({
        email: email.toLowerCase().trim(),
        passwordHash,
        nome: nome || null,
        role,
      })
      .returning({ id: usersTable.id, email: usersTable.email, nome: usersTable.nome, role: usersTable.role });

    res.status(201).json(created);
  } catch (err) {
    console.error("Create user error:", err);
    res.status(500).json({ message: "Erro interno" });
  }
});

router.delete("/auth/users/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [target] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
    if (!target) {
      res.status(404).json({ message: "Utilizador não encontrado" });
      return;
    }
    if (target.email === "ricardo.sequeira@anturio.com") {
      res.status(403).json({ message: "Não é possível eliminar o administrador" });
      return;
    }
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.status(204).send();
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ message: "Erro interno" });
  }
});

router.patch("/auth/users/:id/password", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { password } = req.body;
    if (!password || password.length < 6) {
      res.status(400).json({ message: "Password deve ter pelo menos 6 caracteres" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "Erro interno" });
  }
});

export default router;
