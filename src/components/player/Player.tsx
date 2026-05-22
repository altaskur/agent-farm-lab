import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useAnimations, Html } from '@react-three/drei';
import { RigidBody, RapierRigidBody, CapsuleCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { useKeyboard } from '../../hooks/useKeyboard';
import { useGameStore } from '../../store/useGameStore';
import { useEconomyStore } from '../../store/useEconomyStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { useBridgeStore } from '../../store/useBridgeStore';
import { soundManager } from '../../assets/audio/SoundManager';

export const Player = () => {
  const rbRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const currentAnim = useRef<string>('idle');

  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/farmer/character-a.glb`);
  const { actions } = useAnimations(animations, visualRef);

  const { scene: threeScene } = useThree();
  const { moveForward, moveBackward, moveLeft, moveRight, action } = useKeyboard();
  const { setShowNotification } = useNotificationStore();
  const thoughtText = useBridgeStore((s) => s.thoughtText);

  const lastAction = useRef(false);
  const lastHighlightId = useRef<string | null>(null);
  const isHarvesting = useRef(false);
  const isPlanting = useRef(false);
  const speed = 6;

  useFrame((state) => {
    if (!rbRef.current || !visualRef.current) return;

    const { isShopOpen, isPaused } = useGameStore.getState();

    if (isPaused) {
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }

    const pos0 = rbRef.current.translation();
    useBridgeStore.getState().setPlayerPosition({ x: pos0.x, y: pos0.y, z: pos0.z });

    const INTERACT_RADIUS  = 2.5;
    const MERCHANT_X       = -8;
    const MERCHANT_Z       = -8;

    const { pendingCommand, setPendingCommand } = useBridgeStore.getState();
    if (pendingCommand) {
      setPendingCommand(null);
      const { seedCost } = useEconomyStore.getState();
      const { plots, plantSeed, harvestPlot, removePumpkins, addCoins } = useGameStore.getState();

      if (pendingCommand.type === 'plant') {
        const { plotId } = pendingCommand.payload;
        const plot = plots.find(p => p.id === plotId);
        if (!plot) {
          setShowNotification(`❌ Plot ${plotId} no existe`, 'error');
        } else {
          const dx = plot.position[0] - pos0.x;
          const dz = plot.position[2] - pos0.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist > INTERACT_RADIUS) {
            setShowNotification(`❌ Demasiado lejos de ${plotId} (${dist.toFixed(1)}u)`, 'error');
          } else if (plot.status !== 'empty') {
            setShowNotification(`❌ ${plotId} no está vacío`, 'error');
          } else {
            const cost = Math.ceil(seedCost);
            const ok = plantSeed(plotId, cost);
            if (ok) {
              soundManager.play('plant');
              isPlanting.current = true;
              actions[currentAnim.current]?.fadeOut(0.1);
              currentAnim.current = 'pick-up';
              actions['pick-up']?.reset().fadeIn(0.1).play();
              setTimeout(() => {
                actions['pick-up']?.fadeOut(0.4);
                actions['idle']?.reset().fadeIn(0.4).play();
                currentAnim.current = 'idle';
                isPlanting.current = false;
              }, 900);
              setShowNotification(`🌱 Semilla plantada en ${plotId} (-${cost})`, 'success');
            } else {
              setShowNotification('❌ Monedas insuficientes', 'error');
            }
          }
        }

      } else if (pendingCommand.type === 'harvest') {
        const { plotId } = pendingCommand.payload;
        const plot = plots.find(p => p.id === plotId);
        if (!plot) {
          setShowNotification(`❌ Plot ${plotId} no existe`, 'error');
        } else {
          const dx = plot.position[0] - pos0.x;
          const dz = plot.position[2] - pos0.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist > INTERACT_RADIUS) {
            setShowNotification(`❌ Demasiado lejos de ${plotId} (${dist.toFixed(1)}u)`, 'error');
          } else if (plot.status !== 'mature') {
            setShowNotification(`❌ ${plotId} no está maduro`, 'error');
          } else {
            harvestPlot(plotId);
            soundManager.play('harvest');
            isHarvesting.current = true;
            currentAnim.current = 'pick-up';
            actions['pick-up']?.reset().fadeIn(0.05).play();
            setTimeout(() => {
              actions['pick-up']?.fadeOut(0.4);
              actions['idle']?.reset().fadeIn(0.4).play();
              currentAnim.current = 'idle';
              isHarvesting.current = false;
            }, 900);
            setShowNotification(`🎃 Cosechado ${plotId}`, 'success');
          }
        }

      } else if (pendingCommand.type === 'sell') {
        const dx = MERCHANT_X - pos0.x;
        const dz = MERCHANT_Z - pos0.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > INTERACT_RADIUS) {
          setShowNotification(`❌ Debes acercarte al mercader (${dist.toFixed(1)}u)`, 'error');
        } else {
          const { amount } = pendingCommand.payload;
          const { pumpkinsOwned } = useGameStore.getState();
          const toSell = Math.min(amount, pumpkinsOwned);
          if (toSell <= 0) {
            setShowNotification('❌ Sin calabazas para vender', 'error');
          } else {
            useGameStore.getState().openShop();
            const earnings = useEconomyStore.getState().registerSale(toSell);
            removePumpkins(toSell);
            addCoins(earnings);
            setShowNotification(`💰 Vendidas ${toSell} calabazas (+${earnings})`, 'success');
            setTimeout(() => useGameStore.getState().closeShop(), 1500);
          }
        }
      }
    }

    const currentVelocity = rbRef.current.linvel();
    const blocked = isShopOpen || isHarvesting.current || isPlanting.current;
    const { moveToTarget } = useBridgeStore.getState();

    let vx = 0;
    let vz = 0;

    if (moveToTarget && !blocked) {
      const dx = moveToTarget.x - pos0.x;
      const dz = moveToTarget.z - pos0.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 1.5) {
        useBridgeStore.getState().setMoveToTarget(null);
        useBridgeStore.getState().setArrivedLabel(moveToTarget.label);
      } else {
        vx = (dx / dist) * speed;
        vz = (dz / dist) * speed;
      }
    } else if (!blocked) {
      const vi = useBridgeStore.getState().virtualInput;
      const inputX = ((moveRight || vi.right) ? 1 : 0) - ((moveLeft || vi.left) ? 1 : 0);
      const inputZ = ((moveBackward || vi.backward) ? 1 : 0) - ((moveForward || vi.forward) ? 1 : 0);

      if (inputX !== 0 || inputZ !== 0) {
        vx = inputX + inputZ;
        vz = -inputX + inputZ;
        const length = Math.sqrt(vx * vx + vz * vz);
        vx = (vx / length) * speed;
        vz = (vz / length) * speed;
      }
    }

    rbRef.current.setLinvel({ x: vx, y: currentVelocity.y, z: vz }, true);

    if (vx !== 0 || vz !== 0) {
      const targetAngle = Math.atan2(vx, vz);
      let diff = targetAngle - visualRef.current.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      visualRef.current.rotation.y += diff * 0.25;
    }

    if (!isHarvesting.current && !isPlanting.current) {
      const isMoving = vx !== 0 || vz !== 0;
      const nextAnim = isMoving ? 'walk' : 'idle';
      if (nextAnim !== currentAnim.current) {
        actions[currentAnim.current]?.fadeOut(0.2);
        actions[nextAnim]?.reset().fadeIn(0.2).play();
        currentAnim.current = nextAnim;
      }
    }

    const pos = pos0;
    const rotY = visualRef.current.rotation.y;
    const start = new THREE.Vector3(pos.x, 0.5, pos.z);
    const dir = new THREE.Vector3(Math.sin(rotY), -0.2, Math.cos(rotY)).normalize();

    raycasterRef.current.far = 4.5;
    raycasterRef.current.set(start, dir);

    const intersects = raycasterRef.current.intersectObjects(threeScene.children, true);

    let targetObject: THREE.Object3D | null = null;
    for (const hit of intersects) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && obj !== threeScene) {
        if (obj.name && (obj.name.startsWith('plot') || obj.name.startsWith('npc'))) {
          targetObject = obj;
          break;
        }
        if (obj.userData && (obj.userData.type === 'plot' || obj.userData.type === 'npc')) {
          targetObject = obj;
          break;
        }
        obj = obj.parent;
      }
      if (targetObject) break;
    }

    const newHighlightId = targetObject
      ? (targetObject.userData.id || targetObject.name || null)
      : null;
    if (newHighlightId !== lastHighlightId.current) {
      lastHighlightId.current = newHighlightId;
      useGameStore.getState().setHighlight(newHighlightId);
    }

    const actionPressedThisFrame = action && !lastAction.current;
    lastAction.current = action;

    if (actionPressedThisFrame && !isShopOpen) {
      if (targetObject) {
        const isPlot = targetObject.userData.type === 'plot' || targetObject.name.startsWith('plot-');
        const isNpc = targetObject.userData.type === 'npc' || targetObject.name.startsWith('npc-');

        if (isPlot) {
          const plotId = targetObject.userData.id || targetObject.name;
          const { plots, plantSeed, harvestPlot, coins } = useGameStore.getState();
          const { seedCost } = useEconomyStore.getState();
          const currentPlot = plots.find((p) => p.id === plotId);
          const seedCostCeil = Math.ceil(seedCost);

          if (currentPlot) {
            if (currentPlot.status === 'empty') {
              if (coins < seedCostCeil) {
                setShowNotification(`❌ Faltan monedas (necesitas ${seedCostCeil})`, 'error');
              } else {
                plantSeed(plotId, seedCostCeil);
                soundManager.play('plant');
                isPlanting.current = true;
                actions[currentAnim.current]?.fadeOut(0.1);
                currentAnim.current = 'pick-up';
                actions['pick-up']?.reset().fadeIn(0.1).play();
                setTimeout(() => {
                  actions['pick-up']?.fadeOut(0.4);
                  actions['idle']?.reset().fadeIn(0.4).play();
                  currentAnim.current = 'idle';
                  isPlanting.current = false;
                }, 900);
                setShowNotification(`🌱 Semilla plantada (-${seedCostCeil} monedas)`, 'success');
              }
            } else if (currentPlot.status === 'mature') {
              harvestPlot(plotId);
              soundManager.play('harvest');
              isHarvesting.current = true;
              currentAnim.current = 'pick-up';
              actions['pick-up']?.reset().fadeIn(0.05).play();
              setTimeout(() => {
                actions['pick-up']?.fadeOut(0.4);
                actions['idle']?.reset().fadeIn(0.4).play();
                currentAnim.current = 'idle';
                isHarvesting.current = false;
              }, 900);
              setShowNotification('🎃 Calabaza cosechada', 'success');
            } else {
              setShowNotification('⏳ El cultivo todavía está creciendo...', 'info');
            }
          }
        } else if (isNpc) {
          useGameStore.getState().openShop();
        }
      } else {
        setShowNotification('❌ Nada en rango', 'error');
      }
    }

    const playerPos = rbRef.current.translation();
    state.camera.position.set(playerPos.x + 10, playerPos.y + 10, playerPos.z + 10);
    state.camera.lookAt(playerPos.x, playerPos.y, playerPos.z);
  });

  return (
    <RigidBody
      ref={rbRef}
      colliders={false}
      position={[0, 1, 0]}
      enabledRotations={[false, false, false]}
      linearDamping={0.5}
    >
      <CapsuleCollider args={[0.4, 0.4]} position={[0, 0.8, 0]} />

      <group ref={visualRef}>
        <primitive object={scene} scale={0.9} />
      </group>

      {thoughtText && (
        <Html position={[0, 2.4, 0]} center zIndexRange={[100, 0]}>
          <div style={{
            position: 'relative',
            background: 'white',
            color: '#1e293b',
            borderRadius: '6px',
            padding: '4px 7px',
            width: '120px',
            fontSize: '9px',
            lineHeight: '1.4',
            fontFamily: 'system-ui, sans-serif',
            fontWeight: 600,
            boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
            whiteSpace: 'normal',
            wordBreak: 'break-word',
            pointerEvents: 'none',
            userSelect: 'none',
            boxSizing: 'border-box',
          }}>
            <span style={{ marginRight: '3px' }}>🤖</span>{thoughtText}
            <div style={{
              position: 'absolute',
              bottom: '-5px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              borderTop: '5px solid white',
            }} />
          </div>
        </Html>
      )}
    </RigidBody>
  );
};

useGLTF.preload(`${import.meta.env.BASE_URL}models/farmer/character-a.glb`);
