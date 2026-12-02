// Where the Firebase config files are, and whether Firebase is set up at all.
// Shared by app.config.ts (config plugins) and react-native.config.js (native autolinking).
//
// The files come from the Firebase console (project linked to the site's GA4 property).
// Locally: put them in this folder. On EAS: upload them as "file" environment variables named
// GOOGLE_SERVICES_JSON and GOOGLE_SERVICE_INFO_PLIST; EAS exposes each as a path.
// Until both exist, Firebase is left out of the native build and analytics is a no-op.
/* global __dirname */
const { existsSync } = require('node:fs');
const path = require('node:path');

const androidFile = process.env.GOOGLE_SERVICES_JSON || './google-services.json';
const iosFile = process.env.GOOGLE_SERVICE_INFO_PLIST || './GoogleService-Info.plist';

const exists = (file) => existsSync(path.resolve(__dirname, file));

module.exports = {
	androidFile,
	iosFile,
	firebaseEnabled: exists(androidFile) && exists(iosFile),
};
