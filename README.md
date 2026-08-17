# PhotoWeddApp — Wedding Photo Scavenger Hunt

A tiny, no-build web app for a wedding photo scavenger hunt.

Each guest gets a QR code taped to their chair. Scanning it opens a page that
greets them by name and walks them through 30 fun photo prompts ("a selfie
with the bride", "someone dancing badly"), one at a time. Every photo is
compressed in the browser and uploaded straight to the cloud as it's taken,
so nothing depends on a guest remembering to send anything later. The next
day, the couple logs into a private gallery, browses every guest's album,
and downloads everything.

Plain HTML/JS, no build step, no npm install. Firebase Hosting serves the
static files; Firestore stores guest records and photo metadata; Firebase
Storage stores the actual images. The Firebase SDK is loaded straight from
the `gstatic.com` CDN as ES modules.

## How it works

- **`index.html`** — the guest page. Reads `?g=<guestId>` from the URL, looks
  up the guest's name and progress in Firestore, shows the current prompt,
  and lets the guest snap a photo with their phone camera. Photos are
  resized/compressed on-device (canvas, max 1600px, JPEG ~0.8 quality) before
  upload, to stay fast on venue WiFi. After 30 photos, guests can keep taking
  bonus shots.
- **`admin.html`** — a setup tool for the couple. Paste in guest names, paste
  in the deployed site URL, and it creates a Firestore doc per guest plus a
  printable page of QR code cards (one per guest) ready to tape to chairs.
- **`gallery.html`** — a passcode-protected page for the couple to browse and
  download every guest's photos the day after the wedding, including
  "download this guest's zip" and "download everything as one zip" (folders
  named per guest).
- **`firebase-config.js`** — Firebase app initialization and shared SDK
  exports used by the other pages.
- **`prompts.js`** — the 30 photo prompts shown to guests.
- **`firestore.rules`** / **`storage.rules`** — security rules (see the
  security notes below).

## Data model

- `guests/{guestId}` — `{ name, photoCount, createdAt }`
- `guests/{guestId}/photos/{photoId}` — `{ url, storagePath, timestamp }`
- `config/settings` — `{ passcode }` (used by `gallery.html`)
- Storage: `photos/{guestId}/{timestamp}.jpg`

## Firebase project setup

1. **Create a Firebase project.**
   Go to the [Firebase console](https://console.firebase.google.com/), click
   "Add project", and follow the prompts (you can leave Google Analytics
   off, it isn't needed here).

2. **Enable Firestore.**
   In the console sidebar, go to **Build → Firestore Database → Create
   database**. Choose a region close to your wedding venue and start in
   production mode (the rules in this repo lock it down appropriately).

3. **Enable Storage.**
   Go to **Build → Storage → Get started**. Use the same/nearby region and
   accept the default bucket.

4. **Register a web app.**
   In **Project settings → General → Your apps**, click the web icon
   (`</>`) to register a new web app (no Firebase Hosting setup needed at
   this step, you can skip it). Copy the `firebaseConfig` object it shows
   you.

5. **Paste your config into `firebase-config.js`.**
   Open `firebase-config.js` and replace the placeholder values
   (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with the real values from step 4.

6. **Set the gallery passcode.**
   In the Firestore console, create a collection called `config`, add a
   document with the ID `settings`, and give it a string field `passcode`
   with whatever code you want the couple to use to unlock `gallery.html`
   (e.g. `passcode: "ourwedding2026"`). This has to be done manually — there's
   no admin UI for it, since the security rules don't allow writing it from
   the client.

## Deploying with the Firebase CLI

Install the CLI if you don't have it, then from the project root:

```bash
npm install -g firebase-tools
firebase login
firebase use --add        # pick your Firebase project, give it an alias (e.g. "default")
firebase deploy            # deploys hosting + firestore.rules + storage.rules
```

`firebase.json` in this repo already points Hosting at the current
directory, so you don't need to run `firebase init hosting` (doing so may
prompt to overwrite `firebase.json` — say no, or just skip it and use
`firebase use --add` instead as shown above).

To deploy just the rules after editing them:

```bash
firebase deploy --only firestore:rules,storage:rules
```

To deploy just the site after editing HTML/JS:

```bash
firebase deploy --only hosting
```

Your site will be live at `https://<your-project-id>.web.app` (and
`https://<your-project-id>.firebaseapp.com`).

## Using `admin.html` (before the wedding)

1. Deploy the site first (see above) so you have a real URL.
2. Visit `https://<your-project-id>.web.app/admin.html`.
3. Enter the deployed site URL (e.g. `https://<your-project-id>.web.app`).
4. Paste your guest list, one name per line.
5. Click **Generate QR cards**. This creates one Firestore doc per guest
   (with a unique slug ID) and renders a grid of printable cards, each with
   a QR code linking to `index.html?g=<guestId>` and the guest's name.
6. Click **Print this page**, cut out the cards, and tape one to each
   guest's chair (or hand them out at check-in).

`admin.html` has no login of its own — anyone with the URL and your
Firestore rules in place could technically load it and read guest names.
Since it can also *create* guest docs, don't publicize the link; treat it
like a private setup tool you use once before the wedding, not something
you link to from anywhere public.

## Using `gallery.html` (the day after)

1. Visit `https://<your-project-id>.web.app/gallery.html`.
2. Enter the passcode you set in step 6 of the project setup above.
3. Browse every guest's name, photo count, and thumbnail grid. Click any
   thumbnail to view it full-size.
4. Use **Download .zip** under a guest's name to download just their
   photos, or **Download everything** at the top to download a single zip
   with one folder per guest.

## Firebase free tier

The free "Spark" plan easily covers a single wedding: generous Firestore
read/write quotas, 5GB of Storage, and 10GB/month of Hosting bandwidth are
far more than a few hundred guest photos will use. You shouldn't need to
upgrade to the paid "Blaze" plan for this project.

## Security notes (no-auth tradeoff)

There's no guest login — a guest is identified purely by the unguessable
slug in their QR code link (e.g. `?g=jane-smith-x7k2q`). This keeps the
guest experience frictionless (scan and go, no accounts, no passwords) and
is a reasonable tradeoff for a private, one-day, low-stakes event. It does
mean:

- Anyone who obtains a guest's link can view that guest's profile and
  upload photos as them. Links are only shared via physical QR codes taped
  to chairs, which keeps exposure low.
- `firestore.rules` restricts writes tightly even without auth: a guest doc
  can only ever be created once (by `admin.html`) and can only ever be
  updated to bump `photoCount` by exactly 1; a guest's `photos` subcollection
  only accepts well-formed create writes scoped to that guest's own storage
  path. Nothing can be edited or deleted after the fact from the client.
- `storage.rules` allows public read (so photo URLs work in the gallery and
  in downloads) and restricts uploads to `photos/{guestId}/` paths, image
  content types only, and a 15MB size cap per file.
- The gallery passcode check happens client-side against a Firestore
  document that (like everything else here) has no auth gate on reads. This
  is fine for keeping casual guests out the day after the wedding; it is
  not meant to withstand a determined attacker. Don't reuse a sensitive
  passcode here.

If you want stronger guarantees later, the natural upgrade path is adding
Firebase Authentication (e.g. anonymous auth per guest, or real accounts
for the couple on `gallery.html`) and tightening the rules accordingly.
