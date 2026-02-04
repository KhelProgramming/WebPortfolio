import { OrbitControls, Center } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Room from "./Room";
import Lightings from "./Lightings";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";

function Experience({ isDarkMode }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={1}
				maxDistance={12}
				enablePan={true}
				target={[0, -1, 0]}
			/>
			<Lightings theme={theme} />
			<Center>
				<Room theme={theme} />
				<Keyboard />
			</Center>

			<EffectComposer disableNormalPass>
				<Bloom
					luminanceThreshold={1} // "Only glow if brightness is > 1.0"
					mipmapBlur // Makes the glow soft and expensive-looking
					intensity={1.5} // How strong the radiation is
				/>
			</EffectComposer>
		</>
	);
}

export default Experience;
