import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export const MONITOR_WIDTH_FRACTION = 0.87;
export const MONITOR_HEIGHT_FRACTION = 0.86;

const INTRO_END = 0.5;
const INTRO_SPEED = 0.15;
const PATH_SAMPLES = 512;
const MONITOR_ENTER_SECONDS = 1.65;
const MONITOR_EXIT_SECONDS = 1.25;
const ROOM_FOCUS = new THREE.Vector3(0, 3, 0);
const WIDE_POSITION = new THREE.Vector3(-19, 7, 15);

// Use the same combined path and normalized offsets as the original camera.
const path = new THREE.CurvePath();
path.add(new THREE.CubicBezierCurve3(
	new THREE.Vector3(10, 15, 10),
	new THREE.Vector3(5, 10, 15),
	new THREE.Vector3(0, 5, 15),
	WIDE_POSITION,
));
path.add(new THREE.CubicBezierCurve3(
	WIDE_POSITION,
	new THREE.Vector3(-10, 8, 10),
	new THREE.Vector3(-5, 4, 5),
	new THREE.Vector3(0.05, 4.95, 2.62),
));
const cameraPoints = Array.from({ length: PATH_SAMPLES + 1 }, (_, index) => path.getPointAt(index / PATH_SAMPLES));

function easeTo(value, target, speed, delta) {
	const next = THREE.MathUtils.damp(value, target, speed, delta);
	return Math.abs(next - target) < 0.0001 ? target : next;
}

function advanceMonitor(transition, target, animate, delta) {
	if (!animate) {
		transition.from = target;
		transition.target = target;
		transition.value = target;
		return target;
	}

	if (target !== transition.target) {
		transition.from = transition.value;
		transition.target = target;
		transition.elapsed = 0;
		return transition.value;
	}

	const duration = target ? MONITOR_ENTER_SECONDS : MONITOR_EXIT_SECONDS;
	transition.elapsed = Math.min(transition.elapsed + delta, duration);
	const progress = THREE.MathUtils.smootherstep(transition.elapsed, 0, duration);
	transition.value = THREE.MathUtils.lerp(transition.from, target, progress);
	return transition.value;
}

export function MasterCameraSystem({ view, screen, deskReadyRef, onIntroFinish }) {
	const surface = useThree((state) => state.events.connected ?? state.gl.domElement.parentElement);
	const getState = useThree((state) => state.get);
	const invalidate = useThree((state) => state.invalidate);
	const introOffset = useRef(null);
	const deskProgress = useRef(0);
	const monitorTransition = useRef({ from: 0, target: 0, value: 0, elapsed: 0 });
	const pointer = useRef(new THREE.Vector2());
	const pan = useRef(new THREE.Vector2());
	const position = useRef(new THREE.Vector3());
	const focus = useRef(new THREE.Vector3());
	const deskFocus = useRef(new THREE.Vector3());
	const monitorPosition = useRef(new THREE.Vector3());
	const reducedMotion = useRef(false);

	useEffect(() => {
		// Changing view can leave all Three.js objects unchanged while the render loop is idle.
		invalidate();
	}, [view, invalidate]);

	useEffect(() => {
		const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
		const update = () => {
			reducedMotion.current = preference.matches;
			invalidate();
		};

		update();
		preference.addEventListener("change", update);
		return () => preference.removeEventListener("change", update);
	}, [invalidate]);

	useEffect(() => {
		if (view !== "desk") {
			pointer.current.set(0, 0);
			return;
		}

		const onMove = ({ pointerType, clientX, clientY }) => {
			if (pointerType !== "mouse" || reducedMotion.current) return;
			const bounds = getState().size;
			if (!bounds.width || !bounds.height) return;

			pointer.current.set(
				THREE.MathUtils.clamp((clientX - bounds.left) / bounds.width * 2 - 1, -1, 1),
				THREE.MathUtils.clamp((clientY - bounds.top) / bounds.height * 2 - 1, -1, 1),
			);
			invalidate();
		};
		const onLeave = () => {
			pointer.current.set(0, 0);
			invalidate();
		};

		surface.addEventListener("pointermove", onMove, { passive: true });
		surface.addEventListener("pointerleave", onLeave, { passive: true });
		return () => {
			surface.removeEventListener("pointermove", onMove);
			surface.removeEventListener("pointerleave", onLeave);
		};
	}, [view, surface, getState, invalidate]);

	useFrame(({ camera }, delta) => {
		// The first frame after loading or idling can have a large delta.
		const step = Math.min(delta, 0.25);
		const isIntro = view === "intro";
		const isLoading = view === "loading";
		const animate = !reducedMotion.current;
		let offset;
		let monitor = 0;

		if (isLoading) {
			offset = animate ? 0 : INTRO_END;
		} else if (isIntro) {
			introOffset.current = animate
				? Math.min(INTRO_END, introOffset.current === null ? 0 : introOffset.current + Math.min(step, 0.1) * INTRO_SPEED)
				: INTRO_END;
			offset = introOffset.current;
		} else {
			const deskTarget = view === "room" ? 0 : 1;
			const monitorTarget = view === "monitor" ? 1 : 0;
			deskProgress.current = animate
				? easeTo(deskProgress.current, deskTarget, deskTarget ? 4 : 1, step)
				: deskTarget;
			monitor = advanceMonitor(monitorTransition.current, monitorTarget, animate, step);

			pan.current.set(
				easeTo(pan.current.x, animate ? pointer.current.x : 0, 5, step),
				easeTo(pan.current.y, animate ? pointer.current.y : 0, 5, step),
			);
			offset = INTRO_END + deskProgress.current * (1 - INTRO_END);
		}

		const sample = offset * PATH_SAMPLES;
		const start = Math.floor(sample);
		const end = Math.min(start + 1, PATH_SAMPLES);
		position.current.lerpVectors(cameraPoints[start], cameraPoints[end], sample - start);

		const desk = deskProgress.current;
		const panWeight = THREE.MathUtils.smoothstep(desk, 0.65, 1);
		position.current.x += pan.current.x * 0.16 * panWeight;
		deskFocus.current.set(0.05 + pan.current.x * 0.21, 3.96 - pan.current.y * 0.065, -0.5);
		focus.current.lerpVectors(ROOM_FOCUS, deskFocus.current, desk);

		if (monitor > 0) {
			const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom;
			const distance = Math.max(
				screen.width / (visibleHeight * camera.aspect * MONITOR_WIDTH_FRACTION),
				screen.height / (visibleHeight * MONITOR_HEIGHT_FRACTION),
			);

			monitorPosition.current.copy(screen.center).addScaledVector(screen.normal, distance);
			position.current.lerp(monitorPosition.current, monitor);
			focus.current.lerp(screen.center, monitor);
		}

		camera.position.copy(position.current);
		camera.lookAt(focus.current);

		deskReadyRef.current = view === "desk" && desk > 0.99 && monitor < 0.01;
		if (isIntro && offset === INTRO_END) onIntroFinish();

		const moving = desk !== (view === "room" ? 0 : 1)
			|| monitor !== (view === "monitor" ? 1 : 0)
			|| (animate && !pan.current.equals(pointer.current));
		const monitorSettled = view === "monitor" && monitor === 1;
		if (!isLoading && (isIntro || (view === "room" && animate) || (moving && !monitorSettled))) invalidate();
	});

	return null;
}
