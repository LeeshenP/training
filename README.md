# Training tracker
## Install on iPhone (once)
1. Host this folder on any HTTPS static host, e.g. GitHub Pages (upload the files, then Settings > Pages) . Only the code is online; your records never leave the phone.
2. Open the address in Safari, tap Share > Add to Home Screen.
3. Open it from the icon while online once. Log only in the Home Screen app: Safari keeps separate storage.

## Check before trusting it
Log a test session, close the app, restart the phone, and reopen in Airplane Mode. Then back up, delete the test session, and restore it.

## Backups
Data tab > Back up (JSON) > Save to Files (iCloud Drive). Do it weekly. Deleting the app or clearing website data can erase records.
Shortcuts: create a weekly Time of Day automation with "Show Notification: back up training". Shortcuts cannot read the app's database, so the backup tap stays manual.

## Changing code
Edit, bump VERSION in sw.js, upload, then open the app twice (fully close in between).
