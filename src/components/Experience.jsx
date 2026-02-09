import { OrbitControls, Center } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Room from "./Room";
import Lightings from "./Lightings";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";
import BinaryEngine from "./BinaryEngine";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

function Experience({ isDarkMode }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	const roomGroup = useRef();

	useFrame((state) => {
		const t = state.clock.getElapsedTime();
		// Slow, steady breathing motion
		roomGroup.current.position.y = Math.sin(t * 0.5) * 0.1;
	});
	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={1}
				maxDistance={20}
				enablePan={true}
				target={[0, -1, 0]}
			/>
			<Lightings theme={theme} />
			<Center>
				<group ref={roomGroup}>
					<Room theme={theme} />
					<Keyboard />
					<BinaryEngine
						count={50}
						theme={theme}
					/>
				</group>
			</Center>

			<EffectComposer disableNormalPass>
				<Bloom
					luminanceThreshold={0.1} // "Only glow if brightness is > 1.0"
					mipmapBlur // Makes the glow soft and expensive-looking
					intensity={1.5} // How strong the radiation is
					radius={0.5} // How far the glow spreads
				/>
			</EffectComposer>
		</>
	);
}

export default Experience;
