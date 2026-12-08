import { useCallback, useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ROOM_CAMERA_POSITION, ROOM_CAMERA_TARGET } from "./CameraSystems";
import { DAYLIGHT_SKY_GLSL } from "./Lightings";
import { themeConfig } from "./Theme";

export const CLOUD_FLIGHT_SECONDS = 4.8;
export const CLOUD_DAWN_START = 0.85;
export const CLOUD_DAWN_END = 4.1;

const TEXT_REVEAL_LEAD_SECONDS = 1;
const CLOUD_URL = "https://rawcdn.githack.com/pmndrs/drei-assets/9225a9f1fbd449d9411125c2f419b843d0308c9f/cloud.png";
const { smoothstep, smootherstep } = THREE.MathUtils;
const FORWARD = new THREE.Vector3(-0.77, 0, 0.638).normalize();
const ACROSS = new THREE.Vector3(FORWARD.z, 0, -FORWARD.x);
const START = FORWARD.clone().multiplyScalar(77).addScaledVector(ACROSS, -3.15);
START.y = 7.7;
const TWILIGHT_COLORS = ["#7f8eae", "#a89bb2", "#c3a6a5", "#626e93"].map((color) => new THREE.Color(color));
const DAWN_COLORS = ["#cabbbc", "#e3c4b8", "#f8dfcb", "#afabb9"].map((color) => new THREE.Color(color));

function makeRandom(seed) {
	return () => {
		seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
}

function makeClouds() {
	const random = makeRandom(77892);
	const clouds = [];

	function addCloud(depth, across, height, size, opacity, palette, wind, nearRoom = false) {
		const position = FORWARD.clone().multiplyScalar(depth).addScaledVector(ACROSS, across);
		position.y = height;
		clouds.push({
			position,
			color: TWILIGHT_COLORS[palette],
			dawnColor: DAWN_COLORS[palette],
			opacity,
			wind,
			nearRoom,
			rotation: (random() - 0.5) * 1.8,
			scale: [size * (1.12 + random() * 0.45), size * (0.61 + random() * 0.32), 1],
			phase: random() * Math.PI * 2,
		});
	}

	for (const [depth, spread] of [[72, 5], [65, 10], [56, 12], [47, 11], [39, 14], [30, 16]]) {
		for (const side of [-1, 1]) {
			for (let index = 0; index < 5; index++) {
				const size = 8 + random() * 10;
				addCloud(
					depth + (random() - 0.5) * 8,
					side * (spread + index * 2.85 + random() * 5),
					4 + (random() - 0.5) * 13,
					size, 0.54 + random() * 0.25, index % 4, 0.35 + random() * 0.4,
				);
			}
		}
	}
	for (let index = 0; index < 28; index++) {
		const depth = -28 + random() * 44;
		const across = (random() - 0.5) * 111;
		addCloud(depth, across, -4.8 + random() * 4.5, 9 + random() * 16,
			0.28 + random() * 0.2, index % 4, 0.22, depth > 1 && Math.abs(across) < 18);
	}

	// Low clouds cover the base until the camera reaches the clearing.
	for (let index = 0; index < 6; index++) {
		addCloud(53 + index * 1.75, (random() - 0.5) * 15, 1.85 + random() * 2.2,
			9 + random() * 3.6, 0.54, index % 4, 0.75 + random() * 0.7);
	}
	addCloud(64.5, -2.8, 6.25, 16, 0.83, 3, 0.6);
	addCloud(62.8, -3.8, 5.6, 14, 0.76, 0, 0.67);
	addCloud(55, 0.35, 4.65, 10.8, 0.73, 1, 0.86);

	return clouds;
}

const CLOUDS = makeClouds();

function makeCloudStamp() {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 192;
	const context = canvas.getContext("2d");
	const random = makeRandom(45);

	for (let index = 0; index < 44; index++) {
		const angle = random() * 2 * Math.PI;
		const offset = Math.sqrt(random());
		const x = 96 + Math.cos(angle) * offset * 55;
		const y = 99 + Math.sin(angle) * offset * 41;
		const radius = 11 + random() * 29;
		const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
		gradient.addColorStop(0, "rgba(255, 255, 255, 0.58)");
		gradient.addColorStop(0.42, "rgba(255, 255, 255, 0.35)");
		gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
		context.fillStyle = gradient;
		context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
	}

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

const SKY_VERTEX = `
	varying vec3 skyWorld;
	void main() {
		vec4 world = modelMatrix * vec4(position, 1.0);
		skyWorld = world.xyz;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`;

const SKY_FRAGMENT = `
	varying vec3 skyWorld;
	uniform vec3 zenith;
	uniform vec3 horizon;
	uniform vec3 warmth;
	uniform vec3 glowDirection;
	uniform vec3 dayZenith;
	uniform vec3 dayHorizon;
	uniform vec3 sunDirection;
	uniform float dawn;
	uniform float opacity;
	${DAYLIGHT_SKY_GLSL}
	void main() {
		vec3 ray = normalize(skyWorld - cameraPosition);
		float dusk = exp(-3.9 * abs(ray.y + 0.025));
		float light = pow(max(0.0, dot(ray, glowDirection)), 4.0) * dusk;
		vec3 twilight = mix(zenith, horizon, dusk * 0.74) + 0.22 * warmth * light;
		vec3 daylight = daylightSky(ray, dayZenith, dayHorizon, sunDirection);
		gl_FragColor = vec4(mix(twilight, daylight, dawn), opacity);
		#include <colorspace_fragment>
	}
`;

export default function CloudIntro({ flying, elapsedRef, onReveal, onFinish }) {
	const clouds = useRef(null);
	const sky = useRef(null);
	const motion = useRef(false);
	const startedAt = useRef(null);
	const isFinished = useRef(false);
	const hasRevealed = useRef(false);
	const drift = useRef(0);
	const invalidate = useThree((state) => state.invalidate);
	const vectors = useRef({
		forward: new THREE.Vector3(),
		focus: new THREE.Vector3(),
		toCloud: new THREE.Vector3(),
	});

	useLayoutEffect(() => {
		const sprites = clouds.current.children;
		const fallback = makeCloudStamp();
		for (const sprite of sprites) {
			sprite.material.map = fallback;
			sprite.material.needsUpdate = true;
		}
		let mounted = true;
		const detail = new THREE.TextureLoader().load(CLOUD_URL, (texture) => {
			if (!mounted || startedAt.current !== null) return;
			texture.colorSpace = THREE.SRGBColorSpace;
			for (const sprite of sprites) sprite.material.map = texture;
			invalidate();
		});

		const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
		const updateMotion = () => {
			motion.current = preference.matches;
			invalidate();
		};
		updateMotion();
		preference.addEventListener("change", updateMotion);

		return () => {
			mounted = false;
			preference.removeEventListener("change", updateMotion);
			fallback.dispose();
			detail.dispose();
		};
	}, [invalidate]);

	const finish = useCallback(() => {
		if (isFinished.current) return;
		isFinished.current = true;
		onFinish();
	}, [onFinish]);

	useLayoutEffect(() => {
		if (!flying) return;
		const now = performance.now();
		if (startedAt.current === null) startedAt.current = now;
		const remaining = CLOUD_FLIGHT_SECONDS * 1000 - (now - startedAt.current);
		const timeout = window.setTimeout(finish, Math.max(0, remaining));
		invalidate();
		return () => window.clearTimeout(timeout);
	}, [finish, flying, invalidate]);

	useFrame(({ camera }, delta) => {
		const reduced = motion.current;
		let time = 0;
		if (flying) {
			time = reduced
				? CLOUD_FLIGHT_SECONDS
				: Math.min((performance.now() - startedAt.current) / 1000, CLOUD_FLIGHT_SECONDS);
		}
		elapsedRef.current = time;

		const travel = smootherstep(time, 0.42, 4.63);
		const approach = smoothstep(time, 2.82, 4.5);
		const dawn = smootherstep(time, CLOUD_DAWN_START, CLOUD_DAWN_END);
		const dissolve = smoothstep(time, 3.25, 4.65);
		const arc = Math.sin(Math.PI * travel);
		const { forward, focus, toCloud } = vectors.current;
		camera.position.lerpVectors(START, ROOM_CAMERA_POSITION, travel).addScaledVector(ACROSS, -1.75 * arc);
		focus.copy(ROOM_CAMERA_TARGET).addScaledVector(ACROSS, -1.1 * arc);
		camera.lookAt(focus);
		camera.getWorldDirection(forward);
		sky.current.uniforms.dawn.value = dawn;
		sky.current.uniforms.opacity.value = 1 - smoothstep(time, CLOUD_DAWN_END, 4.68);

		if (!reduced) drift.current += Math.min(delta, 0.1);
		const windTime = Math.sin(drift.current * 0.16) * 6.25;
		clouds.current.children.forEach((sprite, index) => {
			const cloud = CLOUDS[index];
			sprite.position.copy(cloud.position).addScaledVector(ACROSS, cloud.wind * windTime);
			sprite.position.y += Math.sin(cloud.phase + drift.current * 0.43) * 0.55;
			const depth = toCloud.subVectors(sprite.position, camera.position).dot(forward);
			const clearing = cloud.nearRoom ? 1 - 0.88 * approach : 1;
			const opacity = cloud.opacity * smoothstep(depth, 0.4, 3.2) * clearing * (1 - dissolve);
			sprite.visible = opacity > 0.002;
			sprite.material.opacity = opacity;
			sprite.material.color.lerpColors(cloud.color, cloud.dawnColor, dawn);
		});

		if (time === CLOUD_FLIGHT_SECONDS) {
			finish();
		} else if (!reduced) {
			if (!hasRevealed.current && time >= CLOUD_FLIGHT_SECONDS - TEXT_REVEAL_LEAD_SECONDS) {
				hasRevealed.current = true;
				onReveal();
			}
			invalidate();
		}
	}, -3);

	return (
		<>
			<mesh renderOrder={-100}>
				<sphereGeometry args={[220, 28, 14]} />
				<shaderMaterial
					ref={sky}
					side={THREE.BackSide}
					transparent
					depthWrite={false}
					uniforms={{
						zenith: { value: new THREE.Color("#151c37") },
						horizon: { value: new THREE.Color("#6b546c") },
						warmth: { value: new THREE.Color("#ffb084") },
						glowDirection: { value: new THREE.Vector3(0.3, 0.18, -1).normalize() },
						dayZenith: { value: new THREE.Color(themeConfig.day.lighting.skyColor) },
						dayHorizon: { value: new THREE.Color(themeConfig.day.atmosphere.horizonColor) },
						sunDirection: { value: new THREE.Vector3(...themeConfig.day.lighting.sunPosition).normalize() },
						dawn: { value: 0 },
						opacity: { value: 1 },
					}}
					vertexShader={SKY_VERTEX}
					fragmentShader={SKY_FRAGMENT}
				/>
			</mesh>
			<group ref={clouds}>
				{CLOUDS.map(({ position, scale, color, rotation }, index) => (
					<sprite key={index} position={position} scale={scale}>
						<spriteMaterial color={color} rotation={rotation} transparent depthWrite={false} fog={false} toneMapped={false} />
					</sprite>
				))}
			</group>
		</>
	);
}