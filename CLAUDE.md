# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: Speak60 (スピーク・シックスティ)

English pronunciation learning web application focused on daily practice (1 phrase × ~60 seconds). Currently in pre-implementation phase with comprehensive requirements documentation.

### Current Status

✅ **Frontend Complete** - Full Next.js frontend implementation with storybook aesthetic

## Development Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Run linting
npm run lint
```

## Frontend Implementation Status

✅ **Completed**: Full frontend implementation with Next.js 14 + TypeScript + Tailwind CSS
- Storybook-inspired design with warm color palette
- All core components implemented and functional
- Running on http://localhost:3000

## Architecture Overview

### Technology Stack (Planned)
- **Frontend**: Web application with browser/mobile audio recording
- **Backend**: REST API with serverless functions
- **Audio**: STT (Speech-to-Text) for pronunciation scoring
- **Storage**: Object storage + CDN for audio files
- **Payment**: Stripe for subscriptions (¥100/month)

### Core APIs
- `GET /api/daily` - Daily phrase with metadata
- `POST /api/score` - Audio scoring (JWT auth required)
- `POST /api/checkout` - Subscription initiation
- `POST /api/stripe/webhook` - Subscription status updates
- `POST /api/entitlement/issue` - JWT token issuance

### Scoring System
100-point scoring across 4 components:
- **Word Accuracy** (40 pts): WER-based text comparison
- **Pronunciation** (30 pts): Target phoneme analysis
- **Intonation** (20 pts): F0 pitch comparison
- **Pace** (10 pts): WPM comparison

### Data Models
- **User**: id, email, stripeCustomerId
- **Device**: id, userId, anonId
- **Subscription**: userId, status, currentPeriodEnd
- **Phrase**: id, dayIndex, text, jp, hint, audioUrl, wpmTarget, targets[], pitchSeries[]
- **Attempt**: id, userId, phraseId, scoring details

### Audio Content
- **Source**: LJ Speech dataset (US female speaker, Public Domain)
- **Format**: Opus files (`ph001.opus` to `ph030.opus`)
- **Duration**: 3-6 seconds per phrase
- **CDN Path**: `/v1/en-us/female/ph{001-030}.opus`

## Key Business Rules

### Usage Limits
- 1 attempt + 1 retry per day per user
- Maximum recording duration: 10 seconds
- Audio files deleted after 24 hours

### Authentication
- Anonymous-first approach using `anonId`
- Short-lived JWT tokens (7 days)
- Subscription required for scoring API access

## Performance Requirements

- **Scoring API**: p50 ≤2.0s, p95 ≤5.0s
- **STT Processing**: p50 ≤1.2s
- **Availability**: 99.9% monthly uptime

## Infrastructure

### Domains
- `speak60.app` - Main application
- `cdn.speak60.app` - Audio content delivery

### CORS Configuration
Allowed origins:
- Production: `speak60.app`, `cdn.speak60.app`
- Development: `localhost:*`

## Development Phases

### Phase 0 (Current)
- CDN setup and configuration
- Audio file preparation (30 LJ Speech phrases)

### Phase 1 (MVP)
- Core APIs implementation
- Scoring logic
- Stripe integration
- Basic UI with daily phrase display

### Phase 2 (Beta)
- User history and statistics
- Web Push notifications
- Email magic link authentication

### Phase 3 (Release)
- Advanced features
- UI enhancements
- Monitoring and analytics

## Implementation Checklist

When starting development:
1. Set up CDN domain with object storage
2. Process and upload 30 LJ Speech audio files
3. Create `phrases.json` with metadata
4. Select STT provider (must support word timestamps and per-second billing)
5. Implement JWT authentication
6. Set up Stripe subscription handling
7. Implement scoring algorithm
8. Create responsive web UI with audio recording

## Important Notes

- **Privacy**: Audio recordings must be deleted after 24 hours
- **Billing**: Use STT providers with per-second billing to minimize costs
- **Content**: All audio must be Public Domain or properly licensed
- **Rate Limiting**: Enforce daily attempt limits strictly