export const themeConfig = {
	day: {
		id: "day",
		lighting: {
			sunIntensity: 1.65,
			sunColor: "#fff0db",
			ambientIntensity: 0.52,
			envMapIntensity: 0.65,
			deskLightIntensity: 4,
			stripLightColor: "#6f4a31",
			skyColor: "#789bb8",
		},
		colors: {
			neonGlow: "#F5F5DC",
			neonIntensity: 0,
		},
		atmosphere: {
			fogColor: "#9db6c8",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#f2f6ff",
			cloudOpacity: 0.55,
			cloudSegment: 12,
			preset: "park",
		},
		bloom: {
			intensity: 0.38,
			luminanceThreshold: 0.9,
		},
	},
	night: {
		id: "night",
		lighting: {
			sunIntensity: 0.46,
			sunColor: "#b0c3ff",
			ambientIntensity: 0.23,
			envMapIntensity: 0.3,
			deskLightIntensity: 12,
			stripLightColor: "#00A3FF",
			skyColor: "#10182a",
		},
		colors: {
			neonGlow: "#ff4400",
			neonIntensity: 4.5,
		},
		atmosphere: {
			fogColor: "#141d31",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#19233a",
			cloudOpacity: 0.75,
			cloudSegment: 8,
			preset: "night",
		},
		bloom: {
			intensity: 0.85,
			luminanceThreshold: 0.62,
		},
	},
};
