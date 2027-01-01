// The versions of a shape with fewer triangles that thin.js made, finest first. They have its points, and are made once for all who show it.
import * as THREE from 'three';

const DOTS = [240, 44];      // up to how many dots to a square each of them is good for: it is off by a quarter to half a dot then
export function shapesOf(geometry) {
  const { userData: u } = geometry; if (!u.less) return [geometry];
  return (u.shapes ||= [geometry, ...u.less.map((index) => { const g = new THREE.BufferGeometry(); Object.assign(g.attributes, geometry.attributes); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingBox = geometry.boundingBox; g.boundingSphere = geometry.boundingSphere; g.userData = u; return g; })]);
}
export const nth = (dots) => (dots < DOTS[1] ? 2 : dots < DOTS[0] ? 1 : 0);
// The one to begin with for whoever is going to give it another form: all of it.
export const whole = (geometry) => (geometry.userData.shapes?.includes(geometry) ? geometry.userData.shapes[0] : geometry);
// As a model is seen with so many dots to a square. A shape that has been dented, or is in somebody's hands, is left as it is.
export function seen(root, dots) { root.traverse((o) => { const g = o.isMesh && !o.isInstancedMesh && o.geometry; if (!g?.userData.less) return; const shapes = shapesOf(g); if (shapes.includes(g)) o.geometry = shapes[nth(dots)]; }); }
