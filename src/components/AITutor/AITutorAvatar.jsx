import React, { useRef, useState, useMemo, useEffect, Suspense, Component } from 'react'

// Error boundary to catch WebGL errors
class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    console.log('WebGL Error:', error.message)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

// Simple fallback avatar (no WebGL)
function FallbackAvatar({ isSpeaking, emotion, size }) {
  const [mouthOpen, setMouthOpen] = useState(false)

  useEffect(() => {
    if (isSpeaking) {
      const interval = setInterval(() => {
        setMouthOpen(prev => !prev)
      }, 150)
      return () => clearInterval(interval)
    } else {
      setMouthOpen(false)
    }
  }, [isSpeaking])

  return (
    <div 
      style={{ 
        width: size, 
        height: size, 
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
      }}
    >
      {/* Simple face */}
      <div style={{ fontSize: size * 0.4, marginBottom: 10 }}>
        {emotion === 'happy' ? '😊' : emotion === 'thinking' ? '🤔' : '🙂'}
      </div>
      {/* Mouth animation indicator */}
      <div style={{ 
        width: mouthOpen ? 30 : 40, 
        height: mouthOpen ? 20 : 8,
        background: '#333',
        borderRadius: mouthOpen ? '50%' : 20,
        transition: 'all 0.1s'
      }} />
      {isSpeaking && (
        <div style={{ 
          marginTop: 10, 
          color: 'white', 
          fontSize: 12,
          opacity: 0.8
        }}>
          Speaking...
        </div>
      )}
    </div>
  )
}

// Check if WebGL is available and working
function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!gl) return false
    
    // Try to create a simple shader to test if WebGL really works
    const shader = gl.createShader(gl.VERTEX_SHADER)
    if (!shader) return false
    gl.deleteShader(shader)
    
    return true
  } catch (e) {
    console.log('WebGL check failed:', e)
    return false
  }
}

// Lazy load 3D components only if WebGL is available
let Canvas, useFrame, useGraph, OrbitControls, useGLTF, SkeletonUtils

async function load3DComponents() {
  try {
    const fiber = await import('@react-three/fiber')
    const drei = await import('@react-three/drei')
    const stdlib = await import('three-stdlib')
    
    Canvas = fiber.Canvas
    useFrame = fiber.useFrame
    useGraph = fiber.useGraph
    OrbitControls = drei.OrbitControls
    useGLTF = drei.useGLTF
    SkeletonUtils = stdlib.SkeletonUtils
    
    return true
  } catch (e) {
    console.log('Failed to load 3D components:', e)
    return false
  }
}

// 3D Avatar component (only used if WebGL works)
function ThreeDAvatarInner({ url, isSpeaking, emotion, viseme }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene])
  const { nodes } = useGraph(clone)
  const avatarRef = useRef()
  const morphMeshesRef = useRef([])

  useEffect(() => {
    if (nodes) {
      const meshesWithMorphs = []
      Object.values(nodes).forEach(node => {
        if (node.morphTargetDictionary && node.morphTargetInfluences) {
          meshesWithMorphs.push(node)
        }
      })
      morphMeshesRef.current = meshesWithMorphs
    }
  }, [nodes])

  useFrame((state, delta) => {
    if (avatarRef.current) {
      avatarRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.05
    }

    morphMeshesRef.current.forEach(mesh => {
      if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return

      const dict = mesh.morphTargetDictionary
      const influences = mesh.morphTargetInfluences

      const mouthOpenIdx = dict['mouthOpen']
      if (mouthOpenIdx !== undefined) {
        if (isSpeaking) {
          const openAmount = { 'A': 0.7, 'E': 0.4, 'I': 0.3, 'O': 0.8, 'U': 0.6, 'X': 0.05 }[viseme] || 0.4
          influences[mouthOpenIdx] += (openAmount - influences[mouthOpenIdx]) * delta * 12
        } else {
          influences[mouthOpenIdx] *= (1 - delta * 8)
        }
      }

      const mouthSmileIdx = dict['mouthSmile']
      if (mouthSmileIdx !== undefined) {
        const targetSmile = emotion === 'happy' ? 0.5 : 0
        influences[mouthSmileIdx] += (targetSmile - influences[mouthSmileIdx]) * delta * 5
      }
    })
  })

  return <primitive ref={avatarRef} object={clone} scale={3.5} position={[0, -2.1, 0]} />
}

function LoadingFace() {
  const ref = useRef()
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 2
  })
  return (
    <mesh ref={ref}>
      <torusGeometry args={[0.5, 0.15, 16, 32]} />
      <meshStandardMaterial color="#667eea" />
    </mesh>
  )
}

function ThreeDAvatar({ isSpeaking, emotion, viseme, avatarUrl, size }) {
  return (
    <div 
      style={{ 
        width: size, 
        height: size, 
        borderRadius: '50%',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
      }}
    >
      <Canvas camera={{ position: [0, 0.3, 2], fov: 38 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={0.9} />
        <Suspense fallback={<LoadingFace />}>
          {avatarUrl && (
            <ThreeDAvatarInner 
              url={avatarUrl} 
              isSpeaking={isSpeaking} 
              emotion={emotion} 
              viseme={viseme} 
            />
          )}
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  )
}

// Main exported component
export default function AITutorAvatar({ 
  isSpeaking = false, 
  emotion = 'neutral', 
  viseme = 'X',
  avatarUrl = null,
  size = 300 
}) {
  const [use3D, setUse3D] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Check WebGL and load 3D components
    if (isWebGLAvailable()) {
      load3DComponents().then(success => {
        setUse3D(success)
        setLoaded(true)
      })
    } else {
      console.log('WebGL not available, using fallback avatar')
      setLoaded(true)
    }
  }, [])

  if (!loaded) {
    return (
      <FallbackAvatar 
        isSpeaking={isSpeaking} 
        emotion={emotion} 
        size={size} 
      />
    )
  }

  if (!use3D) {
    return (
      <FallbackAvatar 
        isSpeaking={isSpeaking} 
        emotion={emotion} 
        size={size} 
      />
    )
  }

  return (
    <WebGLErrorBoundary 
      fallback={
        <FallbackAvatar 
          isSpeaking={isSpeaking} 
          emotion={emotion} 
          size={size} 
        />
      }
    >
      <ThreeDAvatar
        isSpeaking={isSpeaking}
        emotion={emotion}
        viseme={viseme}
        avatarUrl={avatarUrl}
        size={size}
      />
    </WebGLErrorBoundary>
  )
}
