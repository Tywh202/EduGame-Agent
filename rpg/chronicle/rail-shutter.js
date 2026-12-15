import * as T from '../noesis/vendor/three.module.min.js';

// Zoom a short exposure toward the moving dragon. This samples the actual
// tunnel, bridge and dust. The horn at the focal point and the DOM quiz stay sharp.
export function createRailShutter(renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null;
  const size = new T.Vector2();
  const projected = new T.Vector3();
  const scene = new T.Scene();
  const camera = new T.Camera();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
  const uniforms = {
    exposureFrame: {value: null}, focus: {value: new T.Vector2(.5, .5)},
    pull: {value: 0}, aspect: {value: 1}
  };
  const material = new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 uvScreen;
      void main() { uvScreen = position.xy * .5 + .5; gl_Position = vec4(position, 1.); }`,
    fragmentShader: `varying vec2 uvScreen;
      uniform sampler2D exposureFrame;
      uniform vec2 focus;
      uniform float pull, aspect;
      void main() {
        vec2 ray = uvScreen - focus;
        float radius = length(ray * vec2(aspect, 1.));
        float sweep = pull * smoothstep(.12, .82, radius);
        vec3 light = vec3(0.);
        for (int i = 0; i < 6; ++i) {
          float shutter = float(i) / 5.;
          vec2 sampleAt = uvScreen - ray * sweep * (.22 + .78 * shutter);
          light += texture2D(exposureFrame, sampleAt).rgb * ((6. - float(i)) / 21.);
        }
        gl_FragColor = vec4(light, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  scene.add(new T.Mesh(geometry, material));
  let target;
  return {
    draw(world, eye, point, strength) {
      renderer.getDrawingBufferSize(size);
      if (!target) {
        target = new T.WebGLRenderTarget(size.x, size.y, {type: T.HalfFloatType, samples: 2});
        uniforms.exposureFrame.value = target.texture;
      } else if (size.x !== target.width || size.y !== target.height) {
        target.setSize(size.x, size.y);
      }
      projected.copy(point).project(eye);
      uniforms.focus.value.set(.5 + .5 * projected.x, .5 + .5 * projected.y).clampScalar(.15, .85);
      uniforms.pull.value = strength;
      uniforms.aspect.value = eye.aspect;
      renderer.setRenderTarget(target);
      renderer.render(world, eye);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() { target?.dispose(); material.dispose(); geometry.dispose(); }
  };
}
