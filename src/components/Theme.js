export const themeConfig = {
	day: {
		id: "day",
		lighting: {
			sunPosition: [-7, 4.8, 7],
			sunIntensity: 4.8,
			sunColor: "#ffd3a1",
			ambientIntensity: 0.66,
			envMapIntensity: 0.52,
			deskLightIntensity: 1.25,
			stripLightColor: "#b1815d",
			stripLightIntensity: 0.28,
			skyColor: "#8f9fb6",
		},
		colors: {
			neonGlow: "#ceb08d",
			neonIntensity: 0,
		},
		atmosphere: {
			horizonColor: "#eab995",
			fogColor: "#b6a9ad",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#d7c8c4",
			cloudOpacity: 0.34,
		},
		bloom: {
			intensity: 0.38,
			luminanceThreshold: 0.9,
		},
	},
	night: {
		id: "night",
		lighting: {
			sunPosition: [-5, 9, 6],
			sunIntensity: 0.58,
			sunColor: "#a9baff",
			ambientIntensity: 0.26,
			envMapIntensity: 0.23,
			deskLightIntensity: 2.7,
			stripLightColor: "#ffb96f",
			stripLightIntensity: 1.24,
			skyColor: "#10182a",
		},
		colors: {
			neonGlow: "#f3c28d",
			neonIntensity: 0.23,
		},
		atmosphere: {
			fogColor: "#141d31",
			fogNear: 20,
			fogFar: 150,
			cloudColor: "#19233a",
			cloudOpacity: 0.75,
		},
		bloom: {
			intensity: 0.6,
			luminanceThreshold: 0.66,
		},
	},
};
