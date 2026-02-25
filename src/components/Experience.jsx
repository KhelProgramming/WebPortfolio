import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Room from "./Room";
import Lightings from "./Lightings";
import BinaryEngine from "./BinaryEngine";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";
import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MasterCameraSystem } from "./CameraSystems";

function Experience({ isDarkMode }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	const RoomGroup = useRef();

	const [isIntroFinished, setIsIntroFinished] = useState(false);
	const [isZoomed, setIsZoomed] = useState(false);

	useFrame((state) => {
		if (RoomGroup.current) {
			const t = state.clock.getElapsedTime();
			const targetY = isZoomed ? 0 : Math.sin(t) * 0.2;
			RoomGroup.current.position.y = THREE.MathUtils.lerp(
				RoomGroup.current.position.y,
				targetY,
				0.05,
			);
		}
	});

	return (
		<>
			<Lightings theme={theme} />

			{/* ✅ ONE camera component doing all the heavy lifting, no unmounting! */}
			<MasterCameraSystem
				isZoomed={isZoomed}
				onIntroFinish={() => setIsIntroFinished(true)}
			/>

			<group
				ref={RoomGroup}
				position={[0, 0, 0]}
				onClick={(e) => {
					if (isIntroFinished) {
						e.stopPropagation();
						setIsZoomed(true);
					}
				}}
				onPointerMissed={() => {
					if (isIntroFinished) setIsZoomed(false);
				}}
				onPointerOver={() => (document.body.style.cursor = "pointer")}
				onPointerOut={() => (document.body.style.cursor = "auto")}
			>
				<Room theme={theme} />
				<BinaryEngine theme={theme} />
				<Keyboard theme={theme} />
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
