import { z } from 'zod'

export const MeaningSchema = z.object({
  part_of_speech: z.string().min(1),
  definition: z.string().min(1),
  definition_japanese: z.string().optional().nullable(),
  order_index: z.number().int().nonnegative().default(0),
  example: z.object({
    english: z.string().min(1),
    japanese: z.string().min(1).optional().nullable(),
  }).optional().nullable(),
})

export const GeneratedWordSchema = z.object({
  word: z.string().min(1),
  word_japanese: z.string().min(1).optional().nullable(),
  phonetic: z.string().optional().nullable(),
  cefr: z.enum(['A1','A2','B1','B2','C1','C2']).optional().default('A1'),
  primary_category: z.string().optional().default('basic'),
  meanings: z.array(MeaningSchema).min(1),
  tags: z.array(z.string()).optional().default([]),
})

export type GeneratedWord = z.infer<typeof GeneratedWordSchema>

