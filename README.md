# Gym Log 💪

A mobile-first workout tracker built to visualize progress and maintain consistency. Designed with a focus on quick data entry and automated statistical analysis.

## 🚀 Live Demo

[Gym Log](https://gym-log-wheat.vercel.app)

## 📱 Features

- **Mobile-First Design:** Optimized for usage on the go while at the gym.
- **Smart Logging:** Tracks muscle groups, cardio sessions (time/distance) and dates, with form validation.
- **Worksheets (fichas):** Create workout worksheets with exercises, sets, reps and weight. Worksheets can be edited, archived/unarchived and deleted.
- **Visual Analytics:**
  - Active days and number of activities in a custom period.
  - Muscle group breakdown (e.g., "Legs: 4 sessions").
  - Cardio totals (total km, total minutes) and pace in min:sec per km.
- **User Authentication:** Secure login via Google OAuth (Supabase Auth).
- **Full CRUD:** Create, read, update and delete workout logs.
- **Row Level Security (RLS):** Database policies ensure users can only access their own data.
- **Feedback:** Toast notifications and confirmation dialogs instead of browser alerts.

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Styling:** Tailwind CSS
- **Backend / Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth
- **Deployment:** Vercel

## ⚙️ Local Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/guilhermegpessoa/gym-log.git
   cd gym-log
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Create a Supabase project** and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor to create the tables and RLS policies (new projects only).

4. **Enable Google login** in Supabase (*Authentication > Providers > Google*) and add your URLs in *Authentication > URL Configuration*:
   - Site URL: your production URL
   - Redirect URLs: `http://localhost:5173` and your production URL

5. **Environment variables.** Create a `.env` file in the project root (it is git-ignored):

   ```
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_KEY=your_anon_key
   ```

   Use the `anon` / publishable key, never the `service_role` key. On Vercel, add the same two variables in the project settings.

6. **Run the app**

   ```bash
   npm run dev
   ```

   Restart the dev server whenever you change `.env`.

## 🧪 Scripts

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Starts the Vite dev server           |
| `npm run build`   | Type-checks and builds for production |
| `npm run lint`    | Runs ESLint                          |
| `npm test`        | Runs unit tests (Vitest)             |

## 🗄️ Database Schema

The app uses two tables, both with RLS enabled:

- `activities`: one row per workout (date, muscle groups, optional cardio time/distance). It also has an `exercises` JSON column reserved for a future feature; the app does not use it yet.
- `routines`: the worksheets, with their exercises stored as JSON (`exercises`) and soft-delete via `is_archived` / `archived_at`.

The full SQL, including the RLS policies, lives in [`supabase/schema.sql`](supabase/schema.sql). It is meant for setting up a new project, so don't run it on a database that already has these tables.

## 🩺 Troubleshooting

- **Blank screen and `supabaseUrl is required` in the console:** the `.env` file is missing or the variables are misnamed. See *Environment variables* above and restart the dev server.
- **Google login redirects to the wrong place or fails locally:** make sure `http://localhost:5173` is listed in the Supabase Redirect URLs.
