# Requests in a Google Sheet

Each homeowner request is saved in the site's database and added as a row to a Google Sheet. The sheet is a copy: editing it changes nothing on the site.

## Set it up

1. Open the sheet that should get the requests, then **Extensions > Apps Script**.
2. Replace the sample code with all of [`docs/google/leads-sheet.gs`](../google/leads-sheet.gs) and save.
3. Pick `setup` in the menu beside **Run**, press **Run**, and allow access. A "Leads" tab appears in the sheet.
4. Choose **Deploy > New deployment**, type **Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**, then press **Deploy**.
5. Copy the web app address, which ends in `/exec`, and set it as `LEADS_SHEET_URL`: in `.dev.vars` locally, or in production with
   ```bash
   bunx wrangler secret put LEADS_SHEET_URL --name island-cesspools
   ```

"Anyone" lets the site add rows without a Google sign-in. It doesn't let anyone read the sheet. Whoever has the address can add rows, so keep it out of the repository and out of chat. If it leaks, archive the deployment and make a new one.

## How it behaves

- The columns must match `sheetRow` in `src/core/leads/model.ts`. Change both together, then use **Deploy > Manage deployments > Edit > New version**.
- If Google is down, the request is still in the database and the log says which one was missed.
- Deleting someone's request means deleting it in the database and in the sheet.
