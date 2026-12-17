PROJECT PACK — ANDROID OFFLINE WEB APP (PWA)

This is a first offline-capable PWA prototype for Android tablets.
It must be hosted once over HTTPS to install as an app and enable camera access/service worker.
After first load and service worker caching, the interface works offline.

INSTALL ON ULEFONE:
1. Publish the contents of this folder to an HTTPS static host (for example GitHub Pages or another static web host).
2. Open the HTTPS address in Chrome on the tablet.
3. Choose Chrome menu > Install app (or Add to Home screen).
4. Open Project PACK from the home screen.
5. Create a test job and test the camera. Android camera selection is requested with capture=environment; some devices may still show a camera chooser.

DATA:
Records and image blobs are stored in IndexedDB in the tablet browser/app origin.
Use Backup regularly. Clearing site data or uninstalling may erase records. Backups are JSON and include image data.

IMPORTANT PROTOTYPE LIMITATIONS:
- This is not yet a signed native APK. It is an installable PWA.
- It is an initial offline prototype, not a fully validated production replacement for the Flask app.
- The current prototype implements jobs, tracked items, crates, snags, photos and JSON backup/restore.
- Units/chambers, advanced permissions, audit/approval workflow, barcode scanning and full job ZIP export still need to be added and tested before production use.
- HTTPS hosting is required for installation and camera access; the app itself stores data locally and does not require an internet connection after installation/cache.
