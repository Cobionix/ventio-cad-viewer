import * as THREE from 'three';

// ========== Parts Library Catalog ==========
export const partsLibrary = [
  {
    category: 'Fasteners',
    icon: '🔩',
    parts: [
      { id: 'hex-bolt', name: 'Hex Bolt', desc: 'M8 hex head bolt' },
      { id: 'hex-nut', name: 'Hex Nut', desc: 'M8 hex nut' },
      { id: 'washer', name: 'Flat Washer', desc: 'Standard flat washer' },
      { id: 'screw-socket', name: 'Socket Cap Screw', desc: 'Socket head cap screw' },
      { id: 'rivet', name: 'Rivet', desc: 'Blind pop rivet' },
    ],
  },
  {
    category: 'Structural',
    icon: '🏗️',
    parts: [
      { id: 'plate-rect', name: 'Rectangular Plate', desc: 'Flat rectangular plate', profile: true },
      { id: 'angle-bracket', name: 'L-Bracket', desc: '90° angle bracket', profile: true },
      { id: 'i-beam', name: 'I-Beam Section', desc: 'Structural I-beam', profile: true },
      { id: 'tube-round', name: 'Round Tube', desc: 'Hollow circular tube', profile: true },
      { id: 'tube-square', name: 'Square Tube', desc: 'Hollow square tube', profile: true },
    ],
  },
  {
    category: 'Mechanical',
    icon: '⚙️',
    parts: [
      { id: 'spur-gear', name: 'Spur Gear', desc: '24-tooth spur gear' },
      { id: 'shaft', name: 'Shaft', desc: 'Cylindrical shaft', profile: true },
      { id: 'bearing', name: 'Bearing', desc: 'Ball bearing housing' },
      { id: 'bushing', name: 'Bushing', desc: 'Cylindrical bushing' },
      { id: 'spring', name: 'Coil Spring', desc: 'Helical compression spring' },
      { id: 'pulley', name: 'Pulley', desc: 'V-belt pulley' },
    ],
  },
  {
    category: 'Piping',
    icon: '🔧',
    parts: [
      { id: 'pipe-straight', name: 'Straight Pipe', desc: 'Cylindrical pipe section', profile: true },
      { id: 'elbow-90', name: '90° Elbow', desc: 'Pipe elbow fitting' },
      { id: 'tee-fitting', name: 'Tee Fitting', desc: 'T-shaped pipe junction' },
      { id: 'flange', name: 'Flange', desc: 'Pipe flange connector' },
      { id: 'valve', name: 'Ball Valve', desc: 'Ball valve assembly' },
    ],
  },
  {
    category: 'Primitives',
    icon: '🧊',
    parts: [
      { id: 'prim-box', name: 'Box', desc: 'Rectangular box' },
      { id: 'prim-cylinder', name: 'Cylinder', desc: 'Solid cylinder' },
      { id: 'prim-sphere', name: 'Sphere', desc: 'Solid sphere' },
      { id: 'prim-cone', name: 'Cone', desc: 'Solid cone' },
      { id: 'prim-torus', name: 'Torus', desc: 'Ring / donut shape' },
    ],
  },
];

// Profile part IDs with their default lengths
const profileDefaults = {
  'plate-rect': 1.0,
  'angle-bracket': 0.4,
  'i-beam': 1.2,
  'tube-round': 1.0,
  'tube-square': 1.0,
  'shaft': 1.5,
  'pipe-straight': 1.0,
};

// Create a single part mesh/group by id
export function createPart(id, opts = {}) {
  const part = _buildPart(id, opts);
  // Tag profile parts with metadata for inline editing
  if (profileDefaults[id]) {
    const length = opts.length || profileDefaults[id];
    part.userData.profileId = id;
    part.userData.profileLength = length;
    // Append length to the root name
    const baseName = part.name.replace(/\s*\[[\d.]+m\]$/, '');
    part.name = `${baseName} [${length}m]`;
  }
  return part;
}

function _buildPart(id, opts = {}) {
  const len = opts.length || null;
  const actualLength = len || profileDefaults[id] || null;
  const m = (color = 0xb0b8c4) =>
    new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide });

  switch (id) {
    // ---- Fasteners ----
    case 'hex-bolt': {
      const g = new THREE.Group();
      g.name = 'Hex Bolt';
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 6), m(0x778899));
      head.name = 'Bolt Head';
      head.position.y = 0.04;
      g.add(head);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 16), m(0x8899aa));
      shaft.name = 'Bolt Shaft';
      shaft.position.y = -0.2;
      g.add(shaft);
      return g;
    }
    case 'hex-nut': {
      const shape = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const x = Math.cos(a) * 0.12, y = Math.sin(a) * 0.12;
        i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
      }
      shape.closePath();
      const hole = new THREE.Path();
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        i === 0 ? hole.moveTo(Math.cos(a) * 0.055, Math.sin(a) * 0.055) : hole.lineTo(Math.cos(a) * 0.055, Math.sin(a) * 0.055);
      }
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
      geo.center();
      const mesh = new THREE.Mesh(geo, m(0x778899));
      mesh.name = 'Hex Nut';
      return mesh;
    }
    case 'washer': {
      const geo = new THREE.RingGeometry(0.06, 0.14, 32);
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 32), m(0x8899aa));
      mesh.name = 'Flat Washer';
      mesh.rotation.x = Math.PI / 2;
      return mesh;
    }
    case 'screw-socket': {
      const g = new THREE.Group();
      g.name = 'Socket Cap Screw';
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 32), m(0x445566));
      head.name = 'Screw Head';
      head.position.y = 0.04;
      g.add(head);
      const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 6), m(0x334455));
      recess.name = 'Hex Recess';
      recess.position.y = 0.06;
      g.add(recess);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 16), m(0x667788));
      shaft.name = 'Screw Shaft';
      shaft.position.y = -0.175;
      g.add(shaft);
      return g;
    }
    case 'rivet': {
      const g = new THREE.Group();
      g.name = 'Rivet';
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), m(0x99aabb));
      head.name = 'Rivet Head';
      g.add(head);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 12), m(0x8899aa));
      pin.name = 'Rivet Pin';
      pin.position.y = -0.125;
      g.add(pin);
      return g;
    }

    // ---- Structural ----
    case 'plate-rect': {
      const l = len || 1.0;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(l, 0.06, 0.6), m(0x8899aa));
      mesh.name = 'Rectangular Plate';
      return mesh;
    }
    case 'angle-bracket': {
      const l = len || 0.4;
      const g = new THREE.Group();
      g.name = 'L-Bracket';
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, l), m(0x8899aa));
      h.name = 'Horizontal Leg';
      g.add(h);
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, l), m(0x8899aa));
      v.name = 'Vertical Leg';
      v.position.set(-0.27, 0.3, 0);
      g.add(v);
      return g;
    }
    case 'i-beam': {
      const l = len || 1.2;
      const g = new THREE.Group();
      g.name = 'I-Beam';
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, l), m(0x7788aa));
      top.name = 'Top Flange';
      top.position.y = 0.225;
      g.add(top);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, l), m(0x7788aa));
      bot.name = 'Bottom Flange';
      bot.position.y = -0.225;
      g.add(bot);
      const web = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, l), m(0x8899bb));
      web.name = 'Web';
      g.add(web);
      return g;
    }
    case 'tube-round': {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(0, 0, 0, 0), m()); // placeholder
      // Create a tube using lathe
      const l = len || 1.0;
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, l, 32, 1, true), m(0x8899aa));
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, l, 32, 1, true), m(0x8899aa));
      const cap1 = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.15, 32), m(0x8899aa));
      cap1.rotation.x = -Math.PI / 2; cap1.position.y = l / 2;
      const cap2 = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.15, 32), m(0x8899aa));
      cap2.rotation.x = Math.PI / 2; cap2.position.y = -l / 2;
      const g = new THREE.Group(); g.name = 'Round Tube';
      outer.name = 'Outer Wall'; inner.name = 'Inner Wall';
      cap1.name = 'Top Cap'; cap2.name = 'Bottom Cap';
      g.add(outer, inner, cap1, cap2);
      return g;
    }
    case 'tube-square': {
      const g = new THREE.Group();
      g.name = 'Square Tube';
      const l = len || 1.0;
      const outer = new THREE.Mesh(new THREE.BoxGeometry(0.3, l, 0.3), m(0x8899aa));
      outer.name = 'Outer Shell';
      g.add(outer);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.24, l + 0.02, 0.24), m(0x1a1d23));
      inner.name = 'Inner Void';
      g.add(inner);
      return g;
    }

    // ---- Mechanical ----
    case 'spur-gear': {
      const teeth = 24, radius = 0.4, toothSize = 0.04, thickness = 0.15;
      const shape = new THREE.Shape();
      for (let i = 0; i < teeth; i++) {
        const a1 = (i / teeth) * Math.PI * 2;
        const a2 = ((i + 0.3) / teeth) * Math.PI * 2;
        const a3 = ((i + 0.5) / teeth) * Math.PI * 2;
        const a4 = ((i + 0.8) / teeth) * Math.PI * 2;
        if (i === 0) shape.moveTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
        shape.lineTo(Math.cos(a2) * (radius + toothSize), Math.sin(a2) * (radius + toothSize));
        shape.lineTo(Math.cos(a3) * (radius + toothSize), Math.sin(a3) * (radius + toothSize));
        shape.lineTo(Math.cos(a4) * radius, Math.sin(a4) * radius);
      }
      shape.closePath();
      const hole = new THREE.Path();
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        i === 0 ? hole.moveTo(Math.cos(a) * 0.08, Math.sin(a) * 0.08) : hole.lineTo(Math.cos(a) * 0.08, Math.sin(a) * 0.08);
      }
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
      geo.center();
      const mesh = new THREE.Mesh(geo, m(0x99aabb));
      mesh.name = 'Spur Gear';
      return mesh;
    }
    case 'shaft': {
      const l = len || 1.5;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, l, 24), m(0x8899aa));
      mesh.name = 'Shaft';
      return mesh;
    }
    case 'bearing': {
      const g = new THREE.Group();
      g.name = 'Bearing';
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 16, 32), m(0x778899));
      outer.name = 'Outer Race';
      outer.rotation.x = Math.PI / 2;
      g.add(outer);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 16, 32), m(0x8899aa));
      inner.name = 'Inner Race';
      inner.rotation.x = Math.PI / 2;
      g.add(inner);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), m(0xaabbcc));
        ball.name = `Ball ${i + 1}`;
        ball.position.set(Math.cos(a) * 0.135, 0, Math.sin(a) * 0.135);
        g.add(ball);
      }
      return g;
    }
    case 'bushing': {
      const g = new THREE.Group();
      g.name = 'Bushing';
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 32, 1, true), m(0x99aa88));
      outer.name = 'Outer Shell';
      g.add(outer);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 32, 1, true), m(0xbbcc99));
      inner.name = 'Inner Bore';
      g.add(inner);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 32), m(0x8899aa));
      flange.name = 'Flange';
      flange.position.y = 0.15;
      g.add(flange);
      return g;
    }
    case 'spring': {
      const points = [];
      const coils = 6, r = 0.12, h = 0.6;
      for (let i = 0; i <= coils * 40; i++) {
        const t = i / (coils * 40);
        const a = t * coils * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a) * r, t * h - h / 2, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, coils * 40, 0.015, 8, false);
      const mesh = new THREE.Mesh(geo, m(0x88aa88));
      mesh.name = 'Coil Spring';
      return mesh;
    }
    case 'pulley': {
      const g = new THREE.Group();
      g.name = 'Pulley';
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 16, 32), m(0x8899aa));
      rim.name = 'Rim';
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), m(0x778899));
      disc.name = 'Disc';
      g.add(disc);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 24), m(0x667788));
      hub.name = 'Hub';
      g.add(hub);
      return g;
    }

    // ---- Piping ----
    case 'pipe-straight': {
      const l = len || 1.0;
      const g = new THREE.Group();
      g.name = 'Straight Pipe';
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, l, 32, 1, true), m(0x8899aa));
      outer.name = 'Pipe Wall';
      g.add(outer);
      const cap1 = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.1, 32), m(0x8899aa));
      cap1.rotation.x = -Math.PI / 2; cap1.position.y = l / 2; cap1.name = 'End Cap 1';
      const cap2 = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.1, 32), m(0x8899aa));
      cap2.rotation.x = Math.PI / 2; cap2.position.y = -l / 2; cap2.name = 'End Cap 2';
      g.add(cap1, cap2);
      return g;
    }
    case 'elbow-90': {
      const path = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, -0.3, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.3, 0, 0)
      );
      const geo = new THREE.TubeGeometry(path, 24, 0.08, 16, false);
      const mesh = new THREE.Mesh(geo, m(0x8899aa));
      mesh.name = '90° Elbow';
      return mesh;
    }
    case 'tee-fitting': {
      const g = new THREE.Group();
      g.name = 'Tee Fitting';
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 24), m(0x8899aa));
      main.name = 'Main Run';
      g.add(main);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 24), m(0x99aabb));
      branch.name = 'Branch';
      branch.rotation.z = Math.PI / 2;
      branch.position.set(0.15, 0, 0);
      g.add(branch);
      return g;
    }
    case 'flange': {
      const g = new THREE.Group();
      g.name = 'Flange';
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 32), m(0x778899));
      disc.name = 'Flange Disc';
      g.add(disc);
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 24), m(0x667788));
      bore.name = 'Bore';
      g.add(bore);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), m(0x334455));
        hole.name = `Bolt Hole ${i + 1}`;
        hole.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
        g.add(hole);
      }
      return g;
    }
    case 'valve': {
      const g = new THREE.Group();
      g.name = 'Ball Valve';
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 20), m(0x778899));
      body.name = 'Valve Body';
      g.add(body);
      const inPort = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 16), m(0x8899aa));
      inPort.name = 'Inlet';
      inPort.rotation.z = Math.PI / 2;
      inPort.position.x = -0.22;
      g.add(inPort);
      const outPort = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 16), m(0x8899aa));
      outPort.name = 'Outlet';
      outPort.rotation.z = Math.PI / 2;
      outPort.position.x = 0.22;
      g.add(outPort);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), m(0xcc4444));
      handle.name = 'Handle';
      handle.position.y = 0.2;
      g.add(handle);
      return g;
    }

    // ---- Primitives ----
    case 'prim-box': {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), m(0xb0b8c4));
      mesh.name = 'Box';
      return mesh;
    }
    case 'prim-cylinder': {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 32), m(0xb0b8c4));
      mesh.name = 'Cylinder';
      return mesh;
    }
    case 'prim-sphere': {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), m(0xb0b8c4));
      mesh.name = 'Sphere';
      return mesh;
    }
    case 'prim-cone': {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 32), m(0xb0b8c4));
      mesh.name = 'Cone';
      return mesh;
    }
    case 'prim-torus': {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 16, 32), m(0xb0b8c4));
      mesh.name = 'Torus';
      return mesh;
    }
    default: {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), m(0xb0b8c4));
      mesh.name = 'Unknown Part';
      return mesh;
    }
  }
}

// Generate demo 3D scenes for the CAD viewer
export function createDemoScene(type) {
  const group = new THREE.Group();
  group.name = type;

  switch (type) {
    case 'engine-block':
      return createEngineBlock();
    case 'gearbox':
      return createGearAssembly();
    case 'bracket':
      return createMountingBracket();
    default:
      return createMountingBracket();
  }
}

function mat(color = 0xb0b8c4) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide });
}

function createEngineBlock() {
  const group = new THREE.Group();
  group.name = 'Engine Assembly';

  // Block body
  const block = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.6, 1.4),
    mat(0x8899aa)
  );
  block.name = 'Engine Block';
  block.position.set(0, 0, 0);
  group.add(block);

  // Cylinders
  for (let i = 0; i < 4; i++) {
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.5, 24),
      mat(0x667788)
    );
    cylinder.name = `Cylinder ${i + 1}`;
    cylinder.position.set(-0.8 + i * 0.55, 1.0, 0);
    group.add(cylinder);

    // Piston
    const piston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.25, 24),
      mat(0xaabb99)
    );
    piston.name = `Piston ${i + 1}`;
    piston.position.set(-0.8 + i * 0.55, 0.6, 0);
    group.add(piston);
  }

  // Head
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.3, 1.4),
    mat(0x99aabb)
  );
  head.name = 'Cylinder Head';
  head.position.set(0, 1.3, 0);
  group.add(head);

  // Oil pan
  const pan = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.4, 1.2),
    mat(0x778899)
  );
  pan.name = 'Oil Pan';
  pan.position.set(0, -1.0, 0);
  group.add(pan);

  // Intake manifold
  const manifold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 2.0, 12),
    mat(0xbbaa88)
  );
  manifold.name = 'Intake Manifold';
  manifold.rotation.z = Math.PI / 2;
  manifold.position.set(0, 1.6, 0.4);
  group.add(manifold);

  // Exhaust
  const exhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 2.0, 12),
    mat(0xaa8866)
  );
  exhaust.name = 'Exhaust Manifold';
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(0, 1.6, -0.4);
  group.add(exhaust);

  // Bolts
  for (let i = 0; i < 8; i++) {
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6),
      mat(0x556677)
    );
    bolt.name = `Head Bolt ${i + 1}`;
    bolt.position.set(-1.0 + i * 0.28, 1.5, 0.55 * (i % 2 === 0 ? 1 : -1));
    group.add(bolt);
  }

  return group;
}

function createGearAssembly() {
  const group = new THREE.Group();
  group.name = 'Gear Assembly';

  function createGear(radius, teeth, thickness, name) {
    const shape = new THREE.Shape();
    const toothSize = 0.06;
    const segments = teeth;
    for (let i = 0; i < segments; i++) {
      const angle1 = (i / segments) * Math.PI * 2;
      const angle2 = ((i + 0.3) / segments) * Math.PI * 2;
      const angle3 = ((i + 0.5) / segments) * Math.PI * 2;
      const angle4 = ((i + 0.8) / segments) * Math.PI * 2;
      const r1 = radius;
      const r2 = radius + toothSize;

      if (i === 0) {
        shape.moveTo(Math.cos(angle1) * r1, Math.sin(angle1) * r1);
      }
      shape.lineTo(Math.cos(angle2) * r2, Math.sin(angle2) * r2);
      shape.lineTo(Math.cos(angle3) * r2, Math.sin(angle3) * r2);
      shape.lineTo(Math.cos(angle4) * r1, Math.sin(angle4) * r1);
    }
    shape.closePath();

    // Center hole
    const hole = new THREE.Path();
    for (let i = 0; i <= 32; i++) {
      const angle = (i / 32) * Math.PI * 2;
      const x = Math.cos(angle) * radius * 0.2;
      const y = Math.sin(angle) * radius * 0.2;
      if (i === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    shape.holes.push(hole);

    const extrudeSettings = { depth: thickness, bevelEnabled: false };
    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geometry.center();
    const mesh = new THREE.Mesh(geometry, mat(0x99aabb));
    mesh.name = name;
    return mesh;
  }

  // Main gear
  const gear1 = createGear(0.8, 24, 0.3, 'Drive Gear');
  gear1.position.set(0, 0, 0);
  group.add(gear1);

  // Secondary gear
  const gear2 = createGear(0.5, 16, 0.3, 'Driven Gear');
  gear2.position.set(1.4, 0, 0);
  group.add(gear2);

  // Small gear
  const gear3 = createGear(0.35, 12, 0.3, 'Idler Gear');
  gear3.position.set(1.4, 0.9, 0);
  group.add(gear3);

  // Shafts
  [
    { pos: [0, 0, 0], name: 'Drive Shaft' },
    { pos: [1.4, 0, 0], name: 'Output Shaft' },
    { pos: [1.4, 0.9, 0], name: 'Idler Shaft' },
  ].forEach(({ pos, name }) => {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.0, 16),
      mat(0x667788)
    );
    shaft.name = name;
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(...pos);
    group.add(shaft);
  });

  // Housing base
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 2.5, 0.15),
    mat(0x778899)
  );
  housing.name = 'Housing Plate';
  housing.position.set(0.7, 0.2, -0.35);
  group.add(housing);

  // Housing cover
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 2.5, 0.15),
    mat(0x8899aa)
  );
  cover.name = 'Cover Plate';
  cover.position.set(0.7, 0.2, 0.35);
  group.add(cover);

  return group;
}

function createMountingBracket() {
  const group = new THREE.Group();
  group.name = 'Mounting Bracket';

  // Base plate
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.15, 1.2),
    mat(0x8899aa)
  );
  base.name = 'Base Plate';
  base.position.set(0, 0, 0);
  group.add(base);

  // Vertical wall
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 1.5, 1.2),
    mat(0x8899aa)
  );
  wall.name = 'Vertical Wall';
  wall.position.set(-0.925, 0.75, 0);
  group.add(wall);

  // Gusset / rib
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0);
  gussetShape.lineTo(1.0, 0);
  gussetShape.lineTo(0, 1.0);
  gussetShape.closePath();

  const gussetGeom = new THREE.ExtrudeGeometry(gussetShape, { depth: 0.12, bevelEnabled: false });
  const gusset1 = new THREE.Mesh(gussetGeom, mat(0x7788aa));
  gusset1.name = 'Gusset Left';
  gusset1.position.set(-0.85, 0.08, -0.45);
  group.add(gusset1);

  const gusset2 = new THREE.Mesh(gussetGeom.clone(), mat(0x7788aa));
  gusset2.name = 'Gusset Right';
  gusset2.position.set(-0.85, 0.08, 0.33);
  group.add(gusset2);

  // Mounting holes
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.025, 8, 24),
      mat(0x556677)
    );
    ring.name = `Mounting Hole ${i + 1}`;
    ring.rotation.x = Math.PI / 2;
    ring.position.set(
      i < 2 ? -0.6 : 0.6,
      0.08,
      i % 2 === 0 ? -0.4 : 0.4
    );
    group.add(ring);
  }

  // Top mounting plate
  const topPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.6, 0.8),
    mat(0x99aabb)
  );
  topPlate.name = 'Top Mount';
  topPlate.position.set(-0.925, 1.5, 0);
  group.add(topPlate);

  // Bolts
  for (let i = 0; i < 2; i++) {
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6),
      mat(0x445566)
    );
    bolt.name = `Bolt ${i + 1}`;
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(-1.05, 1.4 + i * 0.2, 0);
    group.add(bolt);
  }

  return group;
}
