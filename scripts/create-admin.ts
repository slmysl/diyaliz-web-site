
import "dotenv/config";
import { hash } from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { prisma } from "../src/lib/prisma";

async function main() {
  const terminal = createInterface({ input: stdin, output: stdout });

  try {
    const name = (await terminal.question("Yonetici adi soyadi: ")).trim();
    const email = (
      await terminal.question("Yonetici e-posta: ")
    ).trim().toLowerCase();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Ad soyad veya e-posta adresi gecersiz.");
    }

    const existing = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (existing) {
      throw new Error(
        "Bu e-posta zaten kayitli. Guvenlik icin mevcut hesap degistirilmedi.",
      );
    }

    const password = await terminal.question(
      "Parola (en az 12 karakter): ",
    );

    if (password.length < 12) {
      throw new Error("Parola en az 12 karakter olmalidir.");
    }

    const confirmation = await terminal.question("Parolayi tekrar gir: ");

    if (password !== confirmation) {
      throw new Error("Parolalar eslesmiyor.");
    }

    const passwordHash = await hash(password, 12);

    const admin = await prisma.adminUser.create({
      data: {
        name,
        email,
        passwordHash,
        role: "SUPER_ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("\nYonetici hesabi olusturuldu:");
    console.log(admin);
  } finally {
    terminal.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Yonetici hesabi olusturulamadi:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
