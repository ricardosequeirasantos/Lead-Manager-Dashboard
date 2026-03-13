import app from "./app";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function seedAdmin() {
  const ADMIN_EMAIL = "ricardo.sequeira@anturio.com";
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "anturio2024";

  try {
    const [existing] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, ADMIN_EMAIL))
      .limit(1);

    if (!existing) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await db.insert(usersTable).values({
        email: ADMIN_EMAIL,
        passwordHash,
        nome: "Ricardo Sequeira",
        role: "admin",
      });
      console.log(`Admin criado: ${ADMIN_EMAIL}`);
    }
  } catch (err) {
    console.error("Erro ao criar admin:", err);
  }
}

app.listen(port, async () => {
  console.log(`Server listening on port ${port}`);
  await seedAdmin();
});
