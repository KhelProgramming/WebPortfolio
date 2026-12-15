import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import { MasterCameraSystem, MONITOR_WIDTH_FRACTION, MONITOR_HEIGHT_FRACTION } from "./CameraSystems";
import { CLOUD_DAWN_START, CLOUD_DAWN_END } from "./CloudIntro";
import Room from "./Room";
import Lightings from "./Lightings";
import BinaryEngine from "./BinaryEngine";
import { themeConfig } from "./Theme";

const MODEL_URL = `${import.meta.env.BASE_URL}models/WebPortfolioDesk4.glb`;
const MIN_DESKTOP_WIDTH = 900;
const MAX_DESKTOP_WIDTH = 2048;
const TWILIGHT_SECONDS = 2.4;

useGLTF.preload(MODEL_URL, false);

const topLeft = new THREE.Vector3();
const bottomRight = new THREE.Vector3();

function alignMonitorToViewport(element, anchor, camera, width, height, desktopWidth, desktopHeight) {
  topLeft
    .set(-desktopWidth / 2, desktopHeight / 2, 0)
    .applyMatrix4(anchor.matrixWorld)
    .project(camera);

  bottomRight
    .set(desktopWidth / 2, -desktopHeight / 2, 0)
    .applyMatrix4(anchor.matrixWorld)
    .project(camera);

  const left = Math.round((topLeft.x + 1) * width / 2);
  const top = Math.round((1 - topLeft.y) * height / 2);
  const right = Math.round((bottomRight.x + 1) * width / 2);
  const bottom = Math.round((1 - bottomRight.y) * height / 2);

  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
  element.style.width = `${right - left}px`;
  element.style.height = `${bottom - top}px`;
}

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

export default function Experience({
  isDarkMode,
  view,
  monitorElement,
  monitorLayer,
  onSceneReady,
  introElapsed,
  onRoomClick,
}) {
  const roomGroup = useRef(null);
  const twilight = useRef(isDarkMode ? 1 : 0);
  const nightMix = useRef(1);
  const bloom = useRef(null);
  const floatPhase = useRef(0);
  const motion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const chairProgressRef = useRef(0);
  const screenAnchor = useRef(null);
  const monitorSettled = useRef(false);
  const projection = useRef(null);
  const firstPaint = useRef(null);
  const { width: canvasWidth, height: canvasHeight } = useThree((state) => state.size);
  const room = useGLTF(MODEL_URL, false);
  const screen = useMemo(() => getScreenDimensions(room.scene, room.nodes.Monitor_Screen), [room]);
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
  const isLoading = view === "loading";
  const isIntro = view === "intro";

  useLayoutEffect(() => {
    const renderer = new CSS3DRenderer();
    const scene = new THREE.Scene();
    const display = new CSS3DObject(monitorElement);
    display.matrixAutoUpdate = false;
    display.element.style.opacity = "0";
    display.element.classList.add("monitor-plane");
    scene.add(display);
    monitorLayer.current.appendChild(renderer.domElement);
    projection.current = { renderer, scene, display };

    return () => {
      delete renderer.domElement.dataset.flatScreen;
      display.element.classList.remove("monitor-plane");
      display.removeFromParent();
      renderer.domElement.remove();
      projection.current = null;
    };
  }, [monitorElement, monitorLayer]);

  useLayoutEffect(() => {
    const { renderer, display } = projection.current;
    renderer.setSize(canvasWidth, canvasHeight);
    display.element.style.width = `${desktopWidth}px`;
    display.element.style.height = `${desktopHeight}px`;
  }, [canvasWidth, canvasHeight, desktopWidth, desktopHeight]);

  useEffect(() => () => {
    if (firstPaint.current !== null) window.cancelAnimationFrame(firstPaint.current);
    firstPaint.current = null;
  }, []);

  useFrame(({ invalidate }, delta) => {
    if (isLoading && firstPaint.current === null) {
      // Run after the composer has drawn the first frame.
      firstPaint.current = window.requestAnimationFrame(onSceneReady);
    }

    const step = Math.min(delta, 0.1);
    const targetNight = isDarkMode ? 1 : 0;
    if (isLoading || isIntro) {
      twilight.current = targetNight;
    } else if (twilight.current !== targetNight) {
      const remaining = targetNight - twilight.current;
      const increment = step / TWILIGHT_SECONDS;
      twilight.current = motion.matches || Math.abs(remaining) <= increment
        ? targetNight
        : twilight.current + Math.sign(remaining) * increment;
      if (twilight.current !== targetNight) invalidate();
    }

    const { lerp, smoothstep, smootherstep } = THREE.MathUtils;
    const themeMix = smoothstep(twilight.current, 0, 1);
    const arrival = smootherstep(introElapsed.current, CLOUD_DAWN_START, CLOUD_DAWN_END);
    const mix = isLoading ? 1 : isIntro ? lerp(1, themeMix, arrival) : themeMix;
    if (mix !== nightMix.current) {
      nightMix.current = mix;
      if (bloom.current) {
        const { day, night } = themeConfig;
        bloom.current.intensity = lerp(day.bloom.intensity, night.bloom.intensity, mix);
        bloom.current.luminanceMaterial.threshold = lerp(day.bloom.luminanceThreshold, night.bloom.luminanceThreshold, mix);
      }
    }

    const group = roomGroup.current;
    if (!group) return;
    const floating = !motion.matches && (isRoom || isIntro);
    if (floating) floatPhase.current += step * THREE.MathUtils.lerp(0.68, 1, mix);
    const target = floating ? Math.sin(floatPhase.current) * THREE.MathUtils.lerp(0.12, 0.24, mix) : 0;
    const next = THREE.MathUtils.damp(group.position.y, target, floating ? 3 : 6, step);
    group.position.y = motion.matches || Math.abs(next - target) < 0.0001 ? target : next;
    if (floating || group.position.y !== target) invalidate();
  }, -2);

  useFrame(({ camera }) => {
    if (!projection.current || !screenAnchor.current) return;

    const { renderer, scene, display } = projection.current;
    const opacity = isLoading ? 0 : isIntro
      ? THREE.MathUtils.smoothstep(introElapsed.current, 2.45, 3.45)
      : 1;
    const visibility = String(opacity);

    if (display.element.style.opacity !== visibility) {
      display.element.style.opacity = visibility;
    }

    screenAnchor.current.updateWorldMatrix(true, false);
    display.matrix.copy(screenAnchor.current.matrixWorld);
    display.matrixWorldNeedsUpdate = true;
    renderer.render(scene, camera);

    const isFlat = renderer.domElement.dataset.flatScreen === "true";
    const shouldFlatten = view === "monitor" && monitorSettled.current;

    if (shouldFlatten) {
      display.element.parentElement.classList.add("monitor-projection-camera");
      renderer.domElement.dataset.flatScreen = "true";

      alignMonitorToViewport(
        display.element,
        screenAnchor.current,
        camera,
        canvasWidth,
        canvasHeight,
        desktopWidth,
        desktopHeight,
      );
    } else if (isFlat) {
      delete renderer.domElement.dataset.flatScreen;
      display.element.style.left = "";
      display.element.style.top = "";
      display.element.style.width = `${desktopWidth}px`;
      display.element.style.height = `${desktopHeight}px`;
    }
  }, 0.5);

  return (
    <>
      <Lightings nightMix={nightMix} chairProgressRef={chairProgressRef} roomGroup={roomGroup} />
      <MasterCameraSystem
        view={view}
        screen={screen}
        chairProgressRef={chairProgressRef}
        monitorSettledRef={monitorSettled}
      />

      <group ref={roomGroup} onClick={onRoomClick}>
        <Room nightMix={nightMix} room={room} view={view} chairProgressRef={chairProgressRef} />
        <group
          ref={screenAnchor}
          position={screenPosition}
          quaternion={screen.orientation}
          scale={screen.width / desktopWidth}
        />
        <BinaryEngine nightMix={nightMix} active={isRoom || view === "intro" || view === "loading"} />
      </group>

      <EffectComposer disableNormalPass multisampling={2}>
        <Bloom
          ref={bloom}
          luminanceThreshold={themeConfig.night.bloom.luminanceThreshold}
          intensity={themeConfig.night.bloom.intensity}
          mipmapBlur
          radius={0.5}
        />
      </EffectComposer>
    </>
  );
}
