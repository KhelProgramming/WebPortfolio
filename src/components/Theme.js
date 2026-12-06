export const themeConfig = {
	day: {
		id: "day",
		lighting: {
			sunIntensity: 1.65,
			sunColor: "#fff9f1",
			ambientIntensity: 0.62,
			envMapIntensity: 0.56,
			deskLightIntensity: 1.25,
			stripLightColor: "#b1815d",
			stripLightIntensity: 0.28,
			skyColor: "#789bb8",
		},
		colors: {
			neonGlow: "#ceb08d",
			neonIntensity: 0,
		},
		atmosphere: {
			fogColor: "#9db6c8",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#f2f6ff",
			cloudOpacity: 0.55,
		},
		bloom: {
			intensity: 0.38,
			luminanceThreshold: 0.9,
		},
	},
	night: {
		id: "night",
		lighting: {
			sunIntensity: 0.58,
			sunColor: "#a9baff",
			ambientIntensity: 0.26,
			envMapIntensity: 0.23,
			deskLightIntensity: 2.7,
			stripLightColor: "#ffb96f",
			stripLightIntensity: 2.1,
			skyColor: "#10182a",
		},
		colors: {
			neonGlow: "#f3c28d",
			neonIntensity: 0.48,
		},
		atmosphere: {
			fogColor: "#141d31",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#19233a",
			cloudOpacity: 0.75,
		},
		bloom: {
			intensity: 0.85,
			luminanceThreshold: 0.62,
		},
	},
};
