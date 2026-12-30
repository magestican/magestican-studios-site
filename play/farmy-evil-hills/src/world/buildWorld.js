














import * as THREE from 'three';
import { bossLevel, createBossFight, pillars, ARENA, ENDURANCE } from '../../../../web-engine/horror/boss.js';
import { CLEAR, FADE } from '../../../../web-engine/horror/propFade.js';
import { LIFT, OFF_RECT } from '../../../../web-engine/horror/lift.js';
import { createShell } from './propFade.js';
import { hangGoodsSign, hangRestSign } from './doorSign.js';
import { CAR_NUMBER, LEAF_FIGURE, ROCK_LAMP, buildCarNumber, buildRockLamp, hangBoard, leafFigure } from './deckNumber.js';
import { BAY_LAMP, CAR_CELL, CALL_PANEL, callPanelAt, SILL, sillSpan, carLight } from './liftCar.js';
import { buildLevel, hallMouthAt, progressAt } from '../../../../web-engine/horror/level.js';
import { WEAPONS } from '../../../../web-engine/horror/weapons.js';
import {
  isBossDeck, actFor, clearOfOpening,
} from '../../../../web-engine/horror/acts.js';
import { panelFade } from '../../../../web-engine/horror/doorFade.js';
import { spillBlood } from './bloodMesh.js';
import { CRACKED, TONGUE, crackTriangles, throatTriangles, tongueTriangles } from '../../../../web-engine/horror/crackedWall.js';
import { createDirector } from '../../../../web-engine/horror/director.js';
import { stockBench, recoveredAt } from '../../../../web-engine/horror/workbench.js';
import { enemyPosts } from '../../../../web-engine/horror/enemyPosts.js';
import { ventFrame, ventLouvres } from './ironwork.js';
import { hash2, HALL_W, HALL_H } from '../constants.js';
import { CREATURE_FACE } from '../creatures/rigs.js';
import { texturedMaterial, grimeTexture, panel } from './textures.js';
import { buildDeck } from './deck.js';
import { dressDeck, archetypeFor } from '../../../../web-engine/horror/archetypes.js';
import { REST, clearOfSigns, crossSpot, hungBeside, restDoor, shelfSpot } from '../../../../web-engine/horror/restArea.js';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { kitFor, buildProp, buildBoulder, buildCable, hangCable, boxGeo, lockerDoor, readyGeometry } from './kit.js';
import { heap, slabGeo } from './geo.js';
import { recordsShelf, firstAidCase, boltCrate, workBench } from './restKit.js';
import { buildLook } from './look.js';
import { buildIdle } from './idle.js';
import { holeFixture } from './holeLight.js';
import { goodsFixture, goodsGlint, goodsLantern } from './goodsLight.js';
import { lightRoom, lightSign } from './roomLights.js';
import { clearSigns, hangMarks, marksFor } from './deckMarks.js';
import { FIND, before, clearOfFinds, findSpots } from '../../../../web-engine/horror/finds.js';
import { hangFinds } from './findKit.js';
import { MEET, newMeet } from '../../../../web-engine/horror/bossMeet.js';
import { buildPost, dressHall, dressShaft, lightPost } from './bossHalls.js';
import { floorLampsFor, standFloorLamps, FLOOR_LAMP } from './deadLamps.js';
import { ROUTE, routeLightsFor, standRouteLights } from './routeLights.js';
import { ARENA_GOODS, GOODS_LAMP, roomGoods } from '../../../../web-engine/horror/roomGoods.js';
import { ductMouthGeometry } from './ductMouth.js';
import { SWAYERS, hangFade, makeSwing, hangersAlong } from '../../../../web-engine/horror/sway.js';
import { buildDrift, driftSources } from './drift.js';
import { makeLeak, makeWire, sparkSprite } from './hazards.js';
import { makeImpacts, makeRicochets, makeTracers, makeDecals } from '../fx/particles.js';
import { buildHazards, hazardList } from './hazardsRuntime.js';
import { buildBeats } from './beatsRuntime.js';
import { buildEncounters } from './encountersRuntime.js';
import { buildSuspense } from './suspenseRuntime.js';
import { buildPiece, leavePiece, layPiece, clearOfPiece } from './setPiecesRuntime.js';
import { claims, stagedFor } from '../../../../web-engine/horror/encounters.js';










const crateFade = (x, z, h) => ({ h, base: Math.max(0, h - 0.5), beside: FADE.beside, circles: [{ x, z, r: 0.24 }] });

export function buildWorld(ctx, seed) {
  leavePiece(ctx);   
  if (ctx.deckGroup) {
    ctx.deckGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    ctx.scene.remove(ctx.deckGroup);
  }
  ctx.deckGroup = new THREE.Group();
  ctx.scene.add(ctx.deckGroup);

  
  
  ctx.isBoss = isBossDeck(seed);
  ctx.deck = ctx.isBoss ? bossLevel() : buildLevel(seed);
  
  ctx.fight = ctx.isBoss ? createBossFight({ endurance: ENDURANCE[actFor(seed) - 1] }) : null;
  
  if (ctx.fight) { ctx.fight.meet = newMeet(ctx.bossMetOn === seed); ctx.bossMetOn = seed; }
  ctx.EXIT = ctx.deck.exit;
  
  
  ctx.safeRoom = ctx.deck.rooms.find((m) => m.kind === 'safe') || null;
  
  
  
  
  ctx.library = null;
  ctx.workbench = null;
  ctx.nearBench = false;
  ctx.leaks = [];
  ctx.wires = [];
  ctx.lockers = [];
  ctx.pickups = [];
  ctx.goodsLamps = [];

  
  
  
  
  
  
  const arch = archetypeFor(seed);
  ctx.dressing = ctx.isBoss ? null : clearOfFinds(ctx.deck, clearOfSigns(ctx.deck, dressDeck(ctx.deck, seed)));
  if (ctx.dressing) ctx.dressing = clearOfOpening(ctx.deck, seed, ctx.dressing);
  ctx.kit = kitFor(arch, seed);
  
  const piece = ctx.isBoss ? null : layPiece(ctx.deck, seed);
  ctx.deckGroup.userData.holes = piece && piece.hole ? [piece.hole] : [];
  if (piece) ctx.dressing = clearOfPiece(ctx.dressing, piece, ctx.deck);
  const built = buildDeck(ctx.deckGroup, ctx.deck, { kit: ctx.kit, dressing: ctx.dressing, holes: ctx.deckGroup.userData.holes });
  ({ strips: ctx.strips, ceilingPieces: ctx.ceilingPieces, doors: ctx.deckGroup.userData.doors } = built);
  const extraFixtures = [];
  const finishLook = () => {
    if (ctx.look) ctx.look.dispose();
    ctx.look = buildLook(ctx, {
      deck: ctx.deck, dressing: ctx.dressing, level: seed, kit: ctx.kit, group: ctx.deckGroup,
      extraFixtures, placed: hazardList(ctx), isBoss: ctx.isBoss,
    });
    
    if (ctx.deckGroup.userData.idle) ctx.deckGroup.userData.idle.dispose();
    ctx.deckGroup.userData.idle = buildIdle(ctx.deckGroup);
  };

  
  
  ctx.leaks = [];
  ctx.wires = [];
  ctx.props = [];
  ctx.swingers = [];
  ctx.solidProps = [];
  for (const run of ctx.deck.runs) {
    const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0);
    const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
    const px = -dz; const pz = dx;
    for (let t = 5; t < len - 3; t += 11) {
      const x = run.x0 + dx * t; const z = run.z0 + dz * t;
      const side = hash2(x + z, 1.7) > 0.5 ? 1 : -1;
      const onOpen = !!hallMouthAt(ctx.deck, x + px * side * (HALL_W / 2), z + pz * side * (HALL_W / 2));
      
      
      
      if (!onOpen) ctx.leaks.push(makeLeak(
        x + px * side * (HALL_W / 2 - 0.12),
        0.55 + hash2(x, 2.9) * 1.5,
        z + pz * side * (HALL_W / 2 - 0.12),
        [-px * side * 0.9, 0.25, -pz * side * 0.9],
      ));
      
      
      
      
      
      
      
      
      
      
      
      
      for (let u = 0; u < 3; u += 1) {
        const wt = t + u * 3.7;
        if (wt >= len - 3) break;
        if (hash2(wt + z, 5.5) <= 0.30) continue;
        const wx = run.x0 + dx * wt; const wz = run.z0 + dz * wt;
        ctx.wires.push(makeWire(
          wx + px * (hash2(wz, 6.1) - 0.5) * HALL_W * 0.7,
          wz + pz * (hash2(wz, 6.1) - 0.5) * HALL_W * 0.7,
          0.7 + hash2(wz, 7.3) * 1.5, wx + wz, ctx.isBoss ? ARENA.height : HALL_H,
        ));
      }
    }
  }
  for (const l of ctx.leaks) ctx.deckGroup.add(l.points);
  for (const w of ctx.wires) ctx.deckGroup.add(w.line);

  
  
  
  
  
  
  ctx.sparkGeo = new THREE.BufferGeometry();
  ctx.sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ctx.SPARK_N * 3), 3));
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  ctx.sparkPt = new THREE.Points(ctx.sparkGeo, new THREE.PointsMaterial({
    color: 0xdfe9ff, size: 0.20, sizeAttenuation: true, transparent: true, opacity: 0,
    map: sparkSprite(), blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  ctx.sparkPt.frustumCulled = false;
  ctx.deckGroup.add(ctx.sparkPt);

  
  
  
  
  ctx.impacts = makeImpacts();
  ctx.ricochets = makeRicochets();
  ctx.tracers = makeTracers();
  ctx.deckGroup.add(ctx.ricochets.points);
  ctx.deckGroup.add(ctx.tracers.lines);
  ctx.deckGroup.add(ctx.impacts.points);
  ctx.decals = makeDecals();
  ctx.deckGroup.add(ctx.decals.group);
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  ctx.lockers = [];
  ctx.props = [];
  ctx.solidProps = [];
  
  
  ctx.swingers = [];
  const placeProp = (p, parent) => {
    const g = buildProp(p.name, p, ctx.kit, ctx.mat);
    const y = p.place === 'ceiling' ? HALL_H : 0;
    g.position.set(p.x, y, p.z);
    g.rotation.y = p.yaw || 0;
    parent.add(g);
    if (p.place === 'ceiling' && SWAYERS[p.name]) {
      g.rotation.order = 'YXZ';
      ctx.swingers.push({
        g, x: p.x, z: p.z, yaw: p.yaw || 0, name: p.name, mesh: g, ...hangFade(p.name, p.x, p.z, HALL_H),   
        s: makeSwing({ seed: (Math.round(p.x * 97) * 31 + Math.round(p.z * 89)) >>> 0, length: SWAYERS[p.name].length }),
      });
    }
    if (g.userData.light) {
      const L = g.userData.light;
      extraFixtures.push({ x: p.x, y: y + L.y, z: p.z, colour: hexRgb(L.colour), intensity: L.intensity, radius: L.radius, flicker: !!L.flicker });
    }
    if (p.solid && p.place !== 'ceiling' && p.solids && p.solids.length) {
      for (const sd of p.solids) ctx.solidProps.push({ x: sd.x, z: sd.z, r: sd.r, up: p.h || 0.8 });   
      const shGeo = new THREE.PlaneGeometry(1, 1);
      const shMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false });
      const sh = new THREE.Mesh(shGeo, shMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(p.x, 0.012, p.z);
      sh.userData.noBake = true;
      parent.add(sh);
      
      
      ctx.props.push({ mesh: g, shadow: sh, mat: shMat, x: p.x, z: p.z, r: Math.max(0.2, p.r || 0.3), h: p.h || 0.8,
        fade: CLEAR, near: (p.h || 0.8) >= FADE.tall ? FADE.nearTall : 0, beside: (p.h || 0.8) >= FADE.high ? FADE.besideHigh : FADE.beside, circles: p.solids });
      
      if (ctx.deck.rooms.some((m) => p.x > m.x0 && p.x < m.x1 && p.z > m.z0 && p.z < m.z1)) ctx.props[ctx.props.length - 1].focus = FADE.focusClose;
    }
    return g;
  };
  const makeLocker = (p) => {
    const g = placeProp(p, ctx.deckGroup);
    const hinge = new THREE.Group();
    const door = lockerDoor(ctx.kit, p, ctx.mat);
    door.position.x = -0.33;
    hinge.add(door);
    hinge.position.set(0.35, 1.0, 0.235);
    g.add(hinge);
    const fx = Math.sin(p.yaw || 0); const fz = Math.cos(p.yaw || 0);
    ctx.lockers.push({
      mesh: g, door: hinge, x: p.x + fx * 0.5, z: p.z + fz * 0.5, side: 1,
      inX: p.x + fx * 0.26, inZ: p.z + fz * 0.26,
    });
  };
  if (ctx.dressing) {
    for (const p of ctx.dressing.props) {
      if (p.name === 'locker') makeLocker(p);
      else placeProp(p, ctx.deckGroup);
    }
    
    for (const h of hangersAlong(ctx.deck.runs, { archetype: ctx.kit.arch.name, seed, width: HALL_W })) {
      placeProp({ ...h, place: 'ceiling', solid: false }, ctx.deckGroup);
    }
  }
  
  
  if (ctx.airDrift) { ctx.airDrift.points.removeFromParent(); ctx.airDrift.dispose(); }
  ctx.airDrift = null;
  if (!ctx.isBoss) {
    const doors = ctx.deck.rooms.map((m) => ({ x: m.door.x, z: m.door.z, w: m.door.w }));
    ctx.airDrift = buildDrift({ runs: ctx.deck.runs, archetype: ctx.kit.arch.name, seed, width: HALL_W, height: HALL_H, doors, solids: ctx.solidProps, open: (x, z) => !!hallMouthAt(ctx.deck, x, z) });
    for (const s of driftSources(ctx.airDrift.vents, { height: HALL_H })) placeProp({ ...s, place: 'wall', solid: false }, ctx.deckGroup);
    ctx.deckGroup.add(ctx.airDrift.points);
  }

  
  
  
  
  
  
  
  ctx.pickups = [];
  ctx.goodsLamps = [];
  const doorOf = (room) => ({ group: ctx.deckGroup, frame: ctx.deckGroup.userData.doors.find((q) => q.room === room).mesh, roof: ctx.deck.height, steel: ctx.kit.mat.steel, room });
  for (const { room, goods, lamp } of roomGoods(ctx.deck, hash2)) {
    for (const { x, z, ammo, n } of goods) {
      const box = ammo ? boltCrate(ctx.kit, ctx.mat) : firstAidCase(ctx.kit, ctx.mat);
      const glint = goodsGlint(sparkSprite());
      box.add(glint);
      box.position.set(x, 0.15, z);
      ctx.deckGroup.add(box);
      
      ctx.pickups.push({ mesh: box, x, z, ammo, n, room, glint, keep: goods.length > 1 ? 0.45 : 0.9, taken: false, ...crateFade(x, z, 0.3) });
    }
    const lantern = goodsLantern(ctx.kit, lamp, ctx.kit.arch.lights.kind, sparkSprite());
    ctx.deckGroup.add(lantern);
    
    const sign = hangGoodsSign(doorOf(room), goods);
    ctx.goodsLamps.push({ room, lantern, sign, k: 1 });
    extraFixtures.push(goodsFixture(lamp, room, ctx.kit.arch.lights.kind));
  }
  ctx.deckGroup.userData.goodsSigns = ctx.goodsLamps.map((l) => l.sign);

  
  
  
  
  
  
  
  
  
  if (ctx.safeRoom) {
    const cx = (ctx.safeRoom.x0 + ctx.safeRoom.x1) / 2;
    const cz = (ctx.safeRoom.z0 + ctx.safeRoom.z1) / 2;
    const far = ctx.safeRoom.side > 0 ? ctx.safeRoom.x1 : ctx.safeRoom.x0;
    
    
    
    
    
    
    
    
    {
      const kit = firstAidCase(ctx.kit, ctx.mat);
      kit.position.set(cx, 0.95, cz);
      ctx.deckGroup.add(kit);
      ctx.pickups.push({
        mesh: kit, x: cx, z: cz, medkit: true, taken: false, ...crateFade(cx, cz, 1.2),
        
        
        baseY: 0.95, bob: 0.09, spin: 0.7,
      });
    }

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    {
      const bz = cz - (cz - ctx.safeRoom.z0) * 0.5;
      const crate = boltCrate(ctx.kit, ctx.mat);
      crate.position.set(cx, 0.88, bz);
      ctx.deckGroup.add(crate);
      ctx.pickups.push({
        mesh: crate, x: cx, z: bz, ammo: true, taken: false, ...crateFade(cx, bz, 1.1),
        
        
        baseY: 0.88, bob: 0.06, spin: 0.95,
      });
    }

    
    
    
    
    
    
    
    
    
    
    {
      const { x: lx, z: lz } = shelfSpot(ctx.safeRoom);
      const shelfGroup = new THREE.Group(); ctx.deckGroup.add(shelfGroup);
      
      const shelf = recordsShelf(ctx.kit, ctx.mat);
      shelf.position.set(lx, 0, lz); shelf.rotation.y = Math.PI;
      shelfGroup.add(shelf);
      
      const scr = shelf.userData.screen;
      
      
      ctx.solidProps.push({ x: lx, z: lz, r: 0.85, h: 1.9 });   
      ctx.library = { x: lx, z: lz, screen: scr };
      
      ctx.deckGroup.userData.shelf = {
        mesh: shelfGroup, fade: CLEAR, h: 2.05, near: FADE.nearTall, beside: FADE.beside, circles: [-0.5, 0, 0.5].map((k) => ({ x: lx + k, z: lz, r: 0.3 })),
      };
    }

    
    
    
    
    {
      const near = ctx.safeRoom.side > 0 ? ctx.safeRoom.x0 : ctx.safeRoom.x1;
      const wx = near + ctx.safeRoom.side * 0.55;
      const wz = ctx.safeRoom.z0 + 1.6;
      const benchGroup = new THREE.Group(); ctx.deckGroup.add(benchGroup);
      const table = workBench(ctx.kit, ctx.mat);
      table.position.set(wx, 0, wz); table.rotation.y = ctx.safeRoom.side * Math.PI / 2;   
      benchGroup.add(table);
      ctx.solidProps.push({ x: wx, z: wz, r: 0.7, h: 0.92 });   
      ctx.workbench = { x: wx, z: wz };
      
      
      ctx.deckGroup.userData.bench = {
        mesh: benchGroup, fade: CLEAR, h: 1.05, near: 0, beside: FADE.beside, focus: FADE.focusClose, circles: [-0.5, 0, 0.5].map((k) => ({ x: wx, z: wz + k, r: 0.36 })),
      };
    }
  }

  
  
  
  
  
  if (ctx.safeRoom) {
    const D = restDoor(ctx.safeRoom);
    ctx.deckGroup.userData.restSign = hangRestSign({ ...doorOf(ctx.safeRoom), paint: ctx.kit.mat.restSign }, REST.colour);
    
    const C = crossSpot(ctx.safeRoom); const cross = heap(ctx.mat);
    for (const [w, h] of [[C.size, C.size / 3], [C.size / 3, C.size]]) cross.box(w, h, 0.012, 0, 0, 0, { hex: REST.paint.trim });
    const painted = cross.mesh(); painted.rotation.y = C.yaw; painted.position.set(C.x, C.y, C.z); ctx.deckGroup.add(painted);
    extraFixtures.push({ ...D.lamp, colour: [0x8c / 255, 1, 0xbe / 255], intensity: 2.4, radius: 1.8 });
  }

  
  
  
  
  
  
  
  
  if (ctx.dressing) {
    const keep = [];
    if (ctx.library) keep.push({ x: ctx.library.x, z: ctx.library.z, r: 1.2 });
    if (ctx.workbench) keep.push({ x: ctx.workbench.x, z: ctx.workbench.z, r: 1.0 });
    for (const q of ctx.pickups) keep.push({ x: q.x, z: q.z, r: q.keep ?? 0.9 });
    for (const room of ctx.dressing.rooms) {
      const stood = [];
      for (const q of room.props) {
        const p = room.room === ctx.safeRoom ? hungBeside(q, room.room) : q;
        if (keep.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < k.r + (p.r || 0.3))) continue;
        stood.push({ p, g: placeProp(p, ctx.deckGroup) });
      }
      
      const rest = room.room.kind === 'safe';
      extraFixtures.push(...lightRoom(stood, rest ? 'rest' : ctx.kit.arch.name, ctx.mat, rest || room.template.startsWith('hall') ? 2 : 1));
    }
  }

  








{
  const cw = LIFT.width; const cd = LIFT.depth; const ch = LIFT.height;
  
  
  
  
  
  
  
  
  ctx.liftGroup = new THREE.Group();
  ctx.deckGroup.add(ctx.liftGroup);
  const cx = 0; const cz = cd / 2 + 0.1;
  
  
  
  
  
  
  
  
  
  ctx.placeCar(ctx.deck.bays[0]);

  
  
  
  
  
  ctx.sealedDoors = null;
  const shell = [];   
  for (const bay of ctx.deck.bays) {
    const f = bay.car.face;
    const yaw = Math.atan2(-f.x, -f.z);
    const mouth = {
      x: bay.car.x + f.x * (LIFT.depth / 2 + 0.12),
      z: bay.car.z + f.z * (LIFT.depth / 2 + 0.12),
    };
    const frame = new THREE.Group();
    frame.position.set(mouth.x, 0, mouth.z);
    frame.rotation.y = yaw;
    const jambGeo = new THREE.BoxGeometry(0.22, LIFT.height + 0.15, 0.3).toNonIndexed();
    for (const sideX of [-1, 1]) {
      const j = new THREE.Mesh(jambGeo.clone(), ctx.mat);
      ctx.paintGeo(j.geometry, 0x565e52);
      j.position.set(sideX * (LIFT.width / 2 + 0.11), (LIFT.height + 0.15) / 2, 0);
      frame.add(j); if (bay.kind === 'arrival') shell.push(j);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(LIFT.width + 0.66, 0.3, 0.3).toNonIndexed(), ctx.mat);
    ctx.paintGeo(lintel.geometry, 0x565e52);
    lintel.position.set(0, LIFT.height + 0.15, 0);
    frame.add(lintel); if (bay.kind === 'arrival') shell.push(lintel);
    
    
    
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x2a4a3e, fog: false });   
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(BAY_LAMP.w, BAY_LAMP.h, BAY_LAMP.d), lampMat);
    lamp.position.set(0, LIFT.height + BAY_LAMP.up, BAY_LAMP.z);
    frame.add(lamp);
    
    const span = sillSpan(bay, LIFT.depth);
    const sillPlate = panel(LIFT.width, span.to - span.from, 1.2, {
      mat: ctx.kit ? ctx.kit.mat.stripes : ctx.mat,
      cell: CAR_CELL,
      apply: (m) => { m.rotation.x = -Math.PI / 2; m.position.set(0, SILL.y, LIFT.depth / 2 + 0.12 - (span.from + span.to) / 2); },
    });
    frame.add(sillPlate);
    ctx.deckGroup.add(frame);
    if (bay.kind === 'departure') ctx.liftLamp = lampMat;
    if (bay.kind === 'arrival') {
      
      
      const sd = new THREE.Group();
      sd.position.copy(frame.position);
      sd.rotation.y = yaw;
      for (const sideX of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(LIFT.width / 2, LIFT.height, 0.09).toNonIndexed(), ctx.mat);
        ctx.paintGeo(leaf.geometry, 0x49544b);
        leaf.position.set(sideX * (LIFT.width / 4), LIFT.height / 2, 0.02);
        sd.add(leaf);
        const figure = leafFigure(seed, sideX); figure.position.set(leaf.position.x, LEAF_FIGURE.y, leaf.position.z - 0.045 - LEAF_FIGURE.off); sd.add(figure);
      }
      
      
      sd.visible = !(ctx.liftCar && ctx.liftCar.kind === 'arrival');
      ctx.deckGroup.add(sd);
      ctx.sealedDoors = sd;
    }
  }

  
  
  
  ctx.liftGroup.userData.noBake = true;
  const carMat = ctx.kit ? ctx.kit.mat.steel : texturedMaterial(grimeTexture({
    base: 0x7a8a80, seams: true, rivets: true, mud: 2, blood: 3, hay: 0,
  }));
  const put = (w, h, tile, fn) => {
    const m = panel(w, h, tile, { mat: carMat, cell: CAR_CELL, apply: fn });
    m.updateMatrix();
    const at = m.geometry.attributes.position; const lit = m.geometry.attributes.aColor;
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion);
    const q = new THREE.Vector3();
    for (let i = 0; i < at.count; i += 1) {
      q.fromBufferAttribute(at, i).applyMatrix4(m.matrix);
      const c = carLight([q.x - cx, q.y, q.z - cz], [n.x, n.y, n.z], ch);
      lit.setXYZ(i, c, c, c);
    }
    ctx.liftGroup.add(m);
    return m;
  };
  put(cw, cd, 2.0, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.01, cz); });
  shell.push(put(cw, cd, 2.0, (m) => { m.rotation.x = Math.PI / 2; m.position.set(cx, ch, cz); }));
  put(cw, ch, 2.0, (m) => { m.position.set(cx, ch / 2, cz + cd / 2); m.rotation.y = Math.PI; });
  shell.push(put(cd, ch, 2.0, (m) => { m.position.set(cx - cw / 2, ch / 2, cz); m.rotation.y = Math.PI / 2; }));
  shell.push(put(cd, ch, 2.0, (m) => { m.position.set(cx + cw / 2, ch / 2, cz); m.rotation.y = -Math.PI / 2; }));

  
  
  
  
  
  const doorMat = ctx.kit ? ctx.kit.mat.doorLeaf : texturedMaterial(grimeTexture({
    base: 0x9fb0a4, seams: true, rivets: true, mud: 1, blood: 2, hay: 0,
  }), { side: THREE.DoubleSide });
  ctx.liftDoors = [-1, 1].map((side) => {
    const d = panel(cw / 2, ch, 1.6, {
      mat: doorMat,
      cell: CAR_CELL,
      stretch: true, 
      apply: (m) => { m.position.set(cx + side * cw / 4, ch / 2, cz - cd / 2); },
    });
    d.geometry.attributes.aColor.array.fill(0.72);
    d.userData.side = side;
    d.userData.homeX = cx + side * cw / 4;
    const figure = leafFigure(seed, side); figure.position.set(0, LEAF_FIGURE.y - ch / 2, -LEAF_FIGURE.off); d.add(figure);   
    ctx.liftGroup.add(d);
    return d;
  });

  
  
  
  
  
  
  
  
  
  {
    const leaves = [{ ...OFF_RECT }, { ...OFF_RECT }];
    const sealed = { ...OFF_RECT };
    ctx.liftColliders = { leaves, sealed, all: [leaves[0], leaves[1], sealed] };
    ctx.solidProps.push(...ctx.liftColliders.all);
    ctx.syncLiftColliders();
  }

  
  
  
  const call = new THREE.Group();
  {
    const at = callPanelAt(cw);
    call.position.set(at.x, at.y, at.z);
    const front = -CALL_PANEL.d / 2;
    const plate = new THREE.Mesh(boxGeo(CALL_PANEL.w, CALL_PANEL.h, CALL_PANEL.d, 0.6), carMat);
    const recess = (w, h, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012).toNonIndexed(), ctx.mat);
      ctx.paintGeo(m.geometry, 0x161a17);
      m.position.set(0, y, front - 0.006);
      return m;
    };
    
    const lit = new THREE.MeshBasicMaterial({ color: 0x7dffc4 });
    const button = new THREE.Mesh(new THREE.CylinderGeometry(CALL_PANEL.button, CALL_PANEL.button, 0.02, 10), lit);
    button.rotation.x = Math.PI / 2;
    button.position.set(0, -0.055, front - 0.02);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 3), lit);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.075, front - 0.014);
    call.userData.lit = lit; 
    call.add(plate, recess(0.074, 0.09, -0.055), recess(0.074, 0.08, 0.075), button, arrow);
  }
  ctx.liftGroup.add(call);
  ctx.lift = call;
  const number = buildCarNumber(carMat); number.position.set(cx, CAR_NUMBER.y, cz - cd / 2 + CAR_NUMBER.in); ctx.liftGroup.add(number);
  ctx.deckGroup.userData.carNumber = number;
  if (ctx.kit) { const board = hangBoard(ctx.deck.bays[0].car, seed, ctx.deck.height, ctx.kit); ctx.deckGroup.add(board.mesh); ctx.deckGroup.userData.board = board; }
  ctx.liftShell = createShell([...shell, ...ctx.liftDoors, call, number]);
}

  
  ctx.boulder = null;
  ctx.cable = null;
  ctx.arenaPillars = [];
  if (ctx.isBoss) {
    extraFixtures.push(...dressHall(ctx.deck, ctx.kit, ctx.mat, ctx.deckGroup));   
    dressShaft(ctx.deck, ctx.kit, ctx.mat, ctx.deckGroup);
    
    
    const { x, z, y, n } = ARENA_GOODS;
    const over = { x: ARENA.width / 2 - GOODS_LAMP.out, side: 1, y: GOODS_LAMP.y, z };
    ctx.deckGroup.add(goodsLantern(ctx.kit, over, ctx.kit.arch.lights.kind, sparkSprite()));
    extraFixtures.push(goodsFixture(over, null, ctx.kit.arch.lights.kind));
    const crate = boltCrate(ctx.kit, ctx.mat); const glint = goodsGlint(sparkSprite());
    crate.add(glint); crate.position.set(x, y, z); ctx.deckGroup.add(crate);
    ctx.pickups.push({ mesh: crate, x, z, ammo: true, n, glint, baseY: y, bob: 0.06, arena: true, restocks: true, taken: false, ...crateFade(x, z, y + 0.3) });
    const bp = ctx.deck.boulder;
    ctx.boulder = buildBoulder(ARENA.boulderR, ctx.kit);
    ctx.boulder.position.set(bp.x, bp.y, bp.z);
    ctx.deckGroup.add(ctx.boulder);
    const lamp = buildRockLamp(); lamp.position.set(bp.x, bp.y + ARENA.boulderR + ROCK_LAMP.over, bp.z); ctx.deckGroup.add(lamp); ctx.deckGroup.userData.rockLamp = lamp;

    
    
    
    
    
    
    
    
    
    
    for (const q of pillars()) {
      const col = buildPost(q, ARENA.height, ctx.kit);   
      const lamp = lightPost(q, ctx.kit.arch.name, ctx.mat); col.add(lamp.group); extraFixtures.push(...lamp.lights);   
      col.position.set(q.x, 0, q.z);
      ctx.deckGroup.add(col);
      ctx.arenaPillars.push({ ...q, mesh: col, h: ARENA.height, near: FADE.nearWide, circles: [q] });
    }

    
    
    ctx.cable = buildCable(bp.x, bp.z, ctx.kit);
    hangCable(ctx.cable, ARENA.height, bp.y + ARENA.boulderR);
    ctx.deckGroup.add(ctx.cable);
  }

  
  
  
  
  
  for (const b of ctx.birds) {
    ctx.scene.remove(b.mesh);
    if (b.shade) ctx.scene.remove(b.shade);
    if (b.flame) { ctx.scene.remove(b.flame); b.flame = null; }
    b.alive = false;
  }
  ctx.birds.length = 0;
  ctx.player.latchedBy = null;
  ctx.player.struggle = null;

  












ctx.gateMeshes = [];
ctx.entrances = [];
ctx.director = null;
ctx.openingPending = [];
ctx.openingCooldown = 0;


for (const d of ctx.debrisPool) { d.live = false; d.settled = false; if (d.mesh) { d.mesh.visible = false; if (!d.dust) d.mesh.material = ctx.kit.mat.wallA; } }
if (ctx.isBoss) {
  
  ctx.finds = findSpots(ctx.deck, seed);
  extraFixtures.push(...hangFinds(ctx.finds, ctx.kit, ctx.mat, ctx.deckGroup, ctx.deadMan));
  for (const f of ctx.finds) ctx.solidProps.push(...f.solids);
  finishLook();
  ctx.addChicken(MEET.z, 0, 'horse');
  
  
  
  buildHazards(ctx, seed);
  buildBeats(ctx, seed);
  buildEncounters(ctx, []);
  buildSuspense(ctx, seed, []);
  buildPiece(ctx, seed, null);
  return;
}

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const { gates: deckGates, scenes } = stagedFor(ctx.deck, seed);
  const posts = enemyPosts(ctx.deck, seed, { gates: deckGates, pick: hash2(seed, 907) });
  for (const o of posts.standing) {
    const b = ctx.addChicken(o.z, o.x, o.species);
    if (!b) continue;
    if (o.notBefore) b.notBefore = o.notBefore;
    if (o.posted) {
      b.posted = true;
      b.mesh.rotation.z = o.yaw + CREATURE_FACE;
      ctx.ambushAt = { corner: o.corner, x: o.x, z: o.z, kind: b.kind };
    }
  }

  
  
  ctx.bench = stockBench(ctx.bench, seed, ctx.player.weapon.id);

  
  
  
  
  
  
  
  
  
  spillBlood(ctx, seed, deckGates);   
  
  
  
  if (!ctx.isBoss) {
    for (const g of deckGates) {
      if (g.kind === 'drop') {
        
        
        
        
        const dg = new THREE.Group();
        dg.position.set(g.x, HALL_H, g.z);
        const tile = new THREE.Mesh(boxGeo(1.3, 0.06, 1.3, 1.3), ctx.kit.mat.ceiling);   
        tile.position.y = -0.03;
        tile.rotation.x = 0.04;   
        dg.add(tile);
        ctx.deckGroup.add(dg);
        ctx.gateMeshes.push({ gate: g, group: dg, tile });
        continue;
      }
      const gg = new THREE.Group();
      const yaw2 = Math.atan2(g.nx, g.nz);
      gg.position.set(g.x, 0, g.z);
      gg.rotation.y = yaw2;
      if (g.kind === 'duct') {
        
        
        const hole = new THREE.Mesh(ductMouthGeometry(),
          new THREE.MeshBasicMaterial({ color: 0x050807, vertexColors: true }));   
        hole.position.set(0, 0.24, 0.02);
        gg.add(hole);
        const grille = ventLouvres(ctx.kit); gg.add(ventFrame(ctx.kit, ctx.mat));   
        gg.add(grille);
        ctx.gateMeshes.push({ gate: g, group: gg, grille, mouth: hole });
      } else {
        
        
        
        
        const at = Math.round((g.x + g.z) * 7);
        const panel = new THREE.Mesh(slabGeo(CRACKED.w, CRACKED.h, 0.05, CRACKED.tile), ctx.kit.mat.wallA);
        panel.userData.section = 'cracked';   
        panel.position.set(0, 1.0, 0.03); gg.add(panel);
        const flat = crackTriangles(at); const pts = [];
        for (let k = 0; k < flat.length; k += 2) pts.push(flat[k], flat[k + 1], 0);
        const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const crackG = new THREE.Group();
        const ck = new THREE.Mesh(lines, new THREE.MeshBasicMaterial({ color: 0x050605, side: THREE.DoubleSide }));
        ck.position.set(0, 1.0, 0.062); crackG.add(ck);
        gg.add(crackG);
        
        const burstHole = new THREE.Group(); const holeY = 0.93;
        const throat = throatTriangles(at); const tg = new THREE.BufferGeometry();
        tg.setAttribute('position', new THREE.Float32BufferAttribute(throat.position, 3));
        tg.setAttribute('color', new THREE.Float32BufferAttribute(throat.shade.flatMap((q) => [q, q, q]), 3));
        const inside = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0x050807, vertexColors: true }));
        
        
        
        
        const fold = tongueTriangles(at, TONGUE.foot - holeY); const fg = new THREE.BufferGeometry();
        fg.setAttribute('position', new THREE.Float32BufferAttribute(fold, 3));
        fg.setAttribute('uv', new THREE.Float32BufferAttribute(fold.filter((q, k) => k % 3 < 2).map((q) => q / CRACKED.tile), 2));
        const torn = new THREE.Mesh(readyGeometry(fg), ctx.kit.mat.wallA); torn.name = 'tornSheet';
        burstHole.add(inside, torn);
        burstHole.position.set(0, holeY, 0.065);
        burstHole.visible = false;
        gg.add(burstHole);
        ctx.gateMeshes.push({ gate: g, group: gg, mouth: inside, cracks: crackG, hole: burstHole, mesh: gg, ...panelFade(g) });
      }
      ctx.deckGroup.add(gg);
    }
    
    
    
    
    
    
    
    
    ctx.openingPending = posts.breaches.map((o) => {
      const { gate } = ctx.gateMeshes[o.gi];
      return { ...o, gate, at: progressAt(ctx.deck, gate.x, gate.z) };
    });

    
    
    
    
    ctx.director = createDirector(seed, actFor(seed), ctx.gateMeshes.length, 0);
  }

  
  
  
  
  buildHazards(ctx, seed, claims({ gates: deckGates, scenes }));
  buildBeats(ctx, seed);
  buildEncounters(ctx, scenes);
  buildSuspense(ctx, seed, scenes);   
  buildPiece(ctx, seed, piece);

  
  
  
  
  const numbers = built.signs.filter((s) => s.userData.turn);
  clearSigns(numbers, ctx.gateMeshes.filter((m) => m.cracks).map((m) => m.gate));
  extraFixtures.push(...numbers.map((s) => lightSign(s, ctx.kit, ctx.deckGroup)));
  
  if (ctx.dressing) {
    const near = (list, r, top) => list.filter((q) => q && Number.isFinite(q.x) && Number.isFinite(q.z)).map((q) => ({ x: q.x, z: q.z, r, top }));
    
    const keep = [...near(ctx.gateMeshes.map((m) => m.gate), 1.1, 2), ...near(ctx.airDrift ? ctx.airDrift.vents : [], 0.5, 2), ...near(hazardList(ctx), 0.7, 2),
      ...near(piece ? [piece, piece.hole] : [], 2.4)];
    
    
    ctx.finds = findSpots(ctx.deck, seed, [...keep, ...near(posts.standing, 0.9)], hazardList(ctx).filter((h) => h.kind === 'fire'));
    
    ctx.wires = ctx.wires.filter((w) => {
      const off = w.hazard === undefined && ctx.finds.some((f) => before(f, { x: w.tip[0], z: w.tip[2] }));
      if (off) { ctx.deckGroup.remove(w.line); w.line.geometry.dispose(); }
      return !off;
    });
    extraFixtures.push(...hangFinds(ctx.finds, ctx.kit, ctx.mat, ctx.deckGroup, ctx.deadMan));
    for (const f of ctx.finds) { keep.push({ x: f.x, z: f.z, r: FIND.wide / 2 }); ctx.solidProps.push(...f.solids); }
    ctx.deckMarks = marksFor(ctx.deck, ctx.dressing, seed, keep);
    extraFixtures.push(...hangMarks(ctx.deckMarks, ctx.kit, ctx.mat, ctx.deckGroup));
    
    const site = floorLampsFor(ctx.deck, ctx.dressing, ctx.deckMarks, keep);
    extraFixtures.push(...standFloorLamps(site, ctx.kit.arch.name, ctx.mat, ctx.deckGroup));
    
    if (ROUTE.acts.includes(ctx.kit.arch.name)) {
      const free = [...keep, ...near(site, FLOOR_LAMP.half)];
      extraFixtures.push(...standRouteLights(routeLightsFor(ctx.deck, ctx.dressing, ctx.deckMarks, free), ctx.mat, ctx.deckGroup));
    }
  }
  
  
  for (const gm of ctx.gateMeshes) extraFixtures.push(holeFixture(gm.gate, ctx.kit.arch.lights.kind));   
  finishLook();

  const rec = recoveredAt(seed);
  
  if (rec) { ctx.hud.msg(WEAPONS[rec].name); ctx.actCardT = 5; }
}
