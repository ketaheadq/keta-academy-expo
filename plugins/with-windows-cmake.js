// On Windows, points the Android native build at the newest CMake installed in the SDK.
//
// react-native-gesture-handler 3 generates C++ object files whose path is over 260 characters.
// The CMake the Android Gradle plugin picks by default (3.22.1) ships ninja 1.10, which fails on
// such paths ("Filename longer than 260 characters"); ninja 1.12 (CMake 3.31) handles them when
// Windows long paths are enabled. `expo prebuild` regenerates android/, so the setting is written
// to android/local.properties on every prebuild. Other platforms (and EAS) are left alone.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const MIN_CMAKE = [3, 24];

function sdkDir() {
	const fromEnv = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
	if (fromEnv) return fromEnv;
	return process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : null;
}

function newestCmake(sdk) {
	const root = path.join(sdk, 'cmake');
	if (!fs.existsSync(root)) return null;
	const versions = fs
		.readdirSync(root)
		.map((name) => ({ name, parts: name.split('.').map(Number) }))
		.filter(({ parts }) => parts.length >= 2 && parts.every(Number.isFinite))
		.sort(
			(a, b) =>
				b.parts[0] - a.parts[0] || b.parts[1] - a.parts[1] || (b.parts[2] ?? 0) - (a.parts[2] ?? 0),
		);
	return versions[0] ?? null;
}

/** Sets `key=value` in a .properties file's text, replacing an existing line for the key. */
function setProperty(text, key, value) {
	const line = `${key}=${value.replaceAll(path.sep, '/')}`;
	const pattern = new RegExp(`^${key.replaceAll('.', '[.]')}=.*$`, 'm');
	if (pattern.test(text)) return text.replace(pattern, line);
	return `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
}

module.exports = function withWindowsCmake(config) {
	if (process.platform !== 'win32') return config;
	return withDangerousMod(config, [
		'android',
		(modConfig) => {
			const sdk = sdkDir();
			const cmake = sdk && newestCmake(sdk);
			const [major, minor] = cmake?.parts ?? [0, 0];
			if (!cmake || major < MIN_CMAKE[0] || (major === MIN_CMAKE[0] && minor < MIN_CMAKE[1])) {
				console.warn(
					'[with-windows-cmake] No CMake 3.24+ in the Android SDK; native builds may fail on long ' +
						'paths. Install one with: sdkmanager "cmake;3.31.6"',
				);
				return modConfig;
			}
			const file = path.join(modConfig.modRequest.platformProjectRoot, 'local.properties');
			let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
			text = setProperty(text, 'sdk.dir', sdk);
			text = setProperty(text, 'cmake.dir', path.join(sdk, 'cmake', cmake.name));
			fs.writeFileSync(file, text);
			return modConfig;
		},
	]);
};
