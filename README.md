# The Path

The Path is a browser-local personal hub. Its Home screen links to separate Aptitude, Engineer OS, Gym, Habits, and Conversation pages. **Start My Day** combines their scheduled work, and **The Chronicle** reads records from the separate modules in one view.

Aptitude keeps its question and session history in IndexedDB. Engineer OS keeps its own records in localStorage. Home, Gym, Habits, and Conversation use a separate localStorage store. The optional Groq coach is called directly from the browser when you request it.

## Run locally

Run `.\serve.ps1` in PowerShell, then open [http://localhost:8765](http://localhost:8765). The script uses Python 3 if it is installed and falls back to Node.js otherwise.

## Deploy with Netlify

The repository includes `netlify.toml` with the project root as the publish directory. Connect the repository in Netlify; no build command or server-side database is required. Each browser has its own study history and Groq key.

The deployed site is a public static website unless access controls are configured separately. The question bank and its image assets are included in the site. Keep this repository private for personal use, and do not commit API keys or private backups.

## Reading recall

**Interview practice** and **Read & recall** now open from the Conversation chapter. Their earlier reviews remain in the same browser store. Read & recall links to the Aevy curated reading board; The Path stores the title, optional link, spoken recall and review, without copying the article.

See [HOW_TO_USE.md](HOW_TO_USE.md) for the full practice and backup workflow.

## Engineer OS

Open `engineer.html` from Home to use the 180-day engineering challenge. Its start date defaults to December 3, 2026 and can be changed in Engineer OS Settings. Weekly activity targets can be adjusted there; Saturday and Sunday count equally toward the schedule. Engineer OS uses its own versioned browser-local store (`engineer-os-v1`). The Chronicle reads this history alongside the other modules; no account or cloud sync is provided. Download its JSON backup from Engineer OS Settings and keep it outside this browser.

## Training Grounds

The gym dashboard starts with a typical equipment preset: dumbbells, bench, cable machine, Smith machine, lat pulldown and other common machines. Open **Equipment & machines** to remove anything your gym lacks or add custom movements. Workout plans use only selected equipment, list sets, reps, rest and last logged load, and identify muscle parts the setup cannot cover. Log sessions and bodyweight to track progression. **Review with Groq coach** is optional and uses the key saved in Aptitude Settings; the request includes the selected plan and relevant local training logs only when clicked.
