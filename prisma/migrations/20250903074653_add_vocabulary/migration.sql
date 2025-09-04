-- CreateTable
CREATE TABLE "VocabularyWord" (
    "id" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "word_japanese" TEXT NOT NULL,
    "phonetic" TEXT,
    "cefr" TEXT,
    "primary_category" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VocabularyWord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyMeaning" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "part_of_speech" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "definition_japanese" TEXT,
    "order_index" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "VocabularyMeaning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyExample" (
    "id" TEXT NOT NULL,
    "meaning_id" TEXT NOT NULL,
    "english" TEXT NOT NULL,
    "japanese" TEXT NOT NULL,

    CONSTRAINT "VocabularyExample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyWordFamily" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "relation_type" TEXT,
    "word_form" TEXT NOT NULL,

    CONSTRAINT "VocabularyWordFamily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyCollocation" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "type" TEXT,
    "value" TEXT NOT NULL,

    CONSTRAINT "VocabularyCollocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyAudio" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "accent" TEXT,
    "url" TEXT NOT NULL,

    CONSTRAINT "VocabularyAudio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyLearningNote" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "note" TEXT NOT NULL,

    CONSTRAINT "VocabularyLearningNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyTag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "VocabularyTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyTagRelation" (
    "id" TEXT NOT NULL,
    "vocabulary_id" TEXT NOT NULL,
    "vocabulary_tag_id" TEXT NOT NULL,

    CONSTRAINT "VocabularyTagRelation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyExample_meaning_id_key" ON "VocabularyExample"("meaning_id");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyTag_name_key" ON "VocabularyTag"("name");

-- AddForeignKey
ALTER TABLE "VocabularyMeaning" ADD CONSTRAINT "VocabularyMeaning_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyExample" ADD CONSTRAINT "VocabularyExample_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "VocabularyMeaning"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyWordFamily" ADD CONSTRAINT "VocabularyWordFamily_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCollocation" ADD CONSTRAINT "VocabularyCollocation_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyAudio" ADD CONSTRAINT "VocabularyAudio_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyLearningNote" ADD CONSTRAINT "VocabularyLearningNote_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyTagRelation" ADD CONSTRAINT "VocabularyTagRelation_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "VocabularyWord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyTagRelation" ADD CONSTRAINT "VocabularyTagRelation_vocabulary_tag_id_fkey" FOREIGN KEY ("vocabulary_tag_id") REFERENCES "VocabularyTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
