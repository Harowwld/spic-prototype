import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import timing from "../timing.js";

const smooth = (x) => {
  const p = T.MathUtils.clamp(x, 0, 1);
  return p * p * (3 - 2 * p);
};
const mtl = (color, metalness = 0, roughness = 0.58) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export function buildKiosk(canvas, width, height) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  const gl = renderer.getContext();
  const debugRenderer = gl.getExtension("WEBGL_debug_renderer_info");
  const deviceRenderer = debugRenderer
    ? gl.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL)
    : "";
  renderer.shadowMap.enabled = !/swiftshader|llvmpipe|software/i.test(
    deviceRenderer,
  );

  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new T.Scene();
  scene.background = new T.Color("#c0c9bd");
  scene.fog = new T.Fog("#c0c9bd", 7, 18);
  const camera = new T.PerspectiveCamera(34, width / height, 0.08, 45);
  const box = (name, w, h, d, x, y, z, material, parent = scene) => {
    const mesh = new T.Mesh(
      Math.min(w, h, d) > 0.022 && parent === scene && !/paver/.test(name)
        ? new RoundedBoxGeometry(
            w,
            h,
            d,
            2,
            Math.min(0.025, w / 5, h / 5, d / 5),
          )
        : new T.BoxGeometry(w, h, d),
      material,
    );
    mesh.position.set(x, y, z);
    mesh.name = name;
    mesh.castShadow = !/paver|screw/.test(name);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cylinder = (name, r1, r2, h, x, y, z, material, parent) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 28), material);
    mesh.position.set(x, y, z);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  };
  const sign = (
    word,
    w,
    h,
    x,
    y,
    z,
    { bg = "#15241c", ink = "#e5efdf", size = 78 } = {},
  ) => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.max(128, Math.round((1024 * h) / w));
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${size}px system-ui`;
    ctx.fillText(word, c.width / 2, c.height / 2);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: texture }),
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  const ambient = new T.HemisphereLight("#e8f4ff", "#879a72", 2.25);
  scene.add(ambient);
  const key = new T.DirectionalLight("#fff1d5", 2.75);
  key.position.set(-3.4, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -3,
    right: 3,
    top: 3,
    bottom: -3,
    near: 0.5,
    far: 14,
  });
  key.shadow.normalBias = 0.021;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const fill = new T.DirectionalLight("#c7dcff", 0.85);
  fill.position.set(3, 4, -3);
  scene.add(fill);

  const shell = mtl("#285b43", 0.36, 0.53),
    front = mtl("#387054", 0.24, 0.53);
  const edge = mtl("#18372e", 0.25, 0.59),
    steel = mtl("#7f9290", 0.57, 0.33);
  const trim = mtl("#152521", 0.16, 0.56),
    well = mtl("#070f0d", 0.05, 0.88);
  const rubber = mtl("#212c26", 0.04, 0.85),
    glass = mtl("#101d1a", 0.15, 0.32);
  const concrete = [
    mtl("#9ca69e"),
    mtl("#a7afa3"),
    mtl("#b6bfb0"),
    mtl("#aeb4aa"),
  ];
  for (let i = -5; i <= 5; i++)
    for (let j = -6; j <= 3; j++)
      box(
        "Courtyard paver",
        0.995,
        0.04,
        0.995,
        i,
        -0.045,
        j,
        concrete[(((i * 17 + j * 29) % 4) + 4) % 4],
      );
  const pillar = mtl("#9baba0"),
    wall = mtl("#a6b6a6"),
    leaf = mtl("#738968");
  for (let x = -5; x <= 5; x += 2.5) {
    box("Covered arcade", 0.27, 3.9, 0.3, x, 1.95, -2.2, pillar);
    box("Distant planter", 1.65, 0.37, 0.5, x, 0.18, -3.65, wall);
    for (let i = 0; i < 26; i++) {
      const height = 0.16 + ((i * 13) % 14) * 0.029;
      const sprig = new T.Mesh(new T.SphereGeometry(1, 7, 4), leaf);
      sprig.scale.set(0.05 + ((i * 11) % 3) * 0.012, height, 0.029);
      sprig.rotation.z = 0.72 * Math.sin(i * 3.21);
      sprig.rotation.y = i * 1.63;
      sprig.position.set(
        x + ((i % 13) - 6) * 0.107,
        0.37 + height * 0.55,
        -3.65 + (((i * 73) % 9) - 4) * 0.044,
      );
      scene.add(sprig);
    }
  }
  box("Arcade beam", 19, 0.3, 0.52, 0, 2.98, -2.2, pillar);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const c = shadowCanvas.getContext("2d"),
    g = c.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0, "rgba(17,28,21,.48)");
  g.addColorStop(1, "rgba(17,28,21,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.45, 2.12),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-0.1, -0.022, 0.09);
  scene.add(shadow);

  // Closed lower cabinet; its depth-writing front and the near hopper rim occlude the bottle.
  box("Left cabinet wall", 0.056, 1.06, 0.94, -0.692, 0.58, 0.045, shell);
  box("Right cabinet wall", 0.056, 1.06, 0.94, 0.692, 0.58, 0.045, shell);
  box("Back cabinet wall", 1.44, 1.06, 0.055, 0, 0.58, -0.4, shell);
  box("Opaque front cabinet wall", 1.44, 1.06, 0.066, 0, 0.58, 0.48, shell);
  box("Internal weighing deck", 0.95, 0.048, 0.53, 0, 0.41, 0.155, well);
  box("Front access door", 1.315, 0.83, 0.033, 0, 0.494, 0.528, front);
  box("Door seam", 0.01, 0.79, 0.004, 0.615, 0.498, 0.548, edge);
  box("Plinth", 1.38, 0.11, 0.88, 0, 0.075, 0.045, trim);
  box("Back tower", 1.44, 1.68, 0.34, 0, 1.39, -0.282, shell);
  box("Console bezel", 1.23, 0.49, 0.06, 0, 1.822, -0.085, trim);
  box("Console face", 1.11, 0.373, 0.012, 0, 1.82, -0.05, glass);
  sign("SORT & SCORE", 0.9, 0.124, 0, 1.899, -0.043, { size: 109 });
  sign("KIOSK 1A", 0.57, 0.08, 0, 1.751, -0.043, { ink: "#acceb5", size: 81 });
  // Separate collar beams leave a real opening into the opaque chamber.
  const gate = new T.Group();
  gate.position.set(0, 1.216, -0.041);
  scene.add(gate);
  box("Hinged internal shutter", 0.937, 0.028, 0.441, 0, 0, 0.2205, trim, gate);
  box("Shutter hinge", 0.936, 0.03, 0.019, 0, 1.209, -0.037, steel);
  box("Intake rear rim", 1.44, 0.125, 0.114, 0, 1.181, -0.101, steel);
  box("Intake front lip", 1.44, 0.145, 0.135, 0, 1.184, 0.48, steel);
  box("Intake left rim", 0.24, 0.125, 0.479, -0.599, 1.181, 0.178, steel);
  box("Intake right rim", 0.24, 0.125, 0.479, 0.599, 1.181, 0.178, steel);
  box("Intake rear liner", 0.96, 0.083, 0.022, 0, 1.173, -0.033, trim);
  box("Intake front liner", 0.96, 0.074, 0.022, 0, 1.179, 0.403, trim);
  box("Intake front fascia", 1.395, 0.098, 0.02, 0, 1.164, 0.554, edge);
  sign("DROP ONE ITEM", 0.53, 0.065, 0, 1.173, 0.566, {
    bg: "#18372e",
    ink: "#dbebe1",
    size: 83,
  });
  const slotZ = 0.553;
  box("Thermal printer bezel", 0.645, 0.158, 0.029, 0, 0.937, slotZ, trim);
  box(
    "Thermal printer output",
    0.537,
    0.038,
    0.009,
    0,
    0.931,
    slotZ + 0.017,
    well,
  );
  box("Paper cutter edge", 0.537, 0.009, 0.016, 0, 0.908, slotZ + 0.02, steel);
  for (const x of [-0.56, 0.558]) {
    const screw = cylinder(
      "Service screw",
      0.014,
      0.014,
      0.009,
      x,
      1.164,
      0.568,
      steel,
      scene,
    );
    screw.rotation.x = Math.PI / 2;
  }
  const indicatorMat = new T.MeshStandardMaterial({
    color: "#a9e4c4",
    emissive: "#58d88b",
    emissiveIntensity: 0.2,
    roughness: 0.35,
  });
  box(
    "External scan status LED",
    0.192,
    0.031,
    0.015,
    0,
    1.447,
    -0.09,
    indicatorMat,
  );
  const indicatorRim = box(
    "LED surround",
    0.224,
    0.057,
    0.014,
    0,
    1.447,
    -0.102,
    rubber,
  );
  indicatorRim.renderOrder = 0;

  const bottle = new T.Group();
  scene.add(bottle);
  const clear = new T.MeshPhysicalMaterial({
    color: "#a5cbd3",
    metalness: 0.24,
    roughness: 0.21,
    clearcoat: 1,
    transparent: true,
    opacity: 0.87,
  });
  const outer = [
    [0, -0.229],
    [0.061, -0.229],
    [0.083, -0.218],
    [0.085, -0.19],
    [0.08, -0.173],
    [0.086, -0.158],
    [0.085, -0.14],
    [0.083, -0.109],
    [0.086, -0.087],
    [0.084, -0.061],
    [0.086, -0.042],
    [0.084, -0.027],
    [0.086, -0.015],
    [0.085, 0.043],
    [0.081, 0.078],
    [0.074, 0.094],
    [0.062, 0.117],
    [0.043, 0.139],
    [0.033, 0.154],
    [0.032, 0.189],
    [0, 0.189],
  ].map(([x, y]) => new T.Vector2(x, y));
  const pet = new T.Mesh(new T.LatheGeometry(outer, 36), clear);
  pet.castShadow = true;
  bottle.add(pet);
  const label = mtl("#317f8a", 0.08, 0.42);
  cylinder("Water label", 0.0865, 0.087, 0.064, 0, 0.008, 0, label, bottle);
  cylinder(
    "Label detail",
    0.0874,
    0.0874,
    0.009,
    0,
    0.02,
    0,
    mtl("#d3e8df"),
    bottle,
  );
  cylinder(
    "Cap",
    0.036,
    0.036,
    0.033,
    0,
    0.19,
    0,
    mtl("#1766a2", 0.1, 0.31),
    bottle,
  );
  cylinder(
    "Tamper band",
    0.034,
    0.034,
    0.008,
    0,
    0.166,
    0,
    mtl("#4790bb"),
    bottle,
  );
  // Every fixture is modeled in the same coordinate system and fits the intake.
  const can = new T.Group();
  scene.add(can);
  const aluminum = mtl("#b9c9c5", 0.73, 0.3);
  const canPaint = mtl("#bd4227", 0.23, 0.42);
  cylinder("Painted beverage can", 0.082, 0.083, 0.281, 0, 0, 0, canPaint, can);
  for (const y of [-0.146, 0.146])
    cylinder(
      "Rolled aluminum rim",
      0.087,
      0.087,
      0.015,
      0,
      y,
      0,
      aluminum,
      can,
    );
  cylinder(
    "Stamped lid",
    0.077,
    0.077,
    0.009,
    0,
    0.157,
    0,
    mtl("#97a6a6", 0.69, 0.33),
    can,
  );
  box("Pull tab", 0.042, 0.009, 0.023, 0.012, 0.165, 0, aluminum, can);
  cylinder(
    "Can accent band",
    0.084,
    0.084,
    0.027,
    0,
    -0.071,
    0,
    mtl("#f4da9c", 0.1, 0.5),
    can,
  );
  cylinder(
    "Can accent stripe",
    0.084,
    0.084,
    0.01,
    0,
    -0.045,
    0,
    mtl("#eee5ca", 0.1, 0.5),
    can,
  );

  const pages = new T.Group();
  scene.add(pages);
  box(
    "Lower paper sheet",
    0.305,
    0.005,
    0.22,
    -0.008,
    -0.007,
    0.006,
    mtl("#cdcbb4"),
    pages,
  );
  box(
    "Folded paper packet",
    0.308,
    0.008,
    0.219,
    0,
    0,
    0,
    mtl("#f2efe0"),
    pages,
  );
  box("Fold line", 0.002, 0.002, 0.218, 0.063, 0.005, 0, mtl("#c5c2ae"), pages);
  box(
    "Printed paper heading",
    0.088,
    0.0015,
    0.01,
    -0.065,
    0.006,
    -0.068,
    mtl("#506865"),
    pages,
  );
  for (let i = 0; i < 5; i++)
    box(
      "Printed paper line",
      i === 4 ? 0.112 : 0.158,
      0.0015,
      0.003,
      -0.031,
      0.006,
      -0.037 + i * 0.018,
      mtl("#a0a4a1"),
      pages,
    );
  const foldGeometry = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0.098, 0.005, -0.105, 0.153, 0.006, -0.105, 0.153, 0.026, -0.05],
      3,
    ),
  );
  foldGeometry.computeVertexNormals();
  const paperFold = new T.Mesh(
    foldGeometry,
    new T.MeshStandardMaterial({ color: "#c8c6b4", side: T.DoubleSide }),
  );
  pages.add(paperFold);

  const jar = new T.Group();
  scene.add(jar);
  const jarGlass = new T.MeshPhysicalMaterial({
    color: "#639a67",
    metalness: 0.14,
    roughness: 0.17,
    clearcoat: 1,
    transparent: true,
    opacity: 0.91,
  });
  const points = [
    [0, -0.159],
    [0.071, -0.159],
    [0.085, -0.147],
    [0.089, -0.123],
    [0.089, 0.075],
    [0.085, 0.1],
    [0.072, 0.116],
    [0.061, 0.129],
    [0.061, 0.154],
    [0, 0.154],
  ].map(([a, b]) => new T.Vector2(a, b));
  const jarBody = new T.Mesh(new T.LatheGeometry(points, 32), jarGlass);
  jarBody.castShadow = true;
  jar.add(jarBody);
  cylinder(
    "Jar cap",
    0.068,
    0.068,
    0.032,
    0,
    0.149,
    0,
    mtl("#bbad69", 0.53, 0.38),
    jar,
  );
  cylinder(
    "Jar rim",
    0.09,
    0.09,
    0.013,
    0,
    -0.13,
    0,
    mtl("#608967", 0.18, 0.3),
    jar,
  );
  cylinder(
    "Jar label",
    0.0905,
    0.0905,
    0.072,
    0,
    -0.018,
    0,
    mtl("#e6cf95", 0.04, 0.6),
    jar,
  );
  cylinder(
    "Jar label accent",
    0.091,
    0.091,
    0.012,
    0,
    -0.036,
    0,
    mtl("#6e7042", 0.04, 0.52),
    jar,
  );

  const itemModels = { plastic: bottle, metal: can, paper: pages, glass: jar };
  for (const mesh of [can, pages])
    mesh.traverse((child) => {
      if (child.isMesh) child.castShadow = true;
    });
  const wrist = new T.Group();
  scene.add(wrist);
  const glove = mtl("#97765c", 0.02, 0.75),
    sleeve = mtl("#434c48", 0.04, 0.83);
  const limb = (r1, r2, a, b, mat, parent = wrist) => {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mesh = cylinder(
      "Gloved hand",
      r1,
      r2,
      dir.length(),
      0,
      0,
      0,
      mat,
      parent,
    );
    mesh.position.copy(new T.Vector3(...a).addScaledVector(dir, 0.5));
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  };
  limb(0.095, 0.065, [0.12, 0.06, 0.09], [0.71, 0.15, 0.3], sleeve);
  const elbowJoint = new T.Mesh(new T.SphereGeometry(0.093, 20, 12), sleeve);
  elbowJoint.position.set(0.71, 0.15, 0.3);
  wrist.add(elbowJoint);
  limb(0.144, 0.092, [0.71, 0.15, 0.3], [1.48, 0.71, 0.63], sleeve);
  limb(0.052, 0.046, [0.16, 0.05, 0.09], [0.072, 0.019, 0.057], glove);
  limb(0.043, 0.04, [0.088, 0.032, 0.061], [0.028, 0.003, 0.021], glove);
  const digits = new T.Group();
  wrist.add(digits);
  for (let i = 0; i < 4; i++)
    limb(
      0.013,
      0.014,
      [0.045, 0.028, 0.04 + i * 0.017],
      [-0.018, 0.005, 0.014 + i * 0.019],
      glove,
      digits,
    );
  limb(0.016, 0.017, [0.059, 0.0, 0.033], [0.036, -0.034, 0.006], glove);

  // The printer's exit is on this same mesh. The receipt's uncovered strip
  // gets longer as it travels past the slot; its top never floats over the case.
  const rows = 20,
    paperPositions = new Float32Array((rows + 1) * 6);
  const paperUvs = new Float32Array((rows + 1) * 4);
  const indices = [];
  for (let i = 0; i < rows; i++) {
    const l = i * 2;
    indices.push(l, l + 2, l + 1, l + 1, l + 2, l + 3);
  }
  const paperGeometry = new T.BufferGeometry();
  paperGeometry.setAttribute(
    "position",
    new T.BufferAttribute(paperPositions, 3),
  );
  paperGeometry.setAttribute("uv", new T.BufferAttribute(paperUvs, 2));
  paperGeometry.setIndex(indices);
  const paperMaterial = new T.MeshBasicMaterial({
    color: "#ffffff",
    side: T.DoubleSide,
  });
  const paper = new T.Mesh(paperGeometry, paperMaterial);
  paper.frustumCulled = false;
  scene.add(paper);
  let receiptVersion = null;
  function setReceipt(source) {
    if (source === receiptVersion) return;
    receiptVersion = source;
    paperMaterial.map?.dispose();
    paperMaterial.map = source ? new T.CanvasTexture(source) : null;
    if (paperMaterial.map) {
      paperMaterial.map.colorSpace = T.SRGBColorSpace;
      paperMaterial.map.anisotropy = Math.min(
        4,
        renderer.capabilities.getMaxAnisotropy(),
      );
    }
    paperMaterial.needsUpdate = true;
  }
  function feedPaper(progress) {
    paper.visible = Boolean(paperMaterial.map) && progress > 0.001;
    if (!paper.visible) return;
    for (let row = 0; row <= rows; row++) {
      const fraction = row / rows;
      const distance = progress * fraction * 0.416;
      for (let edge = 0; edge <= 1; edge++) {
        const v = row * 2 + edge;
        paperPositions[v * 3] = (edge - 0.5) * 0.498;
        paperPositions[v * 3 + 1] = 0.923 - distance;
        paperPositions[v * 3 + 2] =
          0.577 + 0.05 * Math.pow(distance / 0.416, 2);
        paperUvs[v * 2] = edge;
        paperUvs[v * 2 + 1] = progress * (1 - fraction);
      }
    }
    paperGeometry.getAttribute("uv").needsUpdate = true;
    paperGeometry.getAttribute("position").needsUpdate = true;
  }

  function render(
    frame,
    fps,
    shot,
    accent,
    { feed = 0, enlarge = 0, accepted: confirmed, item = "plastic", returnProgress = 0 } = {},
  ) {
    const sec = frame / fps,
      handIn = smooth(sec / 0.78),
      handOut = smooth((sec - 1.01) / 0.55);
    const release = 0.97,
      free = Math.max(0, sec - release),
      fall = Math.min(0.65, free);
    const fly = sec < release;
    const x = T.MathUtils.lerp(1.85, 0.055, handIn) - (fly ? 0 : 0.14 * fall);
    const y =
      T.MathUtils.lerp(1.66, 1.52, handIn) - (fly ? 0 : 2.6 * fall * fall);
    const z = T.MathUtils.lerp(0.51, 0.16, handIn);
    const falling = itemModels[item];
    for (const model of Object.values(itemModels))
      model.visible = shot === "drop" && model === falling;
    if (falling) {
      falling.position.set(x, y, z);
      if (item === "paper") {
        falling.rotation.set(
          0.12 + Math.sin(fall * 7) * 0.35,
          0.41 - fall * 0.46,
          -0.21 - 0.31 * fall,
        );
      } else {
        falling.rotation.set(
          0.23 + 0.95 * fall,
          0.31,
          -1.04 - 0.35 * handIn - 1.04 * fall,
        );
      }
    }
    // The recyclable remains inside the cabinet. The lip and shutter hide it without a cut.
    const returning = 1 - smooth(returnProgress);
    const closure =
      shot === "return" ? returning :
      shot === "ready" ? 0 : shot === "drop" ? smooth((sec - 1.36) / 0.14) : 1;
    gate.rotation.x = (1 - closure) * 1.53;
    wrist.position.set(
      x + handOut * 1.2,
      1.52 + 0.045 + 0.25 * (1 - handIn) + 0.29 * handOut,
      z + 0.08 + handOut * 0.26,
    );
    wrist.rotation.z = 0.16 - 0.35 * handOut;
    digits.rotation.x = -0.55 * handOut;
    wrist.visible = shot === "drop" && sec < 1.8;

    const scanProgress = smooth(sec / (timing.zoomStartMs / 1000));
    const move = shot === "return" ? returning : shot === "scan" ? 1 : shot === "ready" ? 0 : scanProgress;
    const zoomStart = timing.zoomStartMs / 1000;
    // Finish the camera move ahead of the final frame so the live paper scene
    // starts on an exact match, including when the browser drops an end frame.
    const zoomEnd = timing.clipMs / 1000 - 0.1;
    const zoom =
      shot === "printer"
        ? 1
        : shot === "drop"
          ? smooth((sec - zoomStart) / (zoomEnd - zoomStart))
          : 0;
    const from = new T.Vector3(
      0.97 - 0.43 * move,
      2.58 - 0.12 * move,
      4.02 - 0.4 * move,
    );
    const aim = new T.Vector3(0.03 - 0.1 * move, 1.24 - 0.005 * move, 0.12);
    camera.position.copy(from.lerp(new T.Vector3(0.006, 1.35, 1.97), zoom));
    camera.lookAt(
      aim.lerp(new T.Vector3(0, 0.8 - 0.055 * enlarge, 0.548), zoom),
    );
    camera.zoom = 1 + 0.43 * enlarge;
    camera.updateProjectionMatrix();
    feedPaper(feed);
    const active =
      shot === "drop" &&
      sec >= timing.dropMs / 1000 &&
      sec < (timing.dropMs + timing.scanMs + timing.weighMs) / 1000;
    const accepted =
      shot === "scan" ||
      shot === "printer" ||
      (shot === "drop" &&
        sec >= (timing.dropMs + timing.scanMs + timing.weighMs) / 1000);
    indicatorMat.emissive.set(active ? "#ffbf49" : accent || "#76e5ae");
    indicatorMat.emissiveIntensity = active
      ? 0.85 + 0.48 * Math.sin(sec * 13)
      : (confirmed ?? accepted)
        ? 1.15
        : 0.26;
    indicatorMat.color.set(active ? "#ecb955" : "#b3e5c8");
    renderer.render(scene, camera);
  }
  function dispose() {
    const mats = new Set(),
      geoms = new Set();
    scene.traverse((o) => {
      if (o.geometry) geoms.add(o.geometry);
      if (o.material) mats.add(o.material);
    });
    for (const geo of geoms) geo.dispose();
    for (const mat of mats) {
      mat.map?.dispose();
      mat.dispose();
    }
    renderer.dispose();
  }
  return { render, dispose, setReceipt };
}
