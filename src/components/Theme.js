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
            neonGlow: '#000000',
            neonIntensity: 0
        }
    },
    night: {
        id: 'night',
        lighting: {
            sunIntensity: 0.5,
            sunColor: '#88ccff',
            ambientIntensity: 0.2,
            envMapIntensity: 0.5,
        },
        colors: {
            neonGlow: '#ff1100',
            neonIntensity: 3
        }
    }
}
