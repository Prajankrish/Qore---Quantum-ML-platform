import React, { useId, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface BlochSphereProps {
  theta: number;
  phi: number;
  size?: number;
  vector?: { x: number; y: number; z: number; r?: number };
  label?: string;
}

const DEFAULT_YAW = 0.62;
const DEFAULT_PITCH = 0.32;

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const projectPoint = (
  p: Point3D,
  yaw: number,
  pitch: number,
  center: number,
  radius: number
) => {
  // Standard quantum Bloch axes: +Z up, +X forward-right, +Y right
  // Rotate around Z by yaw, then tilt by pitch
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Map quantum (x, y, z) -> camera space where screenX = right, screenY = down, depth = toward viewer
  const rx = p.y * cosY - p.x * sinY;
  const ry = p.x * cosY + p.y * sinY;
  const rz = p.z;

  const screenX = center + radius * rx;
  const screenY = center - radius * (rz * cosP - ry * sinP);
  const depth = ry * cosP + rz * sinP; // +1 in front, -1 behind

  return { x: screenX, y: screenY, depth };
};

const buildCirclePoints = (
  fn: (t: number) => Point3D,
  yaw: number,
  pitch: number,
  center: number,
  radius: number,
  segments = 48
) => {
  const pts: { x: number; y: number; depth: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    pts.push(projectPoint(fn(t), yaw, pitch, center, radius));
  }
  return pts;
};

export const BlochSphere: React.FC<BlochSphereProps> = ({
  theta,
  phi,
  size = 210,
  vector,
  label,
}) => {
  const uid = useId().replace(/:/g, '');
  const [yaw, setYaw] = useState(DEFAULT_YAW);
  const [pitch, setPitch] = useState(DEFAULT_PITCH);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const radius = size / 2 - 28;
  const center = size / 2;

  const x = vector ? vector.x : Math.sin(theta) * Math.cos(phi);
  const y = vector ? vector.y : Math.sin(theta) * Math.sin(phi);
  const z = vector ? vector.z : Math.cos(theta);
  const r = vector?.r ?? Math.min(1, Math.sqrt(x * x + y * y + z * z));
  const isMixedCenter = r < 0.08;

  // Phase color for state tip
  const normalizedPhi = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const vectorColor = isMixedCenter
    ? '#ec4899'
    : `hsl(${Math.round(normalizedPhi)}, 82%, 56%)`;

  const geometry = useMemo(() => {
    const equator = buildCirclePoints(
      (t) => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }),
      yaw,
      pitch,
      center,
      radius
    );
    const meridianXZ = buildCirclePoints(
      (t) => ({ x: Math.cos(t), y: 0, z: Math.sin(t) }),
      yaw,
      pitch,
      center,
      radius
    );
    const meridianYZ = buildCirclePoints(
      (t) => ({ x: 0, y: Math.cos(t), z: Math.sin(t) }),
      yaw,
      pitch,
      center,
      radius
    );

    const axes = {
      zPos: projectPoint({ x: 0, y: 0, z: 1 }, yaw, pitch, center, radius),
      zNeg: projectPoint({ x: 0, y: 0, z: -1 }, yaw, pitch, center, radius),
      xPos: projectPoint({ x: 1, y: 0, z: 0 }, yaw, pitch, center, radius),
      xNeg: projectPoint({ x: -1, y: 0, z: 0 }, yaw, pitch, center, radius),
      yPos: projectPoint({ x: 0, y: 1, z: 0 }, yaw, pitch, center, radius),
      yNeg: projectPoint({ x: 0, y: -1, z: 0 }, yaw, pitch, center, radius),
    };

    const tip = projectPoint({ x, y, z }, yaw, pitch, center, radius);
    const equatorialShadow = projectPoint({ x, y, z: 0 }, yaw, pitch, center, radius);

    return { equator, meridianXZ, meridianYZ, axes, tip, equatorialShadow };
  }, [yaw, pitch, center, radius, x, y, z]);

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setYaw(dragStartRef.current.yaw + dx * 0.012);
    setPitch(Math.max(-1.2, Math.min(1.2, dragStartRef.current.pitch + dy * 0.012)));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const isMoved =
    Math.abs(yaw - DEFAULT_YAW) > 0.03 || Math.abs(pitch - DEFAULT_PITCH) > 0.03;

  const sphereGradId = `bloch-sphere-${uid}`;
  const tipGlowId = `bloch-glow-${uid}`;

  return (
    <div className="flex flex-col items-center select-none w-full">
      <div className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          aria-label={label || 'Interactive 3D Bloch Sphere'}
        >
          <defs>
            <radialGradient id={sphereGradId} cx="0.35" cy="0.3" r="0.75">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#e2e8f0" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.45" />
            </radialGradient>
            <filter id={tipGlowId} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Sphere Shell */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill={`url(#${sphereGradId})`}
            stroke="#94a3b8"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />

          {/* Meridians */}
          <polyline
            points={toPolyline(geometry.meridianXZ)}
            fill="none"
            stroke="#94a3b8"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <polyline
            points={toPolyline(geometry.meridianYZ)}
            fill="none"
            stroke="#94a3b8"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Equator */}
          <polyline
            points={toPolyline(geometry.equator)}
            fill="none"
            stroke="#6366f1"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />

          {/* Axes */}
          <line
            x1={geometry.axes.zNeg.x}
            y1={geometry.axes.zNeg.y}
            x2={geometry.axes.zPos.x}
            y2={geometry.axes.zPos.y}
            stroke="#64748b"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <line
            x1={geometry.axes.xNeg.x}
            y1={geometry.axes.xNeg.y}
            x2={geometry.axes.xPos.x}
            y2={geometry.axes.xPos.y}
            stroke="#64748b"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <line
            x1={geometry.axes.yNeg.x}
            y1={geometry.axes.yNeg.y}
            x2={geometry.axes.yPos.x}
            y2={geometry.axes.yPos.y}
            stroke="#64748b"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          {/* Axis Labels */}
          <text
            x={geometry.axes.zPos.x}
            y={geometry.axes.zPos.y - 8}
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill="#64748b"
          >
            |0⟩
          </text>
          <text
            x={geometry.axes.zNeg.x}
            y={geometry.axes.zNeg.y + 15}
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill="#64748b"
          >
            |1⟩
          </text>
          <text
            x={geometry.axes.xPos.x + (geometry.axes.xPos.x >= center ? 10 : -10)}
            y={geometry.axes.xPos.y + 4}
            textAnchor="middle"
            fontSize="10"
            fontWeight="bold"
            fill="#6366f1"
            opacity={geometry.axes.xPos.depth > -0.2 ? 0.95 : 0.4}
          >
            |+⟩
          </text>
          <text
            x={geometry.axes.yPos.x + (geometry.axes.yPos.x >= center ? 12 : -12)}
            y={geometry.axes.yPos.y + 4}
            textAnchor="middle"
            fontSize="10"
            fontWeight="bold"
            fill="#10b981"
            opacity={geometry.axes.yPos.depth > -0.2 ? 0.95 : 0.4}
          >
            |+i⟩
          </text>

          {/* Equatorial projection guide */}
          {!isMixedCenter && (
            <>
              <line
                x1={center}
                y1={center}
                x2={geometry.equatorialShadow.x}
                y2={geometry.equatorialShadow.y}
                stroke={vectorColor}
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <line
                x1={geometry.equatorialShadow.x}
                y1={geometry.equatorialShadow.y}
                x2={geometry.tip.x}
                y2={geometry.tip.y}
                stroke={vectorColor}
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            </>
          )}

          {/* Origin */}
          <circle cx={center} cy={center} r={3} fill="#475569" />

          {/* State Vector */}
          {isMixedCenter ? (
            <g>
              <circle cx={center} cy={center} r={9} fill="#ec4899" fillOpacity="0.22" className="animate-ping" />
              <circle cx={center} cy={center} r={5.5} fill="#ec4899" />
            </g>
          ) : (
            <g>
              <line
                x1={center}
                y1={center}
                x2={geometry.tip.x}
                y2={geometry.tip.y}
                stroke={vectorColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle
                cx={geometry.tip.x}
                cy={geometry.tip.y}
                r={5.5}
                fill={vectorColor}
                stroke="#ffffff"
                strokeWidth="1.5"
                filter={`url(#${tipGlowId})`}
              />
            </g>
          )}
        </svg>

        {isMoved && (
          <button
            type="button"
            onClick={() => {
              setYaw(DEFAULT_YAW);
              setPitch(DEFAULT_PITCH);
            }}
            title="Reset 3D camera"
            className="absolute top-1 right-1 p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-violet-600 shadow-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Live Coordinates */}
      <div className="text-center mt-1 space-y-0.5">
        {label && (
          <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
            {label}{' '}
            <span className="text-[11px] font-semibold text-slate-400">
              {isMixedCenter ? '(Entangled / Mixed)' : `(r=${r.toFixed(2)})`}
            </span>
          </p>
        )}
        <p className="text-[10px] font-mono text-slate-400">
          {isMixedCenter
            ? 'Reduced state ρ = I/2 • Drag to orbit'
            : `θ=${((Math.acos(Math.max(-1, Math.min(1, z / (r || 1)))) * 180) / Math.PI).toFixed(0)}° · φ=${Math.round(normalizedPhi)}° · Drag to orbit`}
        </p>
      </div>
    </div>
  );
};
