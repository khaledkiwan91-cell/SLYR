/**
 * SLYR® — Interactive Liquid Gradient (Three.js + Custom GLSL Shader)
 *
 * Real WebGL fluid shader rendering dark obsidian ink, deep burgundy,
 * dark cherry red, and liquid chrome silver highlights.
 *
 * Features:
 * - Uniforms: u_time, u_resolution, u_mouse, u_scroll, u_intensity, u_complexity
 * - Multi-layered domain-warped procedural noise (organic liquid flow)
 * - Smooth damped mouse distortion & subtle scroll modulation
 * - Device pixel ratio cap & adaptive tablet/mobile complexity
 * - Automatic IntersectionObserver pause when off-screen
 * - Respects prefers-reduced-motion with CSS gradient fallback
 * - Full WebGL resource disposal on destroy()
 */

import * as THREE from '../vendor/three.module.min.js';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_mouse;
  uniform float u_scroll;
  uniform float u_intensity;
  uniform float u_complexity;

  varying vec2 vUv;

  // 2D Simplex-style hash & value noise for smooth organic liquid motion
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Rotation matrix to eliminate axis-aligned grid artifacts
  const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.52;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= u_complexity) break;
      value += amplitude * noise(p);
      p = ROT * p * 2.03 + vec2(1.7, 9.2);
      amplitude *= 0.48;
    }
    return value;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Subtle pointer influence with gentle radial fluid swirl
    vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);
    float mDist = length(p - m);
    float ripple = exp(-mDist * 3.1) * 0.19;
    vec2 dir = normalize(p - m + vec2(0.0001));
    p += dir * ripple * sin(mDist * 8.0 - u_time * 1.4) * 0.25;
    p -= (m * 0.12) * exp(-mDist * 1.6);

    float t = u_time * 0.14 + u_scroll * 0.42;

    // Two-stage domain warping for silky liquid ink + chrome folds
    vec2 q = vec2(
      fbm(p * 1.55 + vec2(t * 0.7, -t * 0.4)),
      fbm(p * 1.45 + vec2(-t * 0.55, t * 0.5) + vec2(5.2, 1.3))
    );

    vec2 r = vec2(
      fbm(p * 1.65 + 2.4 * q + vec2(1.7, 9.2) + t * 0.35),
      fbm(p * 1.65 + 2.4 * q + vec2(8.3, 2.8) - t * 0.28)
    );

    float f = fbm(p * 1.4 + 2.2 * r);

    // SLYR® Luxury Color Palette
    vec3 colBlack        = vec3(0.031, 0.031, 0.031); // #080808
    vec3 colDarkBurgundy = vec3(0.098, 0.020, 0.043); // #19050B
    vec3 colDeepBurgundy = vec3(0.231, 0.027, 0.082); // #3B0715
    vec3 colCherry       = vec3(0.365, 0.047, 0.129); // Dark cherry glint
    vec3 colChrome       = vec3(0.784, 0.784, 0.784); // #C8C8C8
    vec3 colMutedSilver  = vec3(0.522, 0.522, 0.522); // #858585

    // Base obsidian to deep burgundy flow
    float flow = smoothstep(0.18, 0.84, f);
    vec3 color = mix(colBlack, colDarkBurgundy, smoothstep(0.0, 0.62, flow));
    color = mix(color, colDeepBurgundy, smoothstep(0.34, 0.88, q.x * 0.6 + flow * 0.55));
    color = mix(color, colCherry, smoothstep(0.62, 0.96, r.x * r.y * 1.35) * 0.55);

    // Liquid chrome specular ridge highlights
    float ridge = abs(f - 0.56);
    float silverBand = smoothstep(0.09, 0.0, ridge) * smoothstep(0.25, 0.9, r.y);
    float specular = pow(clamp(1.0 - abs(q.y - r.x) * 2.4, 0.0, 1.0), 6.0);

    color += colMutedSilver * silverBand * 0.24;
    color += colChrome * specular * (0.14 + ripple * 0.55);

    // Subtle analog vignette so edges fall into velvet obsidian
    float vig = smoothstep(1.32, 0.22, length((uv - 0.5) * vec2(aspect * 0.85, 1.05)));
    color *= mix(0.38, 1.0, vig);

    // Apply intensity scaling for secondary sections (footer / collections / custom)
    color *= u_intensity;

    // Gentle filmic micro-dither to prevent 8-bit gradient banding
    color += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.008;

    gl_FragColor = vec4(color, 1.0);
  }
`;

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export class LiquidGradient {
  /**
   * @param {string|HTMLElement} target - Element or CSS selector for the mount container
   * @param {object} [options]
   * @param {number} [options.intensity=1.0] - Overall luminance multiplier (lower for footer/subtle bands)
   * @param {number} [options.speed=1.0] - Animation speed multiplier
   * @param {boolean} [options.interactive=true] - Whether pointer movement distorts the shader
   */
  constructor(target, options = {}) {
    this.container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.container) return;

    this.options = {
      intensity: options.intensity ?? 1.0,
      speed: options.speed ?? 1.0,
      interactive: options.interactive ?? true,
    };

    this.disposed = false;
    this.visible = true;
    this.rafId = null;
    this.clock = 0;
    this.lastFrame = performance.now();

    // Smoothly damped normalized pointer coordinates
    this.mouse = { x: 0.35, y: 0.5 };
    this.targetMouse = { x: 0.35, y: 0.5 };
    this.scrollProgress = 0;

    // Respect reduced motion & WebGL availability (CSS fallback remains visible)
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !canUseWebGL()) {
      return;
    }

    this._init();
  }

  _getComplexity() {
    const w = window.innerWidth;
    if (w < 640) return 2.0;   // Mobile: lightweight 2-octave fBM
    if (w < 1024) return 3.0;  // Tablet: balanced 3-octave fBM
    return 4.0;                // Desktop: full 4-octave luxury shader
  }

  _getDpr() {
    const dpr = window.devicePixelRatio || 1;
    if (window.innerWidth < 640) return Math.min(dpr, 1.25);
    return Math.min(dpr, 1.75);
  }

  _init() {
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const height = Math.max(1, Math.floor(rect.height || window.innerHeight * 0.9));

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
        depth: false,
        stencil: false,
      });
    } catch {
      return; // Graceful CSS fallback
    }

    this.renderer.setPixelRatio(this._getDpr());
    this.renderer.setSize(width, height, false);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      u_time: { value: 0 },
      u_resolution: { value: new THREE.Vector2(width, height) },
      u_mouse: { value: new THREE.Vector2(this.mouse.x, this.mouse.y) },
      u_scroll: { value: 0 },
      u_intensity: { value: this.options.intensity },
      u_complexity: { value: this._getComplexity() },
    };

    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);

    this._bindEvents();
    this.container.classList.add('is-ready');
    this._renderFrame(performance.now());
  }

  _bindEvents() {
    this._onResize = () => {
      if (this.disposed || !this.container) return;
      const rect = this.container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      this.renderer.setPixelRatio(this._getDpr());
      this.renderer.setSize(width, height, false);
      this.uniforms.u_resolution.value.set(width, height);
      this.uniforms.u_complexity.value = this._getComplexity();
    };
    window.addEventListener('resize', this._onResize, { passive: true });

    if (this.options.interactive) {
      this._onPointerMove = (e) => {
        if (this.disposed || !this.container) return;
        const rect = this.container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = 1.0 - (e.clientY - rect.top) / rect.height;
        this.targetMouse.x = Math.max(0, Math.min(1, nx));
        this.targetMouse.y = Math.max(0, Math.min(1, ny));
      };
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    }

    this._onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      this.scrollProgress = window.scrollY / maxScroll;
    };
    window.addEventListener('scroll', this._onScroll, { passive: true });

    if ('IntersectionObserver' in window) {
      this._io = new IntersectionObserver(
        (entries) => {
          this.visible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.02 }
      );
      this._io.observe(this.container);
    }
  }

  _renderFrame = (now) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this._renderFrame);

    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (!this.visible) return;

    this.clock += dt * this.options.speed;

    // Smooth exponential interpolation toward pointer
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.055;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.055;

    this.uniforms.u_time.value = this.clock;
    this.uniforms.u_mouse.value.set(this.mouse.x, this.mouse.y);
    this.uniforms.u_scroll.value += (this.scrollProgress - this.uniforms.u_scroll.value) * 0.06;

    this.renderer.render(this.scene, this.camera);
  };

  destroy() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
    if (this._onScroll) window.removeEventListener('scroll', this._onScroll);
    if (this._io) this._io.disconnect();

    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
    this.container?.classList.remove('is-ready');
  }
}

export function createLiquidGradient(target, options) {
  return new LiquidGradient(target, options);
}
