import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Room from "./Room";
import Lightings from "./Lightings";
import IntroCinematics from "./IntroCinematics";
import BinaryEngine from "./BinaryEngine";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

function Experience({ isDarkMode }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	const RoomGroup = useRef();

	useFrame((state) => {
		const t = state.clock.getElapsedTime();
		if (RoomGroup.current) {
			RoomGroup.current.position.y = Math.sin(t) * 0.1;
		}
	});

	return (
		<>
			<Lightings theme={theme} />
			<IntroCinematics />

			<group
				ref={RoomGroup}
				position={[0, 0, 0]}
			>
				<Room theme={theme} />
				<BinaryEngine theme={theme} />
				<Keyboard theme={theme} />
			</group>

			<EffectComposer>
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
