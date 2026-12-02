# Instincts gym history on the website

Training Grounds reads `path_activities` on page load for the signed-in account. Signing in via the email link loads the same records; account changes/sign-out in another tab refresh or clear them. The Cloud account's Sync activities action also refreshes imports. No service-role key is used in the browser. The existing authenticated-user RLS policy still applies, with an additional explicit `user_id` filter in the read request.

Only rows with `source = 'instincts'` and `module = 'gym'` are imported. All pages of results are fetched. Supported fields:

| Field | Display/use |
| --- | --- |
| `external_id` | Stable import identity; repeated reads replace rather than append records |
| `date` | Session date, without timezone conversion |
| `status` | Only `completed` completes the gym daily task |
| `details.exercise` | Exercise name; exercise-only rows can fall back to `title` |
| `details.weight_kg` | Weight, including zero for an unloaded exercise |
| `details.sets`, `details.reps` | Sets × reps |
| `details.session_name` | Session heading, including rows with no exercise |
| `details.duration_minutes` | Session duration; positive top-level `minutes` is a fallback |

Rows are grouped into one session per date in Recent progress and This week. The largest reported duration for that date is used, so repeating the duration on each exercise does not multiply training time. Multiple distinct session names are displayed together. Missing weight, duration, and exercise details are left blank.

Website logs and imports retain separate source labels. Matching exercise, weight, and sets/reps reported by both channels display once with both labels. Different loads or rep schemes remain visible inside the same dated session. Local website logs remain editable and unchanged.

Imported records stay in account-scoped memory and are read again on another device. They are never copied into browser gym logs/checks, backups, or the website upload queue. Daily task completion derives from the current imported rows, so changing/deleting a cloud row and refreshing removes its derived completion without deleting a website-entered completion. If a refresh fails, already loaded records for that account stay visible with a message; a new account never inherits those cached rows.

Run `node --test tests/*.test.cjs` to check grouping, rendering, deduplication, completion, pagination, sign-in, account switching, stale requests, and error handling with simulated Supabase responses.
