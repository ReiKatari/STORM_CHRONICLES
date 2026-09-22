import { useEffect, useRef } from 'react';
import { useGame } from '@/game/store';
import { fmt } from '@/game/engine';
import { zoneById } from '@/game/monsters';
import { getClassById } from '@/game/classes';
import { PETS } from '@/game/pets';
import { sound } from '@/game/sound';
import type { FxEvent } from '@/game/types';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  size: number;
  color: string;
  gravity?: number;
  kind?: 'spark' | 'ring' | 'text' | 'slash' | 'shield' | 'dust' | 'pillar' | 'orb';
  text?: string;
  angle?: number;
  targetX?: number;
  targetY?: number;
}

interface TileDecor {
  x: number;
  icon: string;
  size: number;
  phase: number;
}

const imageCache: Record<string, HTMLImageElement> = {};

function getImageAsset(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!imageCache[src]) {
    const img = new Image();
    img.src = src;
    imageCache[src] = img;
  }
  return imageCache[src].complete && imageCache[src].naturalWidth > 0 ? imageCache[src] : null;
}

export default function CombatCanvas() {
  const manualAttack = useGame(s => s.manualAttack);
  const manualBlock = useGame(s => s.manualBlock);
  const manualFlee = useGame(s => s.manualFlee);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const shake = useRef<number>(0);
  const playerLunge = useRef<number>(0);
  const petLunge = useRef<number>(0);
  const monsterHit = useRef<number>(0);
  const time = useRef<number>(0);
  const lastZone = useRef<string>('');
  const tiles = useRef<TileDecor[]>([]);
  const ambient = useRef<{ x: number; y: number; vx: number; vy: number; size: number; alpha: number; phase: number }[]>([]);
  const processedFxIds = useRef<Set<number>>(new Set());

  useEffect(() => {
    // Preload background assets
    getImageAsset('/backgrounds/hills.jpg');
    getImageAsset('/backgrounds/sea.jpg');
    getImageAsset('/backgrounds/abyss.jpg');
    getImageAsset('/backgrounds/forest.jpg');
    getImageAsset('/backgrounds/volcano.jpg');
    getImageAsset('/backgrounds/mine.jpg');
    getImageAsset('/backgrounds/swamp.jpg');
    getImageAsset('/backgrounds/desert.jpg');
    getImageAsset('/backgrounds/vault.jpg');
    getImageAsset('/backgrounds/grotto.jpg');
    getImageAsset('/backgrounds/castle.jpg');
    getImageAsset('/backgrounds/peaks.jpg');
    getImageAsset('/backgrounds/catacombs.jpg');
    getImageAsset('/backgrounds/garden.jpg');
    getImageAsset('/backgrounds/throne.jpg');
    getImageAsset('/backgrounds/astral.jpg');

    // Preload monster & pet art assets
    getImageAsset('/monsters/wisp.jpg');
    getImageAsset('/monsters/storm_elemental.jpg');
    getImageAsset('/monsters/harpy.jpg');
    getImageAsset('/pets/pet_dragon.jpg');
    getImageAsset('/pets/pet_golem.jpg');
    getImageAsset('/pets/pet_spirit.jpg');
    getImageAsset('/pets/pet_wolf.jpg');
    getImageAsset('/pets/pet_mech.jpg');
    getImageAsset('/pets/pet_phoenix.jpg');
    getImageAsset('/pets/pet_hydra.jpg');
    getImageAsset('/pets/pet_griffin.jpg');
    getImageAsset('/pets/pet_sphinx.jpg');

    // Preload hero class art assets
    getImageAsset('/heroes/hero_paladin.jpg');
    getImageAsset('/heroes/hero_necromancer.jpg');
    getImageAsset('/heroes/hero_archmage.jpg');
    getImageAsset('/heroes/hero_berserker.jpg');
    getImageAsset('/heroes/hero_assassin.jpg');
    getImageAsset('/heroes/hero_ranger.jpg');
    getImageAsset('/heroes/hero_druid.jpg');
    getImageAsset('/heroes/hero_engineer.jpg');
    getImageAsset('/heroes/hero_monk.jpg');
    getImageAsset('/heroes/hero_deathknight.jpg');

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, rect.width || canvas.parentElement?.clientWidth || 700);
      const h = Math.max(200, rect.height || canvas.parentElement?.clientHeight || 350);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawnFx = (fx: FxEvent, W: number, H: number) => {
      const px = W * 0.25, py = H * 0.48;
      const mx = W * 0.75, my = H * 0.48;
      const P = particles.current;

      const burst = (x: number, y: number, n: number, color: string, speed: number, size = 3, grav = 300) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = (0.3 + Math.random() * 0.7) * speed;
          P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0, maxLife: 0.4 + Math.random() * 0.5, size: size * (0.5 + Math.random()), color, gravity: grav, kind: 'spark' });
        }
      };

      const floatText = (x: number, y: number, text: string, color: string, size: number) => {
        P.push({ x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 20, vy: -70, life: 0, maxLife: 1.1, size, color, gravity: 0, kind: 'text', text });
      };

      switch (fx.type) {
        case 'monsterHit':
          burst(mx, my - 40, 24, '#f87171', 260);
          P.push({ x: mx - 20, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.28, size: 55, color: '#f87171', gravity: 0, kind: 'slash', angle: Math.PI / 4 });
          floatText(mx, my - 95, `-${fmt(typeof fx.value === 'number' ? fx.value : parseFloat(fx.value as any) || 0)}`, '#f87171', 24);
          monsterHit.current = 0.22; playerLunge.current = 0.24;
          break;

        case 'crit':
          burst(mx, my - 40, 45, '#facc15', 380, 5);
          P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 160, color: '#facc15', gravity: 0, kind: 'ring' });
          P.push({ x: mx - 30, y: my - 50, vx: 0, vy: 0, life: 0, maxLife: 0.38, size: 85, color: '#facc15', gravity: 0, kind: 'slash', angle: Math.PI / 4 });
          P.push({ x: mx + 30, y: my - 50, vx: 0, vy: 0, life: 0, maxLife: 0.38, size: 85, color: '#fb923c', gravity: 0, kind: 'slash', angle: -Math.PI / 4 });
          floatText(mx, my - 105, `💥 КРИТ ${fmt(typeof fx.value === 'number' ? fx.value : parseFloat(fx.value as any) || 0)}`, '#facc15', 36);
          shake.current = Math.max(shake.current, 12);
          monsterHit.current = 0.28; playerLunge.current = 0.28;
          break;

        case 'block':
          P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.55, size: 140, color: '#38bdf8', gravity: 0, kind: 'shield' });
          burst(px, py - 40, 32, '#38bdf8', 240, 4, -60);
          floatText(px, py - 105, fx.text ?? '🛡️ СТАЛЬНОЙ БЛОК!', '#38bdf8', 26);
          shake.current = Math.max(shake.current, 5);
          break;

        case 'flee':
          for (let i = 0; i < 30; i++) {
            P.push({
              x: px + (Math.random() - 0.5) * 50,
              y: py - 20 + (Math.random() - 0.5) * 30,
              vx: -200 - Math.random() * 160,
              vy: -30 + (Math.random() - 0.5) * 70,
              life: 0, maxLife: 0.7, size: 12 + Math.random() * 18,
              color: '#94a3b8', gravity: -30, kind: 'dust'
            });
          }
          floatText(px, py - 95, fx.text ?? '🏃 ПОБЕГ НА ЭТАП 1!', '#a855f7', 26);
          playerLunge.current = -0.3;
          break;

        case 'skill': {
          const sId = (fx.skillId || '').toLowerCase();
          const col = fx.color || '#c084fc';
          floatText(mx, my - 115, fx.text ?? '✨ СКИЛЛ', col, 30);
          monsterHit.current = 0.32;
          playerLunge.current = 0.30;

          // Flying Projectile Orb from Hero (px, py) to Monster (mx, my)
          const dx = mx - px;
          const dy = (my - 40) - (py - 40);
          const dist = Math.hypot(dx, dy);
          const projSpeed = 700;
          const flightTime = dist / projSpeed;

          P.push({
            x: px + 30, y: py - 40,
            vx: (dx / dist) * projSpeed,
            vy: (dy / dist) * projSpeed,
            life: 0,
            maxLife: flightTime,
            size: 24,
            color: col,
            gravity: 0,
            kind: 'orb',
            targetX: mx,
            targetY: my - 40
          });

          // ===== INDIVIDUAL 100% UNIQUE PALADIN SKILL ANIMATIONS =====
          if (sId === 'pal_holy_light') {
            sound.playHoly();
            // Golden vertical healing beam over hero + bright golden shockwave over monster
            P.push({ x: px, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 70, color: '#fde047', gravity: 0, kind: 'pillar' });
            P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 140, color: '#facc15', gravity: 0, kind: 'ring' });
            burst(px, py - 40, 30, '#facc15', 250, 4, -40);
            burst(mx, my - 40, 25, '#fde047', 200, 3.5);
            floatText(px, py - 90, '✨ +ЗДОРОВЬЕ СВЯТОЙ СВЕТ', '#fde047', 22);
          }
          else if (sId === 'pal_shield_bash') {
            sound.playSlash();
            // Cyan heavy shield barrier slamming monster with concussive ring
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 160, color: '#38bdf8', gravity: 0, kind: 'shield' });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 180, color: '#38bdf8', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 45, '#38bdf8', 350, 5, 20);
            shake.current = Math.max(shake.current, 14);
          }
          else if (sId === 'pal_judgement') {
            sound.playHoly();
            // Giant diagonal red/gold sword of judgement descending onto monster
            P.push({ x: mx - 20, y: my - 80, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 160, color: '#ef4444', gravity: 0, kind: 'slash', angle: Math.PI / 4 });
            P.push({ x: mx + 20, y: my - 80, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 160, color: '#facc15', gravity: 0, kind: 'slash', angle: -Math.PI / 4 });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 220, color: '#ef4444', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 60, '#facc15', 400, 5.5);
            shake.current = Math.max(shake.current, 22);
          }
          else if (sId === 'pal_sun_ray') {
            sound.playFireball();
            // Intense bright yellow laser beam beaming horizontally from hero to monster
            P.push({ x: mx, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.65, size: 110, color: '#fde047', gravity: 0, kind: 'pillar' });
            for (let i = 0; i < 50; i++) {
              P.push({ x: px + (mx - px) * (i / 50), y: py - 40 + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0, maxLife: 0.4, size: 6, color: '#fde047', gravity: 0, kind: 'spark' });
            }
            burst(mx, my - 40, 70, '#fde047', 420, 6, -80);
            shake.current = Math.max(shake.current, 18);
          }
          else if (sId === 'pal_consecration') {
            sound.playFireball();
            // Fiery orange flame pool under monster with rising embers
            P.push({ x: mx, y: my - 20, vx: 0, vy: 0, life: 0, maxLife: 0.7, size: 240, color: '#fb923c', gravity: 0, kind: 'ring' });
            for (let i = 0; i < 45; i++) {
              P.push({ x: mx + (Math.random() - 0.5) * 120, y: my - 20, vx: (Math.random() - 0.5) * 20, vy: -180 - Math.random() * 220, life: 0, maxLife: 0.6, size: 5 + Math.random() * 5, color: '#fb923c', gravity: -20, kind: 'spark' });
            }
            shake.current = Math.max(shake.current, 12);
          }
          else if (sId === 'pal_divine_shield') {
            sound.playHoly();
            // Triple glowing golden sphere domes around player
            P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.7, size: 170, color: '#fde68a', gravity: 0, kind: 'shield' });
            P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 210, color: '#facc15', gravity: 0, kind: 'ring' });
            burst(px, py - 40, 40, '#fde68a', 280, 5);
            floatText(px, py - 95, '🕊️ БОЖЕСТВЕННЫЙ ЩИТ!', '#fde68a', 24);
          }
          else if (sId === 'pal_blessing_might') {
            sound.playHoly();
            // Golden muscle strength aura over player
            P.push({ x: px, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 60, color: '#eab308', gravity: 0, kind: 'pillar' });
            burst(px, py - 40, 35, '#eab308', 320, 5.5);
            floatText(px, py - 95, '💪 МАТЕРЯЛА СИЛА!', '#eab308', 24);
          }
          else if (sId === 'pal_hammer_wrath') {
            sound.playSlash();
            // Heavy thrown hammer impact with catastrophic shockwave ring
            P.push({ x: mx - 30, y: my - 60, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 170, color: '#eab308', gravity: 0, kind: 'slash', angle: Math.PI / 3 });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 250, color: '#facc15', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 80, '#eab308', 480, 6.5);
            shake.current = Math.max(shake.current, 25);
          }
          else if (sId === 'pal_radiant_beam') {
            sound.playSpell();
            // Electric radiant beam connecting player and monster
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 190, color: '#facc15', gravity: 0, kind: 'ring' });
            for (let i = 0; i < 40; i++) {
              P.push({ x: px + (mx - px) * Math.random(), y: py - 40 + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0, maxLife: 0.35, size: 4, color: '#facc15', gravity: 0, kind: 'spark' });
            }
            shake.current = Math.max(shake.current, 15);
          }
          else if (sId === 'pal_avenging_wrath') {
            sound.playHoly();
            // Golden wings particle explosion behind hero
            P.push({ x: px - 40, y: py - 60, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 130, color: '#f59e0b', gravity: 0, kind: 'slash', angle: -Math.PI / 4 });
            P.push({ x: px + 40, y: py - 60, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 130, color: '#f59e0b', gravity: 0, kind: 'slash', angle: Math.PI / 4 });
            P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.55, size: 220, color: '#f59e0b', gravity: 0, kind: 'ring' });
            burst(px, py - 40, 50, '#f59e0b', 380, 5.5);
            floatText(px, py - 100, '👑 КРЫЛЬЯ ВОЗМЕЗДИЯ!', '#f59e0b', 26);
          }
          else if (sId === 'pal_bastion_faith') {
            sound.playHoly();
            // Translucent cyan fortress wall on hero
            P.push({ x: px + 20, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 180, color: '#38bdf8', gravity: 0, kind: 'shield' });
            burst(px, py - 40, 40, '#38bdf8', 260, 4.5);
          }
          else if (sId === 'pal_lay_on_hands') {
            sound.playHoly();
            // Green/gold divine emerald fountain over hero
            P.push({ x: px, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.65, size: 100, color: '#22c55e', gravity: 0, kind: 'pillar' });
            P.push({ x: px, y: py - 40, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 200, color: '#22c55e', gravity: 0, kind: 'ring' });
            burst(px, py - 40, 60, '#22c55e', 340, 6, -100);
            floatText(px, py - 100, '💚 ВОЗЛОЖЕНИЕ РУК +100% ЗДОРОВЬЯ', '#22c55e', 26);
          }
          else if (sId === 'pal_dawn_light') {
            sound.playFireball();
            // Blinding sunrise flash over monster
            P.push({ x: mx, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 140, color: '#fbbf24', gravity: 0, kind: 'pillar' });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 260, color: '#fbbf24', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 75, '#fbbf24', 450, 6);
            shake.current = Math.max(shake.current, 16);
          }
          else if (sId === 'pal_holy_shock') {
            sound.playHoly();
            // Holy thunderbolt shock
            P.push({ x: mx, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 80, color: '#facc15', gravity: 0, kind: 'pillar' });
            burst(mx, my - 40, 50, '#facc15', 380, 5.5);
            shake.current = Math.max(shake.current, 15);
          }
          else if (sId === 'pal_sun_god_aegis') {
            sound.playHoly();
            // Triple solar pillars surrounding monster
            P.push({ x: mx - 40, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 60, color: '#fbbf24', gravity: 0, kind: 'pillar' });
            P.push({ x: mx + 40, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 60, color: '#fbbf24', gravity: 0, kind: 'pillar' });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 280, color: '#fde047', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 85, '#fbbf24', 480, 6.5);
            shake.current = Math.max(shake.current, 24);
          }
          else if (sId === 'pal_divine_apocalypse') {
            sound.playHoly();
            // Cataclysmic apocalypse explosion
            P.push({ x: mx, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.7, size: 160, color: '#fef08a', gravity: 0, kind: 'pillar' });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.55, size: 320, color: '#fde047', gravity: 0, kind: 'ring' });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.45, size: 220, color: '#ef4444', gravity: 0, kind: 'ring' });
            burst(mx, my - 40, 110, '#fde047', 550, 7.5);
            shake.current = Math.max(shake.current, 32);
          }
          // 2. FIRE / METEOR / PYRO SKILLS
          else if (sId.includes('fire') || sId.includes('meteor') || sId.includes('flame') || sId.includes('pyro') || sId.includes('burn') || col === '#ef4444' || col === '#fb923c') {
            sound.playFireball();
            burst(mx, my - 40, 85, '#ef4444', 480, 6.5, 80);
            burst(mx, my - 40, 60, '#f97316', 400, 5.5, -90);
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.48, size: 240, color: '#ef4444', gravity: 0, kind: 'ring' });
            P.push({ x: mx - 45, y: my - 65, vx: 0, vy: 0, life: 0, maxLife: 0.38, size: 110, color: '#f97316', gravity: 0, kind: 'slash', angle: Math.PI / 3 });
            shake.current = Math.max(shake.current, 20);
          }
          // 3. ICE / FROST / BLIZZARD SKILLS
          else if (sId.includes('frost') || sId.includes('ice') || sId.includes('blizzard') || sId.includes('cold') || col === '#38bdf8' || col === '#a5f3fc') {
            sound.playFrost();
            burst(mx, my - 40, 80, '#38bdf8', 360, 5.5, -140);
            burst(mx, my - 40, 50, '#a5f3fc', 420, 4.5, 30);
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.52, size: 200, color: '#38bdf8', gravity: 0, kind: 'ring' });
            shake.current = Math.max(shake.current, 12);
          }
          // 4. SHADOW / NECRO / POISON SKILLS
          else if (sId.includes('shadow') || sId.includes('necro') || sId.includes('poison') || sId.includes('venom') || sId.includes('dark') || col === '#a855f7' || col === '#22c55e') {
            sound.playSpell();
            burst(mx, my - 40, 75, col, 370, 5.5, 30);
            P.push({ x: mx - 40, y: my - 70, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 120, color: col, gravity: 0, kind: 'slash', angle: Math.PI / 6 });
            P.push({ x: mx + 30, y: my - 50, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 120, color: col, gravity: 0, kind: 'slash', angle: -Math.PI / 6 });
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 180, color: col, gravity: 0, kind: 'ring' });
            shake.current = Math.max(shake.current, 14);
          }
          // 5. BERSERKER / WARRIOR / WHIRLWIND / MONK SKILLS
          else if (sId.includes('ber') || sId.includes('cleave') || sId.includes('whirl') || sId.includes('execute') || sId.includes('slash') || sId.includes('rage') || sId.includes('mnk') || sId.includes('eng')) {
            sound.playSlash();
            burst(mx, my - 40, 85, '#dc2626', 450, 6.5, 40);
            P.push({ x: mx - 45, y: my - 75, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 140, color: '#dc2626', gravity: 0, kind: 'slash', angle: Math.PI / 4 });
            P.push({ x: mx + 45, y: my - 35, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 140, color: '#ef4444', gravity: 0, kind: 'slash', angle: -Math.PI / 4 });
            shake.current = Math.max(shake.current, 22);
          }
          // 6. RANGER / NATURE / ARROW / DRUID SKILLS
          else if (sId.includes('range') || sId.includes('arrow') || sId.includes('shot') || sId.includes('nature') || sId.includes('druid') || sId.includes('dru_')) {
            sound.playSpell();
            for (let i = 0; i < 4; i++) {
              P.push({ x: px + 40 + i * 15, y: py - 50 + i * 10, vx: 0, vy: 0, life: 0, maxLife: 0.38, size: 95, color: '#4ade80', gravity: 0, kind: 'slash', angle: 0 });
            }
            burst(mx, my - 40, 65, '#4ade80', 380, 5);
            shake.current = Math.max(shake.current, 13);
          }
          // 7. DEFAULT ALL OTHER SKILLS
          else {
            sound.playSpell();
            burst(mx, my - 40, 70, col, 400, 5.5);
            P.push({ x: mx, y: my - 40, vx: 0, vy: 0, life: 0, maxLife: 0.42, size: 170, color: col, gravity: 0, kind: 'ring' });
            P.push({ x: mx - 35, y: my - 55, vx: 0, vy: 0, life: 0, maxLife: 0.38, size: 100, color: col, gravity: 0, kind: 'slash', angle: Math.PI / 4 });
            shake.current = Math.max(shake.current, 12);
          }
          break;
        }
        case 'petHit':
          setTimeout(() => {
            sound.playSpell();
            burst(mx - 30, my - 40, 26, fx.color ?? '#38bdf8', 280, 3.5, -40);
            P.push({ x: mx - 25, y: my - 45, vx: 0, vy: 0, life: 0, maxLife: 0.32, size: 70, color: fx.color ?? '#38bdf8', gravity: 0, kind: 'slash', angle: Math.PI / 3 });
            floatText(mx - 20, my - 90, fx.text ?? '🐾 ПИТОМЕЦ', fx.color ?? '#38bdf8', 24);
            monsterHit.current = 0.20;
            petLunge.current = 0.25;
          }, 160);
          break;
        case 'playerHit':
          burst(px, py - 30, 18, '#ef4444', 220);
          floatText(px, py - 95, `-${fmt(typeof fx.value === 'number' ? fx.value : parseFloat(fx.value as any) || 0)}`, '#ef4444', 24);
          shake.current = Math.max(shake.current, 7);
          break;
        case 'dodge':
          floatText(px, py - 85, '💨 Уворот!', '#38bdf8', 20);
          break;
        case 'heal':
          burst(px, py - 30, 30, '#4ade80', 180, 4, -120);
          floatText(px, py - 95, fx.text ?? '+ЗДОРОВЬЕ', '#4ade80', 26);
          break;
        case 'loot':
          P.push({ x: mx, y: my - 50, vx: 0, vy: -130, life: 0, maxLife: 1.5, size: 22, color: fx.color ?? '#facc15', gravity: 0, kind: 'text', text: `✨ ${fx.text}` });
          break;
        case 'levelup':
          burst(px, py - 20, 70, '#facc15', 360, 5, -180);
          burst(px, py - 20, 40, '#4ade80', 280, 4, -130);
          floatText(px, py - 115, `✨ ${fx.text}`, '#facc15', 32);
          shake.current = 12;
          break;
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      time.current += dt;

      playerLunge.current = Math.max(0, playerLunge.current - dt);
      petLunge.current = Math.max(0, petLunge.current - dt);
      monsterHit.current = Math.max(0, monsterHit.current - dt);
      shake.current = Math.max(0, shake.current - dt * 25);

      const s = useGame.getState();
      const zone = zoneById(s.zoneId);
      const heroClass = s.classId ? getClassById(s.classId) : null;

      // Handle Fx Queue (using Set tracking to guarantee no skipped animation events)
      if (s.fxQueue && s.fxQueue.length > 0) {
        const rect = canvas.getBoundingClientRect();
        s.fxQueue.forEach(fx => {
          if (!processedFxIds.current.has(fx.id)) {
            processedFxIds.current.add(fx.id);
            spawnFx(fx, rect.width, rect.height);
          }
        });
        if (processedFxIds.current.size > 200) {
          processedFxIds.current.clear();
        }
      }

      // Re-init ambient if zone changed
      if (lastZone.current !== s.zoneId) {
        lastZone.current = s.zoneId;
        const rect = canvas.getBoundingClientRect();
        const W = rect.width, H = rect.height;

        ambient.current = Array.from({ length: 32 }, () => ({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 28,
          size: 1.5 + Math.random() * 3,
          alpha: 0.2 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
        }));

        const bgDecor: Record<string, string[]> = {
          slimes: ['🌿', '🌱', '🪨', '🍃'],
          rats: ['🕸️', '🪨', '🦴', '⛓️'],
          goblins: ['🪵', '⛺', '🔥', '🪨'],
          skeletons: ['💀', '🪦', '🦴', '🕯️'],
          zombies: ['🪦', '🪵', '🕯️', '🦇'],
          wolves: ['🌲', '🌳', '🪨', '🍃'],
          spiders: ['🕸️', '🕷️', '🥚', '🪨'],
          ghosts: ['🕯️', '🪦', '🔮', '⛓️'],
          demons: ['🔥', '🌋', '💀', '⛓️'],
          vampires: ['🦇', '🕯️', '⚰️', '🩸'],
          dragons: ['🌋', '🔥', '💎', '💀'],
          abyss: ['🌌', '🔮', '🌀', '👁️'],
        };
        const icons = bgDecor[s.zoneId] ?? ['🪨', '🌿'];
        tiles.current = Array.from({ length: 14 }, (_, i) => ({
          x: (i / 13) * W + (Math.random() - 0.5) * 30,
          icon: icons[Math.floor(Math.random() * icons.length)],
          size: 16 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
        }));
      }

      // Update timers
      if (shake.current > 0) shake.current = Math.max(0, shake.current - dt * 25);
      if (playerLunge.current > 0) playerLunge.current = Math.max(0, playerLunge.current - dt);
      if (monsterHit.current > 0) monsterHit.current = Math.max(0, monsterHit.current - dt);

      // Canvas dimensions
      const rect = canvas.getBoundingClientRect();
      const W = rect.width, H = rect.height;

      // Camera Shake
      const sx = (Math.random() - 0.5) * shake.current * 2;
      const sy = (Math.random() - 0.5) * shake.current * 2;

      ctx.save();
      ctx.translate(sx, sy);

      // ===== DRAW BACKGROUND =====
      const theme = zone.theme;
      const bgImg = theme.artSrc ? getImageAsset(theme.artSrc) : null;

      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, W, H);
        const bgOverlay = ctx.createLinearGradient(0, 0, 0, H);
        bgOverlay.addColorStop(0, 'rgba(15,23,42,0.3)');
        bgOverlay.addColorStop(0.5, 'rgba(15,23,42,0.1)');
        bgOverlay.addColorStop(1, 'rgba(15,23,42,0.6)');
        ctx.fillStyle = bgOverlay;
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H * 0.7);
        grad.addColorStop(0, theme.skyTop);
        grad.addColorStop(1, theme.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H * 0.7);

        const gGrad = ctx.createLinearGradient(0, H * 0.46, 0, H);
        gGrad.addColorStop(0, theme.ground);
        gGrad.addColorStop(1, theme.groundDark);
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, H * 0.46, W, H * 0.54);

        ctx.strokeStyle = `${theme.groundDark}aa`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.46);
        ctx.bezierCurveTo(W * 0.3, H * 0.44, W * 0.7, H * 0.48, W, H * 0.46);
        ctx.stroke();

        ctx.font = "16px 'Century Gothic', sans-serif";
        tiles.current.forEach(t => {
          const y = H * 0.49 + Math.sin(t.phase + time.current) * 2;
          ctx.fillText(t.icon, t.x, y);
        });
      }

      // Ambient Particles
      ambient.current.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;

        const a = p.alpha * (0.6 + Math.sin(time.current * 3 + p.phase) * 0.4);
        ctx.fillStyle = theme.particles.replace(/[\d\.]+\)$/, `${a.toFixed(2)})`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // ===== DRAW PLAYER =====
      const px = W * 0.25;
      const py = H * 0.48;
      const attackPhase = (s.playerAtk ?? 0) % 1.0;
      const atkLunge = Math.sin(attackPhase * Math.PI) * 65;
      const lunge = (playerLunge.current > 0 ? Math.sin((playerLunge.current / 0.18) * Math.PI) * 75 : 0) + atkLunge;
      const bob = Math.sin(time.current * 3) * 4;
      const breatheScaleX = 1 + Math.sin(time.current * 2.5) * 0.02;
      const breatheScaleY = 1 - Math.sin(time.current * 2.5) * 0.02;
      const weaponIcon = s.equipment.weapon?.icon ?? '⚔️';
      const heroColor = heroClass?.color ?? '#facc15';

      // Pedestal Ellipse Shadow
      ctx.save();
      ctx.translate(px + lunge, py + 36);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(0, 0, 65, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Shield Aura Ring
      if (s.shield > 0) {
        ctx.save();
        ctx.translate(px + lunge, py + bob);
        ctx.strokeStyle = 'rgba(253,230,138,0.9)';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#fde68a';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, -20, 72 + Math.sin(time.current * 4) * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // ENLARGED HERO SPRITE (160px Size) WITH GLOWING WINGS
      ctx.save();
      ctx.translate(px + lunge, py + bob - 20);
      ctx.scale(breatheScaleX, breatheScaleY);

      // Render Hero Glowing Wings Behind Sprite
      const activeWings = s.activeWings;
      if (activeWings) {
        const wingFlap = Math.sin(time.current * 4) * 0.12;
        ctx.save();
        ctx.translate(0, -10);

        // Left Wing
        ctx.save();
        ctx.rotate(-0.25 + wingFlap);
        ctx.font = "80px sans-serif";
        ctx.textAlign = 'right';
        ctx.shadowColor = activeWings === 'wing_abyss' ? '#c084fc' : activeWings === 'wing_archdemon' ? '#f87171' : '#fde047';
        ctx.shadowBlur = 24;
        ctx.fillText(activeWings === 'wing_abyss' ? '🌌' : activeWings === 'wing_archdemon' ? '🔥' : '🪽', -20, 0);
        ctx.restore();

        // Right Wing
        ctx.save();
        ctx.scale(-1, 1);
        ctx.rotate(-0.25 + wingFlap);
        ctx.font = "80px sans-serif";
        ctx.textAlign = 'right';
        ctx.shadowColor = activeWings === 'wing_abyss' ? '#c084fc' : activeWings === 'wing_archdemon' ? '#f87171' : '#fde047';
        ctx.shadowBlur = 24;
        ctx.fillText(activeWings === 'wing_abyss' ? '🌌' : activeWings === 'wing_archdemon' ? '🔥' : '🪽', -20, 0);
        ctx.restore();

        ctx.restore();
      }

      // Hero Elemental Aura
      ctx.save();
      const heroAura = ctx.createRadialGradient(0, 0, 30, 0, 0, 95);
      heroAura.addColorStop(0, `${heroColor}66`);
      heroAura.addColorStop(0.6, `${heroColor}22`);
      heroAura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = heroAura;
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const heroImg = heroClass?.artSrc ? getImageAsset(heroClass.artSrc) : null;
      const size = 160;

      if (heroImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(heroImg, -size / 2, -size / 2, size, size);
        ctx.restore();

        // Ornate Runic Border Frame
        ctx.save();
        ctx.strokeStyle = heroColor;
        ctx.lineWidth = 4;
        ctx.shadowColor = heroColor;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.stroke();

        // Inner Golden Accent Ring
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, size / 2 - 3, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating Runic Marks on Hero Frame
        ctx.save();
        ctx.rotate(time.current * 0.45);
        const heroRunes = ['✦', '✧', '⚡', '✧', '✦', '✧', '⚡', '✧'];
        ctx.font = "11px sans-serif";
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < heroRunes.length; i++) {
          const a = (Math.PI * 2 * i) / heroRunes.length;
          ctx.fillText(heroRunes[i], Math.cos(a) * (size / 2 + 7), Math.sin(a) * (size / 2 + 7));
        }
        ctx.restore();

        ctx.restore();
      } else {
        ctx.font = "95px 'Century Gothic', CenturyGothic, sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText(heroClass?.icon ?? '🧝', 0, 26);
      }

      // Floating Weapon with Attack Swing Arc & Energy Blade Trail
      const wBob = Math.cos(time.current * 4) * 5;
      const isAttacking = playerLunge.current > 0 || attackPhase > 0.08;
      const wRot = isAttacking ? Math.sin((playerLunge.current / 0.22) * Math.PI) * -0.9 : 0;
      ctx.save();
      ctx.translate(85, -20 + wBob);
      ctx.rotate(wRot);
      ctx.font = "42px 'Century Gothic', CenturyGothic, sans-serif";
      ctx.textAlign = 'center';
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 14;
      ctx.fillText(weaponIcon, 0, 0);

      // Slashing Crescent Energy Wave Arc
      if (isAttacking) {
        ctx.save();
        ctx.strokeStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 20;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(-20, 0, 75, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.restore();

      // Player Name & Level Badge Plate (Positioned ABOVE the 160px sprite)
      ctx.save();
      const pBadgeW = 165, pBadgeH = 34;
      const pBx = px - pBadgeW / 2, pBy = py - 125;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = heroColor;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(pBx, pBy, pBadgeW, pBadgeH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.font = "bold 12px 'Century Gothic', CenturyGothic, sans-serif";
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 4;
      ctx.fillText(`${s.characterName || 'Герой'} · Ур. ${s.level}`, px, pBy + 15);

      ctx.fillStyle = heroColor;
      ctx.font = "bold 10.5px 'Century Gothic', CenturyGothic, sans-serif";
      ctx.fillText(`${heroClass?.icon ?? ''} ${heroClass?.name ?? 'Искатель'}`, px, pBy + 28);
      ctx.restore();

      // Player HP/Mana Bar Plate (Clear, prominent, raised)
      const barW = 156, barH = 22;
      const barX = px - barW / 2, barY = py + 48;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 30, 0.95)';
      ctx.strokeStyle = s.shield > 0 ? 'rgba(250, 204, 21, 0.85)' : 'rgba(34, 197, 94, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = s.shield > 0 ? '#facc15' : '#22c55e';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(barX - 2, barY - 2, barW + 4, barH + 4, 7);
      ctx.fill();
      ctx.stroke();

      // HP Bar Background
      ctx.fillStyle = 'rgba(20, 30, 45, 0.9)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, 11, 4);
      ctx.fill();

      // HP Fill with Vibrant Gradient
      const hpPct = Math.max(0, Math.min(1, s.hp / s.derived.maxHp));
      if (hpPct > 0) {
        const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW * hpPct, 0);
        hpGrad.addColorStop(0, '#22c55e');
        hpGrad.addColorStop(1, '#10b981');
        ctx.fillStyle = hpGrad;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * hpPct, 11, 4);
        ctx.fill();
      }

      // HP Text
      ctx.fillStyle = '#ffffff';
      ctx.font = "bold 9px 'Century Gothic', CenturyGothic, sans-serif";
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 4;
      const shieldStr = s.shield > 0 ? ` (+🛡️${fmt(s.shield)})` : '';
      ctx.fillText(`❤️ ${fmt(Math.round(s.hp))}/${fmt(s.derived.maxHp)}${shieldStr}`, px, barY + 9);

      // Mana Bar Background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(barX, barY + 12, barW, 8, 3);
      ctx.fill();

      // Mana Fill
      const manaPct = Math.max(0, Math.min(1, s.mana / s.derived.maxMana));
      if (manaPct > 0) {
        const manaGrad = ctx.createLinearGradient(barX, 0, barX + barW * manaPct, 0);
        manaGrad.addColorStop(0, '#3b82f6');
        manaGrad.addColorStop(1, '#06b6d4');
        ctx.fillStyle = manaGrad;
        ctx.beginPath();
        ctx.roundRect(barX, barY + 12, barW * manaPct, 8, 3);
        ctx.fill();
      }

      // Mana Text
      ctx.fillStyle = '#e0f2fe';
      ctx.font = "bold 7.5px 'Century Gothic', CenturyGothic, sans-serif";
      ctx.fillText(`💧 ${fmt(Math.round(s.mana))}/${fmt(s.derived.maxMana)}`, px, barY + 18.5);
      ctx.restore();

      // ===== DRAW ENLARGED ACTIVE PET COMPANION =====
      const activePetId = s.activePetId ?? 'pet_dragon';
      if (activePetId) {
        const petDef = PETS.find(p => p.id === activePetId);
        if (petDef) {
          const petLvl = s.petLvl ?? 1;
          const evoTier = petLvl >= 30 ? 3 : petLvl >= 15 ? 2 : 1;
          const evoBadge = evoTier === 3 ? '👑' : evoTier === 2 ? '🔥' : '🐣';
          const petSize = evoTier === 3 ? 48 : evoTier === 2 ? 40 : 32;

          // Pet Companion Position with Staggered Attack Strike Animation (Attacks AFTER Player!)
          const petStrike = petLunge.current > 0 ? Math.sin((petLunge.current / 0.25) * Math.PI) * 80 : 0;
          const petX = px - 110 + petStrike;
          const petY = py + Math.sin(time.current * 4.5) * 8 - 18;

          ctx.save();
          // Pet Sprite
          const petImg = petDef.artSrc ? getImageAsset(petDef.artSrc) : null;
          if (petImg) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(petX, petY, petSize, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(petImg, petX - petSize, petY - petSize, petSize * 2, petSize * 2);
            ctx.restore();
          } else {
            ctx.font = `${petSize + 12}px 'Century Gothic', CenturyGothic, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(petDef.icon, petX, petY + petSize * 0.35);
          }

          // Pet Name & Level Badge Plate
          const petCustomName = s.petCustomNames?.[activePetId] || petDef.name.split(' ')[0];
          const petTextStr = `${evoBadge} ${petCustomName} (Ур.${fmt(petLvl)})`;
          const ptBadgeW = 145, ptBadgeH = 22;
          const ptBx = petX - ptBadgeW / 2, ptBy = petY - petSize - 22;

          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = petDef.color;
          ctx.lineWidth = 1.5;
          ctx.shadowColor = petDef.color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.roundRect(ptBx, ptBy, ptBadgeW, ptBadgeH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = "bold 10.5px 'Century Gothic', CenturyGothic, sans-serif";
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.95)';
          ctx.shadowBlur = 5;
          ctx.fillText(petTextStr, petX, ptBy + 15);
          ctx.restore();
          ctx.restore();
        }
      }

      // ===== DRAW ENLARGED MONSTER =====
      const mx = W * 0.75;
      const my = H * 0.48;
      const mBob = Math.sin(time.current * 2.5 + 1) * 4;
      const mHitShake = monsterHit.current > 0 ? (Math.random() - 0.5) * 14 : 0;
      const mDef = s.monster.def;
      const isBoss = mDef.isBoss || mDef.isMiniBoss;

      // Monster Pedestal
      ctx.save();
      ctx.translate(mx + mHitShake, my + 38);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(0, 0, isBoss ? 100 : 75, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Boss Demonic Summoning Rune Circle (Backdrop Aura)
      if (isBoss) {
        ctx.save();
        ctx.translate(mx + mHitShake, my + mBob - 40);
        
        const runeAngle = time.current * 0.8;
        const outerR = 140;

        // Outer Rotating Rune Ring
        ctx.save();
        ctx.rotate(runeAngle);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.stroke();

        // Runic Symbols on Circle
        const runes = ['✦', '💀', '⛧', '⚡', '✴', '🔥', '⚔️', '✧'];
        ctx.font = "14px sans-serif";
        ctx.fillStyle = '#fca5a5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < runes.length; i++) {
          const a = (Math.PI * 2 * i) / runes.length;
          ctx.fillText(runes[i], Math.cos(a) * (outerR - 12), Math.sin(a) * (outerR - 12));
        }
        ctx.restore();

        // Inner Counter-Rotating Ring
        ctx.save();
        ctx.rotate(-runeAngle * 1.4);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      // Monster Character with Squash & Stretch and Hit Flash
      ctx.save();
      ctx.translate(mx + mHitShake, my + mBob);

      const mScaleX = monsterHit.current > 0 ? 1.15 : (1 + Math.sin(time.current * 2.5) * 0.02);
      const mScaleY = monsterHit.current > 0 ? 0.88 : (1 - Math.sin(time.current * 2.5) * 0.02);
      ctx.scale(mScaleX, mScaleY);

      if (monsterHit.current > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.filter = 'brightness(3.4)';
      }

      // Check image artwork
      const mImg = mDef.artSrc ? getImageAsset(mDef.artSrc) : null;
      const mSize = isBoss ? 240 : 185;

      if (mImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, -mSize / 4, mSize / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(mImg, -mSize / 2, -mSize * 0.75, mSize, mSize);
        ctx.restore();

        // Monster Glowing Runic Frame
        ctx.save();
        ctx.strokeStyle = mDef.color;
        ctx.lineWidth = isBoss ? 4.5 : 3;
        ctx.shadowColor = mDef.color;
        ctx.shadowBlur = isBoss ? 20 : 12;
        ctx.beginPath();
        ctx.arc(0, -mSize / 4, mSize / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.font = `${isBoss ? 130 : 100}px 'Century Gothic', CenturyGothic, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(mDef.icon, 0, 0);
      }

      ctx.restore();

      // Monster Name & Level Badge Plate (Positioned ABOVE the monster sprite)
      ctx.save();
      const mTextStr = `${mDef.name} (Ур.${s.monster.level})`;
      const mBadgeW = isBoss ? 210 : 170, mBadgeH = 26;
      const mBy = my - (isBoss ? 165 : 130);
      const mBx = mx - mBadgeW / 2;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = mDef.color;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = mDef.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(mBx, mBy, mBadgeW, mBadgeH, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = mDef.color;
      ctx.font = `bold ${isBoss ? 13 : 11.5}px 'Century Gothic', CenturyGothic, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 5;
      ctx.fillText(mTextStr, mx, mBy + 17);
      ctx.restore();

      // Monster HP Bar (Raised, prominent with gradient & glowing border)
      const mBarW = isBoss ? 200 : 156, mBarH = 22;
      const mBarX = mx - mBarW / 2, mBarY = my + 48;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 30, 0.95)';
      ctx.strokeStyle = isBoss ? 'rgba(239, 68, 68, 0.9)' : 'rgba(249, 115, 22, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = isBoss ? '#ef4444' : '#f97316';
      ctx.shadowBlur = isBoss ? 12 : 8;
      ctx.beginPath();
      ctx.roundRect(mBarX - 2, mBarY - 2, mBarW + 4, mBarH + 4, 7);
      ctx.fill();
      ctx.stroke();

      // Monster HP Fill Background
      ctx.fillStyle = 'rgba(20, 20, 35, 0.95)';
      ctx.beginPath();
      ctx.roundRect(mBarX, mBarY, mBarW, mBarH, 4);
      ctx.fill();

      // Monster HP Fill Gradient
      const mHpPct = Math.max(0, Math.min(1, s.monster.hp / s.monster.maxHp));
      if (mHpPct > 0) {
        const mHpGrad = ctx.createLinearGradient(mBarX, 0, mBarX + mBarW * mHpPct, 0);
        if (isBoss) {
          mHpGrad.addColorStop(0, '#ef4444');
          mHpGrad.addColorStop(0.5, '#dc2626');
          mHpGrad.addColorStop(1, '#991b1b');
        } else {
          mHpGrad.addColorStop(0, '#f97316');
          mHpGrad.addColorStop(1, '#ea580c');
        }
        ctx.fillStyle = mHpGrad;
        ctx.beginPath();
        ctx.roundRect(mBarX, mBarY, mBarW * mHpPct, mBarH, 4);
        ctx.fill();
      }

      // Monster HP Text
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${isBoss ? 11 : 10}px 'Century Gothic', CenturyGothic, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 5;
      ctx.fillText(`${isBoss ? '👑' : '💀'} ${fmt(Math.round(s.monster.hp))} / ${fmt(s.monster.maxHp)} HP`, mx, mBarY + 15);
      ctx.restore();

      // ===== DRAW PARTICLES =====
      const P = particles.current;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.life += dt;
        if (p.life >= p.maxLife) { P.splice(i, 1); continue; }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.gravity) p.vy += p.gravity * dt;

        const progress = p.life / p.maxLife;
        const alpha = Math.max(0, 1 - progress);

        ctx.save();
        ctx.globalAlpha = alpha;

        if (p.kind === 'spark') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.size * (1 - progress * 0.5)), 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === 'slash') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5 * (1 - progress);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 16;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle ?? (Math.PI / 4));
          ctx.beginPath();
          ctx.moveTo(-p.size / 2, 0);
          ctx.quadraticCurveTo(0, -15, p.size / 2, 0);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === 'shield') {
          const r = (p.size / 2) * Math.sin(progress * Math.PI * 0.5);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 6 * (1 - progress);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 20;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.kind === 'ring') {
          const r = (p.size / 2) * Math.sin(progress * Math.PI * 0.5);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5 * (1 - progress);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 15;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'pillar') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 24;
          const w = p.size * (1 - progress);
          ctx.fillRect(p.x - w / 2, 0, w, p.y + 100);
        } else if (p.kind === 'orb') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - progress * 0.3), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'dust') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(2, p.size * (1 + progress * 0.5)), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'text' && p.text) {
          ctx.font = `bold ${p.size}px 'Century Gothic', CenturyGothic, sans-serif`;
          ctx.fillStyle = p.color;
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.95)';
          ctx.shadowBlur = 10;
          ctx.fillText(p.text, p.x, p.y);
        }
        ctx.restore();
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const combo = useGame(s => s.combo);
  const screenShake = useGame(s => s.screenShake);
  const activePotions = useGame(s => s.activePotions);
  const tarotCards = useGame(s => s.tarotCards);
  const useTarotCard = useGame(s => s.useTarotCard);

  const comboRankColors: Record<string, string> = {
    D: '#94a3b8',
    C: '#38bdf8',
    B: '#34d399',
    A: '#fbbf24',
    S: '#f97316',
    SS: '#ef4444',
    SSS: '#e879f9',
  };

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 80 + Math.random() * 140;
      particles.current.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        size: 3.5 + Math.random() * 3,
        color: i % 2 === 0 ? '#facc15' : '#38bdf8',
        gravity: 80,
        kind: 'spark',
      });
    }
  };

  return (
    <div className={`relative w-full h-[400px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group font-sans ${screenShake ? 'animate-shake' : ''}`}>
      <canvas ref={canvasRef} onPointerDown={handleCanvasClick} className="w-full h-full block cursor-crosshair" />

      {/* COMBO SSS-RANK WIDGET (TOP-LEFT) */}
      {combo && combo.count > 0 && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-slate-950/90 p-2 rounded-2xl border border-amber-500/40 shadow-2xl backdrop-blur-md animate-pulse">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xl shadow-lg border border-white/20"
            style={{ backgroundColor: comboRankColors[combo.rank] || '#facc15', color: '#0f172a' }}
          >
            {combo.rank}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-white">{combo.count} КОМБО</span>
              <span className="text-[10px] font-bold text-amber-400 font-mono">+{Math.round((combo.multiplier - 1) * 100)}% DMG</span>
            </div>
            <div className="w-24 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1 border border-slate-700">
              <div
                className="h-full transition-all duration-100 rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, (combo.timeLeftSec / 4.5) * 100))}%`,
                  backgroundColor: comboRankColors[combo.rank] || '#facc15'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE POTIONS TRAY (TOP-RIGHT) */}
      {activePotions && activePotions.length > 0 && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 backdrop-blur-md shadow-xl max-w-[200px] overflow-x-auto">
          {activePotions.map(pot => {
            const leftSec = Math.max(0, Math.round((pot.expireTimestamp - Date.now()) / 1000));
            return (
              <div
                key={pot.id}
                className="flex items-center gap-1 bg-slate-900/90 px-2 py-1 rounded-lg border border-slate-700 shadow shrink-0"
                title={`${pot.name} (${Math.floor(leftSec / 60)}:${(leftSec % 60).toString().padStart(2, '0')})`}
              >
                <span className="text-xs">{pot.icon}</span>
                <span className="text-[9px] font-mono font-bold text-slate-300">
                  {Math.floor(leftSec / 60)}m
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* COMPACT TOP-CENTER OVERLAY COMBAT ACTION BUTTONS & TURN BADGE */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1">
        <div className="text-[9px] font-black uppercase text-amber-300 tracking-wider bg-slate-950/90 px-2.5 py-0.5 rounded-full border border-amber-500/40 shadow-lg font-mono">
          ⚔️ РУЧНОЙ БОЙ • ВАШ ХОД
        </div>
        <div className="flex items-center gap-1.5 bg-slate-950/90 p-1.5 rounded-2xl border border-slate-700/80 shadow-2xl backdrop-blur-md">
          <button
            onClick={manualAttack}
            className="rpg-button-gold px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shadow-lg active:scale-95 transition-all hover:scale-105"
            title="Нанести удар оружием по монстру"
          >
            <span className="text-sm">⚔️</span>
            <span>Удар</span>
          </button>

          <button
            onClick={manualBlock}
            className="rpg-button-primary px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shadow-lg active:scale-95 transition-all hover:scale-105"
            title="Получить щит и заблокировать 75% урона ответного удара"
          >
            <span className="text-sm">🛡️</span>
            <span>Блок</span>
          </button>

          <button
            onClick={manualFlee}
            className="rpg-button-danger px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shadow-lg active:scale-95 transition-all hover:scale-105"
            title="Отступить из боя на 1 этап локации"
          >
            <span className="text-sm">🏃</span>
            <span>Убежать</span>
          </button>
        </div>
      </div>

      {/* TAROT CARDS OF FATE QUICK-SLOT BELT (BOTTOM OVERLAY) */}
      {tarotCards && tarotCards.length > 0 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-2xl border border-indigo-500/40 shadow-2xl backdrop-blur-md">
          <span className="text-[10px] font-black text-indigo-300 font-mono tracking-wider mr-1">
            🎴 ТАРО:
          </span>
          {tarotCards.slice(0, 4).map(card => (
            <button
              key={card.id}
              onClick={() => useTarotCard(card.id)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 active:scale-95 transition-all border border-slate-700 hover:border-indigo-400 shadow group"
              title={`${card.name}\n${card.desc}`}
            >
              <span className="text-sm group-hover:scale-125 transition-transform">{card.icon}</span>
              <span className="text-[10px] font-black text-slate-200">{card.name.split('. ')[1] || card.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
