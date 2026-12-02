// Keeps React Native Firebase out of the native build until it is set up (firebase.config.js):
// without its config files the Firebase plugins can't run, and unconfigured Firebase pods would
// still need static frameworks on iOS.
const { firebaseEnabled } = require('./firebase.config');

const off = { platforms: { android: null, ios: null } };

module.exports = firebaseEnabled
	? {}
	: {
			dependencies: {
				'@react-native-firebase/app': off,
				'@react-native-firebase/analytics': off,
			},
		};
