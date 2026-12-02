import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const ease = (from, to, value) => THREE.MathUtils.smoothstep(value, from, to)

export async function startScene(canvas, url, progress, onPercent) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment()).texture
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(url, (event) => event.total && onPercent(Math.round((event.loaded / event.total) * 100)))

  // Whatever size the model was made at, make its longest side 4 units and stand it on the floor.
  const car = new THREE.Group()
  const model = gltf.scene
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  const centre = box.getCenter(new THREE.Vector3())
  const scale = 4 / Math.max(size.x, size.z)
  model.scale.setScalar(scale)
  model.position.set(-centre.x * scale, -box.min.y * scale, -centre.z * scale)
  // Cars are made facing different ways: turn the long side onto z, the direction treated as forward.
  const turned = new THREE.Group()
  turned.add(model)
  if (size.x > size.z) turned.rotation.y = Math.PI / 2
  car.add(turned)
  model.traverse((part) => {
    if (part.isMesh) part.castShadow = true
    // The sample model's plate carries the Khronos logo: hide it rather than show someone else's mark.
    if (/licen[sc]e/i.test(part.name)) part.visible = false
  })
  scene.add(car)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.6 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  // Soft studio light: a wide, gentle overhead light plus a low fill, instead of one hard cold spotlight.
  const top = new THREE.SpotLight(0xf4f1ea, 0, 24, 0.9, 1, 1.5)
  top.position.set(0, 7, 0.5)
  top.castShadow = true
  top.shadow.mapSize.set(1024, 1024)
  top.shadow.radius = 6
  scene.add(top)
  const fill = new THREE.HemisphereLight(0xe8eef5, 0x1a1c20, 0)
  scene.add(fill)

  // Headlights: find the model's own lamp parts, light them up, and put a glow on each one.
  car.updateMatrixWorld(true)
  const lampMaterials = new Set()
  const lampBoxes = []
  model.traverse((part) => {
    if (!part.isMesh || !/light/i.test([part.material].flat()[0]?.name ?? '')) return
    const box = new THREE.Box3().setFromObject(part)
    // Only parts at the front count as headlights (the back has the tail lights).
    if (box.getCenter(new THREE.Vector3()).z < 0.8) return
    lampBoxes.push(box)
    for (const material of [part.material].flat()) lampMaterials.add(material)
  })
  const fronts = [-1, 1].map((side) => {
    const boxes = lampBoxes.filter((box) => Math.sign(box.getCenter(new THREE.Vector3()).x) === side)
    if (!boxes.length) return new THREE.Vector3(side * 0.6, 0.55, 1.9)
    const all = boxes.reduce((sum, box) => sum.union(box), new THREE.Box3())
    return all.getCenter(new THREE.Vector3())
  })
  lampMaterials.forEach((material) => {
    material.emissive = new THREE.Color(0xdff2ff)
    material.emissiveIntensity = 0
  })
  const lights = fronts.map((spot) => {
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }))
    // A little in front of the lamp, so the body hides it when the car turns away.
    lamp.position.copy(spot).add(new THREE.Vector3(0, 0, 0.06))
    lamp.scale.set(0.45, 0.45, 1)
    // The glow sprite drifted off beside the car on this model; the lit lamp material is enough on its own.
    lamp.visible = false
    const beam = new THREE.SpotLight(0xcfe6ff, 0, 9, 0.45, 0.8, 1.5)
    beam.position.copy(spot)
    beam.target.position.set(spot.x, 0, spot.z + 5)
    car.add(beam, beam.target)
    return { lamp, beam }
  })

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Keep the same side-to-side view on narrow screens (about 49 degrees across), so a phone sees the whole car.
    const across = THREE.MathUtils.degToRad(49)
    camera.fov = camera.aspect < 1.6 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(across / 2) / camera.aspect)) : 32
    camera.updateProjectionMatrix()
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(canvas)
  resize()

  let shown = progress.current
  renderer.setAnimationLoop(() => {
    if (canvas.getBoundingClientRect().bottom < 0) return
    shown += (progress.current - shown) * 0.08
    const on = ease(0.04, 0.2, shown)
    const room = ease(0.12, 0.42, shown)
    const turn = ease(0.3, 1, shown)
    renderer.toneMappingExposure = 0.05 + room * 0.62
    top.intensity = room * 22
    fill.intensity = room * 0.5
    scene.environmentIntensity = 0.25 + room * 0.45
    lampMaterials.forEach((material) => { material.emissiveIntensity = on * 4 })
    lights.forEach(({ lamp, beam }) => {
      // The glow fades as the car turns side-on, so it never floats beside the nose.
      lamp.material.opacity = on * 0.9 * THREE.MathUtils.smoothstep(Math.cos(car.rotation.y), 0.85, 0.99)
      beam.intensity = on * 30
    })
    car.rotation.y = turn * Math.PI * 1.25
    camera.position.set(0, 1.2 + turn * 0.4, 7.4 - room * 0.9)
    camera.lookAt(0, 0.55, 0)
    renderer.render(scene, camera)
  })

  // Paint finishes travel in the file as KHR_materials_variants: each mesh maps a variant to one of its materials.
  const variants = gltf.userData.gltfExtensions?.KHR_materials_variants?.variants ?? []
  const paint = (name) => {
    const index = variants.findIndex((variant) => variant.name === name)
    if (index < 0) return
    model.traverse(async (part) => {
      const mappings = part.isMesh && part.userData.gltfExtensions?.KHR_materials_variants?.mappings
      if (!mappings) return
      part.userData.originalMaterial ??= part.material
      const mapping = mappings.find((entry) => entry.variants.includes(index))
      part.material = mapping ? await gltf.parser.getDependency('material', mapping.material) : part.userData.originalMaterial
      if (mapping) gltf.parser.assignFinalMaterial(part)
    })
  }

  const stop = () => {
    renderer.setAnimationLoop(null)
    watcher.disconnect()
    scene.traverse((part) => {
      part.geometry?.dispose()
      for (const material of [part.material].flat().filter(Boolean)) material.dispose()
    })
    pmrem.dispose()
    renderer.dispose()
  }
  return { stop, paint }
}

function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.15, 'rgba(190,230,255,0.85)')
  gradient.addColorStop(1, 'rgba(0,180,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}
