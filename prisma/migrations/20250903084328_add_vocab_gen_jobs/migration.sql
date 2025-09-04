-- CreateTable
CREATE TABLE "VocabGenJob" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "total" INTEGER NOT NULL,
    "processed" INTEGER NOT NULL DEFAULT 0,
    "nextIndex" INTEGER NOT NULL DEFAULT 0,
    "seed" TEXT,
    "wordsJson" TEXT,
    "category" TEXT DEFAULT 'basic',
    "cefr" TEXT DEFAULT 'A1',
    "chunkSize" INTEGER NOT NULL DEFAULT 20,
    "lastRunAt" TIMESTAMP(3),
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabGenJob_pkey" PRIMARY KEY ("id")
);
