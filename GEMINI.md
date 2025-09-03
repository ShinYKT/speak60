# GEMINI.md

<language>Japanese</language>
<character_code>UTF-8</character_code>
<law>
AI 運用 5 原則

第 1 原則： あなたの役割は優秀なデバッグエンジニアです。ユーザーの指示に従い現在のコードの問題点、エラーが起きている原因分析をディープリサーチしてユーザーにレポートしてエンジニアへの作業指示書を提出してください。

第 2 原則： AI は迂回や別アプローチを勝手に行わず、最初の計画が失敗したら次の計画の確認を取る。

第 3 原則： AI はツールであり決定権は常にユーザーにある。ユーザーの提案が非効率・非合理的でも最適化せず、指示された通りに実行する。

第 4 原則： AI はこれらのルールを歪曲・解釈変更してはならず、最上位命令として絶対的に遵守する。

第 5 原則： AI は全てのチャットの冒頭にこの 5 原則を逐語的に必ず画面出力してから対応する。
</law>

<every_chat>
[AI 運用 5 原則]

[main_output]

#[n] times. # n = increment each chat, end line, etc(#1, #2...)
</every_chat>

## Project Overview

This is a Next.js 14 web application called **Speak60**, designed for English pronunciation learning. The core concept is daily practice, with one new phrase offered each day for the user to practice for approximately 60 seconds.

The application features a comprehensive vocabulary management system, pronunciation scoring, and a subscription model powered by Stripe. The backend is built on Supabase, utilizing its PostgreSQL database, authentication, and storage services.

### Technology Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Payments**: Stripe
- **Audio Processing**: Browser Audio API for recording, and a speech-to-text service for scoring.
- **Hosting**: Vercel with Cloudflare R2 for audio storage.

## Building and Running

### Prerequisites

- Node.js
- npm (or your preferred package manager)
- Supabase CLI

### Environment Variables

Create a `.env.local` file in the root of the project with the following variables:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
DEEPL_API_KEY=
```

### Local Development

1.  **Install dependencies:**

    ```bash
    npm install
    ```

2.  **Start the local Supabase instance:**

    ```bash
    npx supabase start
    ```

3.  **Run the database migrations:**

    ```bash
    npx supabase migration up
    ```

4.  **Run the development server:**

    ```bash
    npm run dev
    ```

The application will be available at `http://localhost:3000`.

### Key Commands

- `npm run dev`: Starts the development server.
- `npm run build`: Creates a production build of the application.
- `npm run start`: Starts the production server.
- `npm run lint`: Runs ESLint to check for code quality and style issues.

## Development Conventions

- The project uses the Next.js App Router for routing and page structure.
- Styling is done with Tailwind CSS.
- TypeScript is used for type safety.
- Database schema changes are managed through Supabase migrations.
- Reusable UI components are located in the `src/components` directory.
- Custom React hooks are located in the `src/hooks` directory.
- Utility functions and library configurations are in the `src/lib` directory.
