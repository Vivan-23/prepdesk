# The Path cloud setup

## 1. Database and login

Open project `jytjrkedtsfcpmcrchdm` in Supabase. Open SQL Editor, paste `setup.sql`, and Run. This adds activity history, immutable backups, and the weekly scoreboard, each with Row Level Security. Anonymous requests have no access. Signed-in users can access only their own records. The scoreboard is written by the private Sheet importer.

In Authentication → URL Configuration set Site URL to `https://vivanshah.netlify.app` and add `https://vivanshah.netlify.app/cloud.html` as a permitted Redirect URL. Enable Email in Authentication → Providers. The default Supabase mail service may only deliver to project team addresses; configure your own SMTP provider for other addresses.

Open `/cloud.html` on the site. Enter your email, follow the emailed sign-in link in the same browser, then choose **Back up browser records** and **Sync activities**. These buttons upload the records from this browser to your signed-in account. Backups include Home, Engineering, practice attempts, sessions, plans, and speaking reviews. They exclude Groq keys, chat history, Supabase sessions, and other settings. A downloaded backup is an archive; automatic replacement of another device's local chapter state is not implemented. Cloud activity history is readable on every signed-in device.

Choose **Enable automatic sync** to upload browser activity every minute while a page is open and visible. Each browser must opt in separately. The site still saves locally while offline, and retries on its next automatic cycle. Signing out stops sync. The cloud account page displays sync errors; a failed request never clears local data. Imported Sheet entries and website entries remain distinguishable; a WhatsApp claim does not fabricate an aptitude test score or exercise set. The shared history appears in Chronicle. Sheet entries do not alter locally stored quiz answers or chapter checkboxes.

## 2. Google Sheet and scheduled importer

Create a private project at https://script.google.com and paste `AccountabilitySync.gs` as its script. Run `setupPathSheet` and authorize Google Sheets access. It creates **The Path - Accountability Log**, with the five required tabs. The workbook URL is printed in the execution log. Share that workbook with the account Instincts uses; do not make it public.

In Apps Script → Project Settings → Script Properties set:

| Property | Value |
| --- | --- |
| `PATH_SHEET_ID` | Set automatically by setupPathSheet; keep it |
| `SUPABASE_URL` | `https://jytjrkedtsfcpmcrchdm.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy **service_role** JWT from Supabase API keys, stored only in private Script Properties |
| `PATH_USER_ID` | Account ID displayed after signing in to Cloud account; also visible under Supabase Authentication → Users |

Never paste the service_role key into website code, a Sheet cell, chat, or this repository. Limit editor access to this Apps Script project: script editors can read its properties. The script uses the fixed account ID from private settings; sheet rows cannot choose a different owner.

Run `syncPathLog` once and check the results. Run `installPathSync` to install a five-minute scheduled trigger (Google may request authorization). It runs under your Google account; it requires no public web app or anonymous endpoint. Running install again replaces only this script's existing sync triggers.

The importer skips unchanged successful rows, retries errors, and re-imports edited rows. Upserts use the tab and `row_id`, so retries cannot create duplicates. Duplicate IDs within the same tab are rejected. `sync_status` records success or a validation error; `synced_at` records the successful import time. Do not change a row ID after import: that represents a new record. Deleting a sheet row does not delete cloud history. Correct its status/notes instead. Execution quota limits can delay imports; existing successful rows remain intact and later runs retry unfinished rows.

## 3. Columns for Instincts

All activity tabs require `row_id`, `date`, `activity`, and `status`. Use a stable UUID for `row_id` or the original WhatsApp message ID plus an activity suffix. Two activities in one message require separate IDs. Date format: `YYYY-MM-DD` in Asia/Kolkata. Write actual activity dates, including yesterday when appropriate. Status: `pending`, `in-progress`, `completed`, `partial`, `skipped`, or `logged`. Minutes must be a number from 0 to 1440. Empty optional numeric values stay unknown in details; leave them empty rather than inventing them. `sync_status` and `synced_at` are importer-owned columns.

| Tab | Columns in order |
| --- | --- |
| Aptitude Log | row_id, date, activity, status, minutes, questions, correct, notes, sync_status, synced_at |
| Gym Log | row_id, date, activity, status, minutes, exercise, weight_kg, sets, reps, notes, sync_status, synced_at |
| Conversation Log | row_id, date, activity, status, minutes, practice_type, score, notes, sync_status, synced_at |
| Habits Log | row_id, date, activity, status, minutes, habit_id, notes, sync_status, synced_at |
| Weekly Scoreboard | row_id, week_start, module, planned, completed, notes, sync_status, synced_at |

`week_start` must be a Monday. Scoreboard modules: `aptitude`, `engineering`, `gym`, `habits`, `conversation`, `all`. Counts must be nonnegative whole numbers. These are supplied weekly summaries, not automatically calculated scores. Activity entries do not include a separate Engineering tab in this first sheet contract; Engineering progress still syncs directly from the website.

Example voice message: “Yesterday I did 30 minutes of aptitude, 15 questions, 12 correct.” → one Aptitude row with yesterday's date, activity `Aptitude practice`, status `completed`, minutes `30`, questions `15`, correct `12`. Preserve the same row ID on retries or corrections.

“I plan to go to the gym tomorrow” → tomorrow's date with `pending`; it must not be logged as completed. For “Bench press, 3 sets of 10 at 40 kg,” write exercise `Bench press`, weight_kg `40`, sets `3`, reps `10`; leave minutes empty when not given.

## Verification gates

- Signed-out Data API request must not return private rows.
- Sign in, back up, sync; verify rows belong to that user's ID.
- Use a second account to confirm it cannot read the first account's rows.
- Add one Sheet row; run sync twice: exactly one cloud record should exist.
- Correct the same row and run again: that record updates.
- Invalid date, missing row ID, and negative minutes produce a row-level error, with other valid rows continuing.
- Check automatic trigger execution history after five minutes.

The repository contains the complete integration, but database setup, Google authorization, credentials, Sheet sharing, and trigger installation must be completed in the corresponding accounts before the end-to-end connection is live.
