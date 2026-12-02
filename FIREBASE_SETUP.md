# Firebase Spark setup

This site uses Firebase Authentication and Cloud Firestore on the no-cost Spark plan. Do not enable billing for this project. Firebase web configuration is public client configuration; never put service-account keys or other private credentials in this website.

## 1. Create a Firebase project

1. Create a project at [Firebase Console](https://console.firebase.google.com/) and stay on the Spark plan.
2. Register a Web app in Project settings.
3. Copy its `apiKey`, `authDomain`, `projectId`, and `appId` into `firebase-config.js`.
4. In Authentication, enable Email/Password sign-in and create the staff account. Firebase Console does not provide a way to mark a manually created user's email as verified. Open `/admin.html`, sign in with that account, select **Send verification email**, then open the link sent to its inbox. Return to the admin page and select **I have verified my email**. The panel refreshes the account and continues only when Firebase reports `emailVerified` as `true`. If the link expires or does not arrive, use **Send verification email** again.
5. Create the default Cloud Firestore database.
6. Add the deployed HTTPS website hostname under Authentication → Settings → Authorized domains.

If a Firebase quota is reached on Spark, requests can stop until quota resets. The free project may also be paused after a week without activity. Review the current [Firebase pricing](https://firebase.google.com/pricing) before launch.

## 2. Configure access rules and staff email

1. The admin email allowlist in `firestore.rules` is set to `deltashieldlabs@gmail.com`. Create the Firebase Authentication staff account with this exact email address and verify it using the link sent to its inbox through `/admin.html`.
2. Publish the contents of `firestore.rules` in Firebase Console → Firestore Database → Rules. Republish these rules after deploying code changes that update the stored fields.
3. Do not change the alumni submission read rule to public. Alumni data includes private contact details and is visible only to the configured administrator.

The public site may submit alumni registration records. Each record requires explicit consent and is stored with `pending` status. The public website can read only published site updates. Consider configuring and enforcing Firebase App Check before launch to reduce automated public submissions; review its current provider limits and keep the project on Spark.

Admins can publish announcements, events and result summaries from `/admin.html`; these are showcased on `/updates.html`, with the latest three also previewed on the homepage. Result summaries accept up to 10 PDF, XLS, or XLSX files, with a 5 MB maximum per file. These are application-level limits for each result, not a statement of Netlify's account-wide storage or bandwidth quota. Files are stored in Netlify Blobs, not Firebase Storage, so Firebase can remain on Spark. Review [Netlify pricing and usage limits](https://www.netlify.com/pricing/) before publishing files; storage and downloads consume Netlify plan resources. Public result files are available to anyone who can access the published result. Keep student-identifying or otherwise private information out of them.

## 3. Configure Netlify Functions and Blobs

The site remains static, with Netlify Functions handling protected uploads/deletes and public file delivery. Netlify Blobs stores result attachments and gallery images; no service-account key or Firebase Storage is needed.

1. Keep `netlify.toml` and `package.json` in the site repository. Netlify uses them to deploy the static pages and package the function.
2. In Netlify site settings, add these environment variables for Functions, then redeploy:
   - `FIREBASE_WEB_API_KEY`: the Firebase Web app `apiKey` already used in `firebase-config.js`.
   - `FIREBASE_PROJECT_ID`: the Firebase Web app `projectId`.
   These identify the Firebase project and let the function verify Firebase ID tokens. Do not configure a service-account credential.
3. Keep the Firebase project on Spark. Add the deployed HTTPS website hostname under Firebase Console → Authentication → Settings → Authorized domains. Add `localhost` there only if testing the browser locally.
4. Deploy the site to Netlify and open `/admin.html` on the deployed HTTPS site. Sign in with the verified staff account; result-file and gallery-image uploads need the Netlify Functions and will not work through a basic static-file server.
5. To test locally with Netlify CLI, install the project dependencies with `npm install`, set the two variables in an untracked local `.env` file, then run `npx netlify dev`. Never commit `.env`.

## 4. Publish Firestore rules and use the admin panel

Publish the updated `firestore.rules` in Firebase Console → Firestore Database → Rules. The rules now require bounded attachment metadata for result records; old result links can be replaced by editing the record and uploading files. Firestore security rules protect the data independently of the hosting provider.

Admins can review alumni registrations and create, edit, publish, unpublish, or delete announcements, events, and results. The result-files function only serves a file when its result record is currently published and lists that file. The Gallery Images tab accepts JPEG, PNG, and WebP files up to 5 MB with a required accessible description; uploads appear on the gallery and homepage, and authorized admins can remove them. Gallery images are public, while upload and delete requests require the verified admin account.

For privacy, do not publish student-identifiable results or sensitive alumni details. Publish only result summaries approved by the school.
