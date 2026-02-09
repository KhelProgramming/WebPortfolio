export const themeConfig = {
    day: {
        id: 'day',
        lighting: {
            sunIntensity: 1.0,
            sunColor: '#ffffff',
            ambientIntensity: 0.4,
            envMapIntensity: 1.0,
            stripLightColor: '#2F2215'
        },
        colors: {
            neonGlow: '#F5F5DC',
            neonIntensity: 0
        }
    },
    night: {
        id: 'night',
        lighting: {
            sunIntensity: 0,
            sunColor: '#88ccff',
            ambientIntensity: 0.2,
            envMapIntensity: 0.2,
            stripLightColor: '#00A3FF'
        },
        colors: {
            neonGlow: '#ff4400',
            neonIntensity: 4.5
        }
    }
}
