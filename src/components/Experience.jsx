import { OrbitControls } from "@react-three/drei";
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
		if (roomGroup.current) {
			roomGroup.current.position.y = Math.sin(t * 0.5) * 0.1;
		}
	});

	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={5}
				maxDistance={18}
				enablePan={false}
				target={[0, 0, 0]}
			/>

			<Lightings theme={theme} />

			<group
				ref={roomGroup}
				position={[0, 0, 0]}
			>
				<Room theme={theme} />
				<Keyboard />
				<BinaryEngine
					count={50}
					theme={theme}
				/>
			</group>

			<EffectComposer disableNormalPass>
				<Bloom
					luminanceThreshold={theme.bloom.luminanceThreshold}
					intensity={theme.bloom.intensity}
					mipmapBlur
					radius={0.5}
				/>
			</EffectComposer>
		</>
	);
}

export default Experience;
