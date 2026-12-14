# Family Expense Tracker

A web app for tracking a family's spending against a monthly budget.

## Features

- Family account with login
- Family members, each expense tagged with who spent it
- Expense entry by form or by voice ("Speak expense")
- Payment mode, date and monthly budget

## Two versions

| Path | Storage |
|---|---|
| `expense-tracker.html` | Single file, data stays in the browser |
| `expense-tracker-app/` | Installable web app (PWA) with Firebase login and Firestore |

## Run the single file

Open `expense-tracker.html` in a browser.

## Set up the Firebase version

`firebase-config.js` holds placeholders; the app is not connected to a Firebase project yet.

1. Create a project in the Firebase console, then enable Email/Password sign-in and Firestore.
2. Copy the web app settings into `expense-tracker-app/public/firebase-config.js`.
3. Deploy:

```bash
cd expense-tracker-app
npx firebase-tools deploy --project <your-project-id>
```

`firestore.rules` limits each family's data to that family's signed-in account.
