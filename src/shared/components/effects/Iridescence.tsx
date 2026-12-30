// Iridescence background, adapted from React Bits (reactbits.dev, MIT + Commons Clause).
// Changes: light and dark colours, a still frame when the viewer prefers reduced motion,
// pauses while off screen, and fills its parent so a CSS gradient can sit underneath as a fallback.
import { Renderer, Program, Mesh, Color, Triangle } from 'ogl';
import { useEffect, useRef } from 'react';

const vertexShader = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = `
precision highp float;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uResolution;
uniform vec2 uMouse;
uniform float uAmplitude;
uniform float uSpeed;
varying vec2 vUv;
void main() {
  float mr = min(uResolution.x, uResolution.y);
  vec2 uv = (vUv.xy * 2.0 - 1.0) * uResolution.xy / mr;
  uv += (uMouse - vec2(0.5)) * uAmplitude;
  float d = -uTime * 0.5 * uSpeed;
  float a = 0.0;
  for (float i = 0.0; i < 8.0; ++i) {
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }
  d += uTime * 0.5 * uSpeed;
  vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
  col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5) * uColor;
  gl_FragColor = vec4(col, 1.0);
}
`;

type RGB = [number, number, number];

interface Props {
  light?: RGB;
  dark?: RGB;
  speed?: number;
  amplitude?: number;
}

export default function Iridescence({
  light = [0.78, 0.92, 1.0],
  dark = [0.22, 0.32, 0.55],
  speed = 0.6,
  amplitude = 0.12,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctn = ref.current;
    if (!ctn) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio, 1.5), alpha: true });
    } catch {
      return; // No WebGL: the CSS gradient underneath stays.
    }
    const gl = renderer.gl;
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uTime: { value: 12 },
        uColor: { value: new Color(...(darkQuery.matches ? dark : light)) },
        uResolution: { value: new Color(1, 1, 1) },
        uMouse: { value: new Float32Array([0.5, 0.5]) },
        uAmplitude: { value: amplitude },
        uSpeed: { value: speed },
      },
    });
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

    const render = () => renderer.render({ scene: mesh });
    const resize = () => {
      renderer.setSize(ctn.offsetWidth, ctn.offsetHeight);
      program.uniforms.uResolution.value = new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height);
      render();
    };
    const setScheme = () => {
      program.uniforms.uColor.value = new Color(...(darkQuery.matches ? dark : light));
      render();
    };

    gl.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    ctn.appendChild(gl.canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(ctn);
    darkQuery.addEventListener('change', setScheme);

    let frame = 0;
    let visible = true;
    const start = performance.now();
    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      program.uniforms.uTime.value = 12 + (t - start) * 0.001;
      render();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible && !still) frame = requestAnimationFrame(loop);
    });
    io.observe(ctn);

    const onMove = (e: PointerEvent) => {
      const r = ctn.getBoundingClientRect();
      program.uniforms.uMouse.value[0] = (e.clientX - r.left) / r.width;
      program.uniforms.uMouse.value[1] = 1 - (e.clientY - r.top) / r.height;
      if (still) render();
    };
    ctn.parentElement?.addEventListener('pointermove', onMove);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      darkQuery.removeEventListener('change', setScheme);
      ctn.parentElement?.removeEventListener('pointermove', onMove);
      ctn.removeChild(gl.canvas);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [light, dark, speed, amplitude]);

  return <div ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1 }} />;
}
