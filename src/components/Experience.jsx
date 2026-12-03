import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { Html, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { MasterCameraSystem, MONITOR_WIDTH_FRACTION, MONITOR_HEIGHT_FRACTION } from "./CameraSystems";
import Room from "./Room";
import Lightings from "./Lightings";
import BinaryEngine from "./BinaryEngine";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";

const MODEL_URL = `${import.meta.env.BASE_URL}models/Portfolio15.glb`;
const MINIOS_URL = import.meta.env.VITE_MINIOS_URL || (
	import.meta.env.DEV ? "http://localhost:5173/" : `${import.meta.env.BASE_URL}desktop/`
);
const MIN_DESKTOP_WIDTH = 900;
const MAX_DESKTOP_WIDTH = 2048;

function getScreenDimensions(room, mesh) {
	mesh.geometry.computeBoundingBox();
	mesh.updateWorldMatrix(true, false);

	const transform = mesh.matrixWorld.clone();
	if (room.parent) transform.premultiply(room.parent.matrixWorld.clone().invert());

	const bounds = mesh.geometry.boundingBox;
	const size = bounds.getSize(new THREE.Vector3());
	const center = bounds.getCenter(new THREE.Vector3()).applyMatrix4(transform);
	const orientation = new THREE.Quaternion();
	const scale = new THREE.Vector3();
	transform.decompose(new THREE.Vector3(), orientation, scale);

	return {
		center,
		orientation,
		normal: new THREE.Vector3(0, 0, 1).applyQuaternion(orientation),
		width: size.x * scale.x,
		height: size.y * scale.y,
	};
}

export default function Experience({ isDarkMode, view, onIntroFinish, onViewChange }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	const roomGroup = useRef(null);
	const deskReadyRef = useRef(false);
	const openedByHover = useRef(false);
	const lastHoverPoint = useRef(null);
	const { width: canvasWidth, height: canvasHeight } = useThree((state) => state.size);
	const { nodes } = useGLTF(MODEL_URL);
	const screen = useMemo(() => getScreenDimensions(nodes.Scene, nodes.Monitor_Screen), [nodes]);
	const screenPosition = useMemo(() => screen.center.clone().addScaledVector(screen.normal, 0.001), [screen]);
	const aspect = screen.width / screen.height;
	// Size the iframe for the close-up and reuse that layout throughout the camera movement.
	const projectedWidth = Math.min(
		canvasWidth * MONITOR_WIDTH_FRACTION,
		canvasHeight * MONITOR_HEIGHT_FRACTION * aspect,
	);
	const desktopWidth = THREE.MathUtils.clamp(Math.round(projectedWidth), MIN_DESKTOP_WIDTH, MAX_DESKTOP_WIDTH);
	const desktopHeight = desktopWidth / aspect;

	const isRoom = view === "room";
	const isDesk = view === "desk";
	const isMonitor = view === "monitor";

	useFrame(({ clock, invalidate }, delta) => {
		const group = roomGroup.current;
		if (!group) return;
		if (isRoom || view === "intro") {
			group.position.y = THREE.MathUtils.lerp(group.position.y, Math.sin(clock.elapsedTime) * 0.2, 0.05);
		} else if (group.position.y !== 0) {
			const y = THREE.MathUtils.damp(group.position.y, 0, 5, Math.min(delta, 0.25));
			group.position.y = Math.abs(y) < 0.0001 ? 0 : y;
			if (group.position.y !== 0) invalidate();
		}
	}, -1);

	function enterDesk() {
		deskReadyRef.current = false;
		lastHoverPoint.current = null;
		onViewChange("desk");
	}

	function enterMonitor(isHover) {
		openedByHover.current = isHover;
		deskReadyRef.current = false;
		onViewChange("monitor");
	}

	function handleScreenClick(event) {
		if (isRoom) {
			enterDesk();
		} else if (event.nativeEvent.pointerType === "mouse" && event.detail > 0) {
			onViewChange("room");
		} else {
			enterMonitor(false);
		}
	}

	function handleScreenMove(event) {
		if (event.pointerType !== "mouse") return;

		const previous = lastHoverPoint.current;
		lastHoverPoint.current = { x: event.clientX, y: event.clientY };
		if (!deskReadyRef.current || (previous?.x === event.clientX && previous?.y === event.clientY)) return;
		enterMonitor(true);
	}

	function handleScreenLeave(event) {
		if (!isMonitor || !openedByHover.current || event.pointerType !== "mouse") return;

		openedByHover.current = false;
		lastHoverPoint.current = { x: event.clientX, y: event.clientY };
		onViewChange("desk");
	}

	return (
		<>
			<Lightings theme={theme} />
			<MasterCameraSystem view={view} screen={screen} deskReadyRef={deskReadyRef} onIntroFinish={onIntroFinish} />

			<group ref={roomGroup}>
				<Room theme={theme} nodes={nodes} />
				{/* Transformed Html uses distanceFactor / 400 world units per CSS pixel. */}
				<Html
					transform
					position={screenPosition}
					quaternion={screen.orientation}
					distanceFactor={400 * screen.width / desktopWidth}
					pointerEvents={isRoom || isDesk || isMonitor ? "auto" : "none"}
				>
					<div
						style={{ position: "relative", width: desktopWidth, height: desktopHeight, background: "#171511" }}
						onPointerLeave={handleScreenLeave}
					>
						<iframe
							src={MINIOS_URL}
							title="MiniOs desktop"
							tabIndex={isMonitor ? 0 : -1}
							inert={!isMonitor}
							style={{ display: "block", width: "100%", height: "100%", border: 0, pointerEvents: isMonitor ? "auto" : "none" }}
						/>
						{(isRoom || isDesk) && (
							<button
								type="button"
								className="monitor-hit-area"
								aria-label={isRoom ? "Zoom to desk" : "Focus monitor"}
								onPointerMove={isDesk ? handleScreenMove : undefined}
								onClick={handleScreenClick}
							/>
						)}
					</div>
				</Html>
				<BinaryEngine theme={theme} active={isRoom || view === "intro"} />
				<Keyboard theme={theme} />
			</group>

			<EffectComposer disableNormalPass multisampling={2}>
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
