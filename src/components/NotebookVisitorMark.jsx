import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

// The stamp sits just in front of the notebook's exposed page edge.
const PAGE_EDGE_POSITION = [-1.6797, 3.308, -0.9692];
const PAGE_EDGE_ROTATION = [0, -0.297, 0];
const SESSION_KEY = "between-deadlines.visit-session";
const numberFormat = new Intl.NumberFormat("en-US");
let visitRequest;

function sessionId() {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;

    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

async function loadVisitTotal() {
  const response = await fetch(`${import.meta.env.BASE_URL}api/visits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId: sessionId() }),
  });

  if (!response.ok) return null;

  const { visits } = await response.json();
  return Number.isSafeInteger(visits) && visits > 0 ? visits : null;
}

function NotebookInk({ visits }) {
  const material = useRef(null);
  const renderer = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;

    const context = canvas.getContext("2d");
    if (!context) return;

    const value = numberFormat.format(visits);
    context.font = "bold 110px Georgia, serif";
    context.textBaseline = "middle";

    const textWidth = Math.min(context.measureText(value).width, 353);
    const left = (canvas.width - (105 + textWidth)) / 2;
    const middle = left + 36;

    context.strokeStyle = "#2f1b12";
    context.fillStyle = "#2f1b12";
    context.lineWidth = 12;
    context.lineCap = "round";

    context.beginPath();
    context.moveTo(middle - 34, 80);
    context.quadraticCurveTo(middle, 37, middle + 34, 80);
    context.quadraticCurveTo(middle, 123, middle - 34, 80);
    context.stroke();

    context.beginPath();
    context.arc(middle, 80, 12, 0, Math.PI * 2);
    context.fill();
    context.fillText(value, left + 105, 83, 353);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const ink = material.current;
    ink.map = texture;
    ink.needsUpdate = true;
    invalidate();

    return () => {
      ink.map = null;
      texture.dispose();
    };
  }, [visits, invalidate, renderer]);

  return (
    <mesh
      name="Notebook_Visitor_Stamp"
      position={PAGE_EDGE_POSITION}
      rotation={PAGE_EDGE_ROTATION}
    >
        <planeGeometry args={[0.175, 0.07]} />
        <meshBasicMaterial
        ref={material}
        transparent
        alphaTest={0.1}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function NotebookVisitorMark() {
  const [visits, setVisits] = useState(null);

  useEffect(() => {
    let active = true;
    visitRequest ??= loadVisitTotal().catch(() => null);

    visitRequest.then((total) => {
      if (active) setVisits(total);
    });

    return () => {
      active = false;
    };
  }, []);

  return visits === null ? null : <NotebookInk visits={visits} />;
}
