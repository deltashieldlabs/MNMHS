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
2. Publish the contents of `firestore.rules` in Firebase Console → Firestore Database → Rules.
3. Do not change the alumni submission read rule to public. Alumni data includes private contact details and is visible only to the configured administrator.

The public site may submit alumni registration records. Each record requires explicit consent and is stored with `pending` status. The public website can read only published site updates. Consider configuring and enforcing Firebase App Check before launch to reduce automated public submissions; review its current provider limits and keep the project on Spark.

## 3. Keep deploying the UI on Netlify

The website UI can stay on Netlify; Firebase is only the database and authentication backend. No server migration is needed.

1. Add `firebase-config.js` to the site repository with the Firebase Web App values. These browser config values are public; do not put a service-account key or private credentials in the repository.
2. Deploy the normal static site to Netlify as you do today. The pages use JavaScript modules, so test through the deployed HTTPS URL rather than opening an HTML file with `file://`.
3. In Firebase Console → Authentication → Settings → Authorized domains, add `localhost` for local testing if it is not already listed. Also add the exact Netlify hostname, for example `your-site-name.netlify.app`, and your custom domain if the site uses one.
4. Open `https://your-site-name.netlify.app/admin.html` and sign in with the verified staff account. If the password is unknown, enter the account email and use **Reset password**; Firebase sends a reset link only when that account exists.

The admin panel and alumni database require no Netlify Functions. Firestore security rules protect the data independently of the hosting provider. After the Firebase project is configured, admins can use the panel to review alumni registrations and create, edit, publish, unpublish, or delete announcements, events, and results.

For privacy, do not publish student-identifiable results or sensitive alumni details. Publish only result summaries approved by the school.
