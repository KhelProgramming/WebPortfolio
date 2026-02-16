// Theme.js
export const themeConfig = {
    day: {
        id: 'day',
        lighting: {
            sunIntensity: 0.4,
            sunColor: '#ffffff',
            ambientIntensity: 0.4,
            envMapIntensity: 1.0,
            stripLightColor: '#2F2215',
            skyColor: '#1a81f7',
        },
        colors: {
            neonGlow: '#F5F5DC',
            neonIntensity: 0
        },
        atmosphere: {
            fogColor: '#a5d8ff',
            fogNear: 20, 
            fogFar: 150, 
            cloudColor: '#f2f6ff',
            cloudOpacity: 0.55, 
            cloudSegment: 12,
            preset: 'park'
        },
        bloom: {
            intensity: 0.5, 
            luminanceThreshold: 0.9 
        }
    },
    night: {
        id: 'night',
        lighting: {
            sunIntensity: 0,
            sunColor: '#88ccff',
            ambientIntensity: 0.2,
            envMapIntensity: 0.2,
            stripLightColor: '#00A3FF',
            skyColor: '#020205'
        },
        colors: {
            neonGlow: '#ff4400',
            neonIntensity: 4.5
        },
        atmosphere: {
            fogColor: '#020205',
            fogNear: 20,
            fogFar: 150,
            cloudColor: '#08080a', 
            cloudOpacity: 0.95, 
            cloudSegment: 8, 
            preset: 'night'
        },
        bloom: {
            intensity: 1.5, 
            luminanceThreshold: 0.2 
        }
    }
}
