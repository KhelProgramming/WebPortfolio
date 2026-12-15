import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export const MONITOR_WIDTH_FRACTION = 0.87;
export const MONITOR_HEIGHT_FRACTION = 0.86;

const ROOM_OFFSET = 0.5;
const PATH_SAMPLES = 512;
const DESK_ENTER_SECONDS = 1.65;
const DESK_EXIT_SECONDS = 1.45;
const MONITOR_ENTER_SECONDS = 1.65;
const MONITOR_EXIT_SECONDS = 1.25;
const WIDE_DESK_Z = 1.93;
const NARROW_DESK_Z = 2.62;
export const ROOM_CAMERA_TARGET = new THREE.Vector3(0, 3, 0);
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
  new THREE.Vector3(0.05, 4.95, WIDE_DESK_Z),
));
const cameraPoints = Array.from({ length: PATH_SAMPLES + 1 }, (_, index) => path.getPointAt(index / PATH_SAMPLES));

export const ROOM_CAMERA_POSITION = cameraPoints[ROOM_OFFSET * PATH_SAMPLES];

function easeTo(value, target, speed, delta) {
  const next = THREE.MathUtils.damp(value, target, speed, delta);
  return Math.abs(next - target) < 0.0001 ? target : next;
}

function advanceZoom(transition, target, animate, delta, duration) {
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

  transition.elapsed = Math.min(transition.elapsed + delta, duration);
  const progress = THREE.MathUtils.smootherstep(transition.elapsed, 0, duration);
  transition.value = THREE.MathUtils.lerp(transition.from, target, progress);
  return transition.value;
}

export function MasterCameraSystem({ view, screen, chairProgressRef, monitorSettledRef }) {
  const surface = useThree((state) => state.events.connected ?? state.gl.domElement.parentElement);
  const getState = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const deskTransition = useRef({ from: 0, target: 0, value: 0, elapsed: 0 });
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
    surface.addEventListener("pointerleave", onLeave);
    return () => {
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerleave", onLeave);
    };
  }, [view, surface, getState, invalidate]);

  useFrame(({ camera }, delta) => {
    if (view === "loading" || view === "intro") return;
    // The first frame after idling can have a large delta.
    const step = Math.min(delta, 1 / 12);
    const animate = !reducedMotion.current;
    const deskTarget = view === "room" ? 0 : 1;
    const monitorTarget = view === "monitor" ? 1 : 0;
    advanceZoom(deskTransition.current, deskTarget, animate, step, deskTarget ? DESK_ENTER_SECONDS : DESK_EXIT_SECONDS);
    const monitor = advanceZoom(
      monitorTransition.current,
      monitorTarget,
      animate,
      step,
      monitorTarget ? MONITOR_ENTER_SECONDS : MONITOR_EXIT_SECONDS,
    );

    pan.current.set(
      easeTo(pan.current.x, animate ? pointer.current.x : 0, 5, step),
      easeTo(pan.current.y, animate ? pointer.current.y : 0, 5, step),
    );
    const offset = ROOM_OFFSET + deskTransition.current.value * (1 - ROOM_OFFSET);

    const sample = offset * PATH_SAMPLES;
    const start = Math.floor(sample);
    const end = Math.min(start + 1, PATH_SAMPLES);
    position.current.lerpVectors(cameraPoints[start], cameraPoints[end], sample - start);

    const desk = deskTransition.current.value;
    chairProgressRef.current = THREE.MathUtils.smoothstep(desk, 0.025, 0.56);
    position.current.y -= 0.18 * THREE.MathUtils.smootherstep(desk, 0.7, 1);
    const panWeight = THREE.MathUtils.smoothstep(desk, 0.65, 1);
    const deskWidth = THREE.MathUtils.smoothstep(camera.aspect, 1.6, 1.78);
    position.current.z += (NARROW_DESK_Z - WIDE_DESK_Z) * (1 - deskWidth) * panWeight;
    position.current.x += pan.current.x * 0.16 * panWeight;
    deskFocus.current.set(0.05 + pan.current.x * 0.21, 3.96 + deskWidth * 0.10 - pan.current.y * 0.065, -0.5);
    focus.current.lerpVectors(ROOM_CAMERA_TARGET, deskFocus.current, desk);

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

    const moving = desk !== deskTarget
      || monitor !== monitorTarget
      || (animate && !pan.current.equals(pointer.current));
    const monitorSettled = view === "monitor" && monitor === 1;
    monitorSettledRef.current = monitorSettled;
    if ((view === "room" && animate) || (moving && !monitorSettled)) invalidate();
  }, -0.5);

  return null;
}
