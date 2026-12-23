# Libraries

Three.js 0.187.0 (`three/build`, and from `examples/jsm` the files in `three/addons`), GSAP 3.15.1 and the fonts, copied from their makers' npm packages. Licences are beside them; GSAP's is named at the top of its files.

Two small changes keep the game working in browsers from before 2023, as the earlier Vite build did:

1. `three/build/three.core.js`: six `static { this.prototype.isX = true; }` blocks (Vector2, Vector3, Vector4, Matrix2, Matrix3, Matrix4) are now one plain line after each class.
2. `three/addons`: `from 'three'` is now `from '../../build/three.module.js'`, so no import map is needed.

Everything else is unchanged. When you update a library, make the same two changes, and check for newer syntax (`static {`, `?.`, `??`, `||=`, `#private`).
