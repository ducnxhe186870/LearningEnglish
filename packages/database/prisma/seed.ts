import { PrismaClient } from "@prisma/client";

// Standalone seed (imports PrismaClient directly so it doesn't depend on the
// built package). Run with: pnpm --filter @duancanhan/database db:seed
const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = "demo@duancanhan.dev";

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      // Dev-only placeholder hash; real hashing happens in the Auth service.
      passwordHash: "$2b$10$devdevdevdevdevdevdevdevdevdevdevdevdevdevdevdevdev",
      fullName: "Demo User",
      role: "user",
    },
  });

  // Idempotent: reuse the user's seed topic if it already exists.
  const existing = await prisma.topic.findFirst({
    where: { userId: user.id, title: "Getting Started" },
  });
  const topic =
    existing ??
    (await prisma.topic.create({
      data: {
        userId: user.id,
        title: "Getting Started",
        description: "Seed topic for local development",
      },
    }));

  const word = "ubiquitous";
  const hasWord = await prisma.vocabulary.findFirst({ where: { topicId: topic.id, word } });
  if (!hasWord) {
    await prisma.vocabulary.create({
      data: {
        topicId: topic.id,
        word,
        ipa: "/juːˈbɪkwɪtəs/",
        stress: "u-BIQ-ui-tous",
        partOfSpeech: "adjective",
        vietnameseMeaning: "có mặt ở khắp nơi",
        exampleSentence: "Smartphones have become ubiquitous in modern life.",
        cefrLevel: "C1",
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded user ${user.email} with topic "${topic.title}"`);
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
