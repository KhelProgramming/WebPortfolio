export const themeConfig = {
    day: {
        id: 'day',
        lighting: {
            sunIntensity: 2.5,
            sunColor: '#ffffff',
            ambientIntensity: 1.5,
            envMapIntensity: 1.0,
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
        },
        colors: {
            neonGlow: '#441100',
            neonIntensity: 3
        }
    }
}
