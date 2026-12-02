import * as THREE from 'three';

export const ps1SnapUniform = { value: 1.0 };

export function applyPS1LookToScene(scene) {
  const patchedMats = new Set();

  scene.traverse((obj) => {
    if (!obj.isMesh && !obj.isPoints) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    for (const mat of mats) {
      if (!mat || patchedMats.has(mat)) continue;
      patchedMats.add(mat);

      // Texturas nítidas pixeladas estilo PS1 (NearestFilter, sin mipmaps borrosos)
      if (mat.map) {
        mat.map.magFilter = THREE.NearestFilter;
        mat.map.minFilter = THREE.NearestFilter;
        mat.map.generateMipmaps = false;
        mat.map.needsUpdate = true;
      }
      if (mat.emissiveMap) {
        mat.emissiveMap.magFilter = THREE.NearestFilter;
        mat.emissiveMap.minFilter = THREE.NearestFilter;
        mat.emissiveMap.generateMipmaps = false;
        mat.emissiveMap.needsUpdate = true;
      }

      // Acabado mate retro (sin brillo de plástico mojado)
      if (typeof mat.roughness === 'number') {
        mat.roughness = Math.max(mat.roughness, 0.86);
      }
      if (typeof mat.metalness === 'number') {
        mat.metalness = Math.min(mat.metalness, 0.12);
      }

      // Vertex Snapping clásico de PS1 en mallas 3D (excluyendo shaders custom como nubes fBm)
      if (obj.isMesh && !mat.isShaderMaterial && !mat._ps1Snapped) {
        mat._ps1Snapped = true;
        const prevCompile = mat.onBeforeCompile;
        mat.onBeforeCompile = (shader, renderer) => {
          if (prevCompile) prevCompile(shader, renderer);
          shader.uniforms.uPs1Snap = ps1SnapUniform;
          shader.vertexShader = 'uniform float uPs1Snap;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
            if (uPs1Snap > 0.5) {
              vec4 ps1Pos = gl_Position;
              ps1Pos.xyz = gl_Position.xyz / gl_Position.w;
              vec2 ps1Grid = vec2(180.0, 135.0);
              ps1Pos.xy = floor(ps1Grid * ps1Pos.xy + 0.5) / ps1Grid;
              ps1Pos.xyz *= gl_Position.w;
              gl_Position = ps1Pos;
            }`
          );
        };
        mat.needsUpdate = true;
      }
    }
  });
}
