import { DepthTexture, LinearFilter, Matrix4, MeshBasicMaterial, NearestFilter, OrthographicCamera, UnsignedIntType, Vector3, WebGLRenderTarget, type Scene, type WebGLRenderer } from 'three';
import { shared } from './air';

/** Objects on this layer cast shadows. */
export const CAST = 1;

/** One sun, one orthographic depth map, fitted to the open world. */
export class SunShadow {
  readonly camera = new OrthographicCamera(-62, 62, 62, -62, 1, 420);
  private target: WebGLRenderTarget;
  private mat = new MeshBasicMaterial({ colorWrite: false });
  private bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  private v = new Vector3();
  enabled = true;

  constructor(size = 2048) {
    this.target = new WebGLRenderTarget(size, size, { minFilter: NearestFilter, magFilter: NearestFilter });
    const d = new DepthTexture(size, size, UnsignedIntType);
    d.minFilter = d.magFilter = NearestFilter;
    this.target.depthTexture = d;
    shared.uShadowMap.value = d;
    shared.uShadowTexel.value = 1 / size;
    this.camera.layers.set(CAST);
    void LinearFilter;
  }

  render(r: WebGLRenderer, scene: Scene, centre: Vector3, sunDir: Vector3, reach: number): void {
    const c = this.camera;
    c.left = c.bottom = -reach;
    c.right = c.top = reach;
    this.v.copy(sunDir);
    if (this.v.y < 0.12) this.v.y = 0.12;
    this.v.normalize();
    c.position.copy(centre).addScaledVector(this.v, 200);
    c.up.set(0, 1, 0.001);
    c.lookAt(centre);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    shared.uShadowMatrix.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const old = scene.overrideMaterial;
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = this.mat;
    r.setRenderTarget(this.target);
    r.clear(true, true, false);
    r.render(scene, c);
    scene.overrideMaterial = old;
    scene.background = bg;
    r.setRenderTarget(null);
  }

  dispose(): void {
    this.target.dispose();
    this.mat.dispose();
  }
}
