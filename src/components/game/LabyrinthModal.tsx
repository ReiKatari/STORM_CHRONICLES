import { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '@/game/store';
import { fmt, computeDerived } from '@/game/engine';
import { generateItem, rarityById } from '@/game/items';
import { getClassById } from '@/game/classes';
import { sound } from '@/game/sound';
import type { Item, RarityId } from '@/game/types';
import { useEscapeKey } from '@/hooks/useEscapeKey';

export type LabyrinthDifficulty = 'normal' | 'heroic' | 'mythic';

export type CellType =
  | 'wall'
  | 'floor'
  | 'start'
  | 'exit'
  | 'enemy'
  | 'boss'
  | 'chest'
  | 'barrel'
  | 'lever'
  | 'gate'
  | 'shrine';

export interface LabyrinthCell {
  x: number;
  y: number;
  type: CellType;
  visited: boolean;
  visible: boolean;
  cleared: boolean;
  gateLocked?: boolean;
  leverActivated?: boolean;
  barrelBroken?: boolean;
  monsterType?: 'skeleton' | 'eyeball' | 'slime' | 'boss';
  monsterName?: string;
  monsterHp?: number;
  monsterMaxHp?: number;
  monsterAttackTimer?: number;
  hitFlashTimer?: number;
  chestTier?: RarityId;
  shrineBuff?: { name: string; icon: string; desc: string };
  hasTorch?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  text?: string;
  isText?: boolean;
}

interface DungeonState {
  size: number;
  grid: LabyrinthCell[][];
  playerX: number;
  playerY: number;
  realX: number;
  realY: number;
  facing: 'left' | 'right' | 'up' | 'down';
  moving: boolean;
  walkTimer: number;
  attackTimer: number;
  leversCount: number;
  leversPulled: number;
  enemiesKilled: number;
  goldFound: number;
  ashCollected: number;
  chestsOpened: number;
  cleared: boolean;
}

const TILE_SIZE = 64;

function generateProceduralLabyrinth(size: number, diff: LabyrinthDifficulty): DungeonState {
  const actualSize = size % 2 === 0 ? size + 1 : size;
  const grid: LabyrinthCell[][] = [];

  for (let y = 0; y < actualSize; y++) {
    grid[y] = [];
    for (let x = 0; x < actualSize; x++) {
      grid[y][x] = {
        x,
        y,
        type: 'wall',
        visited: false,
        visible: false,
        cleared: false,
      };
    }
  }

  // Maze generator stack
  const stack: [number, number][] = [];
  const startX = 1;
  const startY = 1;
  grid[startY][startX].type = 'floor';
  stack.push([startX, startY]);

  const directions = [
    [0, -2],
    [2, 0],
    [0, 2],
    [-2, 0],
  ];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors: [number, number, number, number][] = [];

    for (const [dx, dy] of directions) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx > 0 && nx < actualSize - 1 && ny > 0 && ny < actualSize - 1) {
        if (grid[ny][nx].type === 'wall') {
          neighbors.push([nx, ny, cx + dx / 2, cy + dy / 2]);
        }
      }
    }

    if (neighbors.length > 0) {
      const [nx, ny, wx, wy] = neighbors[Math.floor(Math.random() * neighbors.length)];
      grid[wy][wx].type = 'floor';
      grid[ny][nx].type = 'floor';
      stack.push([nx, ny]);
    } else {
      stack.pop();
    }
  }

  grid[startY][startX].type = 'start';

  // Find dead ends and open corridors
  const floorCells: LabyrinthCell[] = [];
  for (let y = 1; y < actualSize - 1; y++) {
    for (let x = 1; x < actualSize - 1; x++) {
      if (grid[y][x].type === 'floor') {
        floorCells.push(grid[y][x]);
      }
    }
  }

  // Boss room at farthest point
  let maxDist = -1;
  let bossCell = floorCells[0];
  for (const cell of floorCells) {
    const dist = Math.abs(cell.x - startX) + Math.abs(cell.y - startY);
    if (dist > maxDist) {
      maxDist = dist;
      bossCell = cell;
    }
  }

  bossCell.type = 'boss';
  bossCell.monsterType = 'boss';
  bossCell.monsterName = 'Минотавр Бездны';
  const bossHpMult = diff === 'mythic' ? 5.5 : diff === 'heroic' ? 3.5 : 2.0;
  bossCell.monsterHp = Math.round(2400 * bossHpMult);
  bossCell.monsterMaxHp = bossCell.monsterHp;

  // Place Levers to unlock boss gate
  const available = floorCells.filter(c => c !== bossCell && !(c.x === startX && c.y === startY));
  available.sort(() => Math.random() - 0.5);

  const leverCount = diff === 'mythic' ? 4 : diff === 'heroic' ? 3 : 2;
  for (let i = 0; i < leverCount && available.length > 0; i++) {
    const c = available.pop()!;
    c.type = 'lever';
    c.leverActivated = false;
  }

  // Gate guarding boss
  const gateX = bossCell.x > 1 ? bossCell.x - 1 : bossCell.x;
  const gateY = bossCell.y > 1 ? bossCell.y - 1 : bossCell.y;
  if (grid[gateY][gateX].type === 'floor') {
    grid[gateY][gateX].type = 'gate';
    grid[gateY][gateX].gateLocked = true;
  }

  // Place Chests with tier
  const chestCount = Math.floor(actualSize * 0.9);
  const tiers: RarityId[] = ['rare', 'epic', 'legendary', 'mythic'];
  for (let i = 0; i < chestCount && available.length > 0; i++) {
    const c = available.pop()!;
    c.type = 'chest';
    c.chestTier = tiers[Math.floor(Math.random() * (diff === 'mythic' ? 4 : diff === 'heroic' ? 3 : 2))];
  }

  // Place Barrels
  const barrelCount = Math.floor(actualSize * 1.2);
  for (let i = 0; i < barrelCount && available.length > 0; i++) {
    const c = available.pop()!;
    c.type = 'barrel';
    c.barrelBroken = false;
  }

  // Place Shrines
  const shrineCount = diff === 'mythic' ? 2 : 1;
  const buffs = [
    { name: 'Святое Исцеление', icon: '💖', desc: 'Мгновенно восстанавливает здоровье и ману.' },
    { name: 'Аура Прозрения', icon: '🔮', desc: 'Рассеивает туман войны на всем этаже.' },
    { name: 'Ярость Титана', icon: '⚡', desc: '+50% к урону на время пребывания в склепе.' },
  ];
  for (let i = 0; i < shrineCount && available.length > 0; i++) {
    const c = available.pop()!;
    c.type = 'shrine';
    c.shrineBuff = buffs[Math.floor(Math.random() * buffs.length)];
  }

  // Place Skeletons and Eyeball monsters
  const enemyCount = Math.floor(actualSize * 1.5);
  for (let i = 0; i < enemyCount && available.length > 0; i++) {
    const c = available.pop()!;
    c.type = 'enemy';
    const isEye = Math.random() > 0.55;
    c.monsterType = isEye ? 'eyeball' : 'skeleton';
    c.monsterName = isEye ? 'Око Тьмы' : 'Скелет-Воин';
    const hpMult = diff === 'mythic' ? 3.0 : diff === 'heroic' ? 1.8 : 1.0;
    c.monsterHp = Math.round((isEye ? 650 : 850) * hpMult);
    c.monsterMaxHp = c.monsterHp;
  }

  // Place Torches on walls next to corridors
  for (let y = 1; y < actualSize - 1; y++) {
    for (let x = 1; x < actualSize - 1; x++) {
      if (grid[y][x].type === 'wall') {
        const hasFloorAdjacent =
          grid[y - 1]?.[x]?.type !== 'wall' ||
          grid[y + 1]?.[x]?.type !== 'wall' ||
          grid[y]?.[x - 1]?.type !== 'wall' ||
          grid[y]?.[x + 1]?.type !== 'wall';
        if (hasFloorAdjacent && (x * 7 + y * 13) % 4 === 0) {
          grid[y][x].hasTorch = true;
        }
      }
    }
  }

  return {
    size: actualSize,
    grid,
    playerX: startX,
    playerY: startY,
    realX: startX * TILE_SIZE + TILE_SIZE / 2,
    realY: startY * TILE_SIZE + TILE_SIZE / 2,
    facing: 'down',
    moving: false,
    walkTimer: 0,
    attackTimer: 0,
    leversCount: leverCount,
    leversPulled: 0,
    enemiesKilled: 0,
    goldFound: 0,
    ashCollected: 0,
    chestsOpened: 0,
    cleared: false,
  };
}

function updateVisibility(grid: LabyrinthCell[][], px: number, py: number, radius = 3.5) {
  const size = grid.length;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - px, y - py);
      if (dist <= radius) {
        grid[y][x].visible = true;
        grid[y][x].visited = true;
      } else {
        grid[y][x].visible = false;
      }
    }
  }
}

export default function LabyrinthModal({ onClose }: { onClose: () => void }) {
  useEscapeKey(onClose);
  const [sizeSetting, setSizeSetting] = useState<9 | 11 | 13>(11);
  const [difficulty, setDifficulty] = useState<LabyrinthDifficulty>('normal');
  const [dungeon, setDungeon] = useState<DungeonState>(() => {
    const d = generateProceduralLabyrinth(11, 'normal');
    updateVisibility(d.grid, d.playerX, d.playerY, 3.5);
    return d;
  });

  const [lootModal, setLootModal] = useState<{ item: Item; gold: number; rarity: RarityId } | null>(null);
  const [victoryModal, setVictoryModal] = useState(false);
  const [logMessage, setLogMessage] = useState<string>('Спустись в залы праха. Ищи рычаги, сокровища и сокруши Владыку.');
  const [activeBuff, setActiveBuff] = useState<string | null>(null);
  const [isSoundMuted, setIsSoundMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shakeRef = useRef<number>(0);
  const keysPressed = useRef<Record<string, boolean>>({});
  const lastTimeRef = useRef<number>(performance.now());

  const level = useGame(s => s.level);
  const heroName = useGame(s => s.characterName || 'Рэй Катари');
  const classId = useGame(s => s.classId || 'paladin');
  const heroClass = getClassById(classId);
  const derived = useGame(s => s.derived) || computeDerived(level, useGame.getState().stats, useGame.getState().equipment, useGame.getState().talents);

  // Keyboard handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        performAction();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [dungeon]);

  const addParticle = (x: number, y: number, color: string, vx = 0, vy = 0, size = 3, maxLife = 0.5) => {
    particlesRef.current.push({
      x,
      y,
      vx,
      vy,
      life: 0,
      maxLife,
      size,
      color,
    });
  };

  const addFloatingText = (x: number, y: number, text: string, color: string) => {
    particlesRef.current.push({
      x,
      y,
      vx: 0,
      vy: -45,
      life: 0,
      maxLife: 0.8,
      size: 14,
      color,
      text,
      isText: true,
    });
  };

  const startNewDungeon = useCallback((sz: 9 | 11 | 13, diff: LabyrinthDifficulty) => {
    sound.playSpell();
    const d = generateProceduralLabyrinth(sz, diff);
    updateVisibility(d.grid, d.playerX, d.playerY, 3.5);
    setDungeon(d);
    setLootModal(null);
    setVictoryModal(false);
    setActiveBuff(null);
    setLogMessage(`Пепельный Склеп обновлен (${sz}x${sz}, сложность: ${diff.toUpperCase()}).`);
  }, []);

  // Interaction / Attack function
  const performAction = () => {
    const d = dungeon;
    if (d.cleared) return;

    let targetDx = 0;
    let targetDy = 0;
    if (d.facing === 'left') targetDx = -1;
    if (d.facing === 'right') targetDx = 1;
    if (d.facing === 'up') targetDy = -1;
    if (d.facing === 'down') targetDy = 1;

    const tx = d.playerX + targetDx;
    const ty = d.playerY + targetDy;

    // Trigger attack animation
    d.attackTimer = 0.22;
    sound.playSlash();

    const targetCell = d.grid[ty]?.[tx];
    if (!targetCell) return;

    // 1. Attack Barrel
    if (targetCell.type === 'barrel' && !targetCell.barrelBroken) {
      targetCell.barrelBroken = true;
      sound.playBarrel();
      shakeRef.current = 6;
      for (let i = 0; i < 16; i++) {
        addParticle(
          tx * TILE_SIZE + TILE_SIZE / 2,
          ty * TILE_SIZE + TILE_SIZE / 2,
          '#b45309',
          (Math.random() - 0.5) * 160,
          (Math.random() - 0.5) * 160,
          4,
          0.6
        );
      }
      const goldDrop = Math.floor(150 + Math.random() * 250);
      d.goldFound += goldDrop;
      useGame.setState(s => ({ gold: s.gold + goldDrop }));
      addFloatingText(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE, `+${goldDrop} зол.`, '#facc15');
      setLogMessage('Бочка разбита! Найдено золото.');
      return;
    }

    // 2. Open Chest
    if (targetCell.type === 'chest' && !targetCell.cleared) {
      targetCell.cleared = true;
      d.chestsOpened++;
      sound.playChest();
      shakeRef.current = 8;
      const goldReward = level * 800 + Math.floor(Math.random() * 1200);
      const r = targetCell.chestTier || 'rare';
      const item = generateItem(level, r);
      d.goldFound += goldReward;

      useGame.setState(s => ({
        gold: s.gold + goldReward,
        inventory: [...s.inventory, item],
      }));

      for (let i = 0; i < 30; i++) {
        addParticle(
          tx * TILE_SIZE + TILE_SIZE / 2,
          ty * TILE_SIZE + TILE_SIZE / 2,
          '#fbbf24',
          (Math.random() - 0.5) * 220,
          (Math.random() - 0.5) * 220,
          4,
          0.8
        );
      }

      setLootModal({ item, gold: goldReward, rarity: r });
      addFloatingText(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE - 20, `Сундук открыт!`, '#fbbf24');
      setLogMessage(`Открыт сундук! Получен предмет: ${item.name}`);
      return;
    }

    // 3. Pull Lever
    if (targetCell.type === 'lever' && !targetCell.leverActivated) {
      targetCell.leverActivated = true;
      d.leversPulled++;
      sound.playLever();
      shakeRef.current = 5;
      addFloatingText(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE, 'Рычаг активирован!', '#38bdf8');

      if (d.leversPulled >= d.leversCount) {
        // Unlock all gates
        for (let y = 0; y < d.size; y++) {
          for (let x = 0; x < d.size; x++) {
            if (d.grid[y][x].type === 'gate') {
              d.grid[y][x].gateLocked = false;
            }
          }
        }
        setLogMessage('Все рычаги активированы! Врата к Владыке открылись!');
      } else {
        setLogMessage(`Рычаг опущен (${d.leversPulled}/${d.leversCount}).`);
      }
      return;
    }

    // 4. Pray at Shrine
    if (targetCell.type === 'shrine' && !targetCell.cleared && targetCell.shrineBuff) {
      targetCell.cleared = true;
      sound.playHoly();
      shakeRef.current = 7;
      if (targetCell.shrineBuff.icon === '💖') {
        useGame.setState(s => ({ hp: s.derived.maxHp, mana: s.derived.maxMana }));
      } else if (targetCell.shrineBuff.icon === '🔮') {
        for (let y = 0; y < d.size; y++) {
          for (let x = 0; x < d.size; x++) {
            d.grid[y][x].visible = true;
            d.grid[y][x].visited = true;
          }
        }
      } else {
        setActiveBuff(targetCell.shrineBuff.name);
      }
      addFloatingText(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE - 20, targetCell.shrineBuff.name, '#4ade80');
      setLogMessage(`Святилище даровало благословение: ${targetCell.shrineBuff.name}`);
      return;
    }

    // 5. Attack Monster / Boss
    if ((targetCell.type === 'enemy' || targetCell.type === 'boss') && !targetCell.cleared) {
      sound.playHit();
      shakeRef.current = targetCell.type === 'boss' ? 14 : 9;
      targetCell.hitFlashTimer = 0.2;

      const isCrit = Math.random() < derived.critChance / 100;
      const rawDmg = Math.round(derived.dmgMin + Math.random() * (derived.dmgMax - derived.dmgMin));
      const buffMult = activeBuff ? 1.5 : 1.0;
      const finalDmg = Math.round(rawDmg * (isCrit ? derived.critMult : 1.0) * buffMult);

      targetCell.monsterHp = Math.max(0, (targetCell.monsterHp || 500) - finalDmg);

      // Hit particles
      for (let i = 0; i < 20; i++) {
        addParticle(
          tx * TILE_SIZE + TILE_SIZE / 2,
          ty * TILE_SIZE + TILE_SIZE / 2,
          isCrit ? '#facc15' : '#ef4444',
          (Math.random() - 0.5) * 200,
          (Math.random() - 0.5) * 200,
          4,
          0.5
        );
      }

      addFloatingText(
        tx * TILE_SIZE + TILE_SIZE / 2,
        ty * TILE_SIZE - 20,
        `${isCrit ? '💥 КРИТ ' : ''}-${finalDmg}`,
        isCrit ? '#facc15' : '#ef4444'
      );

      if (targetCell.monsterHp <= 0) {
        targetCell.cleared = true;
        d.enemiesKilled++;
        d.ashCollected += targetCell.type === 'boss' ? 5 : 1;
        sound.playBoss();

        if (targetCell.type === 'boss') {
          d.cleared = true;
          setVictoryModal(true);
          setLogMessage('ВЛАДЫКА СКЛЕПА ПОВЕРЖЕН! Лабиринт полностью пройден!');
        } else {
          setLogMessage(`Монстр ${targetCell.monsterName} повержен!`);
        }
      }
    }
  };

  // Movement loop
  const updateMovement = (dt: number) => {
    const d = dungeon;
    let dx = 0;
    let dy = 0;

    if (keysPressed.current['w'] || keysPressed.current['arrowup']) {
      dy -= 1;
      d.facing = 'up';
    }
    if (keysPressed.current['s'] || keysPressed.current['arrowdown']) {
      dy += 1;
      d.facing = 'down';
    }
    if (keysPressed.current['a'] || keysPressed.current['arrowleft']) {
      dx -= 1;
      d.facing = 'left';
    }
    if (keysPressed.current['d'] || keysPressed.current['arrowright']) {
      dx += 1;
      d.facing = 'right';
    }

    if (dx !== 0 || dy !== 0) {
      d.moving = true;
      d.walkTimer += dt * 8;

      const speed = 190 * dt;
      let nextRealX = d.realX + dx * speed;
      let nextRealY = d.realY + dy * speed;

      const targetCellX = Math.floor(nextRealX / TILE_SIZE);
      const targetCellY = Math.floor(nextRealY / TILE_SIZE);

      const cell = d.grid[targetCellY]?.[targetCellX];
      const isBlocked =
        !cell ||
        cell.type === 'wall' ||
        (cell.type === 'gate' && cell.gateLocked) ||
        (cell.type === 'barrel' && !cell.barrelBroken) ||
        (cell.type === 'chest' && !cell.cleared) ||
        (cell.type === 'enemy' && !cell.cleared) ||
        (cell.type === 'boss' && !cell.cleared);

      if (!isBlocked) {
        d.realX = nextRealX;
        d.realY = nextRealY;
        d.playerX = targetCellX;
        d.playerY = targetCellY;
        updateVisibility(d.grid, d.playerX, d.playerY, 3.5);

        // Footstep dust
        if (Math.random() < 0.2) {
          addParticle(d.realX, d.realY + 12, '#64748b', (Math.random() - 0.5) * 20, -10, 2.5, 0.4);
        }
      }
    } else {
      d.moving = false;
    }

    if (d.attackTimer > 0) {
      d.attackTimer = Math.max(0, d.attackTimer - dt);
    }
  };

  // Main 60 FPS Canvas Render Loop
  useEffect(() => {
    let animId: number;

    const render = (now: number) => {
      const dt = Math.min(0.1, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      updateMovement(dt);

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(render);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const d = dungeon;
      const W = canvas.width;
      const H = canvas.height;

      // Update camera smooth follow
      const targetCamX = d.realX - W / 2;
      const targetCamY = d.realY - H / 2;

      // Screen shake
      const sx = (Math.random() - 0.5) * shakeRef.current;
      const sy = (Math.random() - 0.5) * shakeRef.current;
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt * 25);
      }

      ctx.save();
      ctx.fillStyle = '#0a0b10';
      ctx.fillRect(0, 0, W, H);

      ctx.translate(-targetCamX + sx, -targetCamY + sy);

      // 1. Draw Floor Tiles
      for (let y = 0; y < d.size; y++) {
        for (let x = 0; x < d.size; x++) {
          const cell = d.grid[y][x];
          if (!cell.visited) continue;

          const cx = x * TILE_SIZE;
          const cy = y * TILE_SIZE;

          if (cell.type !== 'wall') {
            // Dark flagstone / cobblestone pattern
            ctx.fillStyle = '#1c1e29';
            ctx.fillRect(cx, cy, TILE_SIZE, TILE_SIZE);

            ctx.strokeStyle = '#12141c';
            ctx.lineWidth = 2;
            ctx.strokeRect(cx + 2, cy + 2, TILE_SIZE - 4, TILE_SIZE - 4);

            // Subtle stone texture
            ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.12)';
            ctx.fillRect(cx + 6, cy + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          }
        }
      }

      // 2. Draw Walls & Wall-Mounted Torches
      for (let y = 0; y < d.size; y++) {
        for (let x = 0; x < d.size; x++) {
          const cell = d.grid[y][x];
          if (!cell.visited) continue;

          const cx = x * TILE_SIZE;
          const cy = y * TILE_SIZE;

          if (cell.type === 'wall') {
            // Isometric top-down brick wall with depth
            ctx.fillStyle = '#262938';
            ctx.fillRect(cx, cy, TILE_SIZE, TILE_SIZE - 10);

            // Wall top cap
            ctx.fillStyle = '#3a3f55';
            ctx.fillRect(cx, cy, TILE_SIZE, 14);

            // Wall front face bricks
            ctx.strokeStyle = '#181a24';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx, cy, TILE_SIZE, TILE_SIZE - 10);
            ctx.beginPath();
            ctx.moveTo(cx, cy + (TILE_SIZE - 10) / 2);
            ctx.lineTo(cx + TILE_SIZE, cy + (TILE_SIZE - 10) / 2);
            ctx.stroke();

            // Wall Torch
            if (cell.hasTorch) {
              const torchX = cx + TILE_SIZE / 2;
              const torchY = cy + TILE_SIZE / 2;
              // Torch bracket
              ctx.fillStyle = '#78350f';
              ctx.fillRect(torchX - 3, torchY - 2, 6, 12);

              // Torch flame
              const flameSize = 5 + Math.sin(now * 0.01 + x) * 2;
              const flameGrad = ctx.createRadialGradient(torchX, torchY - 6, 1, torchX, torchY - 6, flameSize * 2.5);
              flameGrad.addColorStop(0, '#fef08a');
              flameGrad.addColorStop(0.5, '#f97316');
              flameGrad.addColorStop(1, 'rgba(239,68,68,0)');
              ctx.fillStyle = flameGrad;
              ctx.beginPath();
              ctx.arc(torchX, torchY - 6, flameSize * 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 3. Draw Objects, Chests, Barrels, Gates, Levers, Shrines
      for (let y = 0; y < d.size; y++) {
        for (let x = 0; x < d.size; x++) {
          const cell = d.grid[y][x];
          if (!cell.visible) continue;

          const cx = x * TILE_SIZE + TILE_SIZE / 2;
          const cy = y * TILE_SIZE + TILE_SIZE / 2;

          // Gate
          if (cell.type === 'gate') {
            ctx.fillStyle = cell.gateLocked ? '#475569' : '#059669';
            ctx.fillRect(cx - 24, cy - 8, 48, 16);
            ctx.strokeStyle = '#0f172a';
            ctx.strokeRect(cx - 24, cy - 8, 48, 16);
            ctx.fillStyle = '#ffffff';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(cell.gateLocked ? '🔒 ВРАТА' : '🔓 ОТКРЫТО', cx, cy + 5);
          }

          // Lever
          if (cell.type === 'lever') {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(cx - 10, cy + 4, 20, 8);
            ctx.strokeStyle = cell.leverActivated ? '#38bdf8' : '#f59e0b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 4);
            ctx.lineTo(cx + (cell.leverActivated ? 12 : -12), cy - 14);
            ctx.stroke();
            ctx.fillStyle = cell.leverActivated ? '#38bdf8' : '#ef4444';
            ctx.beginPath();
            ctx.arc(cx + (cell.leverActivated ? 12 : -12), cy - 14, 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Barrel
          if (cell.type === 'barrel') {
            if (!cell.barrelBroken) {
              ctx.fillStyle = '#78350f';
              ctx.beginPath();
              ctx.roundRect(cx - 14, cy - 16, 28, 32, 6);
              ctx.fill();
              ctx.strokeStyle = '#94a3b8';
              ctx.lineWidth = 2;
              ctx.stroke();
              // Iron hoops
              ctx.beginPath();
              ctx.moveTo(cx - 14, cy - 6); ctx.lineTo(cx + 14, cy - 6);
              ctx.moveTo(cx - 14, cy + 6); ctx.lineTo(cx + 14, cy + 6);
              ctx.stroke();
            } else {
              ctx.fillStyle = '#451a03';
              ctx.beginPath();
              ctx.ellipse(cx, cy + 6, 16, 6, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Chest
          if (cell.type === 'chest') {
            const r = rarityById(cell.chestTier || 'rare');
            ctx.fillStyle = '#854d0e';
            ctx.beginPath();
            ctx.roundRect(cx - 18, cy - 12, 36, 24, 5);
            ctx.fill();
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Gold lock clasp
            ctx.fillStyle = cell.cleared ? '#94a3b8' : '#fbbf24';
            ctx.fillRect(cx - 4, cy - 2, 8, 8);
          }

          // Shrine
          if (cell.type === 'shrine') {
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 8, 22, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // Floating crystal
            const floatOffset = Math.sin(now * 0.004) * 6;
            ctx.save();
            ctx.translate(cx, cy - 10 + floatOffset);
            ctx.fillStyle = cell.cleared ? '#64748b' : '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = cell.cleared ? 0 : 16;
            ctx.beginPath();
            ctx.moveTo(0, -14);
            ctx.lineTo(10, 0);
            ctx.lineTo(0, 14);
            ctx.lineTo(-10, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Monsters
          if ((cell.type === 'enemy' || cell.type === 'boss') && !cell.cleared) {
            ctx.save();
            const isBoss = cell.type === 'boss';
            const mSize = isBoss ? 44 : 28;

            if (cell.hitFlashTimer && cell.hitFlashTimer > 0) {
              cell.hitFlashTimer = Math.max(0, cell.hitFlashTimer - dt);
              ctx.filter = 'brightness(3.5)';
            }

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + mSize / 2 + 4, mSize / 2, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            if (cell.monsterType === 'eyeball') {
              // Beholder Floating Eye
              const eyeBob = Math.sin(now * 0.005 + x) * 4;
              const eyeY = cy + eyeBob;

              // Dark energy aura
              const aura = ctx.createRadialGradient(cx, eyeY, 4, cx, eyeY, 26);
              aura.addColorStop(0, 'rgba(168,85,247,0.8)');
              aura.addColorStop(1, 'rgba(168,85,247,0)');
              ctx.fillStyle = aura;
              ctx.beginPath();
              ctx.arc(cx, eyeY, 26, 0, Math.PI * 2);
              ctx.fill();

              // Eyeball body
              ctx.fillStyle = '#4c1d95';
              ctx.beginPath();
              ctx.arc(cx, eyeY, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#a855f7';
              ctx.lineWidth = 2;
              ctx.stroke();

              // Big Pupil
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(cx, eyeY, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#dc2626';
              ctx.beginPath();
              ctx.arc(cx, eyeY, 3.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (isBoss) {
              // Boss Minotaur
              ctx.fillStyle = '#7f1d1d';
              ctx.beginPath();
              ctx.roundRect(cx - 20, cy - 22, 40, 44, 10);
              ctx.fill();
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 3;
              ctx.stroke();

              // Horns
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.moveTo(cx - 16, cy - 16);
              ctx.lineTo(cx - 28, cy - 34);
              ctx.lineTo(cx - 12, cy - 24);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(cx + 16, cy - 16);
              ctx.lineTo(cx + 28, cy - 34);
              ctx.lineTo(cx + 12, cy - 24);
              ctx.fill();

              // Red eyes
              ctx.fillStyle = '#f87171';
              ctx.fillRect(cx - 10, cy - 10, 5, 4);
              ctx.fillRect(cx + 5, cy - 10, 5, 4);
            } else {
              // Skeleton Warrior
              ctx.fillStyle = '#e2e8f0';
              // Skull
              ctx.beginPath();
              ctx.arc(cx, cy - 8, 9, 0, Math.PI * 2);
              ctx.fill();
              // Eye sockets
              ctx.fillStyle = '#22c55e';
              ctx.fillRect(cx - 5, cy - 9, 3, 3);
              ctx.fillRect(cx + 2, cy - 9, 3, 3);
              // Spine & Ribs
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 12);
              ctx.moveTo(cx - 7, cy + 3); ctx.lineTo(cx + 7, cy + 3);
              ctx.moveTo(cx - 6, cy + 8); ctx.lineTo(cx + 6, cy + 8);
              ctx.stroke();
              // Rusty sword
              ctx.strokeStyle = '#78350f';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(cx + 10, cy + 4); ctx.lineTo(cx + 20, cy - 6);
              ctx.stroke();
            }

            ctx.restore();

            // Floating HP Bar over monster
            const maxHp = cell.monsterMaxHp || 500;
            const curHp = cell.monsterHp || 0;
            const hpRatio = Math.max(0, Math.min(1, curHp / maxHp));
            const barW = isBoss ? 56 : 38;
            const barH = 5;

            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(cx - barW / 2, cy - mSize - 8, barW, barH);
            ctx.fillStyle = isBoss ? '#ef4444' : '#f97316';
            ctx.fillRect(cx - barW / 2, cy - mSize - 8, barW * hpRatio, barH);
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx - barW / 2, cy - mSize - 8, barW, barH);
          }
        }
      }

      // 4. Draw Player Character
      const px = d.realX;
      const py = d.realY;

      ctx.save();
      ctx.translate(px, py);

      // Player Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flowing Crimson Cape
      const capeWave = Math.sin(d.walkTimer) * 4;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(10, -6);
      ctx.lineTo(12 + capeWave, 16);
      ctx.lineTo(-12 + capeWave, 16);
      ctx.closePath();
      ctx.fill();

      // Armor Body (Plate with Cyan Runes)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 22, 5);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Head & Helm
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, -14, 8, 0, Math.PI * 2);
      ctx.fill();
      // Glowing Cyan Visor
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-4, -15, 8, 2.5);

      // Sword Swing Arc on Attack
      if (d.attackTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startAngle = d.facing === 'left' ? Math.PI * 0.7 : -Math.PI * 0.2;
        const endAngle = startAngle + (d.facing === 'left' ? -Math.PI * 0.8 : Math.PI * 0.8);
        ctx.arc(0, 0, 32, startAngle, endAngle);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // 5. Draw Particles & Floating Combat Text
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;

        if (p.isText && p.text) {
          ctx.fillStyle = p.color;
          ctx.font = 'bold 15px sans-serif';
          ctx.shadowColor = 'rgba(0,0,0,0.95)';
          ctx.shadowBlur = 4;
          ctx.textAlign = 'center';
          ctx.fillText(p.text, p.x, p.y);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 6. Dynamic Radial Fog of War Vignette
      const darkGrad = ctx.createRadialGradient(px, py, 90, px, py, 260);
      darkGrad.addColorStop(0, 'rgba(10, 11, 16, 0)');
      darkGrad.addColorStop(0.7, 'rgba(10, 11, 16, 0.65)');
      darkGrad.addColorStop(1, 'rgba(10, 11, 16, 0.98)');
      ctx.fillStyle = darkGrad;
      ctx.fillRect(targetCamX - sx, targetCamY - sy, W, H);

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [dungeon]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn font-sans">
      <div className="relative w-full max-w-6xl h-[92vh] bg-slate-900/95 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Top Dark Fantasy Roguelite HUD Plate */}
        <div className="flex items-center justify-between p-3.5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          
          {/* Top-Left: Player Stats (Matches Screenshot) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-2 flex flex-col min-w-[220px] shadow-lg">
            <div className="flex items-center justify-between text-xs font-black text-slate-200">
              <span>{heroName} · {heroClass?.name || 'Воин'}</span>
              <span className="text-emerald-400 font-mono text-[10px]">❤️ {Math.round(derived.maxHp)}/{Math.round(derived.maxHp)}</span>
            </div>
            {/* Red Roguelite HP Bar */}
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden mt-1.5 border border-slate-800">
              <div className="h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full w-full" />
            </div>
          </div>

          {/* Top-Center Message Log */}
          <div className="hidden md:flex flex-col items-center max-w-md text-center px-4">
            <span className="text-[11px] text-amber-300 font-bold leading-tight drop-shadow">
              {logMessage}
            </span>
            {activeBuff && (
              <span className="text-[10px] text-cyan-400 font-mono mt-0.5 animate-pulse">
                ⚡ Благословение: {activeBuff}
              </span>
            )}
          </div>

          {/* Top-Right: Dungeon Stats & Action Controls (Matches Screenshot) */}
          <div className="flex items-center gap-2">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-3.5 py-1.5 flex items-center gap-3 text-xs shadow-lg">
              <div className="flex flex-col text-right">
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                  {difficulty === 'mythic' ? 'ВЕЛИКАЯ БЕЗДНА' : difficulty === 'heroic' ? 'НИЖНЯЯ ГАЛЕРЕЯ' : 'ПРЕДДВЕРИЕ'}
                </span>
                <span className="font-bold text-amber-400 font-mono">{dungeon.goldFound} зол.</span>
                <span className="text-[10px] text-purple-400 font-mono">{dungeon.ashCollected} пепла · {dungeon.enemiesKilled} побед</span>
              </div>
            </div>

            {/* Sound Toggle */}
            <button
              onClick={() => {
                const nextMuted = !isSoundMuted;
                setIsSoundMuted(nextMuted);
                sound.setSfxMuted(nextMuted);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 transition-all cursor-pointer"
            >
              {isSoundMuted ? '🔇' : 'Звук'}
            </button>

            {/* Exit [ESC] */}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-red-950 text-slate-400 hover:text-red-300 font-bold text-sm flex items-center justify-center border border-slate-800 transition-all cursor-pointer"
              title="Закрыть [ESC]"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 2D Canvas Dungeon Viewport */}
        <div className="relative flex-1 min-h-0 bg-black flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1024}
            height={640}
            className="w-full h-full object-cover block cursor-crosshair"
            onClick={performAction}
          />

          {/* On-screen Controls Overlay Helper */}
          <div className="absolute bottom-3 left-3 bg-slate-950/80 border border-slate-800/80 rounded-2xl px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur pointer-events-none flex items-center gap-3">
            <span>🎮 <b className="text-slate-200">WASD / Стрелки</b> — движение</span>
            <span>⚔️ <b className="text-slate-200">Пробел / ЛКМ / [E]</b> — атака / действие</span>
          </div>

          {/* Virtual Mobile / Mouse D-Pad & Attack Button in Bottom Right */}
          <div className="absolute bottom-3 right-3 flex items-center gap-3 bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-3xl backdrop-blur shadow-2xl">
            {/* D-Pad */}
            <div className="flex flex-col items-center gap-1">
              <button
                onMouseDown={() => { keysPressed.current['w'] = true; }}
                onMouseUp={() => { keysPressed.current['w'] = false; }}
                onTouchStart={() => { keysPressed.current['w'] = true; }}
                onTouchEnd={() => { keysPressed.current['w'] = false; }}
                className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-black text-xs border border-slate-700 active:scale-90 flex items-center justify-center"
              >
                ▲
              </button>
              <div className="flex gap-1">
                <button
                  onMouseDown={() => { keysPressed.current['a'] = true; }}
                  onMouseUp={() => { keysPressed.current['a'] = false; }}
                  onTouchStart={() => { keysPressed.current['a'] = true; }}
                  onTouchEnd={() => { keysPressed.current['a'] = false; }}
                  className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-black text-xs border border-slate-700 active:scale-90 flex items-center justify-center"
                >
                  ◀
                </button>
                <button
                  onMouseDown={() => { keysPressed.current['s'] = true; }}
                  onMouseUp={() => { keysPressed.current['s'] = false; }}
                  onTouchStart={() => { keysPressed.current['s'] = true; }}
                  onTouchEnd={() => { keysPressed.current['s'] = false; }}
                  className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-black text-xs border border-slate-700 active:scale-90 flex items-center justify-center"
                >
                  ▼
                </button>
                <button
                  onMouseDown={() => { keysPressed.current['d'] = true; }}
                  onMouseUp={() => { keysPressed.current['d'] = false; }}
                  onTouchStart={() => { keysPressed.current['d'] = true; }}
                  onTouchEnd={() => { keysPressed.current['d'] = false; }}
                  className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-black text-xs border border-slate-700 active:scale-90 flex items-center justify-center"
                >
                  ▶
                </button>
              </div>
            </div>

            {/* Action / Attack Button */}
            <button
              onClick={performAction}
              className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 hover:scale-105 active:scale-95 text-white font-black text-xl shadow-lg border border-red-400 flex items-center justify-center cursor-pointer"
              title="Атака / Действие [Пробел]"
            >
              ⚔️
            </button>
          </div>
        </div>

        {/* Bottom Bar: Mode Switcher & Difficulty */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold hidden sm:inline">Сложность Склепа:</span>
            <div className="flex bg-slate-900 rounded-xl p-0.5 border border-slate-800 text-xs font-black">
              {(['normal', 'heroic', 'mythic'] as const).map(d => (
                <button
                  key={d}
                  onClick={() => {
                    setDifficulty(d);
                    startNewDungeon(sizeSetting, d);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    difficulty === d ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d === 'normal' ? 'Обычный' : d === 'heroic' ? 'Героический' : 'Мифический'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold hidden sm:inline">Размер карты:</span>
            <div className="flex bg-slate-900 rounded-xl p-0.5 border border-slate-800 text-xs font-black">
              {([9, 11, 13] as const).map(sz => (
                <button
                  key={sz}
                  onClick={() => {
                    setSizeSetting(sz);
                    startNewDungeon(sz, difficulty);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    sizeSetting === sz ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sz}x{sz}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loot Popup Modal */}
        {lootModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
            <div className="bg-slate-900 border border-amber-500/60 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
              <div className="text-4xl animate-bounce">🎁</div>
              <h3 className="text-lg font-black text-amber-300">Сокровище Склепа!</h3>
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-left">
                <div className="text-sm font-bold text-slate-100">{lootModal.item.name}</div>
                <div className="text-xs text-amber-400 mt-1">+{fmt(lootModal.gold)} золота</div>
              </div>
              <button
                onClick={() => setLootModal(null)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-black text-sm shadow hover:brightness-110 active:scale-95 cursor-pointer"
              >
                Забрать награду
              </button>
            </div>
          </div>
        )}

        {/* Victory Modal */}
        {victoryModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
            <div className="bg-slate-900 border border-emerald-500/60 rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
              <div className="text-5xl animate-bounce">👑</div>
              <h2 className="text-2xl font-black text-emerald-400">ПОБЕДА В ЛАБИРИНТЕ!</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Владыка Склепа повержен. Вы открыли {dungeon.chestsOpened} сундуков, истребили {dungeon.enemiesKilled} тварей и собрали {fmt(dungeon.goldFound)} золота!
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => startNewDungeon(sizeSetting, difficulty)}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow transition-all cursor-pointer"
                >
                  Следующий спуск
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm shadow transition-all cursor-pointer"
                >
                  Выйти
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
