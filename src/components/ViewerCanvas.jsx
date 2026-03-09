import React, { useRef, useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, TransformControls, GizmoHelper, GizmoViewport, Grid, Environment, Html } from '@react-three/drei';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader';
import { createDemoScene, createPart } from '../utils/demoModels';

// ========== Model Loader Component ==========
function ModelLoader({ url, viewMode, clipping, exploded, selectedPart, onSelectPart, onModelLoaded, activeTool, onTransformDragging, onTransformUpdate, unitSystem }) {
  const groupRef = useRef();
  const transformRef = useRef();
  const orbitRef = useThree((state) => state.controls);
  const [model, setModel] = useState(null);
  const [selectedObject, setSelectedObject] = useState(null);
  const { scene } = useThree();

  // Find the selected object (mesh or group) in the model
  useEffect(() => {
    if (!model || !selectedPart) { setSelectedObject(null); return; }
    let found = null;
    model.traverse((child) => {
      if (child.name === selectedPart || child.uuid === selectedPart) {
        found = child;
      }
    });
    setSelectedObject(found);
  }, [model, selectedPart]);

  // Disable orbit controls while dragging transform gizmo
  useEffect(() => {
    const controls = transformRef.current;
    if (!controls) return;
    const onDragStart = () => onTransformDragging(true);
    const onDragEnd = () => onTransformDragging(false);
    controls.addEventListener('dragging-changed', (e) => {
      if (e.value) onDragStart(); else onDragEnd();
    });
  }, [selectedObject, activeTool, onTransformDragging]);

  useEffect(() => {
    if (!url) return;

    function tagModelMeshes(obj) {
      obj.traverse((child) => {
        if (child.isMesh) child.userData.isModel = true;
      });
    }

    // Handle demo models
    if (url.startsWith('demo:')) {
      const type = url.replace('demo:', '');
      const demoGroup = createDemoScene(type);
      tagModelMeshes(demoGroup);
      setModel(demoGroup);
      // Build tree and stats for demo
      let vertices = 0;
      let faces = 0;
      const buildTree = (node) => {
        const item = { name: node.name || node.type, type: node.isMesh ? 'mesh' : 'group', children: [] };
        if (node.isMesh && node.geometry) {
          const g = node.geometry;
          vertices += g.attributes.position ? g.attributes.position.count : 0;
          faces += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        }
        node.children.forEach((c) => item.children.push(buildTree(c)));
        return item;
      };
      const tree = [buildTree(demoGroup)];
      onModelLoaded({ tree, stats: { vertices, faces }, url });
      return;
    }

    const ext = url.split('.').pop().toLowerCase();
    let loader;

    switch (ext) {
      case 'stl':
        loader = new STLLoader();
        loader.load(url, (geometry) => {
          geometry.computeVertexNormals();
          geometry.center();
          const mesh = new THREE.Mesh(geometry);
          mesh.name = 'STL Model';
          mesh.userData.isModel = true;
          const group = new THREE.Group();
          group.add(mesh);
          setModel(group);
          reportStats(geometry, 'STL Model', url);
        });
        break;
      case 'obj':
        loader = new OBJLoader();
        loader.load(url, (obj) => {
          centerGroup(obj);
          tagModelMeshes(obj);
          setModel(obj);
          reportTreeAndStats(obj, url);
        });
        break;
      case 'glb':
      case 'gltf':
        loader = new GLTFLoader();
        loader.load(url, (gltf) => {
          centerGroup(gltf.scene);
          tagModelMeshes(gltf.scene);
          setModel(gltf.scene);
          reportTreeAndStats(gltf.scene, url);
        });
        break;
      case 'ply':
        loader = new PLYLoader();
        loader.load(url, (geometry) => {
          geometry.computeVertexNormals();
          geometry.center();
          const mesh = new THREE.Mesh(geometry);
          mesh.name = 'PLY Model';
          mesh.userData.isModel = true;
          const group = new THREE.Group();
          group.add(mesh);
          setModel(group);
          reportStats(geometry, 'PLY Model', url);
        });
        break;
      default:
        console.warn('Unsupported format:', ext);
    }

    function centerGroup(obj) {
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      obj.position.sub(center);
    }

    function reportStats(geometry, name, fileUrl) {
      const stats = {
        vertices: geometry.attributes.position ? geometry.attributes.position.count : 0,
        faces: geometry.index ? geometry.index.count / 3 : (geometry.attributes.position ? geometry.attributes.position.count / 3 : 0),
      };
      const tree = [{ name, type: 'mesh', children: [] }];
      onModelLoaded({ tree, stats, url: fileUrl });
    }

    function reportTreeAndStats(obj, fileUrl) {
      let vertices = 0;
      let faces = 0;
      const buildTree = (node) => {
        const item = { name: node.name || node.type, type: node.isMesh ? 'mesh' : 'group', children: [] };
        if (node.isMesh && node.geometry) {
          const g = node.geometry;
          vertices += g.attributes.position ? g.attributes.position.count : 0;
          faces += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        }
        node.children.forEach((c) => {
          item.children.push(buildTree(c));
        });
        return item;
      };
      const tree = [buildTree(obj)];
      onModelLoaded({ tree, stats: { vertices, faces }, url: fileUrl });
    }
  }, [url, onModelLoaded]);

  // Helper: check if a mesh belongs to the selected object (or is the selected object)
  const isPartOfSelection = useCallback((mesh) => {
    if (!selectedPart) return false;
    // Direct match
    if (mesh.name === selectedPart || mesh.uuid === selectedPart) return true;
    // Walk up parents to see if any ancestor is the selected group
    let p = mesh.parent;
    while (p) {
      if (p.name === selectedPart || p.uuid === selectedPart) return true;
      p = p.parent;
    }
    return false;
  }, [selectedPart]);

  // Apply materials
  useEffect(() => {
    if (!model) return;
    const isTransforming = activeTool === 'move' || activeTool === 'rotate';
    model.traverse((child) => {
      if (child.isMesh) {
        const isSelected = isPartOfSelection(child);
        switch (viewMode) {
          case 'wireframe':
            child.material = new THREE.MeshBasicMaterial({
              color: isSelected ? (isTransforming ? 0x00e5ff : 0x4c9aff) : 0x6b7080,
              wireframe: true,
              transparent: isSelected,
              opacity: isSelected ? (isTransforming ? 0.6 : 0.8) : 1,
            });
            break;
          case 'xray':
            child.material = new THREE.MeshPhongMaterial({
              color: isSelected ? (isTransforming ? 0x00e5ff : 0x4c9aff) : 0x8899aa,
              transparent: true,
              opacity: isSelected ? (isTransforming ? 0.2 : 0.25) : 0.3,
              depthWrite: false,
              side: THREE.DoubleSide,
            });
            break;
          default:
            if (isSelected) {
              child.material = new THREE.MeshStandardMaterial({
                color: isTransforming ? 0x00e5ff : 0x4c9aff,
                metalness: 0.15,
                roughness: 0.4,
                transparent: true,
                opacity: isTransforming ? 0.5 : 0.7,
                side: THREE.DoubleSide,
                emissive: isTransforming ? 0x00e5ff : 0x4c9aff,
                emissiveIntensity: isTransforming ? 0.3 : 0.15,
              });
            } else {
              child.material = new THREE.MeshStandardMaterial({
                color: 0xb0b8c4,
                metalness: 0.25,
                roughness: 0.6,
                side: THREE.DoubleSide,
              });
            }
        }
      }
    });
  }, [model, viewMode, selectedPart, activeTool, isPartOfSelection]);

  // Clipping planes
  useEffect(() => {
    if (!model) return;
    const planes = [];
    if (clipping.enabled) {
      if (clipping.x !== 0) planes.push(new THREE.Plane(new THREE.Vector3(clipping.x > 0 ? -1 : 1, 0, 0), Math.abs(clipping.x)));
      if (clipping.y !== 0) planes.push(new THREE.Plane(new THREE.Vector3(0, clipping.y > 0 ? -1 : 1, 0), Math.abs(clipping.y)));
      if (clipping.z !== 0) planes.push(new THREE.Plane(new THREE.Vector3(0, 0, clipping.z > 0 ? -1 : 1), Math.abs(clipping.z)));
    }
    model.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.clippingPlanes = planes;
        child.material.clipShadows = true;
        child.material.needsUpdate = true;
      }
    });
  }, [model, clipping]);

  // Exploded view
  useEffect(() => {
    if (!model || exploded === 0) {
      if (model) {
        model.traverse((child) => {
          if (child.isMesh && child.userData.originalPosition) {
            child.position.copy(child.userData.originalPosition);
          }
        });
      }
      return;
    }
    const center = new THREE.Vector3();
    const box = new THREE.Box3().setFromObject(model);
    box.getCenter(center);
    model.traverse((child) => {
      if (child.isMesh) {
        if (!child.userData.originalPosition) {
          child.userData.originalPosition = child.position.clone();
        }
        const meshCenter = new THREE.Vector3();
        new THREE.Box3().setFromObject(child).getCenter(meshCenter);
        const dir = meshCenter.sub(center).normalize();
        child.position.copy(child.userData.originalPosition).addScaledVector(dir, exploded);
      }
    });
  }, [model, exploded]);

  // Click handler — select the nearest named group parent (or the mesh itself)
  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      if (!e.object) return;
      // Walk up from the clicked mesh to find the nearest named Group
      // that is a direct child of the root model
      let target = e.object;
      while (target && target.parent && target.parent !== model) {
        if (target.parent.isGroup && target.parent.name) {
          target = target.parent;
        } else {
          break;
        }
      }
      onSelectPart(target.name || target.uuid);
    },
    [onSelectPart, model]
  );

  // Report selected object's transform values every frame
  useFrame(() => {
    if (selectedObject && (activeTool === 'move' || activeTool === 'rotate')) {
      onTransformUpdate({
        px: +selectedObject.position.x.toFixed(3),
        py: +selectedObject.position.y.toFixed(3),
        pz: +selectedObject.position.z.toFixed(3),
        rx: +(THREE.MathUtils.radToDeg(selectedObject.rotation.x)).toFixed(1),
        ry: +(THREE.MathUtils.radToDeg(selectedObject.rotation.y)).toFixed(1),
        rz: +(THREE.MathUtils.radToDeg(selectedObject.rotation.z)).toFixed(1),
      });
    }
  });

  // Allow external code to apply exact transform values
  useEffect(() => {
    window.__applyTransform = (field, value) => {
      if (!selectedObject) return;
      if (field.startsWith('p')) {
        const axis = field[1];
        selectedObject.position[axis] = value;
      } else if (field.startsWith('r')) {
        const axis = field[1];
        selectedObject.rotation[axis] = THREE.MathUtils.degToRad(value);
      }
    };
    return () => { window.__applyTransform = null; };
  }, [selectedObject]);

  // Allow adding parts from the Parts Library
  useEffect(() => {
    window.__addPartToScene = (partId, opts) => {
      if (!model) return;
      // Collect all existing names in the scene
      const existingNames = new Set();
      model.traverse((child) => { if (child.name) existingNames.add(child.name); });

      const makeUnique = (name) => {
        if (!name || !existingNames.has(name)) {
          if (name) existingNames.add(name);
          return name;
        }
        // Strip existing trailing number suffix like "Bolt (2)"
        const base = name.replace(/\s*\(\d+\)$/, '');
        let i = 2;
        while (existingNames.has(`${base} (${i})`)) i++;
        const unique = `${base} (${i})`;
        existingNames.add(unique);
        return unique;
      };

      const part = createPart(partId, opts);
      part.traverse((child) => {
        if (child.isMesh) child.userData.isModel = true;
        child.name = makeUnique(child.name);
      });      // Offset new parts slightly so they don't overlap
      part.position.set(
        (Math.random() - 0.5) * 2,
        0.5 + Math.random() * 0.5,
        (Math.random() - 0.5) * 2
      );
      model.add(part);
      // Rebuild tree
      let vertices = 0, faces = 0;
      const buildTree = (node) => {
        const item = { name: node.name || node.type, type: node.isMesh ? 'mesh' : 'group', children: [] };
        if (node.isMesh && node.geometry) {
          const g = node.geometry;
          vertices += g.attributes.position ? g.attributes.position.count : 0;
          faces += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        }
        node.children.forEach((c) => item.children.push(buildTree(c)));
        return item;
      };
      const tree = [buildTree(model)];
      onModelLoaded({ tree, stats: { vertices, faces }, url });
    };
    return () => { window.__addPartToScene = null; };
  }, [model, url, onModelLoaded]);

  const transformMode = activeTool === 'move' ? 'translate' : activeTool === 'rotate' ? 'rotate' : null;

  // Unit helpers
  const isImperial = unitSystem === 'imperial';
  const unitLabel = isImperial ? 'in' : 'm';
  const metersToDisplay = (m) => isImperial ? (m * 39.3701).toFixed(2) : String(m);
  const displayToMeters = (v) => isImperial ? parseFloat(v) / 39.3701 : parseFloat(v);

  // Profile inline editing state
  const isProfile = selectedObject && selectedObject.userData?.profileId;
  const [editLength, setEditLength] = useState('');
  useEffect(() => {
    if (isProfile) {
      setEditLength(metersToDisplay(selectedObject.userData.profileLength));
    }
  }, [selectedObject, isProfile, unitSystem]);

  const handleLengthChange = useCallback((newLen) => {
    if (!selectedObject || !selectedObject.userData?.profileId) return;
    const displayVal = parseFloat(newLen);
    if (isNaN(displayVal) || displayVal <= 0) return;
    const length = isImperial ? displayVal / 39.3701 : displayVal;

    const partId = selectedObject.userData.profileId;
    const pos = selectedObject.position.clone();
    const rot = selectedObject.rotation.clone();
    const parentObj = selectedObject.parent;
    if (!parentObj) return;

    // Remove old part
    parentObj.remove(selectedObject);
    // Dispose old geometries
    selectedObject.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose();
        child.material?.dispose();
      }
    });

    // Create new part with updated length
    const newPart = createPart(partId, { length });
    newPart.traverse((child) => {
      if (child.isMesh) child.userData.isModel = true;
    });

    // Preserve unique name base
    const baseName = selectedObject.name.replace(/\s*\[[\d.]+m\]$/, '').replace(/\s*\(\d+\)$/, '');
    // Collect existing names
    const existingNames = new Set();
    parentObj.traverse((c) => { if (c.name) existingNames.add(c.name); });
    let finalName = `${baseName} [${length}m]`;
    if (existingNames.has(finalName)) {
      let i = 2;
      while (existingNames.has(`${baseName} (${i}) [${length}m]`)) i++;
      finalName = `${baseName} (${i}) [${length}m]`;
    }
    newPart.name = finalName;

    newPart.position.copy(pos);
    newPart.rotation.copy(rot);
    parentObj.add(newPart);

    // Rebuild tree
    let vertices = 0, faces = 0;
    const root = model || parentObj;
    const buildTree = (node) => {
      const item = { name: node.name || node.type, type: node.isMesh ? 'mesh' : 'group', children: [] };
      if (node.isMesh && node.geometry) {
        const g = node.geometry;
        vertices += g.attributes.position ? g.attributes.position.count : 0;
        faces += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
      }
      node.children.forEach((c) => item.children.push(buildTree(c)));
      return item;
    };
    const tree = [buildTree(root)];
    onModelLoaded({ tree, stats: { vertices, faces }, url });
    onSelectPart(newPart.name);
  }, [selectedObject, model, url, onModelLoaded, onSelectPart, isImperial]);

  if (!model) return null;

  // Compute position for the Html overlay
  const profilePos = isProfile && selectedObject ? (() => {
    const box = new THREE.Box3().setFromObject(selectedObject);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return [center.x + size.x / 2 + 0.15, center.y + size.y / 2, center.z];
  })() : null;

  return (
    <>
      <primitive
        ref={groupRef}
        object={model}
        onClick={handleClick}
      />
      {selectedObject && transformMode && (
        <TransformControls
          ref={transformRef}
          object={selectedObject}
          mode={transformMode}
          size={0.7}
        />
      )}
      {isProfile && !transformMode && profilePos && (
        <Html position={profilePos} center={false} style={{ pointerEvents: 'auto' }}>
          <div className="profile-edit-popup" onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
            <label className="profile-edit-label">Length ({unitLabel})</label>
            <input
              type="number"
              className="profile-edit-input"
              value={editLength}
              onChange={(e) => setEditLength(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleLengthChange(editLength); }}
              min="0.01"
              step="0.1"
            />
            <button className="profile-edit-apply" onClick={() => handleLengthChange(editLength)}>Apply</button>
          </div>
        </Html>
      )}
    </>
  );
}

// ========== Annotations Component ==========
function Annotations({ annotations }) {
  return annotations.map((ann, i) => (
    <Html key={i} position={[ann.x, ann.y, ann.z]} center>
      <div
        style={{
          background: 'rgba(76, 154, 255, 0.9)',
          color: 'white',
          padding: '4px 8px',
          borderRadius: 4,
          fontSize: 11,
          fontWeight: 500,
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        }}
      >
        {ann.text}
      </div>
    </Html>
  ));
}

// ========== Measurement Line ==========
function MeasurementLine({ start, end, unitSystem }) {
  const points = useMemo(() => [new THREE.Vector3(...start), new THREE.Vector3(...end)], [start, end]);
  const geom = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);
  const dist = useMemo(() => new THREE.Vector3(...start).distanceTo(new THREE.Vector3(...end)), [start, end]);
  const mid = useMemo(
    () => new THREE.Vector3(...start).add(new THREE.Vector3(...end)).multiplyScalar(0.5),
    [start, end]
  );
  const distLabel = unitSystem === 'imperial'
    ? `${(dist * 39.3701).toFixed(2)} in`
    : `${dist.toFixed(3)} m`;

  return (
    <>
      <line geometry={geom}>
        <lineBasicMaterial color="#ffab00" linewidth={2} />
      </line>
      <Html position={mid} center>
        <div
          style={{
            background: 'rgba(255, 171, 0, 0.9)',
            color: '#1a1d23',
            padding: '2px 6px',
            borderRadius: 3,
            fontSize: 10,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          {distLabel}
        </div>
      </Html>
    </>
  );
}

// ========== Interaction Handler ==========
function InteractionHandler({ activeTool, onAddAnnotation, measurements, setMeasurements, measureStart, setMeasureStart }) {
  const { raycaster, camera, scene, gl } = useThree();

  useEffect(() => {
    const handleClick = (event) => {
      const rect = gl.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);
      const hit = intersects.find((i) => i.object.isMesh);

      if (!hit) return;

      if (activeTool === 'annotate') {
        const text = prompt('Enter annotation text:');
        if (text && text.trim()) {
          onAddAnnotation({ x: hit.point.x, y: hit.point.y, z: hit.point.z, text: text.trim() });
        }
      } else if (activeTool === 'measure') {
        if (!measureStart) {
          setMeasureStart([hit.point.x, hit.point.y, hit.point.z]);
        } else {
          setMeasurements((prev) => [...prev, { start: measureStart, end: [hit.point.x, hit.point.y, hit.point.z] }]);
          setMeasureStart(null);
        }
      }
    };

    if (activeTool === 'annotate' || activeTool === 'measure') {
      gl.domElement.addEventListener('dblclick', handleClick);
      return () => gl.domElement.removeEventListener('dblclick', handleClick);
    }
  }, [activeTool, camera, raycaster, scene, gl, onAddAnnotation, measureStart, setMeasureStart, setMeasurements]);

  return null;
}

// ========== Camera Controller ==========
function CameraController({ cameraView, onCameraViewReset, modelUrl }) {
  const { camera, scene } = useThree();
  useEffect(() => {
    if (!cameraView) return;

    if (cameraView === 'fitAll') {
      const box = new THREE.Box3();
      scene.traverse((child) => {
        if (child.isMesh && child.geometry && child.userData.isModel) {
          box.expandByObject(child);
        }
      });
      if (!box.isEmpty()) {
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = camera.fov * (Math.PI / 180);
        const dist = maxDim / (2 * Math.tan(fov / 2)) * 1.2;
        // Keep current viewing direction, just adjust distance
        const dir = camera.position.clone().sub(center).normalize();
        camera.position.copy(center).addScaledVector(dir, dist);
        camera.lookAt(center);
        camera.updateProjectionMatrix();
      }
      onCameraViewReset();
      return;
    }

    const d = 5;
    const views = {
      front: [0, 0, d],
      back: [0, 0, -d],
      top: [0, d, 0],
      bottom: [0, -d, 0],
      left: [-d, 0, 0],
      right: [d, 0, 0],
      iso: [d * 0.7, d * 0.7, d * 0.7],
    };
    const pos = views[cameraView];
    if (pos) {
      camera.position.set(...pos);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }
    onCameraViewReset();
  }, [cameraView, camera, scene, onCameraViewReset]);

  // Auto-fit on model load
  useEffect(() => {
    if (modelUrl) {
      camera.position.set(4, 3, 4);
      camera.lookAt(0, 0, 0);
    }
  }, [modelUrl, camera]);

  return null;
}

// ========== Scale Reporter ==========
function ScaleReporter({ onScaleUpdate }) {
  const { camera, gl } = useThree();
  const lastRef = useRef(0);
  useFrame(() => {
    const dist = camera.position.length();
    // Only update when distance changes meaningfully (avoid spam)
    if (Math.abs(dist - lastRef.current) / (lastRef.current || 1) < 0.01) return;
    lastRef.current = dist;
    // Compute world units visible across the canvas height
    const vFov = camera.fov * (Math.PI / 180);
    const heightInWorld = 2 * dist * Math.tan(vFov / 2);
    const canvasHeight = gl.domElement.clientHeight;
    const worldPerPixel = heightInWorld / canvasHeight;
    onScaleUpdate(worldPerPixel);
  });
  return null;
}

// ========== Main Viewer Canvas ==========
export default function ViewerCanvas({
  modelUrl,
  viewMode,
  activeTool,
  clipping,
  exploded,
  selectedPart,
  onSelectPart,
  onModelLoaded,
  annotations,
  onAddAnnotation,
  cameraView,
  onCameraViewReset,
  theme,
  unitSystem,
}) {
  const [measurements, setMeasurements] = useState([]);
  const [measureStart, setMeasureStart] = useState(null);
  const [transformDragging, setTransformDragging] = useState(false);
  const [transformValues, setTransformValues] = useState({ px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 });
  const transformValuesRef = useRef(transformValues);
  const [scaleWorldPerPx, setScaleWorldPerPx] = useState(0);

  const handleTransformUpdate = useCallback((vals) => {
    // Only update state if values actually changed to avoid re-render spam
    const prev = transformValuesRef.current;
    if (prev.px !== vals.px || prev.py !== vals.py || prev.pz !== vals.pz ||
        prev.rx !== vals.rx || prev.ry !== vals.ry || prev.rz !== vals.rz) {
      transformValuesRef.current = vals;
      setTransformValues(vals);
    }
  }, []);

  return (
    <>
      <Canvas
        className="viewer-canvas"
        camera={{ position: [4, 3, 4], fov: 50, near: 0.01, far: 1000 }}
        gl={{ antialias: true, localClippingEnabled: true, preserveDrawingBuffer: true }}
        onPointerMissed={() => onSelectPart(null)}
      >
        <color attach="background" args={[theme === 'light' ? '#e8eaed' : '#1a1d23']} />
        <ambientLight intensity={theme === 'light' ? 0.6 : 0.4} />
        <directionalLight position={[8, 12, 8]} intensity={theme === 'light' ? 1.0 : 0.8} castShadow />
        <directionalLight position={[-4, -4, -6]} intensity={theme === 'light' ? 0.4 : 0.3} />
        <hemisphereLight args={['#6b8cce', '#3a2d1e', 0.3]} />

        <Suspense fallback={null}>
          {modelUrl && (
            <ModelLoader
              url={modelUrl}
              viewMode={viewMode}
              clipping={clipping}
              exploded={exploded}
              selectedPart={selectedPart}
              onSelectPart={onSelectPart}
              onModelLoaded={onModelLoaded}
              activeTool={activeTool}
              onTransformDragging={setTransformDragging}
              onTransformUpdate={handleTransformUpdate}
              unitSystem={unitSystem}
            />
          )}
        </Suspense>

        <Annotations annotations={annotations} />

        {measurements.map((m, i) => (
          <MeasurementLine key={i} start={m.start} end={m.end} unitSystem={unitSystem} />
        ))}

        <Grid
          args={[50, 50]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor={theme === 'light' ? '#c8ccd2' : '#2a2e37'}
          sectionSize={5}
          sectionColor={theme === 'light' ? '#a8adb5' : '#383c46'}
          fadeDistance={25}
          fadeStrength={1}
          infiniteGrid
          position={[0, -0.01, 0]}
        />

        <OrbitControls
          makeDefault
          enablePan={activeTool === 'pan' || activeTool === 'orbit'}
          enableZoom={true}
          enableRotate={activeTool !== 'pan'}
          dampingFactor={0.08}
          enableDamping
          enabled={!transformDragging}
        />

        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport labelColor="white" axisHeadScale={0.8} />
        </GizmoHelper>

        <InteractionHandler
          activeTool={activeTool}
          onAddAnnotation={onAddAnnotation}
          measurements={measurements}
          setMeasurements={setMeasurements}
          measureStart={measureStart}
          setMeasureStart={setMeasureStart}
        />

        <CameraController
          cameraView={cameraView}
          onCameraViewReset={onCameraViewReset}
          modelUrl={modelUrl}
        />

        <ScaleReporter onScaleUpdate={setScaleWorldPerPx} />
      </Canvas>

      {/* Scale Bar */}
      {scaleWorldPerPx > 0 && (() => {
        const barPx = 100;
        const worldLen = scaleWorldPerPx * barPx;
        // Pick a nice round metric value
        const niceSteps = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
        let niceMetric = niceSteps[niceSteps.length - 1];
        for (const s of niceSteps) {
          if (s >= worldLen * 0.4 && s <= worldLen * 1.2) { niceMetric = s; break; }
        }
        const actualBarPx = (niceMetric / scaleWorldPerPx);
        const metricLabel = niceMetric >= 1 ? `${niceMetric} m` : niceMetric >= 0.01 ? `${(niceMetric * 100).toFixed(0)} cm` : `${(niceMetric * 1000).toFixed(0)} mm`;
        const inches = niceMetric * 39.3701;
        const imperialLabel = inches >= 36 ? `${(inches / 36).toFixed(1)} yd` : inches >= 12 ? `${(inches / 12).toFixed(1)} ft` : `${inches.toFixed(1)} in`;
        const primaryLabel = unitSystem === 'imperial' ? imperialLabel : metricLabel;
        const secondaryLabel = unitSystem === 'imperial' ? metricLabel : imperialLabel;
        return (
          <div className="scale-bar">
            <div className="scale-bar-line" style={{ width: actualBarPx }} />
            <div className="scale-bar-labels">
              <span>{primaryLabel}</span>
              <span>{secondaryLabel}</span>
            </div>
          </div>
        );
      })()}

      {/* View Cube Buttons */}
      <div className="view-cube">
        {['Front', 'Back', 'Top', 'Bot', 'Left', 'Right', 'Iso'].map((v) => (
          <button
            key={v}
            onClick={() => {
              const map = { Front: 'front', Back: 'back', Top: 'top', Bot: 'bottom', Left: 'left', Right: 'right', Iso: 'iso' };
              // Trigger camera view through parent
              if (window.__setCameraView) window.__setCameraView(map[v]);
            }}
            title={v}
          >
            {v.slice(0, 2)}
          </button>
        ))}
      </div>

      {/* Empty state */}
      {!modelUrl && (
        <div className="viewer-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          <p>No model loaded</p>
          <span className="upload-hint">Click "Open File" to load a 3D model</span>
        </div>
      )}

      {/* Clipping panel */}
      {activeTool === 'clip' && (
        <div className="clipping-panel">
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>
            Section Clipping
          </div>
          {['x', 'y', 'z'].map((axis) => (
            <div key={axis} className="slider-row">
              <span className="slider-label">{axis.toUpperCase()}</span>
              <input
                type="range"
                min="-5"
                max="5"
                step="0.1"
                value={clipping[axis]}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  // This would need to be wired through props - simplified for now
                  window.__setClipping?.({ ...clipping, enabled: true, [axis]: val });
                }}
              />
              <span className="slider-value">{clipping[axis].toFixed(1)}</span>
            </div>
          ))}
        </div>
      )}



      {/* Measure hint */}
      {activeTool === 'measure' && (
        <div className="clipping-panel" style={{ bottom: 12, left: 12 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {measureStart ? '🎯 Double-click second point to measure' : '📏 Double-click a surface to start measuring'}
          </div>
        </div>
      )}

      {/* Move/Rotate panel with exact input */}
      {(activeTool === 'move' || activeTool === 'rotate') && (() => {
        const isImp = unitSystem === 'imperial';
        const posScale = isImp ? 39.3701 : 1;
        const posUnit = isImp ? 'in' : 'm';
        return (
        <div className="transform-panel">
          <div className="transform-panel-header">
            {activeTool === 'move' ? '↔️ Move' : '🔄 Rotate'}
          </div>
          <div className="transform-panel-hint">
            {selectedPart
              ? (activeTool === 'move' ? 'Drag arrows or type exact values' : 'Drag rings or type exact values')
              : 'Click a part to select it first'}
          </div>
          {selectedPart && (
            <div className="transform-inputs">
              {activeTool === 'move' ? (
                <>
                  {['x', 'y', 'z'].map((axis) => (
                    <div key={axis} className="transform-input-row">
                      <span className={`transform-axis-label axis-${axis}`}>{axis.toUpperCase()} ({posUnit})</span>
                      <input
                        type="number"
                        step={isImp ? '0.5' : '0.1'}
                        value={Math.round(transformValues[`p${axis}`] * posScale * 100) / 100}
                        onChange={(e) => {
                          const displayVal = parseFloat(e.target.value) || 0;
                          const internalVal = displayVal / posScale;
                          setTransformValues((prev) => ({ ...prev, [`p${axis}`]: internalVal }));
                          window.__applyTransform?.(`p${axis}`, internalVal);
                        }}
                      />
                    </div>
                  ))}
                </>
              ) : (
                <>  
                  {['x', 'y', 'z'].map((axis) => (
                    <div key={axis} className="transform-input-row">
                      <span className={`transform-axis-label axis-${axis}`}>{axis.toUpperCase()}°</span>
                      <input
                        type="number"
                        step="1"
                        value={transformValues[`r${axis}`]}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setTransformValues((prev) => ({ ...prev, [`r${axis}`]: val }));
                          window.__applyTransform?.(`r${axis}`, val);
                        }}
                      />
                    </div>
                  ))}
                </>
              )}
              <button
                className="transform-reset-btn"
                onClick={() => {
                  if (activeTool === 'move') {
                    ['x', 'y', 'z'].forEach((a) => window.__applyTransform?.(`p${a}`, 0));
                  } else {
                    ['x', 'y', 'z'].forEach((a) => window.__applyTransform?.(`r${a}`, 0));
                  }
                }}
              >
                Reset {activeTool === 'move' ? 'Position' : 'Rotation'}
              </button>
            </div>
          )}
        </div>
        );
      })()}
    </>
  );
}
