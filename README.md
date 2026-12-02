# Synomity

Anonymous support for students of the Department of Electrical & Electronics Engineering, UNILAG.
Students write anonymously and follow each conversation with a **Tracking ID + PIN**. The 3 finalist excos (Welfare Team) read every message first and forward cases to G&C counsellors when needed.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind · Firebase Auth, Firestore and Cloud Messaging · hosted on Vercel.

---

## 1. How the data is laid out

| Collection | Who can read it | What's in it |
|---|---|---|
| `classList/{matric}` | server only | Every EEE matric number allowed to sign up (`set`, `entry`) |
| `students/{matric}` | server only | Which login belongs to which matric number (one account per matric). **No link to any message.** |
| `conversations/{trackingId}` | excos; the counsellor it's forwarded to | Category, status, urgent flag, who claimed it, who it's forwarded to, a short preview |
| `conversations/{id}/messages/{n}` | excos (until forwarded); the assigned counsellor | The messages. Times are rounded to the hour. |
| `conversations/{id}/notes/{auto}` | excos | Private exco notes |
| `conversationSecrets/{trackingId}` | server only | Hashed PIN, the student's notification tokens, wrong-PIN counter |
| `staff/{uid}` | staff | Name, role (`exco` / `counsellor`), notification tokens |
| `dailyCounts/{hash}` | server only | The 5-a-day limit. The key is a one-way hash of the student account + date, deleted after 2 days |

All writes go through the API routes in `src/app/api`, which use the Firebase Admin SDK. The browser can never write to the database directly (see `firestore.rules`).

---

## 2. Set up Firebase (about 20 minutes)

1. **Create the project.** Go to <https://console.firebase.google.com> › *Add project* › name it `synomity`. Google Analytics isn't needed.
2. **Add a web app.** Project settings (gear icon) › *General* › *Your apps* › Web (`</>`). Copy the config values into `.env.local` (step 3).
3. **Firestore.** *Build › Firestore Database › Create database* › **Production mode** › location `europe-west` (the nearest to Nigeria).
4. **Authentication.** *Build › Authentication › Get started*, then on *Sign-in method*:
   - Enable **Email/Password**. Staff and matric-number sign-ups use it.
   - Enable **Microsoft** (for "Continue with student email"):
     1. In the Azure portal (<https://portal.azure.com>) › *App registrations* › *New registration*.
     2. Supported account types: **Accounts in any organizational directory**.
     3. Redirect URI (Web): the one Firebase shows you, `https://<project>.firebaseapp.com/__/auth/handler`.
     4. Copy the **Application (client) ID** into Firebase, and create a **client secret** under *Certificates & secrets*.
     5. ⚠️ UNILAG's Microsoft setup may require an IT admin to approve the app. If students get a "Need admin approval" screen, they can still use matric-number sign-up.
   - On *Settings › Authorized domains*, add your Vercel domain (e.g. `synomity.vercel.app`).
5. **Cloud Messaging (push notifications).** Project settings › *Cloud Messaging* › *Web Push certificates* › *Generate key pair*. Copy the key into `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
6. **Service account (server key).** Project settings › *Service accounts* › *Generate new private key*. From the JSON file, copy `project_id`, `client_email` and `private_key` into `.env.local`. **Never commit this file or share it.**
7. **Rules and indexes.** Install the Firebase CLI and deploy them:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add            # pick your project
   firebase deploy --only firestore
   ```
   This also turns on automatic deletion (TTL) of the daily counters. If the TTL part fails, open *Firestore › TTL* in the console and add a policy for collection group `dailyCounts`, field `expireAt`.

---

## 3. Run it locally

```bash
npm install
cp .env.example .env.local     # then fill in every value
npm run dev                    # http://localhost:3000
```

For `RATE_LIMIT_SECRET` and `CRON_SECRET`, use long random strings, e.g. `openssl rand -hex 32`.

---

## 4. Add excos and counsellors (developer only)

You (the developer) create every staff account from your computer. The Firebase console can't set roles, so use the script:

```bash
# The 3 finalist excos
npm run staff -- add --email exco1@gmail.com --name "Exco 1" --role exco
npm run staff -- add --email exco2@gmail.com --name "Exco 2" --role exco
npm run staff -- add --email exco3@gmail.com --name "Exco 3" --role exco

# G&C counsellors
npm run staff -- add --email counsellor@unilag.edu.ng --name "Dr. A. Bello" --role counsellor

npm run staff -- list
npm run staff -- remove --email exco1@gmail.com    # e.g. when excos hand over
```

The script prints a temporary password for each new account. Send it privately. Staff sign in at **`/staff/login`**.

The `--name` is what other staff see: excos see "Claimed by Exco 2", and excos see counsellor names when forwarding. **Students never see any staff name.** They only see "Welfare Team" or "G&C Counsellor".

---

## 5. Load the class lists

1. Sign in as an exco › **Class lists** › upload a `.csv` (in Excel: *File › Save As › CSV*).
2. Any 9-digit number in the file is read, whatever the columns are. Non-EEE numbers are skipped and listed.
3. The set is worked out automatically: `250403015` is the 2025 set (UTME), and `260403504` is a DE student in the 2025 set.

`sample-class-list.csv` shows the format.

A student whose number isn't on the list can't sign up. A student who forgot their password (matric-number accounts only) can be reset by the developer:
```bash
npm run reset-student -- --matric 250403015
```

---

## 6. Deploy to Vercel

1. Push the code to GitHub (`.env.local` is already git-ignored).
2. On <https://vercel.com> › *Add New Project* › import the repo.
3. Add every variable from `.env.local` under *Settings › Environment Variables*. For `FIREBASE_PRIVATE_KEY`, paste the whole key, including the `\n` characters. Set `APP_URL` to your real address, e.g. `https://synomity.vercel.app`.
4. Deploy.

### Urgent-message alarm (every 5 minutes)

The free Vercel plan only runs scheduled jobs once a day, so use **cron-job.org** (free):
- URL: `https://YOUR-SITE/api/cron/escalate?key=YOUR_CRON_SECRET`
- Schedule: every 5 minutes

Any urgent message still unclaimed after 20 minutes then:
- turns on the alarm (a repeating beep on any open exco dashboard), and
- sends a push notification to every exco every 5 minutes until someone claims it.

Each exco must open the dashboard once and tap **Turn on alerts**, which allows notifications and sound on that device. On iPhone, they first add the site to the Home Screen (Share › *Add to Home Screen*), because iOS only allows web push for installed apps.

---

## 7. How anonymity is protected

- Messages are saved **without** the sender's account ID. Only the Tracking ID + PIN (PIN stored hashed) opens a conversation.
- Times shown to staff are rounded to the hour, so they can't be matched to sign-in times.
- The daily limit uses a one-way hash that can't be traced to a student, and it's deleted after 2 days.
- Student notification tokens are stored on the conversation, never on the account.
- API routes never log who made a request.
- 10 wrong PINs lock a conversation for 1 hour.

**Remaining limits to be honest about:**
- Firebase Auth itself records each account's last sign-in time. Only people with Firebase console access can see this, so keep console access to the developer and one staff adviser.
- Students can still reveal themselves through what they write. The compose screen warns them about this.

---

## 8. Before launch checklist

- [ ] Replace `public/logo.png` with the department logo (square PNG).
- [ ] Fill in the real emergency numbers in `src/config.ts` (`EMERGENCY_CONTACTS`).
- [ ] Review the urgent keyword list in `src/lib/urgency.ts`.
- [ ] Upload all class lists.
- [ ] Create the 3 exco and the counsellor accounts.
- [ ] Set up the cron-job.org alarm and test it with a test urgent message.
- [ ] Each exco taps "Turn on alerts" on their phone.
- [ ] Add a staff adviser as a co-owner of the Firebase project.

## Project map

```
src/
  config.ts                     department name, categories, limits, emergency contacts
  lib/                          matric rules, Firebase setup, PIN hashing, push, urgency words
  components/                   shared UI (headers, staff sidebar, thread)
  app/                          student pages: / login register new saved track c/[id] help
  app/staff/                    staff pages: login, inbox, c/[id], class-lists, cases
  app/api/                      all server logic
  app/firebase-messaging-sw.js  push-notification service worker
scripts/                        manage-staff, reset-student-password
firestore.rules                 database security
firestore.indexes.json          database indexes + TTL
```
