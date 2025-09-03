# Speak60 Project Context

## Project Overview

Speak60 is an English pronunciation learning web application focused on daily practice (1 phrase × ~60 seconds). It's built with Next.js 14 + TypeScript + Tailwind CSS, using Supabase as the backend (PostgreSQL + Auth + Storage).

### Key Features
- **Daily Practice**: One phrase per day (60 seconds)
- **Pronunciation Scoring**: 100-point system with 4 components
- **Vocabulary Management**: Admin-managed word database with NGSL integration
- **Subscription System**: ¥100/month with Stripe

### Core Technologies
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Audio**: Browser Audio API, Speech-to-Text
- **Payment**: Stripe
- **Hosting**: Vercel, Cloudflare R2

## Project Structure

```
speak60/
├── src/
│   ├── app/                 # Next.js 14 App Router
│   │   ├── admin/          # Admin dashboard
│   │   ├── api/            # API routes
│   │   └── auth/           # Authentication pages
│   ├── components/         # Reusable UI components
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Utilities and configurations
│   └── types/              # TypeScript type definitions
├── data/                   # Data files and datasets
│   ├── NGSL_1.2_stats.csv # NGSL 2800 core vocabulary
│   └── phrases-365-complete.json
├── supabase/
│   └── migrations/         # Database schema migrations
├── audio-365/              # Audio content (365 days)
├── archive/                # Archived/deprecated files
│   ├── old-api/           # Legacy API files
│   └── temp-files/         # Temporary files
└── scripts/                # Build and maintenance scripts
```

## Vocabulary Management System

Speak60 has an advanced vocabulary management system with:
- **Classification System**:
  - CEFR Levels: A1, A2, B1, B2, C1, C2
  - 12 Categories: Basic, Actions, Emotions, Descriptions, Time/Space, People, Things, Nature, Food, Home, Work, Society
  - NGSL Integration: Automatic tagging of 2800 core vocabulary words
- **Multi-part-of-speech Support**: Words can have multiple meanings across different parts of speech
- **Tagging System**: Flexible categorization with "必須単語2800" auto-assignment for NGSL words

### Data Sources
- Free Dictionary API: Word definitions and pronunciations
- DeepL API: Japanese translations
- NGSL Corpus: Core vocabulary identification

### Key Files
- `src/types/vocabulary.ts`: Type definitions for vocabulary system
- `src/lib/ngsl-data.ts`: NGSL vocabulary processing utilities
- `supabase/migrations/002_vocabulary_with_tags.sql`: Database schema for vocabulary with tagging
- `data/NGSL_1.2_stats.csv`: 2800 core English words data
- `src/app/admin/vocabulary/page.tsx`: Admin vocabulary management UI
- `src/app/api/admin/vocabulary/route.ts`: Admin vocabulary management API

## Development Environment

### Setup
1. Install dependencies: `npm install`
2. Create `.env.local` with required environment variables
3. Run development server: `npm run dev`
4. Open http://localhost:3000

### Environment Variables
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
DEEPL_API_KEY=
```

### Key Commands
- `npm run dev`: Development server
- `npm run build`: Production build
- `npm run lint`: ESLint
- `npx supabase start`: Local Supabase
- `npm run test`: Run all tests
- `npm run test:api`: Run API tests
- `npm run test:e2e`: Run E2E tests

## Database Schema

The vocabulary system uses a relational schema in Supabase:
- `vocabulary`: Main vocabulary words with definitions and classifications
- `vocabulary_meanings`: Additional meanings for words with multiple definitions
- `vocabulary_tags`: Flexible tagging system for vocabulary classification
- `vocabulary_tag_relations`: Many-to-many relationship between words and tags

### Special Tags
- "必須単語2800": Automatically assigned to NGSL 2800 core vocabulary words
- "高頻度語": High frequency words
- "学術語彙": Academic vocabulary
- "日常会話": Common conversational words

## Vocabulary API Endpoints

- `GET /api/admin/vocabulary`: List all vocabulary (admin)
- `POST /api/admin/vocabulary`: Create new vocabulary word
- `PUT /api/admin/vocabulary/[id]`: Update vocabulary word
- `DELETE /api/admin/vocabulary/[id]`: Delete vocabulary word

## Testing

The project uses Playwright for testing:
- `npm run test`: Run all tests
- `npm run test:api`: Run API tests
- `npm run test:e2e`: Run E2E tests
- `npm run test:ui`: Run tests with UI mode

## Deployment

1. **Vercel**: Frontend hosting
2. **Supabase**: Database and auth
3. **Cloudflare R2**: Audio file storage
4. **Custom Domain**: speak60.app

## Contributing

1. Follow existing code conventions
2. Update types and migrations for schema changes  
3. Test locally before deployment
4. Keep archive/ directory organized