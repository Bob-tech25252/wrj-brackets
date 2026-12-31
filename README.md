# World Juniors 2027 Bracket Challenge
GitHub Pages + Google Sheets + Google Apps Script. Free fan prediction contest; not affiliated with IIHF. No computer needs to stay on. This package is ready to configure, not yet connected to your Google Sheet or published.

## Setup (about 10 minutes)
1. Create a new **private** Google Sheet, e.g. "World Juniors 2027 Bracket Challenge".
2. Open **Extensions → Apps Script**. Replace the default Code.gs with `apps-script/Code.gs`. Add a new Script file named `BracketCore` and paste the contents of `apps-script/BracketCore.gs`. Save.
3. In the function dropdown choose **setup**, click Run and authorize access to your sheet. This creates four tabs. It does not erase existing tabs/entries; use a new sheet. 
4. In GitHub create a repository, upload the entire package (excluding tests if you prefer; never upload a private Sheet or invite code). Under **Settings → Pages**, choose Deploy from a branch → main → /docs → Save. Wait for the Pages link. 
5. Copy the Pages URL into WJR Settings → GITHUB_URL (B5). Only a normal HTTPS github.io URL is supported by the supplied confirmation page.
6. In Apps Script choose **Deploy → New deployment → Web app**. Execute as **Me**; access **Anyone** (if this option is unavailable, your Google account administrator may restrict anonymous access; use an eligible account or signed-in participants with the appropriate setting). Deploy and copy the /exec URL. Put it inside the quotes in `docs/config.js`, then upload the updated file to GitHub. Do not use the /dev URL. Never include account or API tokens.
7. Open the GitHub Pages site and verify the "waiting for organizer" banner, correct server status and seed list. The site starts closed intentionally.

## Before opening entries
The 8 playoff teams and their exact preliminary **group positions** were not yet final at the Dec 31 snapshot. Sample settings are provisional: USA, FIN, SWE, SVK in A; CAN, CZE, SUI, LAT in B. Verify the final rankings at the official IIHF standings page after the last preliminary game, then replace the team codes and combined ranks in **WJR Seeds**. Do not change the A1..B4 slot column or add rows. Combined ranks 1–8 are assigned by:
- Higher group place first (both 1st places ranked 1/2, both 2nd places 3/4, etc.)
- Compare the two teams at the same group place by points, goal difference, goals scored, then better tournament entry seed.
Official format: https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/tournament-format
Official standings: https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/standings
Initial entry seeds: SWE 1, CZE 2, CAN 3, FIN 4, USA 5, SUI 6, LAT 7, SVK 8, GER 9, NOR 10.
Allowed codes: CAN, USA, SWE, FIN, CZE, SVK, SUI, LAT, GER, NOR.

In **WJR Settings**, set CONFIRMED = TRUE and OPEN = TRUE. Deadline default is Jan 2 at 17:45 UTC (12:45 p.m. MBT if using fixed UTC−5; 11:45 a.m. UTC−6). The first QF is scheduled for 18:00 UTC; submissions cannot be configured later than this. Change deadline earlier using ISO UTC e.g. 2027-01-02T17:30:00Z; use the exact time zone appropriate to you. Frontend shows device local time. Server enforces deadline and OPEN, cannot accept when any results exist. Optional ENTRY_CODE is entered by users at submission (only store it in your private sheet); use it if sharing with friends.

**Do a test before sharing**: To test live submission mechanics, use a separate throwaway copy of the Sheet and deployment, enter valid example seeds, set CONFIRMED and OPEN, submit a complete bracket, verify the entry row and the confirmation receipt, try a duplicate and wrong code, close OPEN, verify it rejects new entries, enter sample results and check leaderboard. Never mix test entries into your real contest. Reset test by starting a new test sheet, not deleting live records. Do not change seeds after live entries arrive: entries are bound to their exact revision; changing seeds excludes the old entries from that revision's leaderboard. Entries are immutable unless the organizer makes a deliberate private-sheet correction.

## During the tournament
After official results, in WJR Results fill in winner codes:
- B2–B5: A1/B4, A2/B3, B1/A4, B2/A3. These are matchup IDs, NOT chronological face-off game numbers.
- B6–B7: using the actual four QF winners sorted by preliminary combined rank, highest vs lowest and second vs third. Enter official winners into those rows regardless of order played.
- B8: gold; B9: bronze.
The site refreshes every minute. Do not enter speculative winners. Inconsistent results fail closed; correct the private sheet, then refresh.
Scoring: two points per correct quarterfinal winner, four per correct finalist (regardless of predicted semifinal slot), eight gold, four bronze; max 28. Ties share rank. Server computes points from saved picks and actual results, never trusts a browser score.

## Privacy and limits
Keep the Sheets file private; don't publish the raw entries sheet. The public leaderboard shows nickname and points only after entries close, not individual selections, Google identities, emails, or invite codes. The optional code restricts casual outsiders, not strong identity verification. This is a friendly, honor-based contest with one nickname per entry, not a paid or betting system. Anonymous users can choose another nickname, so invite code and organizer review are useful. Maximum 500 entries; Apps Script quota/account limits apply. Don't collect real names, phone numbers or emails. When the contest ends, close OPEN, remove the deployment when no longer needed and archive the Sheet privately.
  
## Package
- docs/index.html, style.css, app.js, bracket.js, config.js: GitHub Pages
- apps-script/Code.gs, BracketCore.gs: private sheet backend
- tests/test.js: standalone Node test (no network)
- README.md: setup guide
Local preview: open docs/index.html. Demo mode cannot submit. Tests: `node tests/test.js`.
