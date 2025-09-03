# Speak60 (スピーク・シックスティ)

English pronunciation learning web application focused on daily practice (1 phrase × ~60 seconds).

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

## Technology Stack

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Audio**: Browser Audio API + Speech-to-Text
- **Payment**: Stripe
- **Hosting**: Vercel + Cloudflare R2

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
│   └── temp-files/        # Temporary files
└── scripts/                # Build and maintenance scripts
```

## Key Features

### Core Features
- **Daily Practice**: One phrase per day (60 seconds)
- **Pronunciation Scoring**: 100-point system with 4 components
- **Vocabulary Management**: Admin-managed word database with NGSL integration
- **Subscription System**: ¥100/month with Stripe

### Admin Features
- **Vocabulary Management**: CRUD operations for words with automatic NGSL tagging
- **Tag System**: Flexible categorization with "必須単語2800" auto-assignment
- **User Management**: Subscription and analytics dashboard

## Vocabulary System

The application features an advanced vocabulary management system:

### Classification System
- **CEFR Levels**: A1, A2, B1, B2, C1, C2
- **12 Categories**: Basic, Actions, Emotions, Descriptions, Time/Space, People, Things, Nature, Food, Home, Work, Society
- **NGSL Integration**: Automatic tagging of 2800 core vocabulary words

### Data Sources
- **Free Dictionary API**: Word definitions and pronunciations
- **DeepL API**: Japanese translations
- **NGSL Corpus**: Core vocabulary identification

## Development

### Environment Variables
Create `.env.local` with:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
DEEPL_API_KEY=
```

### Database Setup
```bash
# Run migrations
npx supabase migration up

# Generate types
npx supabase gen types typescript --local > src/types/supabase.ts
```

### Key Commands
```bash
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint
npx supabase start   # Local Supabase
```

## API Endpoints

### Vocabulary Management
- `POST /api/admin/vocabulary/generate` - Generate word from Free Dictionary API
- `GET /api/admin/vocabulary` - List all vocabulary (admin)
- `PUT /api/admin/vocabulary/[id]` - Update vocabulary word

### User System
- `POST /api/auth/magic-link` - Send magic link
- `POST /api/stripe/checkout` - Create subscription
- `POST /api/score` - Audio pronunciation scoring

## File Organization

### Core Files
- `src/types/vocabulary.ts` - Type definitions
- `src/lib/migration.ts` - Database migration utilities
- `src/lib/ngsl-data.ts` - NGSL vocabulary processing
- `supabase/migrations/002_vocabulary_with_tags.sql` - Latest schema

### Data Files
- `data/NGSL_1.2_stats.csv` - 2800 core English words
- `data/phrases-365-complete.json` - Daily practice phrases

### Archive
Old and deprecated files are moved to `archive/` directory:
- `archive/old-api/` - Legacy JSON-based API
- `archive/temp-files/` - Temporary development files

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

## License

Private project - All rights reserved.