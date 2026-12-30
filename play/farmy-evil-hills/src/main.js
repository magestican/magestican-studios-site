






















import * as THREE from 'three';
import { breakHole, openedBefore, stepHoleFall } from './world/holes.js';

import {
  gaitPose, firePose, deathPose, standPose, settleStep, SETTLE_TIME, aimPose,
  aimedGait,
  stepOffPose, stepOffDist, STEP_OFF_LOAD, support, flinchAdd, FLINCH_TIME,
  turnStep, TURN_RATE_MIN, reachPose, REACH_TIME, idleShift,
} from '../../../web-engine/horror/gait.js';
import { XANDER_SPANS } from '../../../web-engine/horror/xanderRig.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { buildBoltDriver, muzzlePoint } from '../../../web-engine/ps1/props/boltDriver.mjs';
import { buildChicken } from '../../../web-engine/ps1/creatures/chicken.mjs';
import { buildPorker, PORKER_HEIGHT_M } from '../../../web-engine/ps1/creatures/porker.mjs';
import { buildCow, COW_HEIGHT_M } from '../../../web-engine/ps1/creatures/cow.mjs';
import { buildHorse, HORSE_HEIGHT_M } from '../../../web-engine/ps1/creatures/horse.mjs';
import {
  ARENA, HORSE as BOSS_HORSE, chargeHorse, dragHorse, CHARGE as BOSS_CHARGE, boltOnHide, createBossFight, stepBossFight, cutCable, atCable, bossLevel, pillars, killShot, leadShot, CABLE_REACH, KILL_HOLD,
} from '../../../web-engine/horror/boss.js';
import { fatigueFraction } from '../../../web-engine/horror/chaseFatigue.js';
import {
  emptyChickenAnim, stepChicken, chickenPose, stepHorseGait, horsePose, horseThreat, GALLOP, THREAT, deathTwitch,
  PORKER, COW,
  
  
  
  
  
  hitReact, locomotion, startBleedOut, SHOVE_M, shoveShare,
} from '../../../web-engine/horror/creatureAnim.js';
import {
  shouldRetreat, nearestGate, createRetreat, stepRetreat, retreatWaypoint, retreatAt,
  ambushOpts, flankWaypoint,
} from '../../../web-engine/horror/packBehaviour.js';
import { KEY_DIR, FILL_DIR } from '../../../web-engine/ps1/ps1Shader.mjs';
import { secondBeast, lensToGun } from './creatures/secondBeast.js';
import { gunColours, gunLight } from './render/gunLook.js';
import { lookShaders, lookUniforms, registerLookMaterial, setLookMode, setFog, litMover } from './render/materials.js';
import { shardGeo } from './world/geo.js';
import { FOG } from '../../../web-engine/horror/lookShader.mjs';
import { SNAP_GRID, turnSnapGrid } from './render/snapGrid.js';




import { lockZoom } from '../../shared/input/zoomLock.js';





import { SIGN, cameraFor, createCameraState, projectPoint, sealedView, stickBasis } from '../../../web-engine/horror/dollyCamera.js';
import { aimKey, aimedBy, hudBandOf, grabBandOf, promptEdgeOf, darkInHold, grabKeyLight, heldLight, keyFor, keyShare, rockLight, wordsStep, leftEdge } from './render/grabFrame.js';
import { touchBandOf, lyingBandOf } from './render/phoneFrame.js';
import { bodyOnGlass, createMapSide, MAP_SIDE, stepMapSide, mapOverFind, mapRest } from './render/mapSide.js';
import { createHead, hairWithHead, headAt, sightOf } from './render/closeLens.js';
import { createKeeper, keepLens, keepMan } from './render/goodNumbers.js';
import { moveBasis, moveVector, steerYaw, aimBasis, MOVE } from '../../../web-engine/horror/moveFrame.js';
import { BACK_OFF, backsOff, byTheDoor, clearShot, phaseAfter, bootLands, throughDoor, wayTo } from '../../../web-engine/horror/backOff.js';
import { chapterFor } from '../../../web-engine/horror/lore.js';
import { stepSwingers, shotPastSwingers, tiltOf } from '../../../web-engine/horror/sway.js';
import { MAP } from '../../../web-engine/horror/minimap.js';
import { REST, restHeard, signInHall } from '../../../web-engine/horror/restArea.js';
import {
  LIFT, LEAF, createLift, stepLift, mapRise, rideIsShut, insideCar, keepOut, carIsSafe, clearOfCar, rideHasHim,
  carLocal, leafRects, sealedRect, leafContact, OFF_RECT, lieInCar,
} from '../../../web-engine/horror/lift.js';
import { lensFree, liftShot, liftShotSide, rideFilms } from '../../../web-engine/horror/liftShot.js';
import {
  createHide, stepHide, hideProtects, hideDrawsPlayer, hideSettled,
} from '../../../web-engine/horror/hideout.js';
import {
  buildLevel, moveInLevel, pointBehind, clearOfProps, insideLevel, chaseWaypoint, progressAt,
} from '../../../web-engine/horror/level.js';
import {
  spawnVitals, tickVitals, beginGrapple, grabGrace, endGrapple, MAX_HEALTH, CHICKEN_LATCH_SLOW,
} from '../../../web-engine/horror/health.js';
import {
  spawn as spawnCreature, resolveHit, applyDamage, mobilityOf, statusOf, legAimHeight, centreMassHeight,
} from '../../../web-engine/horror/dismemberment.js';
import {
  readyWeapon, tickWeapon, canFire, fire, isDry, WEAPONS, feelOf,
  needsReload, startReload, stepReload, cancelReload,
  createTrigger, pressTrigger, releaseTrigger, dropClicks, hushTrigger, stepTrigger,
  HIT_STOP_SLOW, KNOCK_SECONDS, CAM_PUNCH_S,
} from '../../../web-engine/horror/weapons.js';
import { createStruggle, VERB_FOR, promptFor, keyToken } from '../../../web-engine/horror/struggle.js';



import { ammoBark, boltsLeft,
  BARKS, createBarks, speakAs, clipOf, say, stepBarks, combatSay, currentBark, sayingFor, newDeck, breakOff, heard, tellsStory,
} from '../../../web-engine/horror/barks.js';
import { findNear } from '../../../web-engine/horror/finds.js';
import { atHisBack, squaresUp, sideOnTo, layGun, waistTo, waryOf } from '../../../web-engine/horror/aboutFace.js';
import { STOOP, stoop } from '../../../web-engine/horror/xanderSkeleton.js';
import { BLOW, blowShare, blowTarget, blowing, dropBlow, landBlow, readyBlow, squareTo, startBlow, stepBlow, toolLine, toolShare } from '../../../web-engine/horror/toolBlow.js';
import { aimedAt, boltFrame, comesAtHim, farAsleep, hearsShot, insideWall, outranks } from '../../../web-engine/horror/shotLine.js';
import { armRest, bears, BUTT, buttHeld, fallWay, girth, gunDip, limpShare, lyingAt, lyingNear, slack, SPATTER, toppleAxis, watchFall } from './creatures/bodyFall.js';
import { AIM_LATCH, createAimLatch, stepAimLatch, gunWanted, acquires, releases, raiseMix } from '../../../web-engine/horror/aimLatch.js';
import { INTRO, callClock, shotOf, createIntro, stepIntro, introFade, introCam, introFov } from '../../../web-engine/horror/intro.js';
import { isBossDeck, rosterFor, actFor, isFinalDeck } from '../../../web-engine/horror/acts.js';
import { gatesFor, OPENING_FIRE, openingDue } from '../../../web-engine/horror/gates.js';


import { SAVE_KEY, makeSave, normaliseSave, describeSave } from '../../../web-engine/horror/saveGame.js';
import { fehMatch, noteCoopTab, isMyTab } from './fehReport.mjs';
import { createFatigue, tickFatigue } from '../../../web-engine/horror/chaseFatigue.js';
import { createEntrance, stepEntrance, isProtectedPhase, emergeAt, pound } from '../../../web-engine/horror/entrance.js';
import { budgetOf, createDirector, stepDirector, returnToDirector } from '../../../web-engine/horror/director.js';
import { createBench, stockBench, benchOffers, benchSwap, nextOffer, recoveredAt } from '../../../web-engine/horror/workbench.js';
import { INJURY, isInjured, isDanger, nextStumbleAt, wallAlong, wallSupport } from '../../../web-engine/horror/injury.js';
import { restTravel, restPose } from '../../../web-engine/horror/groundPoses.js';
import {
  ACCESS_KEYS, resolveAccess, shakeScale, flashScale, flashGap, struggleMode, textScale,
} from '../../../web-engine/horror/access.js';





import { DOLLY, cellAt, facingOf, rightOf } from '../../../web-engine/horror/dollyCamera.js';
import {
  SETTINGS_KEYS, resolveSettings, cameraBack, stickRadius, stickForward, voxScale,
  toPercent, fromPercent,
} from '../../../web-engine/horror/settings.js';
import { initAnalytics, trackEvent } from 'arbelo/analytics';




import { latchHold, flinchFrom, CHICKEN_BODY, holdShape, faceHim, holdTwist, HOLD_TURN, heldLow, fistsWorld, flungAway } from './creatures/latchHold.js';
import { puppetGait, puppetStep } from './creatures/puppet.js';
import { stepApart } from './creatures/apart.js';
import { heldNear, preyOf } from './creatures/prey.js';
import { MEET_FOG, stepMeet, meetMood, meetKey, meetSeen, hoofFalls } from '../../../web-engine/horror/bossMeet.js';
import { BLOW_SOLID, inBlow, chargeInSight, guestFight, guestPace, inItsWay, runView } from './creatures/horseFight.js';
import { SPREAD, crowdApart, apartBlocked, behindTall, wedged, crowdStop, crowdBackoff, crowdSidestep, crowdRingSlide, crowdPose, crowdWaitStep, CROWD_WAIT_M, halfBody, overHim, overStep } from './creatures/crowd.js';
import { CCOL, CHICKEN_H, HALL_W, HCOL, LIFT_FLOORS, PCOL, WCOL, XANDER_H, clamp, hash2 } from './constants.js';







import { mountSoundToggle, readMuted, syncSoundToggles, writeMuted } from '../../shared/ui/muteButton.js';
import { partsToGeometry } from './render/geometry.js';
import { BRACES_FROM, createLiveBody, LIVE_CLIPS } from './player/liveBody.js';
import { createMateLive, MATE_LIVE } from './player/mateLive.js';
import { KICK, shakeOff, blowPhase, heldLowNow, onItsWay } from './player/shakeOff.js';
import { ENDING, ENDING_SHOTS, createRideHome, goesHome, leavesEnding, ridesHome, stareAt, stepRideHome, walkHome } from '../../../web-engine/horror/ending.js';
import { loadTally, newTally, saveTally, tallyRows } from './save/tally.js';
import { makeIntroActing, RISE_ENDS } from './render/introActing.js';
import { makePortrait, xanderFaceSheet, xanderHeadGeometry } from './player/face.js';
import {
  AIM_FRAMES, DEATH_FALL, DEATH_FRAMES, DEATH_LIE, DEATH_TIME, FIRE_FRAMES, FIRE_TIME,
  IDLE_FRAMES, IDLE_TIME, KICK_FRAMES, RAISE_FRAMES, REACH_FRAMES, SHUFFLE_FRAMES, SPRINT_FRAMES,
  SPRINT_STRIDE, STRIDE, STRUGGLE_FRAMES, STRUGGLE_TIME, STEP_OFF_FRAMES,
  WALK_FRAMES, walkPose,
  xanderTexturedParts, XANDER_ATLAS,
} from './player/body.js';
import { bindSheet } from './render/textures.js';
import { dyeSheet, freshGait, stepPartnerGait } from './coopBody.js';
import { rideTold } from './coopDeck.js';
import {
  bodyLine, carried, clearSpot, DEATH_CARD_AT, DEATH_LANDS, DEATH_CLEAR_MPS, deathCarry, deathFrame, deathYaw, gapTo, reachOf, startDeath, startThrow, stepToSpot, horseHead, clearRun, letFall,
} from './player/deathScene.js';
import { clearOf, flung, freshHelp, kneelAt, lyingHalf, lyingMiddle, mustSee, RISE_CLIP, riseAt, stepFloor, stepHelp, TEND_CLIP, THROW, throwSlide } from './player/onTheFloor.js';
import { deathShot, DEATH_SHOT, faceSide } from '../../../web-engine/horror/deathShot.js';
import { paintBestiary } from '../../../web-engine/horror/tools/creatureAtlas.mjs';
import {
  creatureAtlasUvs, unmappedCreatureParts, danglingAtlasParts,
} from '../../../web-engine/horror/creatureUv.js';
import { FLASH_MATS, grimeTexture, panel, texturedMaterial } from './world/textures.js';
import { buildDeck, pushOutOfPillars } from './world/deck.js';
import { createLensFade, createMan, fadeProps, fadeShell, windowRound, manAt } from './world/propFade.js';
import { markBystanders } from './creatures/bystanders.js';
import { FREED_AFTER, LOCK_AGAIN, SHELL, lensLeftIn, liftSign } from './world/liftCar.js';
import { ROCK_LAMP, lampSays, rockSays } from './world/deckNumber.js';
import { rockInSight } from '../../../web-engine/horror/arenaBoulder.js';
import { layHorse, rockOnHorse, startFall } from './creatures/horseFall.js';
import { FADE, KILL_CLEAR } from '../../../web-engine/horror/propFade.js';
import { makeLeak, makeWire, sparkSprite } from './world/hazards.js';
import {
  CHICKEN_RIG_CFG, COW_RIG, CREATURE_FACE, HORSE_RIG, PORKER_RIG, SEVER_PART, applyChickenPose,
  applyHorsePose, chickenRig, nodNeck,
} from './creatures/rigs.js';
import { SHEET_VOICE, chickVoice, holdVoice, porkVoice, sheetVoice } from './creatures/voices.js';
import { audio, installAudioUnlock } from './audio/unlock.js';
import { gunSfx, sfxSheet, voxSheet } from './audio/sheets.js';
import { rockSfx } from './audio/rockSfx.js';
import { stepSfx } from './audio/stepSfx.js';
import { weaponSfx } from './audio/weaponSfx.js';
import { hurtSfx } from './audio/hurtSfx.js';
import { introMusic } from './audio/introMusic.js';
import { fallen as fallenShip } from './render/introGround.js';
import { makeIntroStage, INTRO_SET, INTRO_EARTH, INTRO_FALL, INTRO_SUN } from './render/introStage.js';
import { makeIntroPlaces, plates } from './render/introPlaces.js';
import { makeIntroHens } from './render/introHens.js';
import { makeIntroShadow } from './render/introShadow.js';
import { TRANSIT_REST } from '../../../web-engine/horror/introPlates.js';
import { introSfx } from './audio/introSfx.js';
import {
  breathSfx, creakSfx, doorSfx, dryClickSfx, footSfx, hideSfx, hitSfx, kickSfx, liftChime, liftHum,
  meatSfx, ricochetSfx, roomTone, roomToneLevel, settleSfx, shotSfx, sparkSfx,
  FLOOR_SURFACE,
} from './audio/synth.js';
import { makeBlob, makeCasings, makeDecals, makeImpacts, makeRicochets, makeTracers } from './fx/particles.js';
import { makeRockFx } from './fx/rockFx.js';
import { climbing, placeEmerging, squeeze } from './creatures/emerging.js';
import { giveEyeShine, stepEyeShine } from './creatures/eyeShine.js';
import { drawMap } from './hud/map.js';
import { PA_KINDS, mumbleSay, mumbleState, paVoice } from './audio/mumble.js';
import {
  feh_track, loadAccess, loadProgress, loadSettings, saveAccess, saveProgress, saveSettings,
} from './save/progress.js';
import { filmPlays, RETRY_KEY } from './save/filmPlays.js';
import { keepNews, tellNews } from './hud/quietDeath.js';
import { tape } from './audio/music.js';
import { $, hud } from './hud/hud.js';
import { inPlainView } from './hud/countLine.js';
import { createDebug } from './debug.js';
import { buildWorld as buildWorldImpl } from './world/buildWorld.js';
import { hangCable } from './world/kit.js';
import { cue, stepHazards, interactHazards, shootHazards } from './world/hazardsRuntime.js';
import { setPieceSfx } from './audio/setPieceSfx.js';
import { stepBeats, stepLight } from './world/beatsRuntime.js';
import { glowOf, lightHole, stepHoleLights } from './world/holeLight.js';
import { stepGoodsLights } from './world/goodsLight.js';
import { holdForTheScreen, holeIsStaged, openingView, sceneRunning, stepEncounters, waitsForTheScreen } from './world/encountersRuntime.js';
import { pieceAim, pieceBelow, pieceBody, pieceInView, pieceSave, pieceShot, rideGoesOn, rideIsQuiet, setPlayed, shootPiece, stepPiece } from './world/setPiecesRuntime.js';
import { dreadNow, stageWaits, heardPlace, showDread, stepSuspense, wallsWait } from './world/suspenseRuntime.js';



import { createCoopRuntime } from './coopRuntime.js';
import { COOP, CHARACTERS, rideHoldsClock } from '../../../web-engine/horror/coop.js';
import { renderSplit, createSplitHud, coopNotes, lensAspect, onGlass, yourHalf, freeStrip, slideClear, SPLIT, SPLIT_AIM } from './render/splitScreen.js';
import { mountLiveBadge } from '../../shared/ui/liveBadge.js';
import { LIVE_PATH } from '../../../web-engine/net/presence.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { bootKeyStarts } from './menu/menuNav.js';
import { installMenuInput } from './menu/menuInput.js';
import { installMenuPages } from './menu/menuPages.js';
import { installPapers, readSpot } from './hud/papers.js';
import { installOnePress } from './menu/onePress.js';
import { breath } from './menu/breath.js';
import { kitFor } from './world/kit.js';
import { archetypeFor } from '../../../web-engine/horror/archetypes.js';


let menuPages = null;
let onMenuPage = () => {};
import { onAnyTouch, stickRuns } from './player/touchInput.js';


import { stepPad } from './player/padPlay.js';
import { createRumble } from './player/rumble.js';
import { restock } from '../../../web-engine/horror/roomGoods.js';
import { emptyTrigger, wantsReload, hintFor, fireLabel, reloadCall, lockerHint, lowCall } from './hud/controlHints.js';





export async function boot(canvas, hud) {   
  let renderer;
  try {
    
    
    
    
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  } catch (e) {
    hud.fatal('This browser could not start WebGL, so the station stays dark.');
    return null;
  }
  renderer.setPixelRatio(1);
  
  
  
  
  renderer.setClearColor(0x000000, 1);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  if ('toneMapping' in renderer) renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  
  
  
  
  
  
  
  
  
  
  const ctx = {
    get access() { return access; },
    
    get deadMan() { return deadMan; }, finds: [],
    get actCardT() { return actCardT; }, set actCardT(v) { actCardT = v; },
    get addChicken() { return addChicken; },
    get aimLatch() { return aimLatch; },
    get api_setPaused() { return api_setPaused; },
    get arenaPillars() { return arenaPillars; }, set arenaPillars(v) { arenaPillars = v; },
    get barks() { return barks; },
    get beginEntrance() { return beginEntrance; }, get hearEntrance() { return hearEntrance; }, get openHole() { return openHole; },
    get bench() { return bench; }, set bench(v) { bench = v; },
    get birds() { return birds; },
    get blown() { return blown; },
    get bossHorseSpeed() { return bossHorseSpeed; },
    get boulder() { return boulder; }, set boulder(v) { boulder = v; },
    get buildWorld() { return buildWorld; },
    get cable() { return cable; }, set cable(v) { cable = v; },
    get camera() { return camera; },
    get camEye() { return camEye; },
    get numbers() { return numbers; },
    get camMode() { return camMode; },
    get camState() { return camState; }, set camState(v) { camState = v; },
    get camTarget() { return camTarget; },
    get ceilingPieces() { return ceilingPieces; }, set ceilingPieces(v) { ceilingPieces = v; },
    get debrisPool() { return debrisPool; },
    get decals() { return decals; }, set decals(v) { decals = v; },
    get dressing() { return dressing; }, set dressing(v) { dressing = v; },
    get shake() { return shake; }, set shake(v) { shake = v; },
    get deck() { return deck; }, set deck(v) { deck = v; },
    get deckGroup() { return deckGroup; }, set deckGroup(v) { deckGroup = v; },
    get director() { return director; }, set director(v) { director = v; },
    get entrances() { return entrances; }, set entrances(v) { entrances = v; },
    get EXIT() { return EXIT; }, set EXIT(v) { EXIT = v; },
    get fight() { return fight; }, set fight(v) { fight = v; },
    get fireHeld() { return fireHeld; },
    get fireT() { return fireT; },
    get fireStats() { return fireStats; },
    
    
    get creatureStats() { return creatureStats; },
    get camPunchRad() { return camPunchNow(); },
    get lastAimPoint() { return lastAimPoint; },
    get aimLowNow() { return aimLowNow; },
    get hitStopT() { return hitStopT; },
    get flashHeld() { return flashHeld; }, set flashHeld(v) { flashHeld = v; },
    get flashTicks() { return flashTicks; },
    get flinchSide() { return flinchSide; },
    get flinchBearing() { return flinchBearing; }, set flinchBearing(v) { flinchBearing = v; },
    get flinchT() { return flinchT; }, set flinchT(v) { flinchT = v; },
    get footPlant() { return footPlant; },
    get frameCount() { return frameCount; },
    get gateMeshes() { return gateMeshes; }, set gateMeshes(v) { gateMeshes = v; },
    get gun() { return gun; },
    get hidden() { return hidden; },
    get hide() { return hide; },
    get hideLocker() { return hideLocker; }, set hideLocker(v) { hideLocker = v; },
    get hideWant() { return hideWant; }, set hideWant(v) { hideWant = v; },
    get hitCount() { return hitCount; },
    get hud() { return hud; },
    get impacts() { return impacts; }, set impacts(v) { impacts = v; },
    get injuryDbg() { return injuryDbg; },
    get inSafe() { return inSafe; },
    get intro() { return intro; }, set intro(v) { intro = v; },
    get introDone() { return introDone; },
    get introPaint() { return introPaint; },
    get isBoss() { return isBoss; }, set isBoss(v) { isBoss = v; },
    get keys() { return keys; },
    get kickT() { return kickT; }, set kickT(v) { kickT = v; },
    get him() { return him; },   
    get lastPosedFeet() { return lastPosedFeet; },
    get leaks() { return leaks; }, set leaks(v) { leaks = v; },
    get level() { return level; }, set level(v) { level = v; },
    get library() { return library; }, set library(v) { library = v; },
    get lift() { return lift; }, set lift(v) { lift = v; },
    get liftCar() { return liftCar; },
    get liftColliders() { return liftColliders; }, set liftColliders(v) { liftColliders = v; },
    get liftDoors() { return liftDoors; }, set liftDoors(v) { liftDoors = v; },
    get liftForced() { return liftForced; },
    get liftGroup() { return liftGroup; }, set liftGroup(v) { liftGroup = v; },
    get liftStats() { return liftStats; },
    get parkCarAtTerminus() { return parkCarAtTerminus; },
    get syncLiftColliders() { return syncLiftColliders; },
    get liftLamp() { return liftLamp; }, set liftLamp(v) { liftLamp = v; },
    get lockers() { return lockers; }, set lockers(v) { lockers = v; },
    get mat() { return mat; },
    get nearBench() { return nearBench; }, set nearBench(v) { nearBench = v; },
    get nearLibrary() { return nearLibrary; },
    get nearLocker() { return nearLocker; },
    get openingCooldown() { return openingCooldown; }, set openingCooldown(v) { openingCooldown = v; },
    get openingPending() { return openingPending; }, set openingPending(v) { openingPending = v; },
    get paCount() { return paCount; },
    get paIn() { return paIn; }, set paIn(v) { paIn = v; },
    get paintGeo() { return paintGeo; },
    get paused() { return paused; },
    get pendingPickup() { return pendingPickup; },
    get pickups() { return pickups; }, set pickups(v) { pickups = v; },
    get placeCar() { return placeCar; },
    get player() { return player; },
    get props() { return props; }, set props(v) { props = v; },
    get reachT() { return reachT; }, set reachT(v) { reachT = v; },
    get readLocalSave() { return readLocalSave; },
    get renderer() { return renderer; },
    get resting() { return resting; },
    get restNow() { return restNow; },
    get ricochets() { return ricochets; }, set ricochets(v) { ricochets = v; },
    get ride() { return ride; },
    get routeIntroCue() { return routeIntroCue; },
    get runState() { return runState; },
    get safeIdle() { return safeIdle; },
    get safeRoom() { return safeRoom; }, set safeRoom(v) { safeRoom = v; },
    get scene() { return scene; },
    get screenBoxOf() { return screenBoxOf; },
    get liftShell() { return liftShell; }, set liftShell(v) { liftShell = v; },
    get sealedDoors() { return sealedDoors; }, set sealedDoors(v) { sealedDoors = v; },
    get shotStats() { return shotStats; },
    get solidProps() { return solidProps; }, set solidProps(v) { solidProps = v; },
    get swingers() { return swingers; }, set swingers(v) { swingers = v; },
    get swingStats() { return swingStats; },
    get airDrift() { return airDrift; }, set airDrift(v) { airDrift = v; },
    get SPARK_N() { return SPARK_N; },
    get sparkAt() { return sparkAt; },
    get sparkFlash() { return sparkFlash; }, set sparkFlash(v) { sparkFlash = v; },
    get sparkGeo() { return sparkGeo; }, set sparkGeo(v) { sparkGeo = v; },
    get sparkPt() { return sparkPt; }, set sparkPt(v) { sparkPt = v; },
    get sparkStats() { return sparkStats; },
    get startDist() { return startDist; },
    get startPhase() { return startPhase; },
    get stepCount() { return stepCount; },
    get stillFor() { return stillFor; },
    get moveTrace() { return moveTrace; },
    get strips() { return strips; }, set strips(v) { strips = v; },
    
    
    get look() { return look; }, set look(v) { look = v; },
    get dressing() { return dressing; }, set dressing(v) { dressing = v; },
    get kit() { return kit; }, set kit(v) { kit = v; },
    get studio() { return studio; }, set studio(v) { studio = v; },
    get stumbleAt() { return stumbleAt; },
    get stumbleT() { return stumbleT; },
    get tannoy() { return tannoy; },
    get target() { return target; },
    get tracers() { return tracers; }, set tracers(v) { tracers = v; },
    get walkArmsShown() { return walkArmsShown; },
    get walkedTotal() { return walkedTotal; },
    get walkPhase() { return walkPhase; },
    get wires() { return wires; }, set wires(v) { wires = v; },
    get workbench() { return workbench; }, set workbench(v) { workbench = v; },
    get writeLocalSave() { return writeLocalSave; },
    get xander() { return xander; },
    get xRig() { return xRig; },
    get xTilt() { return xTilt; },
    
    
    
    
    get xHead() { return xHead; },
    get faceMat() { return faceMat; },
    get bodyMat() { return bodyMat; },
    get atlasTex() { return atlasTex; },
    
    
    
    
    
    get portrait() { return portrait; },
    
    
    
    
    get xanderAllParts() { return allParts; },
    
    
    
    
    
    get creatureDeath() { return creatureDeath; },
    get beginStruggleWith() { return beginStruggleWith; },
    get endStruggleWith() { return endStruggleWith; },
    
    get fending() { return shaking(); },
    get thrown() { return !!floor && floor.up === null && floor.thrown !== undefined; },   
    get blowComing() { return !!shaken; },
    get mateFends() { return (b) => mates.some((m) => !!m.shaken && m.shaken.b === b); },
    get goDown() { return goDown; },
    get takeBlow() { return takeBlow; },
    get cutRock() { return cutRock; },
    get getUp() { return getUp; },
    get coopOver() { return coopOver; },
    get setRidePhase() { return setRidePhase; },
    get goToDeck() { return goToDeck; },
    get insideCarAt() { return insideCarAt; },
    get placePlayerAt() { return placePlayerAt; },
    
    get canStand() { return (x, z) => !!deck && insideLevel(deck, x, z, 0.4); },
    get onCoopStatus() { return paintCoopStatus; },
    get coopNet() { return coopNet; },
    get twoBody() { return twoBody; },
    
    
    
    
    get buildId() { return ''; },
  };
  
  
  
  const _sbBox = new THREE.Box3(); const _sbV = new THREE.Vector3();
  function screenBoxOf(obj) {
    if (!obj) return null;
    _sbBox.setFromObject(obj);
    if (_sbBox.isEmpty()) return null;
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (let i = 0; i < 8; i += 1) {
      _sbV.set(i & 1 ? _sbBox.max.x : _sbBox.min.x, i & 2 ? _sbBox.max.y : _sbBox.min.y, i & 4 ? _sbBox.max.z : _sbBox.min.z);
      _sbV.project(camera);
      const sx = (_sbV.x + 1) / 2; const sy = (1 - _sbV.y) / 2;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    return { x0, y0, x1, y1, widthPct: +((x1 - x0) * 100).toFixed(1), heightPct: +((y1 - y0) * 100).toFixed(1) };
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uRes: { value: SNAP_GRID },
      uKey: { value: new THREE.Vector3(...KEY_DIR) },
      uFill: { value: new THREE.Vector3(...FILL_DIR) },
      uAlpha: { value: 1 },
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      uDim: { value: 0.30 },
      uFlashPos: { value: new THREE.Vector3(0, 1.2, 0) },
      uFlash: { value: 0 },
      ...lookUniforms(),
    },
    ...lookShaders('colour'),
    fog: false, lights: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const { introPaint, buildIntroStage } = makeIntroStage({ mat });
  FLASH_MATS.push(mat);
  registerLookMaterial(mat);

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const atlasTex = bindSheet(XANDER_ATLAS.sheet, { repeat: false });
  const bodyMat = texturedMaterial(atlasTex);

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let isBoss = false;
  let fight = null;
  let boulder = null;
  
  let rockFx = null;
  const landRock = (kind) => rockFx && rockFx.land({ x: boulder.position.x, y: boulder.position.y, z: boulder.position.z, kind, calm: !!(calm || access.reducedMotion) });
  let cable = null;
  let rockFade = null;   
  let arenaPillars = [];
  let impacts = null;
  let ricochets = null;
  let tracers = null;
  let decals = null;
  let liftCar = null;
  let liftDoors = null;
  let liftGroup = null; let liftShell = null; let words = null;
  
  
  let sealedDoors = null;
  let liftLamp = null;
  
  
  
  
  let liftColliders = null;
  
  
  
  const liftStats = { rides: 0, forced: 0, leafHits: 0, reopens: 0 };
  function paintGeo(geo, hex) {
    const n = geo.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color(hex);
    for (let i = 0; i < n; i += 1) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
    geo.computeVertexNormals();
  }
  let ride = createLift();

  














  function placeCar(bay) {
    liftCar = { x: bay.car.x, z: bay.car.z, face: bay.car.face, kind: bay.kind };
    if (liftGroup) {
      
      
      
      liftGroup.position.set(
        bay.car.x + bay.car.face.x * (LIFT.depth / 2 + 0.1),
        0,
        bay.car.z + bay.car.face.z * (LIFT.depth / 2 + 0.1),
      );
      liftGroup.rotation.y = Math.atan2(-bay.car.face.x, -bay.car.face.z);
    }
    
    
    
    if (sealedDoors) sealedDoors.visible = bay.kind !== 'arrival';
    syncLiftColliders();
  }

  






  function syncLiftColliders() {
    if (!liftColliders || !liftCar) return;
    const rs = leafRects(liftCar, ride.door);
    Object.assign(liftColliders.leaves[0], rs[0]);
    Object.assign(liftColliders.leaves[1], rs[1]);
    const arrival = deck && deck.bays ? deck.bays[0] : null;
    Object.assign(liftColliders.sealed,
      arrival && liftCar.kind !== 'arrival' ? sealedRect(arrival.car) : OFF_RECT);
  }

  


  function parkedOpen() { return { ...createLift(), phase: 'clear', door: 1 }; }

  


  function parkCarAtTerminus() {
    if (deck && deck.bays && deck.bays[1]) placeCar(deck.bays[1]);
    ride = createLift();
    syncLiftColliders();
  }
  let deck = buildLevel(1);
  let deckGroup = null;
  let strips = [];
  let ceilingPieces = [];
  let look = null;
  
  
  
  
  
  let dressing = null;
  let kit = null;
  
  
  
  
  
  const moverLight = (at) => (out) => (look ? look.lightAt(out, at.x, at.y, at.z) : out.set(1, 1, 1));
  const gameFog = new THREE.Fog(0x000000, FOG.near, FOG.far);
  let leaks = [];
  let wires = [];
  let fadeSnaps = 0;
  let props = [];
  
  
  
  
  
  
  
  
  const CREATURE_PAD = 0.22;
  
  
  
  
  
  const CREATURE_SIDLE_S = 0.8;
  let solidProps = [];
  
  let swingers = [];
  const swingPrev = new Map();
  let swingStats = { brushed: 0, shot: 0 };
  let airDrift = null;
  
  
  
  
  const sparkStats = { fired: 0, near: 0 };
  const SPARK_N = 14;
  
  
  function sparkAt(tip) {
    if (!sparkGeo) return;
    const a = sparkGeo.attributes.position;
    for (let i = 0; i < SPARK_N; i += 1) {
      a.setXYZ(
        i,
        tip[0] + (Math.random() - 0.5) * 0.42,
        tip[1] - Math.random() * 0.50 + 0.06,
        tip[2] + (Math.random() - 0.5) * 0.42,
      );
    }
    a.needsUpdate = true;
  }
  let sparkGeo = null;
  let sparkPt = null;
  let lockers = [];
  
  
  
  let hide = createHide();
  let hideLocker = null;
  let hideWant = false;
  let hideFrom = null;
  let pickups = [];
  let lift = null;
  let EXIT = deck.exit;
  let safeRoom = deck.rooms.find((m) => m.kind === 'safe') || null;
  
  
  let library = null;
  
  
  
  let actCardT = 0;
  
  
  
  let gateMeshes = [];
  
  let entrances = [];
  const glassV = new THREE.Vector3();
  function plainToSee(b) {
    const at = glassV.set(b.mesh.position.x, b.mesh.position.y + 0.4, b.mesh.position.z).project(camera);
    return inPlainView({ dist: Math.hypot(b.x - player.x, b.z - player.z), out: b.entering, at, ahead: at.z < 1,
      open: () => clearShot(deck, { x: camera.position.x, z: camera.position.z }, b) });
  }
  let debrisPool = [];
  let director = null;
  
  
  
  
  
  
  
  let lastRouteProgress = 0;
  let openingPending = [];
  let openingCooldown = 0;
  let bench = createBench();
  let workbench = null;
  let nearBench = false;

  
  
  
  
  
  
  await breath();   
  const bodyParts = xanderTexturedParts();
  const headBuilt = xanderHeadGeometry();
  const allParts = [...bodyParts, { name: 'head', mesh: headBuilt.mesh }];

  
  
  
  
  
  
  
  
  
  
  
  const WHITE = () => 0xffffff;
  const bake = (pose) => partsToGeometry(xanderTexturedParts(pose), WHITE, XANDER_H, allParts, true);
  const walkGeo = [];
  for (let i = 0; i < WALK_FRAMES; i += 1) walkGeo.push(bake(walkPose(i / WALK_FRAMES, 'walk')));
  
  
  
  
  
  
  
  
  
  
  
  
  const stepOffGeo = [];
  for (let i = 0; i < STEP_OFF_FRAMES; i += 1) {
    stepOffGeo.push(bake({ ...standPose(0), ...stepOffPose(i / (STEP_OFF_FRAMES - 1)) }));
  }
  
  
  
  
  
  
  
  await breath();   
  const sprintGeo = [];
  for (let i = 0; i < SPRINT_FRAMES; i += 1) sprintGeo.push(bake(walkPose(i / SPRINT_FRAMES, 'sprint')));
  
  
  
  
  
  
  
  
  
  
  
  const aimGeo = [];
  for (let i = 0; i < AIM_FRAMES; i += 1) {
    aimGeo.push(bake({ ...standPose(0), ...aimPose((i / AIM_FRAMES) * (1 / 0.9)) }));
  }
  
  
  
  
  const raiseGeo = [];
  for (let i = 0; i < RAISE_FRAMES; i += 1) {
    raiseGeo.push(bake(raiseMix(standPose(0), aimPose(0), i / (RAISE_FRAMES - 1))));
  }
  await breath();   
  const walkAimGeo = [];
  for (let i = 0; i < WALK_FRAMES; i += 1) {
    walkAimGeo.push(bake(aimedGait(
      walkPose(i / WALK_FRAMES, 'walk'),
      aimPose((i / WALK_FRAMES) * (1 / 0.9)),
    )));
  }
  const fireGeo = [];
  for (let i = 0; i < FIRE_FRAMES; i += 1) {
    fireGeo.push(bake({ ...standPose(0), ...firePose((i / (FIRE_FRAMES - 1)) * FIRE_TIME) }));
  }
  
  
  const deathGeo = [];
  const deathShow = [];
  for (let i = 0; i < DEATH_FRAMES; i += 1) {
    const u = i / (DEATH_FRAMES - 1);
    deathGeo.push(bake({ ...standPose(0), ...deathPose(u) }));
    deathShow.push(deathCarry(u, deathGeo[i].attributes.position.array, XANDER_H));
  }
  
  const reachGeo = [];
  for (let i = 0; i < REACH_FRAMES; i += 1) {
    reachGeo.push(bake({ ...standPose(0), ...reachPose((i / (REACH_FRAMES - 1)) * REACH_TIME) }));
  }
  
  
  
  
  
  await breath();   
  const shuffleGeo = [];
  for (let i = 0; i < SHUFFLE_FRAMES; i += 1) {
    shuffleGeo.push(bake(walkPose(i / SHUFFLE_FRAMES, 'shuffle')));
  }
  
  
  
  
  
  
  
  const REST_FRAMES = 10;
  const restGeo = [];
  const restPitch = [];
  const restLift = [];
  for (let i = 0; i < REST_FRAMES; i += 1) {
    const rt = restTravel(i / (REST_FRAMES - 1), true);
    restGeo.push(bake(rt.pose));
    restPitch.push(rt.pitch);
    restLift.push(rt.lift);
  }
  const seatGeo = [bake(restPose(false).pose), bake(restPose(true).pose)];
  const seatPitch = [restPose(false).pitch, restPose(true).pitch];
  const seatLift = [restPose(false).lift, restPose(true).lift];
  await breath();   
  const idleGeo = [];
  for (let i = 0; i < IDLE_FRAMES; i += 1) {
    idleGeo.push(bake(standPose((i / (IDLE_FRAMES - 1)) * (Math.PI / 0.9))));
  }
  const xGeo = idleGeo[0];

  
  
  
  
  
  
  
  
  
  
  
  
  const gunGeo = (() => {
    const built = buildBoltDriver();
    const pos = []; const col = []; const idx = [];
    for (const p of built.parts) {
      const base = pos.length / 3;
      pos.push(...p.mesh.positions);
      col.push(...gunColours(p.name, p.mesh, (hex) => new THREE.Color(hex)));   
      for (const i of p.mesh.indices) idx.push(base + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  gunGeo.computeBoundingBox(); const stock = -gunGeo.boundingBox.min.x;   
  const gun = new THREE.Mesh(gunGeo, mat);
  litMover(gun, (out) => gunLight(look ? look.lightAt(out, player.x, 1.1, player.z) : out.set(1, 1, 1)));
  gun.visible = false;

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const flashTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,245,1)');
    grad.addColorStop(0.22, 'rgba(255,226,150,0.95)');
    grad.addColorStop(0.55, 'rgba(255,150,54,0.45)');
    grad.addColorStop(1, 'rgba(255,110,30,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    
    g.globalCompositeOperation = 'lighter';
    for (const [ang, len, wide] of [[0, 30, 7], [1.62, 20, 5], [3.05, 26, 6], [4.9, 15, 4]]) {
      g.save(); g.translate(32, 32); g.rotate(ang);
      const p = g.createLinearGradient(0, 0, len, 0);
      p.addColorStop(0, 'rgba(255,240,200,0.9)');
      p.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = p;
      g.beginPath(); g.moveTo(0, -wide); g.lineTo(len, 0); g.lineTo(0, wide); g.closePath(); g.fill();
      g.restore();
    }
    return new THREE.CanvasTexture(c);
  })();
  const flashMat = new THREE.MeshBasicMaterial({
    map: flashTex, color: 0xffffff, transparent: true, opacity: 0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const flashGeo = new THREE.PlaneGeometry(0.46, 0.46);
  const flash = new THREE.Mesh(flashGeo, flashMat);
  flash.position.set(...muzzlePoint());
  gun.add(flash);
  
  
  
  
  
  const casings = makeCasings();
  scene.add(casings.points);
  
  const flashCross = new THREE.Mesh(flashGeo, flashMat);
  flashCross.position.set(...muzzlePoint());
  flashCross.rotation.x = Math.PI / 2;
  gun.add(flashCross);
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const xRig = new THREE.Group();
  let holdNow = 0;   
  const xTilt = new THREE.Group();
  const xander = new THREE.Mesh(xGeo, bodyMat);
  
  
  
  
  litMover(xander, (out) => (look ? heldLight(look.lightAt(out, player.x, 1.0, player.z), holdNow, look.dark()) : out.set(1, 1, 1)), { rim: true });
  xander.rotation.x = -Math.PI / 2;   
  xander.rotation.z = -Math.PI / 2;   
  xander.add(gun);
  xTilt.add(xander);
  xRig.add(xTilt);
  scene.add(xRig);

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const shadowRig = new THREE.Group();
  const shadowMats = [];
  const blobs = [];
  {
    for (let i = 0; i < 3; i += 1) {
      const q = makeBlob(1, 0.4);
      shadowMats.push(q.material);
      blobs.push(q);
      shadowRig.add(q);
    }
  }
  scene.add(shadowRig);

  
  
  const torsoParts = bodyParts.filter((p) => /^torso|^trapezius|^shoulder|^hip/.test(p.name));
  const shouldersGeo = torsoParts.length
    ? partsToGeometry(torsoParts, WHITE, XANDER_H, allParts, true)
    : null;

  const faces = {
    calm: xanderFaceSheet('calm'),
    alert: xanderFaceSheet('alert'),
    afraid: xanderFaceSheet('afraid'),
    hurt: xanderFaceSheet('hurt'),
    dead: xanderFaceSheet('dead'),
  };
  
  
  const faceMat = texturedMaterial(faces.calm, { side: THREE.DoubleSide });
  const headGeo = partsToGeometry([{ name: 'head', mesh: headBuilt.mesh }], () => 0xffffff, XANDER_H, allParts, true);
  
  
  
  
  
  
  
  headGeo.computeBoundingBox();
  const hb = headGeo.boundingBox;
  const headMid = new THREE.Vector3(
    (hb.min.x + hb.max.x) / 2, (hb.min.y + hb.max.y) / 2, (hb.min.z + hb.max.z) / 2,
  );
  headGeo.translate(-headMid.x, -headMid.y, -headMid.z);
  
  
  
  
  
  
  
  
  
  
  
  
  if (shouldersGeo) shouldersGeo.translate(-headMid.x, -headMid.y, -headMid.z);
  const neck = new THREE.Group();
  neck.position.copy(headMid);
  
  
  
  
  const neckHomeZ = neck.position.z;
  const xHead = new THREE.Mesh(headGeo, faceMat);
  litMover(xHead, (out) => (look ? heldLight(look.lightAt(out, player.x, 1.6, player.z), holdNow, look.dark()) : out.set(1, 1, 1)), { rim: true });
  neck.add(xHead);
  xander.add(neck);
  const him = createLiveBody(bake, headMid);   
  const deadMan = { frame: (seconds, clip) => him.riseFrame(seconds, clip), headGeo, sheet: XANDER_ATLAS.sheet, faceMap: faces.dead };
  let bakedNow = xGeo;
  
  const holdGeo = Array.from({ length: STRUGGLE_FRAMES }, (_, i) => him.holdFrame(i / STRUGGLE_FRAMES, 'off'));
  const bootGeo = Array.from({ length: STRUGGLE_FRAMES }, (_, i) => him.holdFrame(i / STRUGGLE_FRAMES, 'boot'));
  
  const kickGeo = Array.from({ length: KICK_FRAMES }, (_, i) => him.strikeFrame((i / (KICK_FRAMES - 1)) * KICK.time, 'kick'));
  
  const shotKick = () => {
    if (fireT >= FIRE_TIME) return 0;
    const k = fireT < 0.03 ? fireT / 0.03 : Math.max(0, 1 - (fireT - 0.03) / Math.max(0.05, FIRE_TIME - 0.03));
    return k * k;
  };
  
  const MUZZLE_OUT = 1.0; const MUZZLE_UP = 1.43;
  const GUN_GRIP = new THREE.Vector3(-0.05, 0, -0.078);   
  const gunWas = new THREE.Vector3(); const gunGrip = new THREE.Vector3(); const HIS_UP = new THREE.Vector3(0, 0, 1); const gunRound = new THREE.Quaternion();
  let struggleAt = 0;                          
  let liveNow = null;                          
  const hisHead = createHead(xHead);   
  hairWithHead(xander, hisHead);
  
  
  const portrait = makePortrait(headGeo, shouldersGeo, faces, bodyMat);

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const creatureAtlases = paintBestiary();
  const creatureMats = {};
  const atlasParts = (species, parts) => {
    const missing = unmappedCreatureParts(species, parts);
    if (missing.length) throw new Error(`creatureUv: ${species} has unmapped parts ${missing.join(', ')}`);
    const dangling = danglingAtlasParts(species);
    if (dangling.length) throw new Error(`creatureUv: ${species} maps to atlas parts that do not exist: ${dangling.join(', ')}`);
    creatureMats[species] = texturedMaterial(
      bindSheet(creatureAtlases[species].sheet, { repeat: false }),
    );
    return creatureAtlasUvs(species, parts, creatureAtlases[species].rects);
  };

  const chickenParts = atlasParts('chicken', buildChicken().parts);
  const porkerParts = atlasParts('porker', buildPorker().parts);
  const cowParts = atlasParts('cow', buildCow().parts);
  const horseParts = atlasParts('horse', buildHorse().parts);

  const player = {
    
    
    
    
    
    
    
    x: deck.start.x, z: deck.start.z, yaw: 0,
    vitals: spawnVitals(),
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    weapon: readyWeapon('boltDriver', { ammo: 8, reserve: 40 }),
    struggle: null,
    latchedBy: null,
    dead: false,
  };

  
  
  
  
  
  const barks = createBarks((Date.now() % 100000) | 1);
  
  
  
  
  let barkHealthWas = MAX_HEALTH;
  let barkAmmoWas = Infinity;
  let barkSpottedWas = false;

  const birds = [];
  let chickSeed = 0;
  function addChicken(z, x, kind = 'chicken') {
    
    
    const SPECIES = {
      chicken: [chickenParts, (n) => CCOL[n] ?? 0xb9b07a, CHICKEN_H, undefined],
      porker: [porkerParts, (n) => PCOL[n] ?? 0xb08a86, PORKER_HEIGHT_M, PORKER_RIG],
      cow: [cowParts, (n) => WCOL[n] ?? 0xb8b3ab, COW_HEIGHT_M, COW_RIG],
      horse: [horseParts, (n) => (/^eye/.test(n) ? 0x120e0c : (HCOL[n] ?? 0x2b2724)),
        HORSE_HEIGHT_M, HORSE_RIG],
    };
    
    
    
    
    if (liftCar) {
      const k = keepOut(liftCar, x, z, 0.6);
      x = k.x; z = k.z;
    }
    const [sParts, sCol, sH, sRig] = SPECIES[kind] || SPECIES.chicken;
    
    
    
    const rig = chickenRig(sParts, sCol, sH, creatureMats[kind] || mat, sRig);
    rig.root.rotation.x = -Math.PI / 2;
    
    rig.root.userData.mover = true;
    
    rig.root.position.set(x, 0, z);
    
    
    const fieldAt = moverLight({ get x() { return rig.root.position.x; }, y: 0.6, get z() { return rig.root.position.z; } });
    rig.root.traverse((o) => { if (o.isMesh) litMover(o, (out) => grabKeyLight(fieldAt(out) || out, rig.root.userData.keyU || 0, keyFor(kind), darkInHold(look?.dark() || 0, rig.root.userData.holdU)), { glow: () => glowOf(rig.root.userData.hole, look?.dark() || 0) }); });
    (deckGroup || scene).add(rig.root);
    
    
    
    const shade = makeBlob(sH * (kind === 'horse' ? 1.15 : 0.62), 0.44);
    (deckGroup || scene).add(shade);
    chickSeed += 0.37;
    birds.push({
      
      mesh: rig.root, rig, shade, x, z, alive: true, kind,
      shine: giveEyeShine(rig, kind, sparkSprite()),   
      
      
      
      
      
      creature: kind === 'horse' ? null : spawnCreature(kind),
      anim: emptyChickenAnim(chickSeed % 1),
      
      
      
      
      voice: 0.78 + (chickSeed * 1.7) % 0.62,
      idleIn: 1 + Math.random() * 5,
      latched: false,
      cool: 0,
    });
    return birds[birds.length - 1];
  }

  
  let callsOf = 1;   
  function buildWorld(...args) {
    const r = buildWorldImpl(ctx, ...args);
    const deck = args[0];   
    if (barks.level !== deck) newDeck(barks, deck);   
    if (callsOf !== deck) voxSheet.loadCalls(callsOf = deck);   
    
    
    
    if (rockFx) rockFx.dispose();
    rockFx = boulder ? makeRockFx(kit, deckGroup) : null;
    if (boulder) setPieceSfx.load('herd');   
    { const F = isBoss ? MEET_FOG : FOG; setFog(F.near, F.far); gameFog.near = F.near; gameFog.far = F.far; }   
    if (boulder) rockSfx.load();   
    rockFade = { rock: { mesh: boulder }, cable: { mesh: cable } };
    for (const hung of [boulder, cable, rockFx && rockFx.chips]) {
      const p = boulder && boulder.position;
      if (hung) hung.traverse((o) => { if (o.isMesh) litMover(o, (out) => (look ? rockLight(out, look.rawFieldAt(p.x, p.y, p.z)) : out)); });
    }
    
    
    
    
    
    
    
    if (director && director.seed > 1 && coopNet && coopNet.active) {
      const own = budgetOf(director.act);
      director = createDirector(director.seed, director.act, director.order.length, coopNet.budget(own) - own);
    }
    return r;
  }

  
  
  
  
  
  
  
  
  let coopNet = null;
  let coopHud = null;
  
  let coopDownT = 0;
  
  
  let floor = null; let floorDown = false; let floorFall = null; let floorMoved = 0;
  
  let thrown = null;
  
  let help = freshHelp(); let kneeling = false;
  function layFloor(dt) {
    const was = floor;
    floor = stepFloor(floor, dt, floorDown, DEATH_TIME);
    if (floor && floor.thrown !== undefined && thrown) {
      const went = thrown.far * throwSlide(floor.thrown);
      player.x -= Math.sin(thrown.yaw) * (went - thrown.went); player.z += Math.cos(thrown.yaw) * (went - thrown.went);
      thrown.went = went;
      if (was.t < THROW.lands && floor.t >= THROW.lands) { shake = Math.max(shake, 0.5); sfxSheet.play('bodyFallLarge', { gain: 0.9 }); }
    }
    if (floor && floor.up !== null && was.up === null) {
      
      floorMoved = clearRun(player, player.yaw, RISE_CLIP.ahead * XANDER_H, walkMove);
      him.carry(deathShow[DEATH_FRAMES - 1], floorMoved);
      player.x -= Math.sin(player.yaw) * floorMoved; player.z += Math.cos(player.yaw) * floorMoved;
    }
    document.body.classList.toggle('floored', !!floor);
  }
  
  const manSeen = (at, yaw, lies) => ({ x: at.x, z: at.z, line: lies ? bodyLine(at, yaw, XANDER_H) : null });
  const meSeen = () => manSeen(player, player.yaw, floor && floor.up === null);
  const mateSeen = () => (mate.body.visible ? manSeen(mate.body.position, -mate.body.rotation.y, !!mate.fall) : null);
  








  let coopCamState = null;
  
  const lensFades = [createLensFade(), createLensFade()];
  let coopFades = [];
  let coopCamState2 = null;
  const rideFree = [false, false];   
  const rideCorner = [0, 0];   
  const coopCamera = new THREE.PerspectiveCamera(62, 1, 0.05, 200);
  const coopCamera2 = new THREE.PerspectiveCamera(62, 1, 0.05, 200);

  
  function beginStruggleWith(b) {
    
    
    
    
    if (!b) return 'no-creature';
    if (player.dead) return 'dead';
    if (floor) return 'downed';
    if (player.struggle) return 'already-struggling';
    player.latchedBy = b;
    player.struggle = createStruggle({
      verb: VERB_FOR[b.kind] ?? VERB_FOR.chicken ?? 'mash',
      mode: struggleMode(access, 'reduced'),
    });
    shake = Math.max(shake, 0.55);
    hitSfx();
    if (breakOff(barks)) voxSheet.hush();
    beginGrapple(player.vitals, b.kind, grabGrace(player.vitals, b.kind));
    return 'ok';
  }
  function endStruggleWith() {
    player.latchedBy = null;
    player.struggle = null;
    endGrapple(player.vitals);
  }

  






  function goDown() {
    if (goingHome()) return;
    coopDownT = COOP.downedFor;
    player.vitals.health = 0;
    
    
    
    
    
    
    
    
    const b = player.latchedBy;
    if (b && coopNet && !coopNet.told) {
      b.letGo = { y: b.mesh.position.y, v: 0 };
      if (b.latchTo) coopNet.free(b.latchTo, birds.indexOf(b));
      b.latched = false; b.latchTo = null;
    }
    endStruggleWith();
    if (floor && floor.up !== null) him.cut();
    floorFall = startDeath(player, XANDER_H, deckMove, lensView(), b && b.kind !== 'chicken' ? { x: b.x, z: b.z, r: reachOf(b.kind) } : null, mateSeen());
    floorDown = true; floor = stepFloor(floor, 0, true, DEATH_TIME);
    hud.msg('YOU ARE DOWN');
  }
  function getUp(hp) {
    coopDownT = 0; floorDown = false;
    player.vitals.health = Math.max(1, hp || 30);
    hud.msg('');
  }
  
  const lensView = () => ({ x: camTarget.x - camEye.x, z: camTarget.z - camEye.z });
  const offPosts = (n, pad) => (isBoss ? pushOutOfPillars(arenaPillars, n, pad) : n);   
  const deckMove = (p, dx, dz) => offPosts(moveInLevel(deck, p, dx, dz, 0.3, solidProps), 0.3);
  
  const walkMove = (p, dx, dz) => offPosts(moveInLevel(deck, p, dx, dz, 0.4, solidProps), 0.4);
  
  function standOff(b) {
    const taken = birds.filter((q) => q !== b && q.alive && q.offTo).map((q) => ({ ...q.offTo, r: reachOf(q.kind) }));
    const horse = b.kind === 'horse';
    b.offTo = clearSpot(b, b.kind, lastLine, (p, dx, dz) => {
      const n = moveInLevel(deck, p, dx, dz, horse ? 1.15 : CREATURE_PAD, horse ? [] : solidProps);
      return horse ? pushOutOfPillars(arenaPillars, n, 1.15) : n;
    }, taken, b.kind === 'chicken' ? null : faceSide(lastFall.yaw0 + lastFall.turn), player);
  }
  






  function die(onDeck) {
    player.dead = true; tally.deaths += 1; saveTally(tally);
    
    const b = player.latchedBy;
    if (b) { b.latched = false; b.letGo = { y: b.mesh.position.y, v: 0 }; }
    
    
    endStruggleWith();
    
    const lay = floor && floor.up === null ? floor : null;
    if (lay) { deathT = lay.t; deadFor = lay.t; }
    floor = null; floorDown = false; document.body.classList.remove('floored');
    lastFall = lay ? floorFall : startDeath(player, XANDER_H, deckMove, lensView(), b && b.kind !== 'chicken' ? { x: b.x, z: b.z, r: reachOf(b.kind) } : null, mateSeen());
    
    lastLine = bodyLine(player, lastFall.yaw0 + lastFall.turn, XANDER_H);
    
    for (const q of birds) q.offTo = null;
    birds.filter((q) => q.alive && !q.entering && gapTo(q, lastLine) < 4)
      .sort((p, q) => reachOf(q.kind) - reachOf(p.kind)).forEach(standOff);
    
    
    lastShot = splitOn ? null : deathShot({
      level: sealedView(deck), line: lastLine, yaw: lastFall.yaw0 + lastFall.turn, eye: camEye, aspect: camera.aspect,
      
      inWay: birds.filter((q) => q.alive && !q.entering).map((q) => ({
        ...(q.offTo || { x: q.x, z: q.z }), r: q.kind === 'horse' ? 0.9 : Math.min(halfBody(q.kind), 0.55), big: q.kind !== 'chicken',
        tall: { porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M, horse: HORSE_HEIGHT_M }[q.kind] ?? CHICKEN_H,
        
        head: q.kind === 'horse' ? horseHead(q.offTo || q, q.yaw || 0) : null,
      })),
    });
    document.body.classList.add('dead');
    
    
    feh_track('run_death', { deck: onDeck, act: actFor(onDeck) });
  }
  
  let roomOverIn = -1;   
  function coopOver(o) {
    coopDownT = 0;
    if (player.dead || goingHome()) return;   
    if (coopNet && coopNet.watching) { roomOverIn = DEATH_CARD_AT; return; }   
    die((o && o.level) || level);
  }

  
  function setRidePhase(phase, toLevel) {
    if (phase === 'riding' && ridesHome(level, toLevel)) leaveStation();   
    const told = rideTold(ride, level, phase, toLevel);   
    
    if (told && told.level !== level && floorDown && !rideHoldsClock(ride.phase)) coopDownT += LIFT.doorTime + LIFT.settle;
    if (told && told.ride.phase === 'opening') {
      
      
      if (liftCar && liftCar.kind === 'arrival') {
        if (!coopNet.watching && liftMetres() <= LIFT.clearRadius) return;
        placeCar(deck.bays[1]);
      }
      if (coopNet.watching || liftMetres() <= LIFT.clearRadius) { liftChime(); doorSfx(true); }
    }
    if (told) { ride = told.ride; level = told.level; }
  }

  
  function goToDeck(n) {
    level = n;
    buildWorld(n);
    ride = parkedOpen();
    syncLiftColliders();
    player.x = deck.start.x; player.z = deck.start.z;
    camState = null; coopCamState = null; coopCamState2 = null;
  }

  
  function insideCarAt(x, z) {
    if (!liftCar) return false;
    return insideCar(liftCar, x, z, LEAF.pad - 0.02, LEAF.pad + LEAF.halfThick);
  }

  
  function placePlayerAt(p) {
    if (!p) return;
    player.x = p.x; player.z = p.z;
    if (floor && !floorDown) { floor = null; document.body.classList.remove('floored'); }
    if (typeof p.yaw === 'number') player.yaw = p.yaw;
    camState = null;
    coopCamState = null;
  }

  
  
  
  
  
  
  
  
  
  const doyleTex = bindSheet(dyeSheet(XANDER_ATLAS.sheet), { repeat: false });
  
  let riseGeo = null; let tendGeo = null;
  const RISE_FRAMES = 48;
  const riseFrames = () => (riseGeo ||= Array.from({ length: RISE_FRAMES }, (_, i) => him.riseFrame((i / (RISE_FRAMES - 1)) * RISE_CLIP.seconds)));
  const tendFrames = () => (tendGeo ||= Array.from({ length: RISE_FRAMES }, (_, i) => him.riseFrame((i / (RISE_FRAMES - 1)) * TEND_CLIP.seconds, 'tend')));
  




  const makeMate = () => {
    const partnerMat = texturedMaterial(doyleTex);
    const g = new THREE.Group();
    const tilt = new THREE.Group();
    const body = new THREE.Mesh(xGeo, partnerMat);
    
    litMover(body, (out) => (look ? look.lightAt(out, g.position.x, 1.0, g.position.z) : out.set(1, 1, 1)), { rim: true });
    body.rotation.x = -Math.PI / 2;   
    body.rotation.z = -Math.PI / 2;
    const nape = new THREE.Group();
    nape.position.copy(headMid);
    const skull = new THREE.Mesh(headGeo, faceMat);
    litMover(skull, (out) => (look ? look.lightAt(out, g.position.x, 1.6, g.position.z) : out.set(1, 1, 1)), { rim: true });
    nape.add(skull);
    body.add(nape);
    tilt.add(body);
    const blob = makeBlob(1, 0.4);
    blob.scale.setScalar(0.42);
    blob.position.y = 0.02;
    g.add(tilt, blob);
    g.visible = false;
    
    const tool = new THREE.Mesh(gunGeo, mat);
    litMover(tool, (out) => gunLight(look ? look.lightAt(out, g.position.x, 1.1, g.position.z) : out.set(1, 1, 1)));
    tool.visible = false;
    body.add(tool);
    g.userData = { tilt, body, nape, blob, tool };
    scene.add(g);
    return { id: null, body: g, mat: partnerMat, gait: freshGait(), shaken: null, fall: null, layYaw: 0, man: createMan(body), at: null, live: null };
  };
  const mate = makeMate();   
  const mates = [mate];      
  
  const me = createMan(xander);

  




  function layShadow(q, show, r, fx, fz, rising = 1, back = 0) {
    const lo = show ? (carried(show, 0, 0.12, XANDER_H).fore - back) * rising : 0;
    const hi = show ? (carried(show, 0, 0.86, XANDER_H).fore - back) * rising : 0;
    const mid = (lo + hi) / 2;
    q.position.set(fx * mid, 0.02, fz * mid);
    q.scale.set(r, 1, r + Math.abs(hi - lo) * 0.5);
    q.rotation.y = Math.atan2(fx, fz);
  }

  
  function poseMate(m, at, does, dt) {
    const { tilt, body, nape, blob, tool } = m.body.userData;
    const r = stepPartnerGait(m.gait, { x: at.x, z: at.z, ...does }, dt,
      { stride: STRIDE, sprintStride: SPRINT_STRIDE, deathTime: DEATH_TIME, struggleTime: STRUGGLE_TIME,
        win: (clock) => shakeOff(!!m.body.userData.holdLow, clock, him.holdSeconds('boot')) });
    const off = r.gait.off;
    if (off && off !== m.gait.off) {
      const b = birds.find((q) => q.alive && q.latched && q.latchTo && q.latchTo === m.id);
      m.shaken = b ? { b, off, from: b.held || latchHold(b.kind), room: clearRun(at, at.yaw || 0, 2.4, deckMove) } : null;
    }
    m.gait = r.gait;
    if (m.shaken && (!off || r.gait.offT >= off.out)) {
      const { b } = m.shaken; m.shaken = null;
      if (b.alive && !(b.kick > 0)) { fling(b, at.yaw || 0); if (Math.hypot(at.x - player.x, at.z - player.z) < 14) kickSfx(); }
    }
    const set = MATE_LIVE.has(r.clip) ? null : {
      death: deathGeo,
      rise: r.clip === 'rise' ? riseFrames() : null, tend: r.clip === 'tend' ? tendFrames() : null,
      struggle: m.body.userData.holdLow ? bootGeo : holdGeo, off: off?.clip === 'boot' ? bootGeo : kickGeo,
    }[r.clip];
    const falling = r.clip === 'death';
    
    const f = !set ? 0 : falling ? deathFrame(r.u * DEATH_TIME, DEATH_FRAMES)
      : r.clip === 'rise' || r.clip === 'tend' || (r.clip === 'off' && off.clip === 'kick') ? Math.round(r.u * (set.length - 1))
        : Math.min(set.length - 1, Math.floor((r.clip === 'off' ? blowPhase(off, r.gait.offT) : r.u) * set.length));
    m.live ||= createMateLive(bake, headMid);
    
    const show = falling ? deathShow[f] : null;
    if (!show) m.fall = null;
    else if (!m.fall) m.fall = startDeath({ x: at.x, z: at.z, yaw: at.yaw || 0 }, XANDER_H, deckMove, lensView());
    
    if (show) m.layYaw = coopNet.local ? deathYaw(m.fall, r.u) : (at.yaw || 0);
    const up = r.gait.floor && r.gait.floor.up !== null;
    const yaw = show || (up && coopNet.local) ? m.layYaw : (at.yaw || 0);
    
    let px = at.x; let pz = at.z; let went = 0;
    if (up) {
      const { lay } = r.gait; const k = clamp((r.u - 0.75) / 0.25, 0, 1);
      went = clearRun(lay, yaw, RISE_CLIP.ahead * XANDER_H, walkMove);
      const ux = lay.x - Math.sin(yaw) * went; const uz = lay.z + Math.cos(yaw) * went;
      px = ux + (at.x - ux) * k; pz = uz + (at.z - uz) * k;
    }
    
    const wound = !(at.hp > 0) ? 0 : isDanger(at.hp, MAX_HEALTH) ? 2 : isInjured(at.hp, MAX_HEALTH) ? 1 : 0;
    const live = m.live.draw(dt, { x: px, z: pz, yaw, clip: r.clip, speed: r.gait.speed, wound }, set && set[f], tool);
    body.geometry = m.live.him.geo;
    
    const fight = (set && set[f].userData.hold) || null;
    m.body.userData.palms = fight ? fight.palms : null;
    nape.position.z = headMid.z - (show?.pose.drop || 0) * XANDER_H;
    nape.position.x = headMid.x + (show ? show.headSink : 0);
    nape.position.y = headMid.y;
    nape.rotation.set(0, 0, show ? show.headTurn : 0);
    if (fight) { nape.position.copy(fight.head.at); nape.quaternion.copy(fight.head.turn); }
    m.live.head(nape, live);
    tilt.rotation.x = show ? show.pitch : 0;   
    tilt.rotation.z = 0;
    
    tilt.position.set(0, show ? show.lift : 0, show ? show.ahead : 0);
    layShadow(blob, show || (up ? deathShow[DEATH_FRAMES - 1] : null), 0.42, 0, 1, up ? Math.max(0, 1 - r.u / 0.6) : 1, went);
    m.body.position.set(px, 0, pz);
    
    m.body.rotation.y = -yaw;
  }

  


  function poseMates(nowMs, dt) {
    const others = coopNet && coopNet.active ? coopNet.seatBodies(nowMs).filter((s) => !s.mine) : [];
    while (mates.length < Math.min(2, others.length)) mates.push(makeMate());
    const isDown = (s) => s.down || s.body.state === 'dead' || s.body.state === 'downed';
    mates.forEach((m, i) => {
      const s = others[i];
      m.body.visible = !!s;
      if (!s) { m.id = null; m.at = null; m.gait = freshGait(); m.shaken = null; m.fall = null; if (m.live) m.live.gone(); return; }
      m.id = s.id; m.at = s.body;
      
      const by = others[1 - i];
      const hurt = !coopNet.watching ? { x: player.x, z: player.z, yaw: player.yaw, lies: floorDown } : by ? { ...by.body, lies: isDown(by) } : null;
      poseMate(m, s.body, {
        down: isDown(s),
        held: s.body.state === 'struggle',
        won: s.body.state === 'fend',
        aim: !!s.body.aim,
        help: !!s.body.holdE && !!hurt && hurt.lies && Math.hypot(s.body.x - hurt.x, s.body.z - hurt.z) <= COOP.reviveReach && clearOf(s.body, hurt),
        helped: !hurt || !hurt.lies,
      }, dt);
      m.mat.uniforms.uMap.value = s.seat === 'host' ? atlasTex : doyleTex;
    });
    
    
    if (others.length) bodyMat.uniforms.uMap.value = coopNet.guest ? doyleTex : atlasTex;
  }

  



  function watchAlong() {
    const at = mate.at;
    if (at) { player.x = at.x; player.z = at.z; player.yaw = at.yaw || 0; }
  }

  








  let twoBody = null;
  function stepTwoBody(dt) {
    if (!coopNet || !coopNet.local) { twoBody = null; return; }
    if (!twoBody) {
      const s = coopNet.spawn({ x: deck.start.x, z: deck.start.z, yaw: 0 });
      twoBody = {
        x: (s ? s.x : deck.start.x) + 1.2, z: s ? s.z : deck.start.z, yaw: 0,
        hp: MAX_HEALTH, state: 'idle', weapon: 'boltDriver', ammo: 48,
        dead: false, hidden: false, latched: false, sprint: false, aim: false,
      };
    }
    const fwd = (keys.has('KeyI') ? 1 : 0) - (keys.has('KeyK') ? 1 : 0);
    const turn = (keys.has('KeyL') ? 1 : 0) - (keys.has('KeyJ') ? 1 : 0);
    twoBody.yaw += turn * 2.4 * dt;
    const sprint = keys.has('ShiftRight');
    twoBody.sprint = sprint;
    const sp = sprint ? 4.2 : 2.4;
    const step = fwd * sp * dt;
    if (step) {
      const m = moveInLevel(deck, twoBody, -Math.sin(twoBody.yaw) * step,
        Math.cos(twoBody.yaw) * step, 0.4, solidProps);
      twoBody.x = m.x; twoBody.z = m.z;
    }
    twoBody.state = step ? (sprint ? 'run' : 'walk') : 'idle';
  }

  
  let coopStatusPaint = null;
  function paintCoopStatus(rt) {
    
    
    try { if (rt && rt.session && rt.session.id) noteCoopTab(localStorage, rt.session.id); } catch {  }
    if (!coopHud) coopHud = createSplitHud();
    if (coopStatusPaint) coopStatusPaint(rt);
  }

  
  function coopMate() {
    const s = coopNet?.active ? coopNet.seatBodies().find((q) => !q.mine) : null;
    return s?.body ? { x: s.body.x, z: s.body.z } : null;
  }

  
  function applyPlacement(cam, pl) {
    cam.fov = pl.fov;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -(pl.side || 0);    
    cam.projectionMatrix.elements[9] = -(pl.shift || 0);   
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.position.set(pl.eye.x, pl.eye.y, pl.eye.z);
    cam.lookAt(pl.target.x, pl.target.y, pl.target.z);
  }

  
















  function coopCameraList(dtCam) {
    coopFades = [];
    if (!coopNet || !coopNet.active || !deck) return null;
    const seats = coopNet.seatBodies();
    if (seats.length < 2) return null;
    const halfH = Math.max(1, Math.floor(((canvas.height || 540) - SPLIT.gutter) / 2));
    const opts = {
      aspect: lensAspect((canvas.width || 960) / halfH),
      mobile: navigator.maxTouchPoints > 1 || touch.active,
      
      
      
      shutBay: !liftCar || liftCar.kind !== 'arrival',
    };
    const placeFor = (body, state, half) => {
      const mate = seats.find((s) => s.body !== body)?.body;
      opts.mate = mate ? { x: mate.x, z: mate.z } : null;
      opts.frameAspect = (canvas.width || 960) / halfH;
      const p = { x: body.x, z: body.z, yaw: body.yaw || 0, vx: 0, vz: 0 };
      const who = seats.find((s) => s.body === body);
      opts.fixed = rideShot(who, half, opts.frameAspect);
      const st = state || createCameraState(deck, p, opts.fixed ? 'fixed' : 'auto', opts);
      const pl = cameraFor(deck, p, opts.fixed ? 'fixed' : 'auto', st, dtCam, opts);
      coopFades[half] = lensFades[half];
      coopFades[half].look(pl.eye, dtCam, inHisWay(p, who.mine ? null : who.id, !!body.hidden));
      return { state: st, pl };
    };
    if (coopNet.watching) {
      const a = placeFor(seats[0].body, coopCamState, 0);
      coopCamState = a.state; applyPlacement(coopCamera, a.pl);
      const b = placeFor(seats[1].body, coopCamState2, 1);
      coopCamState2 = b.state; applyPlacement(coopCamera2, b.pl);
      return [coopCamera, coopCamera2];
    }
    const other = seats.find((s) => !s.mine);
    if (!other) return null;
    const b = placeFor(other.body, coopCamState, 1);
    coopCamState = b.state;
    const strip = freeStrip($('stick').getBoundingClientRect(), $('fireBtn').getBoundingClientRect(), canvas.getBoundingClientRect());
    const side = slideClear(projectPoint(b.pl, { x: other.body.x, y: 0.95, z: other.body.z }, opts.frameAspect), b.pl.fov, opts.frameAspect, strip);   
    applyPlacement(coopCamera, { ...b.pl, side });
    return [camera, coopCamera];
  }

  
  function laidAt(p) {
    const [a, b] = bodyLine(p, p.yaw || 0, XANDER_H);
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  }

  



  function rideShot(who, half, aspect) {
    const at = who.body;
    const inside = !!liftCar && insideCarAt(at.x, at.z);
    rideFree[half] = !!liftCar && lensFree(rideFree[half], ride, Math.hypot(at.x - liftCar.x, at.z - liftCar.z));
    if (!liftCar || !rideFilms(ride, { inside, free: rideFree[half] })) { rideCorner[half] = 0; return null; }
    
    const near = Math.hypot(at.x - liftCar.x, at.z - liftCar.z) <= LIFT.clearRadius ? at : { x: liftCar.x, z: liftCar.z, yaw: at.yaw };
    const lay = layOf(who); const lies = !!lay;
    const mate = ridesBeside(who.id);
    if (!rideCorner[half]) rideCorner[half] = liftShotSide(carLocal(liftCar, near.x, near.z).v, !lies && mate && mate.head ? carLocal(liftCar, mate.x, mate.z).v : null);
    return liftShot({ car: liftCar, player: lies ? laidAt(near === at ? lay : near) : near, lies, aspect, side: rideCorner[half], mate });
  }

  



  function layOf(s) {
    if (s.mine && floor && floor.up !== null) return { x: player.x + Math.sin(player.yaw) * floorMoved, z: player.z - Math.cos(player.yaw) * floorMoved, yaw: player.yaw };
    if (s.down || s.body.state === 'dead' || s.body.state === 'downed') return s.body;
    const g = s.mine ? null : mates.find((m) => m.id === s.id)?.gait;
    return g && g.floor && g.lay ? { ...g.lay, yaw: s.body.yaw } : null;
  }

  
  function ridesBeside(id) {
    const s = coopNet && coopNet.active ? coopNet.seatBodies().find((q) => q.id !== id) : null;
    if (!s || !insideCarAt(s.body.x, s.body.z)) return null;
    const lay = layOf(s);
    if (!lay) return { x: s.body.x, z: s.body.z };
    const [boots, head] = bodyLine(lay, lay.yaw || 0, XANDER_H);
    return { ...boots, head };
  }

  
  function inHisWay(him1, id, hiding) {
    let man = him1;
    const u = deckGroup.userData;
    const horse = isBoss ? birds.find((b) => b.kind === 'horse') : null;
    
    const isMate = !!id && id === coopNet.partnerId() && !coopNet.watching;
    const more = isMate && mate.body.visible ? mustSee(mateSeen(), meSeen()).slice(1) : [];
    const pair = more.length > (mate.fall ? 2 : 0);
    if (more.length) man = [man, ...more];
    const seen = chargeInSight(horse, [].concat(man)[0]) ? [].concat(man, horse) : man;
    const locker = hiding ? lockers.find((l) => Math.hypot(him1.x - l.x, him1.z - l.z) < 1.05) : null;
    const holder = birds.find((b) => b.alive && b.latched && (id ? b.latchTo === id : b === player.latchedBy)) || null;
    return [
      [props, man, locker?.mesh], [arenaPillars, seen], [wires, seen], [u.doors, man], [swingers, man], [u.hung || [], man], [gateMeshes, man],
      [pickups, man], [[u.bench, u.shelf, u.restSign, u.board, ...(u.goodsSigns || [])], man], [boulder ? [rockFade.rock, rockFade.cable] : [], man],
      [isBoss ? birds : markBystanders(birds, holder, bodyHeightOf), man],
      
      [[manAt(me, pair || coopNet.watching || (hisHead.alpha ?? 1) < 1 ? null : player, player.dead || !!floor),
        ...mates.map((m) => manAt(m.man, id === m.id || !m.body.visible ? null : m.body.position, !!(m.fall || m.gait.floor)))], man],
    ];
  }

  
  function paintCoopHud() {
    const seats = coopNet && coopNet.active ? coopNet.seatBodies() : [];
    const on = seats.length >= 2 && !(intro && !intro.done);   
    coopHud.setMode(!on ? 'off' : (coopNet.watching ? 'watch' : 'split'));
    if (!on) return;
    const other = coopNet.watching ? seats[1] : seats.find((s) => !s.mine);
    const notes = coopNotes({
      partnerDown: !!(other && other.down), downFor: coopDownT,
      revive: coopNet.revivePrompt, touch: navigator.maxTouchPoints > 0,
    });
    coopHud.paint({
      name: other ? (other.seat === 'host' ? CHARACTERS.host.name : CHARACTERS.guest.name) : 'PARTNER',
      health: other?.body?.hp ?? 0,
      present: !!other,
      note: notes.strip,
      mine: coopNet.watching || player.dead ? '' : notes.mine,   
    });
  }

  



  function placeHeld(b, loco, now) {
    
    
    
    
    
    
    const by = mates.find((q) => q.shaken && q.shaken.b === b) || (b.latchTo && mates.find((q) => q.id && q.id === b.latchTo)) || null;
    const theirs = by && by.shaken && by.shaken.b === b ? by.shaken : null;   
    const low = heldLowNow(b.kind, loco ? loco.heightScale : 1, shaken && shaken.b === b ? shaken.off : theirs && theirs.off);   
    const held = by && by.at;
    if (held) by.body.userData.holdLow = low; else player.holdLow = low;
    const palms = low ? null : (held ? by.body.userData.palms : player.holdPalms) || null;
    
    const beat = !low ? null
      : shaken && shaken.b === b ? blowPhase(shaken.off, kickT)
        : theirs ? blowPhase(theirs.off, by.gait.offT) : held ? by.gait.clock : struggleAt;
    let hold = latchHold(b.kind, loco ? loco.heightScale : 1, now, b.holdShape || null, palms, beat);
    
    if (shaken && shaken.b === b) {
      hold = onItsWay(b.kind, shaken.off, low ? hold : shaken.from, kickT / shaken.off.out,
        { near: b.holdShape?.near ?? CHICKEN_BODY.near, mid: CHICKEN_BODY.mid }, shaken.room, XANDER_H / 1.75, player.holdPalms);
    } else if (theirs && held) {
      hold = onItsWay(b.kind, theirs.off, low ? hold : theirs.from, by.gait.offT / theirs.off.out,
        { near: b.holdShape?.near ?? CHICKEN_BODY.near, mid: CHICKEN_BODY.mid }, theirs.room, XANDER_H / 1.75, palms);
    } else b.held = hold;
    const grip = hold.grip;
    const hx = held ? held.x : player.x;
    const hz = held ? held.z : player.z;
    const hyaw = held ? held.yaw : player.yaw;
    b.x = hx - Math.sin(hyaw) * grip;
    b.z = hz + Math.cos(hyaw) * grip;
    
    
    
    
    
    
    
    
    b.mesh.position.set(b.x + Math.cos(hyaw) * hold.side, hold.y, b.z + Math.sin(hyaw) * hold.side);
    
    
    
    
    
    
    
    
    
    
    
    
    
    b.mesh.rotation.z = faceHim(hyaw) + (b.kind === 'chicken' && !low ? HOLD_TURN : 0) + CREATURE_FACE + (hold.turn ?? holdTwist(b.kind, now));
    b.mesh.rotation.y = 0;
    
    if (hold.tip && b.rig) { b.rig.body.rotation.y += hold.tip; b.rig.head.rotation.y -= hold.tip; }
    
    
    
    
    
    if (b.kind === 'chicken' && !b.holdShape && b.rig && b.anim.state === 'latched') {
      b.mesh.rotation.z = faceHim(hyaw) + (b.kind === 'chicken' && !low ? HOLD_TURN : 0) + CREATURE_FACE;
      b.mesh.updateMatrixWorld(true);
      const tx = hx - b.x; const tz = hz - b.z; const tl = Math.hypot(tx, tz) || 1;
      const pts = [];
      b.rig.named.torso.traverse((o) => {
        const a = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
        if (!a || !o.visible) return;
        const e = o.matrixWorld.elements;
        for (let i = 0; i < a.count; i += 1) {
          const x = a.getX(i); const y = a.getY(i); const z = a.getZ(i);
          const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
          const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
          pts.push([((wx - b.x) * tx + (wz - b.z) * tz) / tl, wy - hold.y]);
        }
      });
      b.holdShape = holdShape(pts);
    }
  }

  
  function puppetHorse(b, at, dtP, nowS) {
    fight = guestFight(fight, b.fightWire, dtP);
    b.fightWire = null;
    if (b.down) { layHorse(b, fight.boulderT); return; }
    const from = b.drawnAt || { x: at.x, z: at.z };
    b.x = at.x; b.z = at.z; b.yaw = at.yaw ?? b.yaw ?? 0;
    b.drawnAt = { x: b.x, z: b.z };
    const { moved, pace } = guestPace(b, from, dtP);
    b.paceShown = pace;
    bossSpeaks(b, fight.fatigue.gaveUp, Math.hypot(player.x - b.x, player.z - b.z));
    drawHorse(b, moved, pace, dtP, nowS);
  }

  













  function puppetCreature(b, dtP, nowS) {
    const at = b.coopIndex != null ? coopNet.creatureAt(b.coopIndex, nowS * 1000) : null;
    
    
    if (b.mesh && b.kick > 0) { flyOff(b, dtP); b.goneTill = nowS + 1; return; }
    if (b.mesh && b.goneTill > nowS) { b.mesh.visible = false; return; }
    if (at && b.mesh && fight && b.kind === 'horse' && (b.fightWire || fight.heard)) { puppetHorse(b, at, dtP, nowS); return; }
    if (at) { b.x = at.x; b.z = at.z; }
    if (!b.mesh) return;
    const shown = !!b.alive && !inTheWall(b);
    b.mesh.visible = shown;
    if (b.shade) b.shade.visible = shown;
    if (!shown) return;
    
    const seats = coopNet.seatBodies(nowS * 1000);
    const quarry = (seats.find((s) => s.id === b.quarry) || seats[0])?.body || player;
    const dx = quarry.x - b.x; const dz = quarry.z - b.z;
    b.mesh.position.set(b.x, 0, b.z);
    b.mesh.rotation.x = -Math.PI / 2;
    
    
    
    b.mesh.rotation.z = Math.atan2(dx, dz) + Math.PI + CREATURE_FACE;
    b.mesh.rotation.y = 0;
    if (b.shade) b.shade.position.set(b.x, 0.02, b.z);
    if (b.rig) {
      const sev = b.severedWire || [];
      for (const id of sev) {
        const part = b.rig.named[SEVER_PART[id]];
        if (part && part.visible) part.visible = false;
      }
      applyChickenPose(b.rig, puppetStep(b, birds, dtP, player.dead && Math.hypot(dx, dz) < 4));
    }
    if (b.latched || mates.some((m) => m.shaken && m.shaken.b === b)) placeHeld(b, puppetGait(b), nowS); else b.holdShape = null;
  }

  
  
  
  
  player.vitals.health = MAX_HEALTH * INJURY.startHealthFrac;
  
  
  
  
  for (let i = 0; i < 12; i += 1) {
    
    const chunk = litMover(new THREE.Mesh(shardGeo(0.06 + (i % 4) * 0.03, i), mat), (out, m) => (look ? look.lightAt(out, m.position.x, 0.3, m.position.z) : out.set(1, 1, 1)));
    chunk.visible = false;
    scene.add(chunk);
    debrisPool.push({ mesh: chunk, vx: 0, vy: 0, vz: 0, live: false });
  }
  for (let i = 0; i < 4; i += 1) {
    const dq = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x8b877d, transparent: true, opacity: 0, depthWrite: false }));
    dq.visible = false;
    scene.add(dq);
    debrisPool.push({ mesh: dq, vx: 0, vy: 0.4, vz: 0, live: false, dust: true });
  }
  
  
  
  
  coopNet = createCoopRuntime(ctx);
  await breath();   
  kitFor(archetypeFor(1), 1);
  await breath();
  buildWorld(1);
  await breath();   
  
  ride = parkedOpen();
  syncLiftColliders();

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  


  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 200);
  
  
  renderer.setSize(canvas.clientWidth || 960, canvas.clientHeight || 540, false);
  camera.aspect = (canvas.clientWidth || 960) / (canvas.clientHeight || 540);
  turnSnapGrid(camera.aspect);
  camera.updateProjectionMatrix();

  
  const keys = new Set();
  let fireHeld = false;
  let aimLow = false;
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let aimLowToggle = false;
  
  let padState = null;
  let padEv = null;
  let aimLowNow = false;
  const trigger = createTrigger();
  
  
  
  const fireStats = { clicks: 0, shots: 0, clickShots: 0, holdShots: 0, hits: 0, knockbackMax: 0, hitStops: 0, shells: 0 };
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const creatureStats = {
    crawling: 0, crawlers: 0, flinches: 0, interrupts: 0, retreats: 0, reissues: 0, ambushes: 0, flanks: 0,
  };
  const pullTrigger = () => { fireHeld = true; pressTrigger(trigger); fireStats.clicks += 1; };
  const letGo = () => { fireHeld = false; releaseTrigger(trigger); };
  
  
  const doReload = () => {
    if (player.dead || player.struggle || floor) return false;
    if (startReload(player.weapon)) {
      if (!weaponSfx.reload(player.weapon.id)) sfxSheet.play('settle', { gain: 0.55, rate: 0.85 });
      hud.msg('RELOADING');
      actCardT = player.weapon.reloading + 0.2;   
      return true;
    }
    if (player.weapon.spec.ammoPerShot === 0) { hud.msg('THE PROD RUNS OFF THE SUIT'); actCardT = 2; }
    else if (player.weapon.reserve <= 0) { hud.msg('NO BOLTS'); actCardT = 2; }
    return false;
  };
  onAnyTouch(window, (d) => { lastInput = d; }); 
  addEventListener('keydown', (e) => {
    lastInput = 'key';
    
    
    
    
    if (player.struggle && !player.struggle.done) {
      const token = keyToken(player.struggle.verb, e.code);
      if (token) {
        if (!e.repeat || player.struggle.verb === 'mash') player.struggle.press(token, e.repeat);
        keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
        return;
      }
    }
    
    
    
    
    
    
    
    
    if (e.code === 'KeyR' && !e.repeat) {
      
      
      
      doReload();
      return;
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (e.code === 'KeyE' && coopNet && coopNet.active) {
      coopNet.setHoldE(true);
      if (!e.repeat) coopNet.pressE();
    }
    
    if (e.code === 'KeyE' && (coopNet?.watching || floor || (mate.fall && Math.hypot(player.x - mate.body.position.x, player.z - mate.body.position.z) <= COOP.reviveReach))) return;
    
    if (e.code === 'KeyE' && nearLibrary && !e.repeat && !paused
      && !(nearBench && Math.hypot(player.x - workbench.x, player.z - workbench.z) < Math.hypot(player.x - library.x, player.z - library.z))) {
      papers?.read(chapterFor(level), true);
      return;
    }
    if (e.code === 'KeyE' && nearBench && benchOffers(bench).length) {
      
      
      
      
      const takeId = nextOffer(bench, player.weapon.id);
      const r = benchSwap(bench, player.weapon, takeId);
      bench = r.bench;
      player.weapon = r.weapon;
      const ammoTxt = r.weapon.ammo === Infinity ? '\u221E' : String(r.weapon.ammo);
      hud.msg(`${r.weapon.spec.name}  \u2022  ${ammoTxt}`);
      actCardT = 3;
      weaponSfx.dropReload();
      if (!weaponSfx.take(player.weapon.id)) sfxSheet.play('settle', { gain: 0.7, rate: 1.3 });
      return;
    }
    
    
    
    if (e.code === 'KeyE' && interactHazards(ctx)) return;
    if (e.code === 'KeyE') {
      
      
      
      
      
      
      if (hidden || !hideSettled(hide) ) { hideWant = true; return; }
      if (nearLocker) { hideLocker = nearLocker; hideWant = true; hideSfx(); }
      return;
    }
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'KeyE' && coopNet && coopNet.active) coopNet.setHoldE(false);
  });
  canvas.addEventListener('pointerdown', (e) => {
    
    
    if (player.struggle && !player.weapon.spec?.breaksGrapple) { player.struggle.press('tap'); return; }
    if (e.button === 2) { aimLow = true; return; }
    pullTrigger();
  });
  
  
  
  
  addEventListener('pointerup', (e) => {
    if (e.button === 2) { aimLow = false; return; }
    letGo();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (player.struggle && !player.weapon.spec?.breaksGrapple) player.struggle.press('tap');
    else pullTrigger();
  }, { passive: false });
  canvas.addEventListener('touchend', () => { letGo(); }, { passive: false });

  
  
  
  
  
  const touch = { fwd: 0, turn: 0, active: false };
  if ((navigator.maxTouchPoints || 0) > 0) {
    const wrap = document.getElementById('touch');
    if (wrap) wrap.style.display = 'block';
    
    document.body.classList.add('touchUi');
    const stick = document.getElementById('stick');
    const nub = document.getElementById('nub');
    const fireBtn = document.getElementById('fireBtn');
    if (stick && nub) {
      const set = (e) => {
        
        
        
        
        
        
        const R = stickRadius(settings, 46);
        const r = stick.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        let dx = t.clientX - (r.left + r.width / 2);
        let dy = t.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
        nub.style.transform = `translate(${dx}px, ${dy}px)`;
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        touch.fwd = stickForward(settings, dy) / R;
        touch.turn = dx / R;
        touch.active = true;
        lastInput = 'touch';
      };
      const clear = () => {
        nub.style.transform = 'translate(0,0)';
        touch.fwd = 0; touch.turn = 0; touch.active = false;
      };
      stick.addEventListener('touchstart', (e) => { e.preventDefault(); set(e); }, { passive: false });
      stick.addEventListener('touchmove', (e) => { e.preventDefault(); set(e); }, { passive: false });
      stick.addEventListener('touchend', (e) => { e.preventDefault(); clear(); }, { passive: false });
      stick.addEventListener('touchcancel', clear);
    }
    if (fireBtn) {
      const down = (e) => {
        e.preventDefault();
        
        
        if (player.struggle && !player.weapon.spec?.breaksGrapple) player.struggle.press('tap');
        else pullTrigger();
      };
      fireBtn.addEventListener('touchstart', down, { passive: false });
      fireBtn.addEventListener('touchend', (e) => { e.preventDefault(); letGo(); }, { passive: false });
    }
    
    
    
    
    const aimBtn = document.getElementById('aimBtn');
    if (aimBtn) {
      aimBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        aimLowToggle = !aimLowToggle;
        aimBtn.classList.toggle('on', aimLowToggle);
      }, { passive: false });
    }
    
    
    
    
    
    
    
    
    
    
    
    
    const useBtn = document.getElementById('useBtn');
    if (useBtn) {
      useBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }));
        lastInput = 'touch'; 
      }, { passive: false });
      
      
      for (const up of ['touchend', 'touchcancel']) {
        useBtn.addEventListener(up, () => dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e' })));
      }
    }
  }
  
  
  
  {
    const menuBtn = document.getElementById('menuBtn');
    menuBtn?.addEventListener('mousedown', (e) => e.preventDefault());
    menuBtn?.addEventListener('click', () => { if (api_setPaused) api_setPaused(true); });
    const readBtn = document.getElementById('readBtn');
    readBtn?.addEventListener('mousedown', (e) => e.preventDefault());
    readBtn?.addEventListener('click', () => { if (nearLibrary && !paused) papers?.read(chapterFor(level), true); });
  }

  
  let last = 0;
  let shotFlash = 0;
  
  
  const FLASH_WORLD = new THREE.Vector3();
  let shotEnd = null;
  
  const shotStats = { bolts: 0, ricochets: 0, forcedAt: null };
  let flashHeld = false;
  let flashTicks = 0;
  let paIn = 12 + Math.random() * 14;
  
  
  
  
  
  let shake = 0;
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let hitStopT = 0;
  let lastAimPoint = null;
  let reticHitT = 9;
  let hurtT = 9;
  const rumble = createRumble();
  let hurtAcc = 0;
  let lastHealth = null;
  const RETIC_HIT_S = 0.12;
  const HURT_S = 0.55;
  const AIM_WIDTH = { chicken: 0.4, porker: 0.8, cow: 0.9 };   
  const bodyHeightOf = (kind) => ({ porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M }[kind] ?? CHICKEN_H);
  
  
  const hitStopNow = (s) => { hitStopT = Math.max(hitStopT, s); fireStats.hitStops += 1; };
  
  
  
  
  const camPunchNow = () => (fireT < CAM_PUNCH_S
    ? (feelOf(player.weapon.id).camPunch * Math.PI / 180) * (1 - fireT / CAM_PUNCH_S) * shakeScale(access)
    : 0);
  let headLook = 0;
  let prevYaw = 0;
  let creakIn = 6 + Math.random() * 10;
  let sparkIn = 3 + Math.random() * 7;
  let sparkFlash = 0;
  
  
  
  
  
  
  let camState = null;
  const numbers = createKeeper();   
  let camMode = 'dolly';
  let heldWay = null;
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let studio = null;
  let studioBg = null;
  let soloSaved = null;
  let target = null;
  let about = null;      
  
  
  let aimBearing = 0;
  let gunLens = false;   
  let squaring = false;   
  let sideOn = 0;        
  let gunYaw = 0;        
  let gunRaise = 0;      
  let mapSide = createMapSide(); let mapKind = null; let mapGun = 0;   
  let aimAt = null;      
  let aimSpot = null;     
  let stickFrame = null; 
  let liftLensFree = false; 
  let liftShotCorner = 0; 
  let aimLatch = createAimLatch();
  let fallen = null;   
  let lay = null;      
  let gunLatch = createAimLatch();   
  let walkArmsShown = false;
  let wasGaitBranch = false;
  let wallRoll = 0;
  const HAND_UP = 1.26;   
  
  
  const WALL_HAND = false;
  let bankRoll = 0;
  
  
  
  
  const FOOT_PLANT_LIFT = 0.02;
  
  
  const FOOT_SKATE_FLOOR = 0.05;
  
  
  
  
  
  
  
  
  
  
  
  
  const LOCOMOTION_CLIP = /^(walk|walkaim|sprint|shuffle|stepoff|wounded)/;
  const footPlant = {
    samples: 0, sum: 0, max: 0, over: 0, worst: null,
    pops: 0, popMax: 0, popWorst: null, clips: Object.create(null),
    settle: { samples: 0, sum: 0, max: 0, over: 0, worst: null },
    
    
    
    
    
    
    
    driftMax: 0, driftWorst: null, stances: 0, rawMax: 0,
  };
  const footPlantPrev = {
    x: [0, 0], z: [0, 0], fx: [0, 0], dsum: [0, 0], dclip: ['', ''],
    down: [false, false], px: 0, pz: 0, t: 0, clip: '',
  };

  let flinchSide = 1;
  
  
  
  let flinchBearing = 0;
  let lastPosedFeet = null;
  let lastFlashAt = -99;
  let sinceArrive = -1;
  
  let liftFloorsHeard = 0;
  let liftForced = 0;
  let liftFreeT = 0;    
  let lockSaid = 0;     
  let pantT = 0.5; let pants = 0; let winchT = 0; let rockWas = 'hung';
  let stumbleAt = nextStumbleAt(0);
  let stumbleT = -1;
  let walkedTotal = 0;
  let injuryDbg = { injured: false, wall: null, touch: false, leanClose: false };
  
  const HORSE_FADE = { ...FADE, alpha: 0.5 };
  
  
  const HORSE_SEEN = { ...FADE, alpha: 0.3 };
  const HORSE_BLOW = { ...FADE, alpha: BLOW_SOLID.alpha, back: BLOW_SOLID.rate };   
  let bossMoved = 0;
  let bossWonIn = 0;
  let tally = loadTally();    
  let rideHome = null;        
  let endedIn = -1;           

  
  
  
  
  
  
  
  
  
  let paused = false;
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let menuUp = true;
  
  
  let api_setPaused = null;


  
  
  
  
  function floorSurface() {
    if (pieceBelow()) return 'wet';
    const a = dressing && dressing.archetype;
    return (a && FLOOR_SURFACE[a]) || 'deck';
  }

  function runState() {
    return pieceSave({
      deck: level,
      health: player.vitals.health,
      stamina: player.vitals.stamina ?? 100,
      ammo: player.weapon?.ammo ?? 0,
      weapon: player.weapon?.id ?? '',
      x: player.x, z: player.z, yaw: player.yaw,
    });
  }

  function readLocalSave() {
    try { return normaliseSave(localStorage.getItem(SAVE_KEY)); } catch { return null; }
  }
  function writeLocalSave(save) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch { return false; }
  }

  











  let accountMod = null;
  let accountTried = false;
  async function account() {
    if (accountTried) return accountMod;
    accountTried = true;
    try {
      accountMod = await import('../../../web-engine/account/account.js');
    } catch { accountMod = null; }
    return accountMod;
  }

  
  async function cloudWho() {
    try {
      const a = await account();
      if (!a || !a.accountSummary) return null;
      const sum = a.accountSummary();
      return (sum && sum.signedIn) ? (sum.name || 'your account') : null;
    } catch { return null; }
  }

  




  async function cloudPush(save) {
    try {
      const a = await account();
      if (!a) return false;
      if (typeof a.putGameSave === 'function') return !!(await a.putGameSave('farmy-evil-hills', save));
      
      
      
      
      return false;
    } catch { return false; }
  }

  














  
  
  
  
  
  
  
  
  
  let runReported = false;
  try { keepNews(window, sessionStorage, () => player.dead || (runReported && endedIn !== 0)); } catch {  }   
  function reportRun(ending) {
    if (runReported) return;
    runReported = true;
    const pid = coopNet && coopNet.partnerId ? coopNet.partnerId() : null;
    let store = null;
    try { store = localStorage; } catch { store = null; }
    if (coopNet && coopNet.session) noteCoopTab(store, coopNet.session.id);
    const arg = fehMatch({
      ending, deck: level,
      coop: {
        active: !!(coopNet && coopNet.active), watching: !!(coopNet && coopNet.watching),
        local: !!(coopNet && coopNet.local), partner: !!pid,
        twin: !!pid && isMyTab(store, pid),
        hosting: !!coopNet && coopNet.mode === 'host',
      },
    });
    if (!arg) return;
    import('../../../web-engine/progress/report.js').then((m) => m.reportMatch(arg)).catch(() => {});
  }

  async function cloudPull() {
    try {
      const a = await account();
      if (!a || typeof a.getGameSave !== 'function') return null;
      return normaliseSave(await a.getGameSave('farmy-evil-hills'));
    } catch { return null; }
  }
  
  let frameCount = 0;
  let bossHorseSpeed = 0;
  let nearLocker = null;
  let hidden = false;
  const bars = document.getElementById('bars');
  let hintShown = true;
  
  
  
  
  let lastInput = matchMedia('(pointer: coarse)').matches ? 'touch' : 'key';
  let lastMoved = 0;
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let moveTrace = null;
  let lastGait = 0;
  let stepCount = 0;
  let hitCount = 0;
  let paCount = 0;
  
  
  
  
  
  
  
  
  
  function tannoy(id = null) {
    paCount += 1;
    const line = say(barks, null, { who: 'pa', force: true, id });
    
    
    
    
    
    
    const dur = line ? voxSheet.speak(line.id) : 0;
    if (dur > 0) {
      if (barks.current) barks.current.until = barks.t + dur + 0.4;
      barks.quietUntil = Math.max(barks.quietUntil, barks.t + dur + 0.8);
    } else {
      
      paVoice(PA_KINDS[Math.floor(Math.random() * PA_KINDS.length)]);
    }
    if (line) heard(barks, line.id, dur || BARKS.hold);   
  }
  let breathIn = 2;
  
  
  
  
  let camEye = { x: 0, y: 2.35, z: -1 };
  let camTarget = { x: 0, y: 1.15, z: 0 };
  
  
  let camVel = { x: 0, z: 0 };
  
  
  const HINT_HTML = document.getElementById('hint')?.innerHTML ?? '';
  let inSafe = false;
  let safeResupplied = false;
  
  
  
  
  
  let nearLibrary = false;
  const HAIR_AT = 1.9;       
  const READ_AT = 2.5;       
  let papers = null;         
  let remarkT = 0;           
  let walkDist = 0;
  
  
  
  
  
  
  let startDist = 0;
  let startPhase = 0;
  
  
  
  
  const STEP_OFF_DIST = stepOffDist(XANDER_H);
  
  
  
  let steppedOff = false;
  let groundNow = 0;
  let backing = false;   
  
  
  
  let safeIdle = 0;
  let restT = 0;
  let resting = false;
  let blown = false;
  let restNow = null;
  const REST_AFTER = 6;
  let restRigPitch = 0;
  let restRigLift = 0;
  
  
  let walkPhase = 0;
  let settle = 0;

  let fireT = 99;        
  let clickT = 99;       
  const blow = readyBlow();   
  const strikeable = (b) => !!b.creature && clearShot(deck, player, b);
  
  function blowLands(now) {
    if (coopNet && coopNet.active) coopNet.reportShot({ from: [player.x, player.z], yaw: player.yaw, wid: BLOW.id });
    const b = blowTarget(player, player.yaw, birds, { open: strikeable });
    if (!b) return;
    const bh = { porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M }[b.kind] ?? CHICKEN_H;
    shake = Math.max(shake, 0.22); hitStopNow(BLOW.hitStop); reticHitT = 0;
    if (!weaponSfx.hit('flesh', BLOW.id, b.x, b.z)) meatSfx(b.x, b.z);
    impacts.burst(b.x, Math.max(0.15, centreMassHeight(b.kind) * bh), b.z, { x: -Math.sin(player.yaw), z: Math.cos(player.yaw) });
    if (coopNet && coopNet.told) return;
    const r = landBlow(b, player, bh);
    if (b.anim?.react?.woke) { b.notBefore = 0; b.fatigue = createFatigue(b.kind); }
    hurtSfx.cry(b, now, r.killed);   
    if (decals) decals.put(b.x, b.z, bh * SPATTER, 0.15);
    if (r.killed) maybeBleedOut(b, bh, r.id === 'leg-l' ? -1 : 1);
  }
  
  
  let kickT = 99;        
  let offBy = KICK;      
  let shaken = null;     
  const shaking = () => kickT < offBy.time;
  
  function sendOff() {
    const { b } = shaken; shaken = null;
    if (!b.latched || !b.alive) return;    
    fling(b, player.yaw);
    kickSfx();
    shake = Math.max(shake, 0.5);
  }
  
  function fling(b, yaw) {
    b.latched = false;
    b.x = b.mesh.position.x; b.z = b.mesh.position.z;   
    b.kick = 0.85;                       
    const away = flungAway(yaw);  
    b.vz = away.z * 9.5;
    b.vx = away.x * 9.5;
    b.vy = 5.4;                          
    b.spin = 11 + Math.random() * 6;
  }
  function keepClear(b) {
    if (!liftCar) return;
    const kept = keepOut(liftCar, b.x, b.z, 0.2);
    if (!kept.moved) return;
    b.x = kept.x; b.z = kept.z;
    if (b.mesh) b.mesh.position.set(b.x, b.mesh.position.y, b.z);
  }
  function flyOff(b, dt) {
    b.kick -= dt;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    keepClear(b);
    b.vy -= 14 * dt;                       
    b.mesh.position.set(b.x, Math.max(0, b.mesh.position.y + b.vy * dt), b.z);
    b.mesh.rotation.x = -Math.PI / 2 + b.spin * (0.85 - b.kick);
    if (b.kick <= 0) { b.alive = false; b.mesh.visible = false; if (b.shade) b.shade.visible = false; }
  }
  let reachT = 99;       
  let flinchT = 99;      
  
  
  
  let flinchHp = MAX_HEALTH;
  
  
  let pendingPickup = null;
  
  
  
  let wasTurnStep = false;
  
  
  let stillFor = 0;
  let glanceAt = 10 + Math.random() * 4;   
  let glanceDir = 1;
  let deathT = 0;
  
  let deadFor = 0;
  let lastFall = null;
  let lastLine = null;
  let lastShot = null;
  let sprintNow = false;
  let level = 1;
  const mapCv = document.getElementById('map');
  
  
  
  
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  
  
  let access = resolveAccess(loadAccess(), { prefersReducedMotion: !!calm });
  
  
  
  let settings = resolveSettings(loadSettings());
  
  
  
  let camBack = cameraBack(settings, DOLLY.back);
  const applyAccess = () => {
    const el = document.getElementById('vox');
    
    
    if (el) el.style.setProperty('--voxScale', String(voxScale(settings, textScale(access))));
    
    
    document.body.classList.toggle('calmMotion', !!access.reducedMotion);
  };
  const applySettings = () => {
    camBack = cameraBack(settings, DOLLY.back);
    applyAccess();
  };
  applyAccess();
  const tmpV = new THREE.Vector3();
  const reticEl = document.getElementById('retic');
  
  let splitOn = false;
  const hurtEl = document.getElementById('hurt');
  const gradeEl = document.getElementById('grade');
  
  const skipEl = document.getElementById('skipBtn');

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let intro = null;
  let introDone = false;
  let introSkip = false;
  let introStage = null;
  let introOnDone = null; let endingLeft = false;   
  let endingWatched = false;   
  let introCapUntil = 0;
  let introActs = null;
  let introRefs = null;
  let introPlaces = null; let introHens = null; let introShadow = null;   
  const INTRO_PLACE = { transit: 'space', crash: 'venus', wreck: 'venus' };
  
  
  let introAt = null; let introActing = null;
  const _fallDir = new THREE.Vector3(); const _fallUp = new THREE.Vector3(0, 1, 0); const _sparkTurn = new THREE.Quaternion();
  
  
  
  
  
  function shipWalkMarks() {
    const oM = INTRO_SET.ship;
    const to = { x: oM.x - 3.2 + 1.55, z: oM.z - 2.6 };   
    const bearing = Math.atan2(to.z - (oM.z + 2.55), to.x - (oM.x + 1.25));
    return { to, from: { x: to.x - Math.cos(bearing) * 1.05, z: to.z - Math.sin(bearing) * 1.05 } };
  }
  
  
  const introTap = (e) => {
    if (e.target?.closest?.('#skipBtn')) { introSkipPress(); return; }
    pointAtSkip();
  };
  function pointAtSkip() {
    if (!skipEl) return;
    skipEl.classList.remove('nudge'); void skipEl.offsetWidth; skipEl.classList.add('nudge');
  }
  const introSkipPress = (e) => {
    if (e?.repeat) return;      
    
    
    
    
    
    if (!intro || intro.done || intro.t <= 0.8) return;
    if (e?.code && intro.shots && !leavesEnding(e.code)) { pointAtSkip(); return; }   
    introSkip = true;
    
    
    
    
    if (!sfxSheet.play('skipPress', { gain: 0.8 })) sfxSheet.play('dryClick', { gain: 0.6 });
  };


  function introCaption(text, cls, seconds) {
    const el = document.getElementById('vox');
    if (!el) return;
    el.textContent = text;
    
    
    el.style.display = 'block';
    el.classList.toggle('pa', cls === 'pa');
    introCapUntil = intro.t + seconds;
  }

  function routeIntroCue(e) {
    if (e.kind === 'caption') introCaption(e.text, 'pa', 3.4);
    else if (e.kind === 'agency') {
      const dur = voxSheet.speak(e.voxId);
      introMusic.speech(intro.t, dur || e.dur);
      introCaption(e.text, 'pa', (dur > 0 ? dur : 3.5) + 0.5);
    } else if (e.kind === 'xander') {
      
      
      const spoken = e.voxId ? voxSheet.speak(e.voxId) : 0;
      const dur = spoken > 0 ? spoken : (mumbleSay(e.text) || 2.2);
      introMusic.speech(intro.t, dur);
      introCaption(e.text, '', dur + 0.7);
    } else if (e.kind === 'sfx') {
      introSfx.play(e.effect, { gain: e.gain ?? 1 });
    } else if (e.kind === 'act') {
      if (e.act === 'walk') introActs.walking = 0;
      else if (e.act === 'board') { introActs.walking = -1; xRig.visible = false; }
      else if (e.act === 'ignite') { introActs.ignite = 0; introActs.shake = 0.3; }
      else if (e.act === 'shake') introActs.shake = 1;
      else if (e.act === 'stare') introSfx.cut(0.04);   
      else if (e.act === 'hangUp') introSfx.cut(0.02);   
      else if (e.act === 'impact') {
        introActs.shake = 1.4;   
        introSfx.cut();   
      }
    } else if (e.kind === 'shotStart') {
      if (e.shotId === 'wreck') {
        
        const o = INTRO_SET.wreck;
        xRig.visible = true;
        xRig.position.set(o.x + 2.4, 0, o.z + 1.4);
        xRig.rotation.y = 0.6;
      }
      if (e.shotId === 'call') {
        
        const o = INTRO_SET.call;
        xRig.position.set(o.x + 0.95, 0, o.z + 2.65); xRig.rotation.y = Math.atan2(1.6 - 0.95, 3.4 - 2.65);
      }
      if (e.shotId === 'ship') {
        
        
        
        const m = shipWalkMarks();
        xRig.visible = true;
        xRig.position.set(m.from.x, 0, m.from.z);
        xRig.rotation.y = -Math.atan2(-(m.to.x - m.from.x), m.to.z - m.from.z);
      }
      if (e.shotId === 'transit' || e.shotId === 'crash') xRig.visible = false;
      if (e.shotId === 'transit') introSfx.cut(0.12);   
      if (e.shotId === 'crash') introSfx.cut(0.05);     
      if (e.shotId === 'home') { xRig.visible = true; introSfx.cut(0.12); }
    }
  }

  
  function beginIntro(onDone, shots = null) {
    introOnDone = onDone || null;
    intro = createIntro(shots);
    introMusic.begin(shots ? ENDING.music : undefined);
    introSfx.begin();
    introActs = {
      walking: -1, ignite: -1, shake: 0, walkDist: 0,
    };
    const built = buildIntroStage();
    introStage = built.stage;
    scene.add(introStage);
    introRefs = built.refs;
    
    {
      const R = introRefs; const from = R.shipSmall.position.clone();
      R.shipSmall.position.fromArray(TRANSIT_REST);
      introStage.updateMatrixWorld(true);
      introPlaces = makeIntroPlaces({ renderer, own: mat, sun: INTRO_SUN, origin: { moon: INTRO_SET.moonFarm, space: INTRO_SET.transit, venus: INTRO_SET.crash } });
      introPlaces.dress('moon', R.moon, { bodies: [{ mesh: R.earth, hex: 0x3f6ea8, at: INTRO_EARTH }] });
      introPlaces.dress('space', R.transit, { bodies: [{ mesh: R.venus, hex: 0xc8935a }], sky: false });
      introPlaces.dress('venus', R.venusSet, { skip: R.fall.ship, late: R.landed, unpainted: [R.cable] });
      introPlaces.borrow(R.fall.ship, R.shipSmall, 'transit', INTRO_SET.transit);
      R.shipSmall.position.copy(from);
    }
    document.body.classList.add('introMode');
    
    
    
    
    
    
    
    
    
    gun.visible = false;
    
    const o = INTRO_SET.moonFarm;
    xRig.visible = true;
    
    
    xRig.position.set(o.x + 0.9, 0, o.z + 1.5);
    xRig.rotation.y = -Math.atan2(-(2.9 - 0.9), 1.2 - 1.5);
    
    introHens = makeIntroHens(scene, () => chickenRig(chickenParts, (n) => CCOL[n] ?? 0xb9b07a, CHICKEN_H, creatureMats.chicken || mat), o);
    introActing = makeIntroActing({ him, xander, moon: introRefs.moon, mat });
    
    introShadow = makeIntroShadow(introStage, [xRig, introActing.put, ...introHens.roots, introRefs.fall.ship], [xander]);
    introAt = null;
    if (shots) { introActing.settle(0); xRig.visible = false; }   
    window.addEventListener('keydown', introSkipPress);
    window.addEventListener('pointerdown', introTap);
  }

  function endIntro() {
    window.removeEventListener('keydown', introSkipPress);
    window.removeEventListener('pointerdown', introTap);
    document.body.classList.remove('introMode');
    if (introPlaces) { introPlaces.dispose(); introPlaces = null; }
    if (introShadow) { introShadow.dispose(); introShadow = null; }
    if (introActing) { introActing.dispose(); introActing = null; }
    if (introHens) { introHens.dispose(); introHens = null; }
    if (introStage) {
      scene.remove(introStage);
      
      
      introStage.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const bm of introRefs.basics) { if (bm.material) bm.material.dispose(); }
    }
    introStage = null; introRefs = null; introActs = null;
    introMusic.finish();
    introSfx.cut(0.6);
    xRig.rotation.x = 0;
    xRig.position.y = 0;
    neck.position.z = neckHomeZ;
    const el = document.getElementById('vox');
    if (el) { el.textContent = ''; el.classList.remove('pa'); el.style.display = ''; }
    const tEl = document.getElementById('introTitle');
    if (tEl) tEl.style.opacity = '0';
    if (skipEl) skipEl.style.display = 'none';
    xRig.visible = true;
    intro = null;
    introDone = true;
    if (introOnDone) { const fcb = introOnDone; introOnDone = null; fcb(); }
  }

  



  const goingHome = () => !!rideHome || endedIn >= 0 || !!(intro && !intro.done);
  function leaveStation() {
    if (goingHome()) return;
    rideHome = createRideHome();
    saveTally(tally);
    liftHum(true);
    document.body.classList.add('introMode');
  }
  function beginEnding() {
    rideHome = null;
    liftHum(false); tape.off(); roomToneLevel(false, 0); audio.duck(false);
    barks.current = null; voxSheet.hush(); voxSheet.silence(); voxSheet.loadDispatch();
    getUp(player.vitals.health); floor = null; document.body.classList.remove('floored');
    endingWatched = !!(coopNet && coopNet.watching);
    beginIntro(() => {
      endedIn = endingLeft ? ENDING.skipBlack : ENDING.black;
      document.body.classList.add('ended');
      gradeEl.style.background = '#000';
    }, ENDING_SHOTS);
  }

  
  function bossSpeaks(b, blown, dist) {
    
    
    if (fight.event === 'blown') porkVoice(b, 'die', dist);
    else if (fight.event === 'recovered') porkVoice(b, 'alert', dist);
    
    else if (fight.event === 'rise') { cue('horseScream', { x: b.x, z: b.z, gain: 1, rate: 0.8 }); shake = Math.max(shake, 0.3); if (breakOff(barks)) voxSheet.hush(); }
    
    else if (fight.event === 'crushed' || fight.event === 'missed') { shake = Math.max(shake, 0.9); if (!rockSfx.play(fight.event)) hitSfx(); landRock(fight.event); }
  }
  const hoof = (b, gain, rate) => { if (!setPieceSfx.play('farHoof', { x: b.x, z: b.z, gain, rate })) cue('hoofClop', { x: b.x, z: b.z, gain: gain * 0.7, rate: rate * 0.7 }); };
  
  function drawHorse(b, moved, pace, dt, now) {
    
    
    
    
    
    
    const tired = fight.dead ? 0 : fatigueFraction(fight.fatigue);
    
    const spent = !fight.dead && fight.fatigue.gaveUp;
    if (!spent) pantT = 0.5;
    else if ((pantT -= dt) <= 0) { pantT = 1.3; pants += 1; cue('breath', { x: b.x, z: b.z, gain: 0.9, rate: pants % 2 ? 0.52 : 0.44 }); }
    
    
    
    
    
    
    
    
    const stood = b.gallopGait || 0;
    b.gallopGait = moved < 0 ? ((b.gallopGait || 0) + 1 - stepHorseGait(0, dt, pace, tired)) % 1
      : stepHorseGait(b.gallopGait || 0, dt, pace, tired);
    
    for (const k of hoofFalls(stood, b.gallopGait, GALLOP.beats)) hoof(b, k[3] === 'F' ? 0.55 : 0.38, (k[4] === 'L' ? 0.94 : 1.02) + (k[3] === 'F' ? 0 : 0.1));
    const hp = horsePose(b.gallopGait, pace / BOSS_HORSE.speed, tired);
    
    const doing = fight.meet ? meetMood(fight.meet.phase) : fight.dead || fight.fatigue.gaveUp ? '' : (pace < 0.4 ? 'gather' : (moved < 0 ? 'back' : 'coming'));
    b.mood = b.mood || { coming: 0, gather: 0, back: 0 };
    for (const m of ['coming', 'gather', 'back']) b.mood[m] += ((m === doing ? 1 : 0) - b.mood[m]) * Math.min(1, dt * 9);
    const threat = horseThreat(now, { ...b.mood, tired });
    
    const stroke = Math.floor((now * THREAT.rake - 0.45) / 2);
    if (doing === 'gather' && b.mood.gather > 0.7 && !player.dead && stroke !== b.stroke) hoof(b, 0.2, 0.82 + 0.04 * (stroke % 3));
    b.stroke = stroke;
    const sag = (k, ph, i) => nodNeck(b.rig, k, hp.neckPump + threat.necks[i] + tired * (0.30 + 0.22 * Math.sin(now * (1.3 + ph) + ph * 2)), threat.turns[i]);
    sag('C', 0, 0); sag('L', 0.7, 1); sag('R', 1.4, 2);
    hp.bodyPitch += threat.bodyPitch; hp.bodyRoll += threat.roll; hp.tailSwish += threat.tail;
    hp.legFR = { swing: hp.legFR.swing + threat.paw.swing, lift: hp.legFR.lift + threat.paw.lift, bend: hp.legFR.bend.map((a, i) => a + threat.paw.bend[i]) };
    applyHorsePose(b.rig, hp, tired * 0.16);
    
    b.rig.body.scale.set(1, 1 + Math.sin(now * (3 + tired * 5)) * (spent ? 0.045 : 0.02) * (0.4 + tired), 1);

    if (fight.dead && !b.down) {
      b.alive = false;
      
      if (fight.boulderT < KILL_HOLD) fight.diedAt = { x: player.x, z: player.z };   
      
      
      
      
      
      
      
      
      
      
      
      
      tally.down += 1;
      
      
      if (isFinalDeck(level)) { bossWonIn = 0.9; introMusic.load(ENDING.music); voxSheet.loadDispatch(); paIn = ENDING.paAfter; }
    }
    b.mesh.position.set(b.x, 0, b.z);
    b.mesh.visible = true;
    
    if (b.shade) { b.shade.visible = true; b.shade.position.set(b.x, 0.02, b.z); }
    
    
    
    b.mesh.rotation.z = b.yaw + Math.PI + CREATURE_FACE;
    
    b.h = 2.1;
    b.fade = inBlow(b, player, now) ? HORSE_BLOW : (splitOn ? HORSE_FADE : HORSE_SEEN);
    b.see = b.see || { value: new THREE.Vector4() };
    if (fight.dead) startFall(b);
    b.circles = fight.dead ? [] : [-0.8, 0, 0.8].map((k) => ({ x: b.x + Math.sin(b.yaw) * k, z: b.z + Math.cos(b.yaw) * k, r: 0.55 }));
  }
  
  function cutRock(from, yaw) {
    if (!isBoss || !fight || fight.boulder !== 'hung' || !atCable(from, yaw, deck.boulder)) return false;
    fight = cutCable(fight);
    if (!rockSfx.play('cut')) hitSfx();
    return true;
  }
  
  function takeBlow(dmg) {
    if (player.dead) return;
    if (dmg > 0 && !floor) player.vitals.health -= dmg;
    shake = Math.max(shake, dmg > 0 ? 0.8 : 0.25);
    hitSfx();
    if (dmg > 0) throwDown(birds.find((b) => b.kind === 'horse' && b.alive));
  }
  
  function throwDown(horse) {
    if (!horse || player.vitals.health <= 0 || floor || player.struggle) return;
    const yaw = -(horse.yaw || 0);   
    thrown = { yaw, far: clearRun(player, yaw, THROW.far, walkMove), went: 0 };
    const lands = { x: player.x - Math.sin(yaw) * thrown.far, z: player.z + Math.cos(yaw) * thrown.far, yaw: player.yaw };
    floorFall = startThrow(lands, XANDER_H, deckMove, yaw, lensView());
    floor = flung();
  }
  
  function trampled(b, who, now) {
    const id = who ? who.id : 'me';
    b.hitAt = b.hitAt || {};
    if (now - (b.hitAt[id] ?? -9) < 1.5) return;
    b.hitAt[id] = now;
    const dmg = 24 * INJURY.enemyDamageScale;   
    if (who) coopNet.hurt(who.id, dmg, birds.indexOf(b)); else takeBlow(dmg);
  }

  
  function killHorse() {
    const h = isBoss && fight && deck.boulder ? birds.find((b) => b.kind === 'horse') : null;
    const stood = !!fight?.diedAt && Math.hypot(player.x - fight.diedAt.x, player.z - fight.diedAt.z) < 0.6;
    return h && killShot(fight, Math.hypot(h.x - deck.boulder.x, h.z - deck.boulder.z), stood) ? h : null;
  }

  
  let leading = false;
  function ledHorse() {
    const h = isBoss && fight && deck.boulder && !player.dead && !floor ? birds.find((b) => b.kind === 'horse') : null;
    leading = !!h && leadShot(fight, player, h, deck.boulder, leading);
    return leading ? h : null;
  }

  
  function bossNear() {
    const h = isBoss && !player.dead ? birds.find((b) => b.kind === 'horse' && b.alive) : null;
    return h ? { x: h.x, z: h.z, yaw: h.yaw || 0 } : null;
  }

  
  
  
  const bossHoldsLift = () => isBoss && birds.some((b) => b.kind === 'horse' && b.alive);
  const liftMetres = () => (liftCar ? Math.hypot(player.x - liftCar.x, player.z - liftCar.z) : Infinity);

  
  
  
  
  function beginEntrance(gateIdx, speciesOverride, creatureOverride) {
    
    
    if (coopNet && coopNet.told) return false;
    const gm = gateMeshes[gateIdx];
    if (!gm || gm.opened) return false;
    
    
    
    
    
    
    
    const kind = speciesOverride || (gm.gate.kind === 'duct' ? 'chicken' : 'porker');
    const inWall = emergeAt(gm.gate, 0);
    const b = addChicken(inWall.z, inWall.x, kind);
    if (!b) return false;
    
    
    
    
    
    if (creatureOverride) b.creature = creatureOverride;
    b.homeX = gm.gate.x + gm.gate.nx * 2; b.homeZ = gm.gate.z + gm.gate.nz * 2;
    b.mesh.visible = false;   
    b.mesh.userData.hole = gm;   
    if (b.shade) b.shade.visible = false;
    b.entering = true;
    entrances.push({ e: createEntrance(gm.gate.kind), gm, b, telegraphSfxT: 0 });
    if (coopNet) coopNet.entrance(gateIdx, kind);
    return true;
  }
  
  function hearEntrance({ gate, burst }) {
    const gm = gateMeshes[gate];
    if (!gm || gm.opened) return;
    let en = entrances.find((q) => q.gm === gm);
    if (!en && burst) { burstHole(gm); return; }   
    if (!en) { en = { e: createEntrance(gm.gate.kind), gm, b: null, telegraphSfxT: 0 }; entrances.push(en); }
    if (burst) en.breaks = true;
  }
  
  function openHole(gate) {
    const gm = gateMeshes[gate];
    if (!gm || gm.opened) return;
    entrances = entrances.filter((q) => q.gm !== gm);
    openedBefore(gm, deckGroup);
  }
  
  function burstHole(gm) {
    const g = gm.gate;
    breakHole(gm, deckGroup);
    if (!audio.beyond(g.x, g.z)) {   
      sfxSheet.play('breach', { dest: audio.at(g.x, g.z) || undefined, gain: 1.0 });
      sfxSheet.play('debrisFall', { dest: audio.at(g.x, g.z) || undefined, gain: 0.7, when: 0.12 });
    }
    throwDebris(g.x, g.z, g.nx, g.nz, g.kind === 'breach' ? 8 : 5);
    shake = Math.max(shake, g.kind === 'breach' ? 0.5 : 0.3);
  }
  
  const inTheWall = (b) => entrances.some((q) => !q.b && q.e.phase === 'telegraph' && Math.hypot(b.x - q.gm.gate.x, b.z - q.gm.gate.z) < 0.9);

  
  
  
  
  
  
  function onShotWorld(from, dir, at) { return shootHazards(ctx, from, dir, at); }

  function throwDebris(x, z, nx, nz, n = 6) {
    let thrown = 0;
    for (const d of debrisPool) {
      if (d.live || thrown >= n) continue;
      d.live = true;
      d.mesh.visible = true;
      d.mesh.scale.setScalar(1);      
      d.settled = false;
      d.mesh.position.set(x + nx * 0.2, 0.5 + Math.random() * 0.8, z + nz * 0.2);
      if (d.dust) {
        d.mesh.material.opacity = 0.35;
        d.vy = 0.3 + Math.random() * 0.3;
        d.vx = nx * 0.3; d.vz = nz * 0.3;
      } else {
        d.vx = nx * (1 + Math.random() * 2) + (Math.random() - 0.5);
        d.vz = nz * (1 + Math.random() * 2) + (Math.random() - 0.5);
        d.vy = 1 + Math.random() * 2;
        d.mesh.rotation.y = Math.random() * 6.28;
      }
      thrown += 1;
    }
  }

  function runIntroFrame(now, dt) {
    const pressed = introSkip; introSkip = false;
    
    camera.aspect = canvas.width / canvas.height; bodyMat.uniforms.uMap.value = atlasTex; for (const m of mates) m.body.visible = false;
    const r = stepIntro(intro, dt, pressed);
    intro = r.state;
    for (const e of r.events) routeIntroCue(e);
    
    endingLeft = intro.leaving >= 0;
    if (intro.leaving >= 0) { introMusic.fade(INTRO.skipFade); introSfx.cut(INTRO.skipFade); voxSheet.silence(); } else introMusic.follow(intro.t);
    if (intro.done) { endIntro(); return; }
    
    
    if (skipEl) skipEl.style.display = intro.t > 0.8 ? 'block' : 'none';

    
    const ownId = shotOf(intro).id; const shotId = shotOf(intro).as || ownId;
    const o = INTRO_SET[shotId];
    const cam = introCam(intro);
    let ex = o.x + cam.eye[0]; let ey = cam.eye[1]; let ez = o.z + cam.eye[2];
    const lx = o.x + cam.look[0]; const ly = cam.look[1]; const lz = o.z + cam.look[2];
    if (introActs.shake > 0 && !(calm || access.reducedMotion)) {   
      introActs.shake = Math.max(0, introActs.shake - dt * 0.5);
      const sh = introActs.shake * 0.25;
      ex += (Math.random() * 2 - 1) * sh; ey += (Math.random() * 2 - 1) * sh; ez += (Math.random() * 2 - 1) * sh;
    }
    camera.position.set(ex, ey, ez);
    camera.lookAt(lx, ly, lz);
    camera.fov = introFov(cam.fov, camera.aspect, cam.wide);
    camera.updateProjectionMatrix();
    if (introRefs.earth && INTRO_EARTH[shotId]) introRefs.earth.position.fromArray(INTRO_EARTH[shotId]);
    for (const m of introRefs.landed) m.visible = shotId === 'wreck';
    introRefs.fall.ship.visible = shotId === 'crash';
    if (shotId !== 'crash') { for (const q of introRefs.fall.puffs) q.visible = false; introRefs.fall.dirt.group.visible = false; }
    if (shotId !== 'ship') introRefs.sheet.group.visible = false;
    introRefs.stars.position.set(o.x, 0, o.z);
    for (const s of introRefs.stars.children) s.visible = shotId === 'transit' || (!INTRO_PLACE[shotId] && !s.userData.low);
    introPlaces.show(INTRO_PLACE[shotId] || 'moon', shotId);
    if (shotId === 'crash') {
      const F = INTRO_FALL; const { ship, burn, puffs, dirt } = introRefs.fall;
      const at = fallenShip(intro.tShot, F);
      ship.position.fromArray(at);
      _fallDir.set(F.to[0] - F.from[0], F.to[1] - F.from[1], F.to[2] - F.from[2]).normalize();
      ship.quaternion.setFromUnitVectors(_fallUp, _fallDir);
      ship.rotateY(Math.min(intro.tShot, F.time) * 1.4);   
      burn.flicker();
      
      const p = [0, 0, 0];
      puffs.forEach((q, i) => {
        const age = (intro.tShot + i * 0.11) % 1.76; const born = intro.tShot - age;
        q.visible = born > 0;
        if (!q.visible) return;
        fallenShip(born, F, p);
        q.position.set(p[0] - _fallDir.x * 3, p[1] - _fallDir.y * 3 + age * 0.5, p[2] - _fallDir.z * 3);
        q.scale.setScalar(0.6 + age * 1.5); q.material.opacity = 0.75 * (1 - age / 1.76);
        q.quaternion.copy(camera.quaternion);
      });
      
      camera.lookAt(o.x + (at[0] + _fallDir.x * 3.4) * 0.95, Math.max(1.6, (at[1] + _fallDir.y * 3.4) * 0.95) + (ey - cam.eye[1]) * 0.5, o.z + at[2] + _fallDir.z * 3.4);
      camera.updateMatrixWorld();
      dirt.step(intro.tShot - F.time, camera);
    }
    audio.listen(lx, lz, { x: ex, y: ey, z: ez }, { x: lx, y: ly, z: lz });

    
    
    {
      const cad = (now % 1.2) < 0.13;
      const bitSet = shotId === 'transit' ? introRefs.transitBits : introRefs.rocketBits;
      if (bitSet) for (const bc of bitSet.beacons) bc.visible = cad;
      if (shotId === 'wreck' && introRefs.wreckBits && introRefs.wreckBits.survivor) {
        
        introRefs.wreckBits.survivor.visible = (now % 1.7) < 0.3;
      }
    }
    if (shotId === 'moonFarm' || shotId === 'call' || shotId === 'ship') {
      if (introHens) introHens.tick(now, ownId === 'pen' ? stareAt(intro.tShot) : 0);
    }
    if (shotId === 'call') {
    }
    if (shotId === 'call' && introRefs.lamp) {
      const ringing = Math.sin(now * 9) > 0;
      introRefs.lamp.material.color.setHex(ringing ? 0x9df5d9 : 0x5f9482);
      
      if (introRefs.radioPool) introRefs.radioPool.material.opacity = ringing ? 0.42 : 0.08;
    }
    if (shotId === 'ship') {
      if (introActs.walking >= 0) {
        
        
        const { from, to } = shipWalkMarks();
        const total = Math.hypot(to.x - from.x, to.z - from.z);
        introActs.walking = Math.min(1, introActs.walking + (dt * 1.25) / total);
        const wk = introActs.walking;
        xRig.position.set(from.x + (to.x - from.x) * wk, 0, from.z + (to.z - from.z) * wk);
        xRig.rotation.y = -Math.atan2(-(to.x - from.x), to.z - from.z);
      }
      if (introActs.ignite >= 0 && introRefs.exhaust && introRefs.rocket) {
        introActs.ignite += dt;
        
        introRefs.exhaust.group.visible = true; introRefs.exhaust.flicker();
        for (const md of introRefs.exhaust.mach) md.visible = introActs.ignite > 0.25;
        const risen = Math.max(0, introActs.ignite - 0.6);
        introRefs.rocket.position.y = risen * risen * 2.2;
        if (introRefs.padGlow) {
          
          const clear2 = Math.max(0, 1 - (introRefs.rocket ? introRefs.rocket.position.y : 0) / 4);
          introRefs.padGlow.material.opacity = clear2 * (0.3 + Math.random() * 0.25);
        }
        
        camera.updateMatrixWorld();
        introRefs.sheet.step(introActs.ignite - 0.12, camera, Math.max(0, 1 - introRefs.rocket.position.y / 5));
      }
    }
    if (shotId === 'transit' && introRefs.streaks) {
      for (const st2 of introRefs.streaks) {
        st2.position.x += dt * (ownId === 'leave' ? -7.5 : 7.5);
        if (Math.abs(st2.position.x) > 9) st2.position.x = -Math.sign(st2.position.x) * 9;
      }
    }
    if (shotId === 'transit' && introRefs.shipSmall) {
      const sh2 = introRefs.shipSmall;
      
      if (ownId === 'leave') { sh2.scale.y = -Math.abs(sh2.scale.y); sh2.position.x = -1.9 + intro.tShot * 0.3; } else sh2.position.x -= dt * 1.05;
      sh2.position.y = 0.6 + Math.sin(now * 0.8) * 0.1;
      sh2.rotation.z = Math.PI / 2 + Math.sin(now * 1.3) * 0.035;
      introRefs.tFlame.flicker(); introRefs.tFlame.group.visible = Math.random() > 0.08;
    }
    if (shotId === 'wreck') {
      if (introRefs.sparkBit) {
        const sp = introRefs.sparkBit; sp.visible = Math.random() < 0.09;
        sp.quaternion.copy(sp.parent.getWorldQuaternion(_sparkTurn).invert()).multiply(camera.quaternion);
        sp.scale.setScalar(0.7 + Math.random() * 0.6);
      }
      
      if (introRefs.smoke) {
        for (const sm of introRefs.smoke) {
          const m2 = sm.mesh;
          m2.position.y += dt * 0.42;
          const life = (m2.position.y - sm.y0) / 1.7;
          m2.material.opacity = Math.max(0, 0.42 * Math.min(1, life * 5) * (1 - life));
          m2.scale.setScalar(0.7 + life * 1.1); m2.quaternion.copy(camera.quaternion);
          if (life >= 1) m2.position.y = sm.y0;
        }
      }
      if (introRefs.ember) {
        introRefs.ember.material.opacity = 0.3 + Math.abs(Math.sin(now * 5.2 + Math.sin(now * 2.1))) * 0.35;
      }
    }

    
    
    
    {
      const el = document.getElementById('introTitle');
      if (el) {
        if (ownId === 'title') {
          const tt = intro.tShot;
          const shotDur = shotOf(intro).dur;
          const inK = Math.min(1, Math.max(0, (tt - 0.3) / 0.9));
          const outK = Math.min(1, Math.max(0, (shotDur - tt) / 1.1));
          const flick = 0.86 + Math.sin(now * 13.7) * 0.07 + Math.sin(now * 3.4) * 0.07;
          el.style.opacity = (Math.min(inK, outK) * flick).toFixed(3);
        } else if (el.style.opacity !== '0') el.style.opacity = '0';
      }
    }

    
    
    
    
    xTilt.rotation.set(0, 0, 0); xRig.rotation.x = 0;
    if (ownId === 'home' || ownId === 'pen') {
      const at = walkHome(ownId === 'home' ? intro.tShot : Infinity); const to = walkHome(Infinity); const from = walkHome(0);
      xRig.position.set(o.x + at.x, 0, o.z + at.z);
      xRig.rotation.y = ownId === 'home' ? -Math.atan2(-(to.x - from.x), to.z - from.z) : -Math.atan2(-(2.9 - 0.9), 1.2 - 1.5);
    }
    const was = introAt; const cutTo = !was || was.shot !== shotId;
    introAt = { shot: shotId, x: xRig.position.x, z: xRig.position.z };
    if (cutTo && (shotId !== 'moonFarm' || intro.shots)) him.cut();
    introActing.begin(shotId);
    if (!intro.shots && (shotId === 'title' || shotId === 'moonFarm')) introActing.farm(dt, intro.t);
    else if (shotId === 'call') introActing.call(dt, callClock(intro.tShot));
    else if (shotId === 'wreck' && intro.tShot < RISE_ENDS) introActing.rise(dt, intro.tShot);
    else {
      const went = cutTo ? 0 : Math.hypot(introAt.x - was.x, introAt.z - was.z);
      const v = dt > 0 ? went / dt : 0;
      him.move(dt, {
        x: introAt.x, z: introAt.z, yaw: -xRig.rotation.y, ground: went, speed: v, moving: v > 0.25,
        running: false, backing: false, aim: 0, look: 0, shot: false, kick: 0,
      });
    }
    if (shotId === 'call') introActing.settle(intro.t + 3);   
    neck.position.copy(him.head.at); neck.quaternion.copy(him.head.turn);
    him.headAfter(neck);
    xander.geometry = him.geo;
    introShadow.cast(INTRO_SUN[INTRO_PLACE[shotId] || 'moon']);

    
    if (intro.t > introCapUntil) {
      const el = document.getElementById('vox');
      if (el && el.textContent) { el.textContent = ''; el.classList.remove('pa'); }
    }
    const f = introFade(intro);
    if (shotId === 'crash' && intro.tShot < INTRO_FALL.time) {
      
      
      const pulse = 0.10 + Math.abs(Math.sin(now * 6.3)) * 0.14;
      gradeEl.style.background = f > 0 ? `rgba(0,0,0,${f.toFixed(3)})`
        : `radial-gradient(ellipse at center, rgba(170,20,10,0) 40%, rgba(170,20,10,${(pulse * 2.4).toFixed(3)}) 100%)`;
      renderer.render(scene, camera);
      return;
    }
    gradeEl.style.background = `rgba(0,0,0,${f.toFixed(3)})`;
    renderer.render(scene, camera);
  }

  
  
  
  const FALL_TURN = new THREE.Quaternion(); const FALL_AXIS = new THREE.Vector3(); const FALL_AT = new THREE.Vector3();
  
  function startBodyFall(b, bh) {
    b.fallWay = fallWay(b, player, bh * 0.9, (x, z) => clearRun(b, Math.atan2(-x, z), bh * 0.9, deckMove));
    b.mesh.updateWorldMatrix(true, true);
    const pts = [];
    for (const [name, part] of Object.entries(b.rig.named)) {
      const at = part.visible && bears(name) && part.geometry && part.geometry.attributes.position; if (!at) continue;
      for (let i = 0; i < at.count; i += 1) { FALL_AT.fromBufferAttribute(at, i).applyMatrix4(part.matrixWorld); pts.push([FALL_AT.x - b.x, FALL_AT.z - b.z]); }
    }
    b.fallGirth = girth(pts, b.fallWay);
    b.fallFrom = b.mesh.quaternion.clone();
  }
  const ARM_AT = new THREE.Vector3(); const ARM_TO = new THREE.Vector3(); const ARM_TURN = new THREE.Quaternion(); const ARM_IN = new THREE.Quaternion(); const ARM_PART = new THREE.Quaternion(); const NO_TURN = new THREE.Quaternion();
  
  function dropArm(b, arm, share) {
    arm.updateWorldMatrix(true, true); arm.getWorldPosition(ARM_AT);
    let end = arm; for (let c = arm; c; c = c.children.find((q) => q.isMesh)) end = c;   
    if (!end.geometry) return;
    if (!end.geometry.boundingSphere) end.geometry.computeBoundingSphere();
    FALL_AT.copy(end.geometry.boundingSphere.center).applyMatrix4(end.matrixWorld).sub(ARM_AT);
    const long = FALL_AT.length(); if (long < 0.02) return;
    FALL_AT.multiplyScalar(1 / long);
    const w = armRest(b.fallWay, [FALL_AT.x, FALL_AT.y, FALL_AT.z], ARM_AT.y, long);
    ARM_PART.setFromUnitVectors(FALL_AT, ARM_TO.fromArray(w)); ARM_TURN.copy(NO_TURN).slerp(ARM_PART, share);   
    arm.parent.getWorldQuaternion(ARM_IN);                       
    arm.quaternion.premultiply(ARM_TURN.multiply(ARM_IN)).premultiply(ARM_IN.invert());
  }
  function creatureDeath(b, bh, fallSide) {
    const voice = b.kind === 'chicken' ? chickVoice : porkVoice;
    voice(b, 'die', Math.hypot(player.x - b.x, player.z - b.z));
    b.alive = false;
    b.dying = 0;
    b.fallSide = fallSide;
    startBodyFall(b, bh);
    if (decals) decals.put(b.x + b.fallWay.x * bh * 0.45, b.z + b.fallWay.z * bh * 0.45, bh * 1.5, 0.9, true);
    
    
    
    if (b.latched) {
      const held = coopNet && b.latchTo && coopNet.partnerId() === b.latchTo;
      if (held) coopNet.free(b.latchTo, birds.indexOf(b));
      else {
        player.latchedBy = null; player.struggle = null; endGrapple(player.vitals);
        if (coopNet && coopNet.active && !coopNet.told && b.latchTo) coopNet.free(b.latchTo, birds.indexOf(b));
      }
    }
    b.latched = false;
    b.latchTo = null;
    combatSay(barks, 'kill', { of: b.kind }); tally.down += 1;
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function maybeBleedOut(b, bh, fallSide) {
    
    
    
    
    
    
    if (b.anim && b.anim.dying) return;
    const st = statusOf(b.creature);
    const loco = b.creature ? locomotion(b.kind, mobilityOf(b.creature)) : null;
    if (st.causeOfDeath !== 'limbs' || !loco || !(loco.bleedOut > 0)) {
      creatureDeath(b, bh, fallSide);
      return;
    }
    b.anim = startBleedOut(b.anim, loco);
    b.fallSide = fallSide;
    b.bleedBh = bh;
    if (b.latched) {
      b.latched = false;
      player.latchedBy = null;
      player.struggle = null;
      endGrapple(player.vitals);
    }
    creatureStats.crawlers += 1;
    (b.kind === 'chicken' ? chickVoice : porkVoice)(b, 'hurt', Math.hypot(player.x - b.x, player.z - b.z));
  }

  
  
  
  
  
  
  function nearestPartner(self, quarry) {
    let best = null; let bd = Infinity;
    for (const q of birds) {
      if (q === self || !q.alive || q.entering || q.apparition || q.latched) continue;
      if (q.kind === 'horse' || q.retreat || !q.anim || q.anim.state === 'dormant') continue;
      if (q.quarry !== self.quarry) continue;   
      const d = Math.hypot(q.x - quarry.x, q.z - quarry.z);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  
  function huntable(nowMs) {
    if (!coopNet || !coopNet.active || coopNet.told) return null;
    const resting = (p) => !!safeRoom && p.x > safeRoom.x0 && p.x < safeRoom.x1 && p.z > safeRoom.z0 && p.z < safeRoom.z1;
    return coopNet.seatBodies(nowMs).map((s) => ({
      id: s.id, me: s.mine, x: s.body.x, z: s.body.z,
      out: s.down || (s.mine ? player.dead || inSafe || !!floor : !!mate.gait.floor || resting(s.body)),
      hidden: s.mine ? hidden : s.body.hidden,
      held: s.mine ? !!player.struggle : s.body.held || birds.some((b) => b.alive && b.latched && b.latchTo === s.id),
    }));
  }

  function step(nowMs) {
    const now = nowMs / 1000;
    const wallDt = Math.min(0.05, last ? now - last : 0.016);
    
    
    const filmDt = Math.min(0.25, last ? now - last : 0.016);
    last = now;
    
    
    
    
    
    
    
    if (hitStopT > 0) hitStopT -= wallDt;
    
    const dt = menuUp ? 0 : (hitStopT > 0 ? wallDt * HIT_STOP_SLOW : wallDt);

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    stepTwoBody(dt);
    if (coopNet) coopNet.step(dt, nowMs);
    
    
    
    
    poseMates(nowMs, dt);

    
    
    
    
    
    if (paused) {
      
      
      
      
      
      
      
      
      
      requestAnimationFrame(step);
      return;
    }

    
    if (endedIn >= 0) {
      if (endedIn > 0) {
        endedIn = Math.max(0, endedIn - filmDt);
        if (endedIn === 0 && endingWatched) hud.won();
        else if (endedIn === 0) { hud.won(tallyRows(tally)); saveTally(newTally()); saveProgress({ over: true }); }   
        if (endedIn === 0) { try { tellNews(document, sessionStorage); } catch {  } }   
      }
      requestAnimationFrame(step);
      return;
    }
    
    if (intro && !intro.done) {
      
      
      setLookMode('intro');
      scene.fog = null;
      runIntroFrame(now, menuUp ? 0 : filmDt);
      requestAnimationFrame(step);
      return;
    }
    
    
    if (setLookMode('game') || scene.fog !== gameFog) scene.fog = gameFog;

    
    
    
    
    if (coopDownT > 0 && !rideHoldsClock(ride.phase)) coopDownT = Math.max(floorDown ? 0.5 : 0, coopDownT - dt);
    if (floor) layFloor(dt);

    
    
    
    
    
    
    
    
    const watching = !!(coopNet && coopNet.watching);
    if (watching) { player.vitals.health = MAX_HEALTH; player.struggle = null; player.latchedBy = null; }
    if (watching) watchAlong();
    if (roomOverIn > 0) { roomOverIn -= dt; if (roomOverIn <= 0) hud.dead({ room: true, watched: true }); }

    
    
    
    padEv = null;
    {
      const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
      
      const cardOpen = (gp || padState?.held) && ['boot', 'over', 'pause']
        .some((id) => { const c = document.getElementById(id); return !!c && getComputedStyle(c).display !== 'none'; });
      if ((gp || padState?.held) && !cardOpen && !watching) {
        const r = stepPad(padState, gp, wallDt, { struggling: !!player.struggle, verb: player.struggle?.verb });
        padState = r.state;
        padEv = r.ev;
        if (padEv.active) lastInput = 'pad';
        if (padEv.fireDown) pullTrigger();
        if (padEv.fireUp) letGo();
        if (padEv.reload) doReload();
        
        
        if (padEv.useDown) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' })); lastInput = 'pad'; }
        if (padEv.useUp) dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e' }));
        if (player.struggle && !player.struggle.done) {
          for (let i = 0; i < padEv.mash; i++) player.struggle.press('tap');
          if (padEv.point) player.struggle.point(padEv.point.x, padEv.point.y);
          if (padEv.stroke) {
            player.struggle.point(padEv.stroke.from.x, padEv.stroke.from.y);
            player.struggle.point(padEv.stroke.to.x, padEv.stroke.to.y);
            player.struggle.release();
          } else if (padEv.release) player.struggle.release();
        }
      }
    }

    lastMoved = 0;
    groundNow = 0;
    if (player.dead || player.struggle || floor) backing = false;
    kneeling = false;
    if (player.dead || player.struggle || floor || fireHeld) help = freshHelp();
    camVel = { x: 0, z: 0 };
    if (!player.dead && !hidden && !floor && !watching) {
      
      
      
      
      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || stickRuns(touch)
        || !!padEv?.run;
      sprintNow = sprint;
      let fwd = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
      let strafe = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
      if (touch.active) { fwd = touch.fwd; strafe = touch.turn; }
      
      if (padEv?.move) { fwd = padEv.move.fwd; strafe = padEv.move.strafe; }
      
      if (player.struggle) strafe = 0;

      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      stickFrame = aimBasis(stickFrame, stickBasis(moveBasis(camEye, camTarget), camState), aimLatch.up ? target : null, player, dt, Math.hypot(fwd, strafe) > MOVE.deadzone);
      const basis = stickFrame.basis;
      const mv = moveVector(basis, fwd, strafe);
      const pressing = mv.mag > 0;
      heldWay = pressing ? { x: mv.dx, z: mv.dz } : null;   
      
      if (!player.struggle && !fireHeld) {
        const lies = coopNet && coopNet.active && mate.fall ? { x: mate.body.position.x, z: mate.body.position.z, yaw: -mate.body.rotation.y } : null;
        help = stepHelp(help, dt, player, lies, {
          on: !!lies && coopNet.holdingE && Math.hypot(player.x - lies.x, player.z - lies.z) <= COOP.reviveReach,
          off: pressing, open: (s) => insideLevel(deck, s.x, s.z, 0.4),
        });
        kneeling = help.kneel.k > (pressing ? 0.3 : 0);
      }
      
      backing = pressing && !player.struggle && backsOff(backing, {
        level: deck, player, target, dx: mv.dx, dz: mv.dz, run: sprint, firing: fireHeld,
      });
      if (backing) sprintNow = false;   

      const slow = (player.latchedBy ? (1 - CHICKEN_LATCH_SLOW) : 1)
        * (isDanger(player.vitals.health, MAX_HEALTH) ? INJURY.dangerMoveScale
          : (isInjured(player.vitals.health, MAX_HEALTH) ? INJURY.moveScale : 1));
      
      
      
      
      
      
      
      
      
      const speed = help.go ? help.go.speed : ((kneeling || player.struggle || kickT < offBy.out || reachT < REACH_TIME || player.staggerT > 0 || player.scripted) ? 0 : (sprintNow ? 5.5 : 2.4 * (backing ? BACK_OFF.speed : 1))) * slow;
      
      
      
      
      
      
      
      
      
      let dx = 0; let dz = 0;
      if (help.go) {
        dx = help.go.x; dz = help.go.z;
        if (!kneeling) player.yaw = steerYaw(player.yaw, dx, dz, false, dt);
      }
      if (help.yaw !== null) player.yaw = steerYaw(player.yaw, -Math.sin(help.yaw), Math.cos(help.yaw), false, dt);
      if (pressing) {
        
        
        
        
        const way = backing ? throughDoor(deck, player, mv.dx, mv.dz, target) : mv;
        dx = way.dx; dz = way.dz;
        
        
        
        
        
        
        if (backing && !about) player.yaw = steerYaw(player.yaw, target.x - player.x, target.z - player.z, !!player.scripted, dt);
        else if (!about)
        player.yaw = steerYaw(player.yaw, dx, dz, !!player.struggle || !!player.scripted, dt);   
      }
      
      
      
      
      
      
      
      
      
      const beforeX = player.x; const beforeZ = player.z;
      let moved = moveInLevel(deck, player, dx * speed * dt, dz * speed * dt, 0.4, solidProps);
      
      
      
      
      
      moved = pushOutOfPillars(arenaPillars, moved, 0.42);
      
      if (!player.struggle && !player.scripted) moved = stepApart(player, moved, birds, dt, {
        moveIt: (b, x, z) => (insideLevel(deck, b.x, b.z, 0) ? moveInLevel(deck, b, x, z, CREATURE_PAD, solidProps) : b),
        moveHim: walkMove, still: !!(coopNet && coopNet.told),
      });
      lastMoved = Math.hypot(moved.x - player.x, moved.z - player.z);
      
      
      
      camVel = dt > 0 ? { x: (moved.x - player.x) / dt, z: (moved.z - player.z) / dt } : { x: 0, z: 0 };
      player.x = moved.x;
      player.z = moved.z;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      groundNow = backing ? -lastMoved : lastMoved;
      walkDist += lastMoved;
      startDist += lastMoved;
      
      
      
      moveTrace = {
        fwd: +fwd.toFixed(3), strafe: +strafe.toFixed(3), mag: +mv.mag.toFixed(3),
        wantX: +(dx * speed * dt).toFixed(4), wantZ: +(dz * speed * dt).toFixed(4),
        gotX: +(player.x - beforeX).toFixed(4), gotZ: +(player.z - beforeZ).toFixed(4),
        moved: +lastMoved.toFixed(4), speed: +speed.toFixed(3), slow: +slow.toFixed(3),
        reachT: +reachT.toFixed(2), staggerT: +(player.staggerT || 0).toFixed(2),
        struggle: !!player.struggle, latched: !!player.latchedBy,
        basis: { fx: +basis.fx.toFixed(3), fz: +basis.fz.toFixed(3) },
        keys: [...keys].filter((k) => /^(Key[WASD]|Arrow)/.test(k)),
      };

      const mode = player.struggle ? 'walk' : (sprintNow && pressing ? 'sprint' : 'walk');
      tickVitals(player.vitals, dt, mode, INJURY.enemyDamageScale);
    }

    
    
    
    
    
    
    
    
    
    
    
    if (entrances.length) {
      entrances = entrances.filter((en) => {
        const was2 = en.e.phase;
        en.e = stepEntrance(en.e, dt, en.b ? waitsForTheScreen(ctx, en, dt) : !en.breaks);
        const g = en.gm.gate;
        
        if (en.b) placeEmerging(en.b, g, en.e, CREATURE_FACE);
        
        
        const climb = climbing(g.kind, en.e);
        if (en.b && (en.e.phase === 'emerge' || climb >= 0)) {
          en.b.walkT = (en.b.walkT || 0) + (en.e.phase === 'emerge' ? dt : 0);
          applyChickenPose(en.b.rig, chickenPose({ ...en.b.anim, state: 'stalk', gait: (en.b.walkT * 1.6) % 1, t: en.b.walkT, climb }, {
            ...({ porker: PORKER, cow: COW }[en.b.kind]), locomotion: en.b.creature ? locomotion(en.b.kind, mobilityOf(en.b.creature)) : null,
          }));
        }
        if (en.e.phase === 'telegraph') {
          en.telegraphSfxT -= dt;
          if (en.telegraphSfxT <= 0) {
            
            const blow = pound(g.kind, en.blows || 0, en.blowGap || 0, g.x + g.z);
            en.blows = (en.blows || 0) + 1; en.blowGap = blow.gap; en.telegraphSfxT = blow.gap;
            if (!audio.beyond(g.x, g.z)) sfxSheet.play(g.kind === 'duct' ? 'ductRattle' : (g.kind === 'breach' ? 'wallThud' : 'debrisFall'),
              { dest: audio.at(g.x, g.z) || undefined, gain: blow.gain, rate: blow.rate });
          }
          
          
          const sh3 = Math.sin(now * 43) * 0.012 * en.e.k;
          if (en.gm.grille) en.gm.grille.position.x = sh3;
          if (en.gm.cracks) en.gm.cracks.position.x = sh3 * 0.6;
          if (en.gm.tile) {
            en.gm.tile.position.y = -0.03 - en.e.k * 0.08;
            en.gm.tile.rotation.x = 0.04 + en.e.k * 0.10;
            if (Math.random() < 0.25 * en.e.k) throwDebris(g.x, g.z, 0, 0, 1);
          }
        }
        if (en.e.event === 'burst') {
          if (en.b && coopNet) coopNet.entrance(gateMeshes.indexOf(en.gm), en.b.kind, true);
          lightHole(ctx, en.gm);
          burstHole(en.gm);
        }
        if (en.e.event === 'emerged') {
          if (en.b) en.b.entering = false;
          return false;   
        }
        if (en.b) en.b.entering = isProtectedPhase(en.e);
        return true;
      });
    }
    
    for (const gm of gateMeshes) stepHoleFall(gm, dt);
    for (const d of debrisPool) {
      if (!d.live || d.settled) continue;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.dust) {
        d.mesh.material.opacity = Math.max(0, d.mesh.material.opacity - dt * 0.25);
        if (d.mesh.material.opacity <= 0) { d.live = false; d.mesh.visible = false; }
      } else {
        d.vy -= dt * 9;
        d.mesh.rotation.x += dt * 11;   
        if (d.mesh.position.y <= 0.03) {
          d.mesh.position.y = 0.03;
          d.mesh.rotation.x = 0;
          d.settled = true;   
        }
      }
    }

    
    
    
    
    
    
    
    
    
    if (director && !player.dead && !player.away && !player.scripted && deck && deck.exit && !(coopNet && coopNet.told)) {
      const progress = Math.min(1, Math.hypot(player.x - deck.start.x, player.z - deck.start.z)
        / (Math.hypot(deck.exit.x - deck.start.x, deck.exit.z - deck.start.z) || 1));
      lastRouteProgress = progress;
      const herePlan = progressAt(deck, player.x, player.z);
      const gctx = gateMeshes.map((m, gi) => ({
        
        
        
        
        kind: m.gate.kind,
        
        opened: !!m.opened || !!m.gate.scripted || holeIsStaged(m.gate) || openingPending.some((op) => op.gi === gi),
        ahead: progressAt(deck, m.gate.x, m.gate.z) - herePlan,
        dist: Math.hypot(m.gate.x - player.x, m.gate.z - player.z),
      }));
      const r = stepDirector(director, dt, {
        progress, gates: gctx,
        inStruggle: !!player.struggle || sceneRunning() || wallsWait(),
        healthFrac: player.vitals.health / MAX_HEALTH,
      });
      director = r.d;
      
      
      
      
      
      if (r.fire >= 0) {
        if (r.reissue) creatureStats.reissues += 1;
        beginEntrance(r.fire, r.reissue ? r.reissue.species : undefined,
          r.reissue ? r.reissue.creature : undefined);
      }
    }
    
    
    
    
    
    
    openingCooldown = Math.max(0, openingCooldown - dt);
    if (openingPending.length && !player.dead && !player.away && !player.scripted) {
      
      
      
      
      
      
      
      const atLift = liftCar && Math.hypot(player.x - liftCar.x, player.z - liftCar.z) < 7;
      const idx = (inSafe || atLift || player.struggle || entrances.length >= OPENING_FIRE.atOnce || wallsWait()) ? -1
        : openingDue(openingPending, { ...openingView(ctx), cooldown: openingCooldown });
      if (idx >= 0) {
        if (beginEntrance(openingPending[idx].gi, openingPending[idx].species)) holdForTheScreen(ctx, openingPending[idx].at);
        openingPending.splice(idx, 1);
        openingCooldown = OPENING_FIRE.spacing;
      }
    }
    openingPending = openingPending.filter((op) => {
      const gm = gateMeshes[op.gi];
      return gm && !gm.opened;
    });

    
    
    
    const injuredNow = !player.dead && isInjured(player.vitals.health, MAX_HEALTH);
    const dangerNow = !player.dead && isDanger(player.vitals.health, MAX_HEALTH);
    
    
    
    
    
    if (stumbleT >= 0) {
      stumbleT += dt;
      if (stumbleT >= INJURY.stumbleTime) stumbleT = -1;
    }
    if (dangerNow) {
      walkedTotal += lastMoved;
      if (walkedTotal >= stumbleAt && stumbleT < 0) {
        stumbleT = 0;
        stumbleAt = nextStumbleAt(walkedTotal);
      }
    } else {
      
      
      walkedTotal = 0;
      stumbleAt = nextStumbleAt(0);
    }
    const wall = injuredNow && deck ? wallSupport(deck, player.x, player.z) : null;
    const wallTouch = !!wall && wall.dist <= INJURY.touchReach;
    const wallLeanClose = !!wall && wall.dist <= INJURY.leanReach;
    {
      
      
      
      const fx2 = -Math.sin(player.yaw);
      const fz2 = Math.cos(player.yaw);
      const side2 = wall ? (Math.sign(wall.dx * fz2 - wall.dz * fx2) || 1) : 0;
      const rollTarget = (injuredNow && (wallTouch || wallLeanClose)) ? side2 * 0.085 : 0;
      wallRoll += (rollTarget - wallRoll) * Math.min(1, dt * 6);
      injuryDbg = {
        injured: injuredNow,
        wall: wall ? { dist: +wall.dist.toFixed(2), side: side2 } : null,
        touch: wallTouch, leanClose: wallLeanClose,
      };
    }

    
    
    
    
    
    
    
    
    
    const rockAim = !!fight && !fight.dead && fight.boulder === 'hung' && !player.dead && !floor && !!killHorse()
      && Math.hypot(player.x - deck.boulder.x, player.z - deck.boulder.z) < CABLE_REACH;
    
    const aimHere = rockAim ? deck.boulder : (player.dead || floor ? null : pieceAim());
    if (aimHere) {
      aimBearing = Math.atan2(-(aimHere.x - player.x), aimHere.z - player.z);
      if (Math.hypot(camVel.x, camVel.z) < 0.1) {
        player.yaw = steerYaw(player.yaw, aimHere.x - player.x, aimHere.z - player.z, false, dt);
      }
    }
    const bearingTo = (b) => {
      const off = Math.atan2(-(b.x - player.x), b.z - player.z) - player.yaw;
      return Math.atan2(Math.sin(off), Math.cos(off));
    };
    const range = player.weapon.spec?.range ?? 18;
    if (player.dead || player.struggle || floor) target = null;
    const killed = target && !target.alive && target.fallWay ? target : null;
    if (target && (!target.alive || insideWall(target)
      || releases(Math.hypot(target.x - player.x, target.z - player.z), bearingTo(target), range)
      || !clearShot(deck, player, target))) {
      target = null;
    }
    
    if (!player.dead && !player.struggle && !floor) {
      let best = Infinity; const held = target;
      for (const b of birds) {
        if (!b.alive || b.kind === 'horse' || insideWall(b)) continue;
        const d = Math.hypot(b.x - player.x, b.z - player.z);
        if (d > best || farAsleep(b, d) || !outranks(b, held, player) || !acquires(d, bearingTo(b), range, !sprintNow && comesAtHim(b, player)) || !clearShot(deck, player, b)) continue;
        best = d; target = b;
      }
    }
    about = aimHere || floor || kneeling || player.scripted ? null : atHisBack({
      level: deck, player, target, animals: birds, firing: fireHeld, sinceShot: fireT, dx: heldWay ? heldWay.x : 0, dz: heldWay ? heldWay.z : 0, range,
    });
    if (about) player.yaw = steerYaw(player.yaw, about.x - player.x, about.z - player.z, false, dt);
    
    squaring = squaresUp(squaring, player, target, !about && !heldWay && !aimHere && !floor && !kneeling && !hidden
      && !player.dead && !player.struggle && !player.scripted && !blowing(blow) && !(player.staggerT > 0));
    if (squaring) player.yaw = steerYaw(player.yaw, target.x - player.x, target.z - player.z, false, dt);
    
    
    fallen = watchFall(fallen, dt, { killed, target, free: !aimHere && !player.dead && !player.struggle && !floor && !player.scripted && !sprintNow,
      seen: (b) => !releases(Math.hypot(b.x - player.x, b.z - player.z), bearingTo(b), range) });
    aimLatch = stepAimLatch(aimLatch, dt, !player.dead && !floor && (!!target || !!aimHere || !!fallen));
    
    const aimed = target || fallen?.b;
    let over = aimLatch.up ? gunRaise : 0;
    if (aimHere) over = aimHere.y ? Math.min(0.95, Math.atan2(aimHere.y - 1.3, Math.max(0.3, Math.hypot(aimHere.x - player.x, aimHere.z - player.z)))) : 0;
    else if (aimed) {
      over = gunDip(Math.hypot(aimed.x - player.x, aimed.z - player.z),
        aimed.alive ? (aimLowNow ? legAimHeight(aimed.kind) : centreMassHeight(aimed.kind)) * bodyHeightOf(aimed.kind) : 0.25, sideOn);
    }
    gunRaise += (over - gunRaise) * Math.min(1, dt * 8);
    
    
    const pulled = fireHeld || Math.min(fireT, clickT) < AIM_LATCH.dropDelay;   
    const wary = !aimLatch.up && !blowing(blow) && !sprintNow && !player.scripted && isBoss && fight && !fight.dead && fight.meet?.phase !== 'wait'
      ? waryOf(player, birds.find((b) => b.kind === 'horse')) : null;
    gunYaw = waistTo(gunYaw, player, aimLatch.up && !blowing(blow) ? aimHere || aimed || undefined : (pulled ? null : wary), dt);
    const gunWay = rightOf(facingOf(player.yaw + gunYaw));
    sideOn = sideOnTo(sideOn, {
      up: (aimLatch.up || !!wary) && !blowing(blow), upright: camera.aspect < 1 && !splitOn, over: gunRaise,
      side: (camEye.x - player.x) * gunWay.x + (camEye.z - player.z) * gunWay.z,
    }, dt);
    gunLatch = stepAimLatch(gunLatch, dt, !player.dead && !player.struggle && !floor && !kneeling && !hidden
      && gunWanted({ aimed: aimLatch.up || !!wary, firing: fireHeld, sinceShot: Math.min(fireT, clickT) }));

    
    if (player.struggle || player.dead || floor || hidden) dropBlow(blow);
    if (blowing(blow) && !blow.landed && blow.at?.alive) { const to = squareTo(player, blow.at); player.yaw = steerYaw(player.yaw, to.x, to.z, false, dt); }
    if (stepBlow(blow, dt)) blowLands(now);
    
    fireT += dt; clickT += dt;
    kickT += dt;
    reachT += dt;
    flinchT += dt;
    
    
    tickWeapon(player.weapon, wallDt);
    
    
    
    
    if (player.struggle || player.dead || floor) { if (cancelReload(player.weapon)) weaponSfx.dropReload(); }
    else {
      const rl = stepReload(player.weapon, wallDt);
      if (rl.done) {
        if (!weaponSfx.reloaded(player.weapon.id)) sfxSheet.play('settle', { gain: 0.8, rate: 1.15 });
        hud.msg(rl.loaded >= player.weapon.spec.magazine ? 'RELOADED' : `${rl.loaded} LOADED`);
        actCardT = 1.6;
      }
    }
    aimLowNow = aimLow || aimLowToggle || keys.has('ControlLeft') || keys.has('KeyQ') || !!padEv?.aimLow;
    
    
    
    
    const trigFree = !watching && (!player.struggle || player.weapon.spec?.breaksGrapple) && !player.dead && !floor && !hidden;
    
    
    if (!trigFree) dropClicks(trigger);
    if (!trigFree && player.struggle) hushTrigger(trigger);   
    const mayFire = trigFree && !(trigger.hush > 0) && (fireHeld || trigger.clicks > 0);
    
    
    
    
    
    
    if (mayFire && emptyTrigger(player.weapon) === 'reload') {
      dropClicks(trigger);
      doReload();
    } else if (mayFire && !canFire(player.weapon) && player.weapon.ammo <= 0) {
      
      
      
      
      
      const loading = player.weapon.reloading > 0;
      const near = blowTarget(player, player.yaw, birds, { open: strikeable, extra: 0.4, all: true });
      if (loading && !near) dropClicks(trigger);
      else if (Math.min(fireT, clickT) > Math.min(0.4, 1 / (player.weapon.spec?.fireRate ?? 1.6))) {
        
        const first = blow.t > 3;
        if (startBlow(blow, near)) {
          dropClicks(trigger);
          if (first && !loading) { if (!weaponSfx.empty(player.weapon.id)) dryClickSfx(); }
          weaponSfx.shot(BLOW.id);
          clickT = 0; if (!loading) { hud.msg('NO BOLTS'); actCardT = 1.2; }
        }
      }
    }
    
    
    const feelNow = feelOf(player.weapon.id);
    if (fireHeld && trigFree && feelNow.rumble > 0 && player.weapon.ammo > 0) {
      shake = Math.max(shake, feelNow.rumble * 0.22);
    }
    
    
    
    
    const pull = trigFree ? stepTrigger(trigger, player.weapon, wallDt) : { fire: false, click: false };
    
    weaponSfx.running(player.weapon.id, pull.fire
      || (fireHeld && trigFree && player.weapon.ammo > 0 && !(player.weapon.reloading > 0)));
    if (pull.fire) {
      fire(player.weapon, { click: pull.click });
      
      
      
      
      
      
      
      if (coopNet && coopNet.active) {
        coopNet.reportShot({ from: [player.x, player.z], yaw: player.yaw, wid: player.weapon.id });
      }
      fireStats.shots += 1;
      if (pull.click) fireStats.clickShots += 1; else fireStats.holdShots += 1;
      if (player.struggle && player.weapon.spec?.breaksGrapple) {
        
        
        const gb = player.latchedBy;
        if (gb) {
          gb.latched = false;
          gb.kick = 0.6;
          gb.stagger = Math.max(gb.stagger || 0, 0.9);
        }
        player.latchedBy = null;
        player.struggle = null;
        endGrapple(player.vitals);
      }
      
      
      
      shotEnd = null;
      
      
      
      if (!weaponSfx.shot(player.weapon.id)) shotSfx();
      shotFlash = 0.06;
      lastFlashAt = now;
      fireT = 0;
      
      
      
      if (!rideIsQuiet()) say(barks, 'firstShot');   

      
      
      
      
      
      
      
      
      if (isBoss && fight && fight.boulder === 'hung') {
        const b0 = deck.boulder;
        if (atCable(player, player.yaw, b0)) {
          if (!coopNet || !coopNet.told) cutRock(player, player.yaw);
          shotEnd = [b0.x, ARENA.boulderHeight + ARENA.boulderR + 0.2, b0.z];   
        }
      }
      const inHatch = shootPiece(player, player.yaw);   
      if (inHatch) {
        shotEnd = inHatch;
        impacts.burst(...inHatch, { x: -Math.sin(player.yaw), z: Math.cos(player.yaw) });
        if (!weaponSfx.hit('flesh', player.weapon.id, inHatch[0], inHatch[2])) hitSfx();
      }
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const lowNow = aimLowNow;
      const muzzleY = lowNow ? 0.62 : 1.30;
      
      
      
      
      const SHOT_OVERSHOOT = 1.8;
      const aimDrop = lowNow ? 1.0 : 0.30;
      let lastAimYaw = player.yaw;
      
      
      
      
      
      let targetsLeft = player.weapon.spec?.targets ?? 1;
      let aimNoted = false;
      
      
      
      
      
      
      const shotOrder = (coopNet && coopNet.told) ? [] : [...birds].sort((p, q) => (
        Math.hypot(player.x - p.x, player.z - p.z) - Math.hypot(player.x - q.x, player.z - q.z)));
      for (const b of shotOrder) if (hearsShot(deck, player, b)) { b.anim = { ...b.anim, state: 'alert', t: 0 }; b.notBefore = 0; }
      for (const b of shotOrder) {
        
        
        
        if (!b.alive || !b.creature) continue;
        const dx = player.x - b.x; const dz = player.z - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist > (player.weapon.spec?.range ?? 18)) continue;
        
        const fx = dx / dist; const fz = dz / dist;
        const rx = fz; const rz = -fx;                 
        const bh = { porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M }[b.kind] ?? CHICKEN_H;
        const toLocal = boltFrame(b, player);   
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        const aimAt = lowNow ? legAimHeight(b.kind) : centreMassHeight(b.kind);
        const tipY = aimAt * bh;
        void aimDrop;
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        let aimX = b.x;
        let aimZ = b.z;
        if (lowNow) {
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          const gone = new Set(statusOf(b.creature).severedLimbs || []);
          const cand = [];
          for (const [id, sgn] of [['leg-l', -1], ['leg-r', 1]]) {
            if (gone.has(id)) continue;
            const lx = b.x + rx * sgn * 0.062 * bh;
            const lz = b.z + rz * sgn * 0.062 * bh;
            let d = Math.atan2(-(lx - player.x), lz - player.z) - player.yaw;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            cand.push({ lx, lz, err: Math.abs(d) });
          }
          if (cand.length) {
            cand.sort((p, q) => p.err - q.err);
            aimX = cand[0].lx;
            aimZ = cand[0].lz;
          }
        }
        
        
        
        
        
        if (!aimNoted && (!target || b === target)) {
          aimNoted = true;
          lastAimPoint = { x: aimX, y: tipY, z: aimZ, kind: b.kind, bodyHeight: bh, mode: lowNow ? 'low' : 'centre', acquired: !!target, dist };
        }
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        const own = aimedAt(b, target, { off: bearingTo(b), targets: player.weapon.spec?.targets ?? 1 });
        if (!own && !b.entering && !clearShot(deck, player, b)) continue;
        const aimYaw = own ? Math.atan2(-(aimX - player.x), aimZ - player.z)
          : (target ? Math.atan2(-(target.x - player.x), target.z - player.z) : player.yaw);
        
        
        
        
        lastAimYaw = aimYaw;
        const hit = resolveHit(
          b.creature,
          toLocal(player.x, muzzleY, player.z),
          
          
          
          
          
          
          
          
          
          
          
          
          
          toLocal(
            player.x - Math.sin(aimYaw) * dist * SHOT_OVERSHOOT,
            muzzleY + (tipY - muzzleY) * SHOT_OVERSHOOT,
            player.z + Math.cos(aimYaw) * dist * SHOT_OVERSHOOT,
          ),
        );
        if (!hit) continue;
        
        
        
        
        applyDamage(b.creature, hit.id,
          player.weapon.spec?.limbDamage ?? WEAPONS.boltDriver.limbDamage);
        
        
        
        
        
        if ((player.weapon.spec?.burnDps ?? 0) > 0 && hit.id !== 'torso') {
          b.burn = {
            left: player.weapon.spec.burnSeconds,
            dps: player.weapon.spec.burnDps,
            limb: hit.id,
          };
        }
        
        
        
        
        
        
        
        
        const boltX = -Math.sin(aimYaw);
        const boltZ = Math.cos(aimYaw);
        
        
        
        
        
        
        if (b.anim) {
          b.anim = hitReact(
            b.anim,
            b.kind,
            hit.id,
            player.weapon.spec?.stagger ?? WEAPONS.boltDriver.stagger,
            Math.atan2(boltX * rx + boltZ * rz, boltX * fx + boltZ * fz),
          );
          if (b.anim.react) {
            creatureStats.flinches += 1;
            if (b.anim.react.interrupted) creatureStats.interrupts += 1;
            
            if (b.anim.react.woke) { b.notBefore = 0; b.fatigue = createFatigue(b.kind); }
          }
        }
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        hitStopNow(feelNow.hitStop);
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        if (feelNow.knockback > 0) {
          const mass = (SHOVE_M[b.kind] ?? SHOVE_M.chicken) / SHOVE_M.chicken;
          const metres = feelNow.knockback * mass * shoveShare(b.anim);   
          b.knock = { x: boltX, z: boltZ, left: metres, total: metres, moved: 0 };
        }
        reticHitT = 0;
        let ownHit = false;
        {
          const at = audio.at(b.x, b.z);
          
          ownHit = weaponSfx.hit('flesh', player.weapon.id, b.x, b.z);
          if (at && !ownHit) sfxSheet.play('hitCrack', { dest: at, gain: 0.8, rate: 0.95 + Math.random() * 0.1 });
          
          hurtSfx.cry(b, now, !statusOf(b.creature).alive, !!b.anim?.react?.braced);
        }

        
        
        
        
        
        
        
        const hy = (hit.z ?? 0.5) * bh;
        
        shotEnd = [b.x, Math.max(0.1, hy), b.z];
        impacts.burst(
          b.x, Math.max(0.1, hy), b.z,
          { x: -Math.sin(aimYaw), z: Math.cos(aimYaw) },
        );
        if (!ownHit) meatSfx(b.x, b.z);
        
        
        if (decals) decals.put(b.x, b.z, bh * SPATTER, 0.15);
        hitCount += 1;
        fireStats.hits += 1;
        
        
        shake = Math.max(shake, 0.16);

        const st = statusOf(b.creature);
        
        
        
        
        
        if (!st.alive) {
          maybeBleedOut(b, bh,
            (hit.id === 'leg-l') ? -1 : 1);   
        }
        
        
        
        
        
        targetsLeft -= 1;
        if (targetsLeft <= 0) break;
      }

      
      
      
      
      
      
      
      
      
      
      if (fireT === 0) {
        const muzzle = [
          player.x - Math.sin(player.yaw) * 0.34,
          lowNow ? 0.72 : 1.16 + 0.55 * Math.sin(Math.max(0, gunRaise)),
          player.z + Math.cos(player.yaw) * 0.34,
        ];
        if (!shotEnd) {
          
          
          
          
          
          
          const range = player.weapon.spec?.range ?? 18;
          const dirX = -Math.sin(lastAimYaw);
          const dirZ = Math.cos(lastAimYaw);
          let d = 0.4;
          let wallAt = null;
          
          
          const boss = isBoss ? birds.find((b) => b.kind === 'horse') : null;
          const hide = boltOnHide(player, { x: dirX, z: dirZ }, boss?.circles, range);
          const reach = hide ? hide.d : range;
          while (d < reach) {
            const px = player.x + dirX * d;
            const pz = player.z + dirZ * d;
            if (!insideLevel(deck, px, pz, 0.02)) { wallAt = [px, pz, d]; break; }
            d += 0.22;
          }
          if (wallAt) {
            
            
            
            const bx = player.x + dirX * (wallAt[2] - 0.22);
            const bz = player.z + dirZ * (wallAt[2] - 0.22);
            const acrossX = Math.abs(wallAt[0] - bx) > Math.abs(wallAt[1] - bz);
            const n = acrossX
              ? { x: dirX > 0 ? -1 : 1, z: 0 }
              : { x: 0, z: dirZ > 0 ? -1 : 1 };
            const wy = muzzle[1] + (0.02 * (Math.random() - 0.5));
            shotEnd = [wallAt[0], wy, wallAt[1]];
            if (ricochets) { ricochets.burst(wallAt[0], wy, wallAt[1], { x: dirX, z: dirZ }, n); shotStats.ricochets += 1; }
            if (!weaponSfx.hit('metal', player.weapon.id, wallAt[0], wallAt[1])) ricochetSfx(wallAt[0], wallAt[1]);
          } else {
            shotEnd = [player.x + dirX * reach, muzzle[1], player.z + dirZ * reach];
            if (hide) {
              if (ricochets) { ricochets.burst(shotEnd[0], shotEnd[1], shotEnd[2], { x: dirX, z: dirZ }, hide.n); shotStats.ricochets += 1; }
              if (!weaponSfx.hit('metal', player.weapon.id, shotEnd[0], shotEnd[2])) ricochetSfx(shotEnd[0], shotEnd[2]);
            }
          }
          
          
          onShotWorld(muzzle, { x: dirX, z: dirZ }, wallAt || hide ? shotEnd : null);
        }
        
        const out = shotEnd ? Math.max(0.34, Math.min(MUZZLE_OUT, Math.hypot(shotEnd[0] - player.x, shotEnd[2] - player.z) - 0.2)) : MUZZLE_OUT;
        const bent = stoop(sideOn, gunRaise);
        const fore = out * Math.cos(gunRaise) + STOOP.out * bent;   
        const tip = [player.x - Math.sin(player.yaw + gunYaw) * fore, MUZZLE_UP + out * Math.sin(gunRaise) + STOOP.up * bent, player.z + Math.cos(player.yaw + gunYaw) * fore];
        if (tracers) { tracers.fire(tip, shotEnd); shotStats.bolts += 1; }
        
        if (swingers.length && shotEnd) swingStats.shot += shotPastSwingers(swingers, muzzle[0], muzzle[2], shotEnd[0], shotEnd[2]);
        
        
        if (feelNow.shell) { casings.eject([muzzle[0], MUZZLE_UP + 0.34 * Math.sin(gunRaise), muzzle[2]], player.yaw); fireStats.shells += 1; }
      }
    }

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    

    
    
    
    
    
    
    for (const b of birds) {
      if (!b.burn) continue;
      if (!b.alive) { if (b.flame) b.flame.visible = false; b.burn = null; continue; }
      b.burn.left -= dt;
      applyDamage(b.creature, b.burn.limb, b.burn.dps * dt);
      const bh2 = { porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M }[b.kind] ?? CHICKEN_H;
      
      
      if (!b.flame) {
        b.flame = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.09),
          new THREE.MeshBasicMaterial({ color: 0xff9a3d }));
        scene.add(b.flame);
      }
      b.flame.visible = Math.random() > 0.15;
      b.flame.position.set(b.x + (b.burn.limb === 'leg-l' ? -0.05 : 0.05) * bh2, bh2 * 0.28, b.z);
      b.flame.scale.setScalar(0.8 + Math.random() * 0.5);
      const stB = statusOf(b.creature);
      if (!stB.alive) {
        
        
        maybeBleedOut(b, bh2, b.burn.limb === 'leg-l' ? -1 : 1);
      } else if ((stB.severedLimbs || []).includes(b.burn.limb)) {
        
        b.burn = null; b.flame.visible = false;
      }
      if (b.burn && b.burn.left <= 0) { b.burn = null; b.flame.visible = false; }
    }

    
    
    
    creatureStats.crawling = 0;
    const men = huntable(nowMs);
    for (const b of birds) {
      
      
      
      
      
      
      
      
      
      
      
      
      if (coopNet && coopNet.told) { puppetCreature(b, dt, now); continue; }
      
      
      
      
      
      
      
      
      
      
      
      if (b.retreat && b.retreat.phase !== 'approach') {
        b.retreat = stepRetreat(b.retreat, dt, b);
        
        const way = gateMeshes[b.retreat.gateIndex];
        if (way && !way.opened) { burstHole(way); if (coopNet) coopNet.entrance(b.retreat.gateIndex, b.kind, true); }
        const at = retreatAt(b.retreat);
        b.x = at.x; b.z = at.z;
        b.entering = true;
        b.mesh.position.set(b.x, 0, b.z);
        squeeze(b.mesh, b.retreat.gate, 1 - (b.retreat.w ? b.retreat.w.k : 0));
        if (b.retreat.event === 'gone') {
          
          
          
          
          b.mesh.visible = false;
          if (b.shade) b.shade.visible = false;
          b.alive = false;
          b.entering = false;
          const gm = gateMeshes[b.retreat.gateIndex];
          if (gm) gm.opened = true;
          creatureStats.retreats += 1;
          
          
          
          
          
          director = returnToDirector(director, {
            species: b.kind,
            gateIndex: b.retreat.gateIndex,
            progress: lastRouteProgress,
            creature: b.creature,
          });
          b.retreat = null;
        }
        continue;
      }
      
      
      
      
      if (b.entering) continue;
      
      
      
      
      if (b.apparition) continue;
      keepClear(b);

      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      if (b.latched && ride && carIsSafe(ride, liftCar, player.x, player.z)) {
        b.latched = false;
        b.cool = 1.2;
        if (player.latchedBy === b) player.latchedBy = null;
        player.struggle = null;
        keepClear(b);
      }

      
      
      
      
      
      
      if (!b.alive && b.dying !== undefined && b.dying < DEATH_LIE) {
        b.dying += dt;
        const u = Math.min(1, b.dying / DEATH_FALL);
        
        
        const fall = u * u;
        
        
        
        
        
        let tip = fall * (Math.PI / 2);
        
        
        
        if (u < 1) {
          const tw = Math.exp(-u * 5) * Math.sin(u * 34) * 0.10;
          tip += tw * (1 - u);
          
          
          
          
          
          const dtw = deathTwitch(u, b.anim ? b.anim.seed : 0);
          const kickLeg = b.rig.named[dtw.side < 0 ? 'legL' : 'legR'];
          if (kickLeg && kickLeg.visible) kickLeg.rotation.y = dtw.legKick;
          const spasmAxis = b.rig.cfg === CHICKEN_RIG_CFG ? 'x' : 'y';
          const wing = b.rig.named.wingL || b.rig.named.armL || b.rig.named.tentacleL;
          if (wing && wing.visible) wing.rotation[spasmAxis] = -dtw.wingSpasm;
        }
        
        if (limpShare(u) > 0) for (const [name, part] of Object.entries(b.rig.named)) {
          const loose = limpShare(u) * Math.min(1, dt * 9); if (!slack(name) || !part.visible) continue;
          if (/\d$/.test(name)) part.quaternion.slerp(NO_TURN, loose); else dropArm(b, part, loose);   
        }
        FALL_AXIS.fromArray(toppleAxis(b.fallWay));
        b.mesh.quaternion.copy(FALL_TURN.setFromAxisAngle(FALL_AXIS, tip)).multiply(b.fallFrom);
        b.mesh.position.set(b.x - b.fallWay.x * b.fallWay.slide * fall, Math.max(0, Math.sin(tip)) * b.fallGirth - fall * 0.03, b.z - b.fallWay.z * b.fallWay.slide * fall);
        if (b.shade) {
          
          b.shade.visible = true;
          const k = 1 + fall * 0.5;
          const base = (b.kind === 'horse' ? 1.15 : 0.62)
            * ({ porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M, horse: HORSE_HEIGHT_M }[b.kind] ?? CHICKEN_H);
          b.shade.position.set(b.x + b.fallWay.x * fall * base * 0.7, 0.02, b.z + b.fallWay.z * fall * base * 0.7);
          b.shade.scale.set(base * k, 1, base * k);
          b.shade.material.opacity = 0.44 * (1 - fall * 0.35);
        }
        
        
        const left = DEATH_LIE - b.dying;
        if (left < 0.6) {
          const a = Math.max(0, left / 0.6);
          b.mesh.visible = a > 0.02;
          if (b.shade) b.shade.material.opacity *= a;
        }
        if (b.dying >= DEATH_LIE) {
          b.mesh.visible = false;
          if (b.shade) b.shade.visible = false;
        }
        continue;
      }
      
      
      if (!b.alive && b.down) {
        fight = stepBossFight(fight, dt).fight;
        layHorse(b, fight.boulderT);
        continue;
      }
      if (!b.alive) continue;

      
      if (b.kick > 0) { flyOff(b, dt); continue; }
      
      
      const man = preyOf(b.kind === 'horse' ? runView(b) : b, men);
      const quarry = man && !man.me ? man : player;
      b.quarry = man ? man.id : null;
      const held = quarry === player ? !!player.struggle : man.held;
      const dx = quarry.x - b.x; const dz = quarry.z - b.z;
      const dist = Math.hypot(dx, dz);
      const ear = quarry === player ? dist : Math.hypot(player.x - b.x, player.z - b.z);   
      
      
      
      
      
      
      
      
      const frozenNow = !!(b.anim && (b.anim.hitStopT || 0) > 0);
      const cdt = frozenNow ? wallDt : dt;
      
      
      
      
      
      const mob = b.creature ? mobilityOf(b.creature) : 1;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const loco = b.creature ? locomotion(b.kind, mob) : null;
      if (loco && (loco.mode === 'crawl' || loco.mode === 'drag')) creatureStats.crawling += 1;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      if (b.creature && b.alive && !(b.anim && b.anim.dying) && !statusOf(b.creature).alive) {
        maybeBleedOut(b, bodyHeightOf(b.kind), Math.random() < 0.5 ? -1 : 1);
      }
      
      
      
      
      b.locoMode = loco ? loco.mode : undefined;

      
      
      
      
      
      if (b.latched && b.anim.state !== 'latched') { b.anim.state = 'latched'; b.anim.t = 0; }
      
      
      else if (!b.latched && b.anim.state === 'latched' && !player.dead) { b.anim.state = 'recover'; b.anim.t = 0; }
      const prof = b.kind === 'porker' ? PORKER : (b.kind === 'cow' ? COW : undefined);
      
      
      
      
      
      
      if (b.kind === 'horse' && fight) {
        const step = stepBossFight(fight, dt, {
          dist,
          metres: bossMoved,
          dragged: b.dragged,
          toBoulder: Math.hypot(b.x - deck.boulder.x, b.z - deck.boulder.z),
        });
        fight = step.fight;
        
        const met = stepMeet(fight.meet, dt, { dist, ammo: player.weapon.ammo });
        fight.meet = met.meet;
        if (met.event) fight.event = met.event;
        if (met.meet) step.speed = 0;
        if (met.meet) b.yaw = Math.atan2(dx, dz);
        bossHorseSpeed = step.speed;
        bossMoved = 0;

        bossSpeaks(b, step.blown, ear);

        
        
        b.yaw = b.yaw ?? Math.atan2(dx, dz);
        let to = null;
        if (!fight.dead && step.speed > 0 && !player.dead && (man || !men || !men.length)) {   
          to = chargeHorse(b, { x: quarry.x, z: quarry.z, down: quarry === player && !!floor }, dt, step.speed, arenaPillars, (p) => pushOutOfPillars(arenaPillars, p, BOSS_HORSE.girth));
          
          
          bossMoved = to.metres;
          b.x = to.x; b.z = to.z; b.yaw = to.yaw; b.back = to.back; b.gather = to.gather; b.run = to.run; b.stood = to.stood; b.line = to.line;
        }
        
        let drag = null; b.dragged = 0;
        if (step.blown && !fight.dead && fight.boulder !== 'falling' && !player.dead && !(quarry === player && floor) && (man || !men || !men.length)) {
          drag = dragHorse(b, quarry, dt, { since: BOSS_HORSE.giveUpSeconds - fight.fatigue.givenUpFor, toRock: Math.hypot(b.x - deck.boulder.x, b.z - deck.boulder.z) },
            arenaPillars, (p) => pushOutOfPillars(arenaPillars, p, BOSS_HORSE.girth));
          b.x = drag.x; b.z = drag.z; b.yaw = drag.yaw; b.dragged = drag.moved; b.back = 0; b.run = 0; b.line = null; b.gather = BOSS_CHARGE.up;   
        }
        
        
        
        let pace = dt > 0 && to ? Math.min(step.speed, Math.abs(to.moved) / dt) : (drag && dt > 0 ? drag.moved / dt : 0);
        if (player.dead && !fight.dead) {
          const s = b.offTo && !step.blown ? stepToSpot(b, b.offTo, frozenNow ? 0 : dt) : null;
          if (s) { b.x += s.x; b.z += s.z; }
          pace = s ? DEATH_CLEAR_MPS : 0;
        }
        
        
        
        
        if (to) for (const m of inItsWay(b, men, man, to.run)) trampled(b, m, now);
        if (to && to.blow && b.cool <= 0) {
          b.cool = 1.6;
          b.run = 0;
          trampled(b, man, now);
        }
        b.cool -= dt;

        drawHorse(b, to ? to.moved : (drag ? drag.moved : 0), pace, dt, now);
        continue;
      }

      
      
      
      
      
      
      
      
      
      
      const unseen = (quarry === player && (player.dead || inSafe || !!floor
        || (hidden && b.anim.state !== 'stalk' && b.anim.state !== 'strike' && b.anim.state !== 'windup')))
        
        
        
        
        
        
        || (b.notBefore > 0 && b.anim.state === 'dormant' && progressAt(deck, quarry.x, quarry.z) < b.notBefore);

      
      
      
      
      
      
      
      if (!unseen) b.lastSeen = { x: quarry.x, z: quarry.z };

      
      
      
      
      if (!b.fatigue) b.fatigue = createFatigue(b.kind);
      const chasing = !unseen && b.anim.state !== 'dormant' && !b.latched;
      b.fatigue = tickFatigue(b.fatigue, dt, {
        pursuing: chasing,
        metres: Math.hypot(b.x - (b.lastX ?? b.x), b.z - (b.lastZ ?? b.z)),
      });
      b.lastX = b.x; b.lastZ = b.z;

      
      
      
      
      
      
      
      
      
      
      const posted = ambushOpts(prof || {}, b.anim, !!b.posted);
      const r = stepChicken(b.anim, cdt, unseen ? 1e6 : wayTo(deck, b, quarry), {
        ...posted,
        
        
        
        
        locomotion: loco,
        legsLost: (mob && typeof mob === 'object') ? mob.legsLost : 0,
        giveUp: b.fatigue.gaveUp,
        
        mayTake: b.cool <= 0 && !(quarry === player && player.vitals.breather > 0),
      });
      b.anim = r.anim;
      
      
      if (b.posted && b.anim.state === 'stalk') { b.posted = false; creatureStats.ambushes += 1; }
      
      
      
      
      
      if (r.event === 'down') {
        b.deathDrop = loco ? loco.heightScale : 1;
        creatureDeath(b, b.bleedBh ?? CHICKEN_H, b.fallSide ?? 1);
        continue;
      }
      
      
      if (r.event === 'giveup') b.lastSeen = null;

      
      const voice = b.kind === 'chicken' ? chickVoice : porkVoice;
      if (r.event) voice(b, r.event === 'recover' ? 'idle' : r.event, ear);

      
      
      b.idleIn -= dt;
      if (b.idleIn <= 0) {
        b.idleIn = 3 + Math.random() * 7;
        if (b.anim.state === 'dormant' && ear < 30) voice(b, 'idle', ear);
      }

      
      
      
      
      
      const seek = (unseen && b.lastSeen) ? b.lastSeen : (unseen ? null : quarry);
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      if (!isBoss && !b.retreat && b.creature && !b.entering
        && shouldRetreat(statusOf(b.creature), b.anim, { latched: b.latched })) {
        const g = nearestGate(
          gateMeshes.map((m) => ({ ...m.gate, opened: !!m.opened || holeIsStaged(m.gate) })),
          b,
        );
        if (g && !g.gate.opened) { b.retreat = createRetreat(g.index, g.gate); voice(b, 'hurt', ear); }
      }
      
      
      
      
      
      
      
      
      
      
      let aim;
      if (b.retreat) {
        aim = retreatWaypoint(b.retreat.gate);
      } else if (seek && !isBoss && seek === quarry) {
        const partner = nearestPartner(b, quarry);
        const fw = flankWaypoint(deck, b, partner, quarry, {
          hand: b.anim.seed < 0.5 ? 1 : -1,
          committed: !!b.flanking,
        });
        b.flanking = fw.phase === 'flank';
        if (b.flanking) creatureStats.flanks += 1;
        aim = fw;
      } else {
        aim = (seek && !isBoss) ? chaseWaypoint(deck, b, seek) : seek;
      }
      if (!b.retreat && !isBoss) aim = byTheDoor(deck, b, aim);   
      const sdx = aim ? aim.x - b.x : 0;
      const sdz = aim ? aim.z - b.z : 0;
      const sdist = Math.hypot(sdx, sdz);
      const toTarget = seek ? Math.hypot(seek.x - b.x, seek.z - b.z) : 0;
      
      
      
      
      
      
      
      const reeling = !!(b.knock && b.knock.left > 0);
      if (reeling && !frozenNow && !b.latched) {
        const s = Math.min(b.knock.left, (b.knock.total / KNOCK_SECONDS) * dt);
        b.knock.left -= s;
        if (!b.entering && insideLevel(deck, b.x, b.z, 0)) {
          const n = moveInLevel(deck, b, b.knock.x * s, b.knock.z * s, CREATURE_PAD, solidProps);
          b.knock.moved += Math.hypot(n.x - b.x, n.z - b.z);
          b.x = n.x; b.z = n.z;
          keepClear(b);
          fireStats.knockbackMax = Math.max(fireStats.knockbackMax, b.knock.moved);
        }
      }
      
      
      
      
      const stop = Math.max(crowdStop(b.kind, held, !unseen), b.queue || 0);   
      const walking = b.retreat
        ? (b.retreat.phase === 'approach' && sdist > 0.01)
        
        
        : (seek && toTarget > stop && sdist > 0.01);
      if (!b.latched && !player.dead && r.speed !== 0 && walking && !reeling) {
        
        
        
        
        
        const move = Math.min(r.speed * cdt, b.retreat ? Infinity : toTarget - stop);
        let stepX = (sdx / sdist) * move;
        let stepZ = (sdz / sdist) * move;
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        if ((b.wedgeUntil || 0) > now) {
          const px = -stepZ * b.wedgeSide;
          const pz = stepX * b.wedgeSide;
          stepX = (stepX + px * 2) / 3;
          stepZ = (stepZ + pz * 2) / 3;
        }
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        if (b.entering || !insideLevel(deck, b.x, b.z, 0)) {
          b.x += stepX;
          b.z += stepZ;
        } else {
          const n = moveInLevel(deck, b, stepX, stepZ, CREATURE_PAD, solidProps);
          if (wedged(b, Math.hypot(n.x - b.x, n.z - b.z), move, sdist, cdt) && (b.wedgeUntil || 0) <= now) {   
            b.wedgeUntil = now + CREATURE_SIDLE_S;
            b.wedgeSide = b.wedgeSide === 1 ? -1 : 1;
            b.wedgeFor = 0;
          }
          b.x = n.x;
          b.z = n.z;
        }
        keepClear(b);
      }
      
      
      
      const inFists = men ? heldNear(b, men) : null;
      const heldMan = inFists && !inFists.me ? inFists : (player.struggle ? player : null);
      if (heldMan && !b.latched && !b.entering && !player.dead && !reeling
        && (b.kind === 'chicken' || b.kind === 'porker' || b.kind === 'cow')) {
        const cdtC = frozenNow ? 0 : dt;
        const back = crowdBackoff(b, heldMan, crowdStop(b.kind, true), cdtC);
        
        const lb = heldMan === player ? player.latchedBy : birds.find((q) => q.latched && q.latchTo === heldMan.id);
        const side = lb && lb !== b && lb.alive ? crowdSidestep(b, heldMan, lb, b.kind, lb.kind, cdtC) : null;
        const out = back || side ? { x: (back ? back.x : 0) + (side ? side.x : 0), z: (back ? back.z : 0) + (side ? side.z : 0) } : null;
        if (out) {
          const n = insideLevel(deck, b.x, b.z, 0)
            ? moveInLevel(deck, b, out.x, out.z, CREATURE_PAD, solidProps) : { x: b.x + out.x, z: b.z + out.z };
          const was = Math.hypot(b.x - heldMan.x, b.z - heldMan.z);
          b.x = n.x; b.z = n.z;
          
          
          const slide = back ? crowdRingSlide(b, heldMan, lb && lb !== b && lb.alive ? lb : null,
            Math.hypot(b.x - heldMan.x, b.z - heldMan.z) - was, Math.hypot(back.x, back.z), cdtC) : null;
          if (slide) {
            const m = insideLevel(deck, b.x, b.z, 0)
              ? moveInLevel(deck, b, slide.x, slide.z, CREATURE_PAD, solidProps) : { x: b.x + slide.x, z: b.z + slide.z };
            b.x = m.x; b.z = m.z;
          }
          keepClear(b);
        }
      }
      
      if (!player.dead && !heldMan && !b.latched && !b.entering && !reeling && !b.retreat && b.kind !== 'horse' && b.anim.state !== 'dormant') {
        const gunSide = rightOf(facingOf(player.yaw + gunYaw));
        const upright = camera.aspect < 1 && !splitOn;
        const s = crowdApart(b, quarry, nearestPartner(b, quarry), frozenNow ? 0 : dt,
          Math.sign((camEye.x - player.x) * gunSide.x + (camEye.z - player.z) * gunSide.z) || 1, upright ? SPREAD.tall : SPREAD.share, upright,
          (p) => behindTall(camEye, p, solidProps));   
        if (s && insideLevel(deck, b.x, b.z, 0)) {
          const n = moveInLevel(deck, b, s.x, s.z, CREATURE_PAD, solidProps);
          apartBlocked(b, Math.hypot(n.x - b.x, n.z - b.z), Math.hypot(s.x, s.z), dt);
          b.x = n.x; b.z = n.z;
          keepClear(b);
        }
      } else b.queue = 0;
      
      
      if (player.dead && lastLine && !b.entering && !reeling
        && (b.kind === 'chicken' || b.kind === 'porker' || b.kind === 'cow')) {
        if (!b.offTo && gapTo(b, lastLine) < reachOf(b.kind)) standOff(b);
        const s = b.offTo ? stepToSpot(b, b.offTo, frozenNow ? 0 : dt) : null;
        if (s) {
          const n = insideLevel(deck, b.x, b.z, 0)
            ? moveInLevel(deck, b, s.x, s.z, CREATURE_PAD, solidProps) : { x: b.x + s.x, z: b.z + s.z };
          b.x = n.x; b.z = n.z;
          keepClear(b);
        }
      }

      
      
      
      
      if (b.retreat) {
        b.retreat = stepRetreat(b.retreat, dt, b);
        if (b.retreat.event === 'withdraw') voice(b, 'hurt', ear);
      }
      
      
      
      
      
      
      
      if (ride && carIsSafe(ride, liftCar, quarry.x, quarry.z)) continue;
      
      const canHave = man && !man.me ? !man.held && coopNet.partnerGrace(nowMs) <= 0
        : !player.struggle && !floor && player.vitals.breather <= 0;
      if (r.canLatch && !b.latched && !player.dead && canHave && b.cool <= 0
        && !(coopNet && coopNet.watching)) {
        
        
        
        
        
        
        
        
        if (man && !man.me) {
          b.latched = true;
          b.latchTo = man.id;
          man.held = true;   
          coopNet.grab(b.latchTo, birds.indexOf(b));
          b.cool = 1.2;
          continue;
        }
        b.latched = true;
        b.latchTo = coopNet && coopNet.session ? coopNet.session.id : null;
        if (coopNet && coopNet.active && !coopNet.told) coopNet.grab(b.latchTo, birds.indexOf(b));
        player.latchedBy = b;
        if (man) man.held = true;
        
        
        
        
        
        
        
        
        
        
        
        
        player.struggle = createStruggle({
          verb: VERB_FOR[b.kind] ?? VERB_FOR.chicken ?? 'mash',
          mode: struggleMode(access, 'reduced'),
        });
        shake = Math.max(shake, 0.55);
        hitSfx();
        if (breakOff(barks)) voxSheet.hush();
        beginGrapple(player.vitals, b.kind, grabGrace(player.vitals, b.kind));
        
        
        combatSay(barks, 'hurt', { held: heldLow(b.kind, loco ? loco.heightScale : 1) ? 'boot' : 'throat' });
      }
      b.cool -= dt;

      
      const sev = statusOf(b.creature).severedLimbs;
      if (sev.length !== (b.sevShown ?? 0)) {
        b.sevShown = sev.length;
        for (const id of sev) {
          const part = b.rig.named[SEVER_PART[id]];
          if (part && part.visible) { part.visible = false; voice(b, 'hurt', ear); }
        }
      }

      const pose = chickenPose(b.anim, {
        ...(prof || {}),
        
        
        
        severed: { legL: sev.includes('leg-l'), legR: sev.includes('leg-r') },
        
        
        
        
        
        locomotion: loco,
      });
      
      b.waitK = crowdWaitStep(b.waitK, ((held && dist < CROWD_WAIT_M) || (player.dead && !!b.offTo)) && !b.latched, cdt);
      
      overStep(b, player.dead && !!b.offTo && !b.latched && Math.hypot(b.offTo.x - b.x, b.offTo.z - b.z) < 0.15, cdt);
      applyChickenPose(b.rig, overHim(crowdPose(pose, b.kind, b.waitK), b.kind, b.overK, b.overT));

      
      
      
      
      
      
      
      
      
      
      
      
      if (b.latched) {
        placeHeld(b, loco, now);
      } else {
        b.holdShape = null; 
        
        if (b.letGo) {
          const f = letFall(b.letGo, dt); b.letGo = f.y > 0 ? f : null;
          if (f.away) {
            const gx = b.x - player.x; const gz = b.z - player.z; const gl = Math.hypot(gx, gz) || 1;
            const n = insideLevel(deck, b.x, b.z, 0)
              ? moveInLevel(deck, b, (gx / gl) * f.away, (gz / gl) * f.away, CREATURE_PAD, solidProps) : b;
            b.x = n.x; b.z = n.z;
          }
        }
        b.mesh.position.set(b.x, b.letGo ? b.letGo.y : 0, b.z);
        
        
        
        
        
        if (!r.frozen) b.mesh.rotation.z = Math.atan2(dx, dz) + Math.PI + CREATURE_FACE;
        b.mesh.rotation.y = 0;
      }

      
      
      
      
      
      
      
      if (b.shade) {
        const air = Math.max(0, b.mesh.position.y);
        const k = 1 / (1 + air * 2.4);
        b.shade.visible = b.alive;
        b.shade.position.set(b.x, 0.02, b.z);
        const base = (b.kind === 'horse' ? 1.15 : 0.62)
          * ({ porker: PORKER_HEIGHT_M, cow: COW_HEIGHT_M, horse: HORSE_HEIGHT_M }[b.kind] ?? CHICKEN_H);
        b.shade.scale.set(base * k, 1, base * k);
        b.shade.material.opacity = 0.44 * k;
      }
    }

    
    if (shaken && (kickT >= shaken.off.out || player.dead || player.struggle || !shaken.b.latched)) sendOff();
    if (player.struggle) {
      player.struggle.update(dt);
      if (player.latchedBy) holdVoice(player.latchedBy, dt);   
      if (player.struggle.progress >= 1 || player.struggle.done) {
        const b = player.latchedBy;
        if (b) {
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          offBy = shakeOff(!!player.holdLow, struggleAt, him.holdSeconds('boot'));
          shaken = { b, off: offBy, from: b.held || latchHold(b.kind), room: clearRun(player, player.yaw, 2.4, deckMove) };
          kickT = 0;
        }
        player.latchedBy = null;
        player.struggle = null;
        endGrapple(player.vitals);
      }
    }

    
    
    
    
    
    
    const coopSeated = !!(coopNet && coopNet.active && !coopNet.watching
      && coopNet.session && coopNet.session.seated);
    if (player.vitals.health <= 0 && !player.dead && !coopSeated && !watching) {
      die(level);
    }

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (target && target.alive) aimSpot = { x: target.x, z: target.z, kind: target.kind }; else if (!aimLatch.up) aimSpot = null;
    if (target && target.alive) aimAt = { d: Math.hypot(target.x - player.x, target.z - player.z), w: AIM_WIDTH[target.kind] ?? AIM_WIDTH.chicken };
    else if (!aimLatch.up) aimAt = null;
    if (fallen) lay = lyingAt(fallen.b, bodyHeightOf); else if (target || !aimLatch.up) lay = null;
    keepMan(numbers, player);
    placeCamera(menuUp ? wallDt : dt);
    
    function hallSign() { return signInHall([{ room: safeRoom, k: 1 }, ...ctx.goodsLamps], player); }
    
    function signHere(place) {
      const s = hallSign();
      return s && Math.hypot(s.x - place.eye.x, s.z - place.eye.z) < SIGN.gone ? s : null;
    }
    
    function placeMap(place, dtCam) {
      
      const glass = canvas.getBoundingClientRect(); const c = yourHalf(glass, splitOn);
      const tall = glass.width < glass.height; const kind = `${tall} ${splitOn}`;
      
      if (kind !== mapKind || $('mapScreen').style.visibility === 'hidden') { mapKind = kind; mapSide = createMapSide(); }
      mapGun = mapRest(mapGun, aimLatch.up, dtCam);
      const put = tall && !splitOn && !isBoss && mapGun > 0; if (put) mapSide = createMapSide();   
      const onIt = (el) => { const r = el.getBoundingClientRect(); return { left: r.left - c.left, right: r.right - c.left, top: r.top - c.top, bottom: r.bottom - c.top }; };
      const m = onIt($('mapScreen')); const spot = m.right > m.left ? m : null;
      const it = aimLatch.up && aimSpot;
      const sign = signHere(place);
      const foe = bossNear();   
      const beast = (b) => b && bodyOnGlass(place, b, c.width, c.height, { low: 0, top: bodyHeightOf(b.kind), half: (AIM_WIDTH[b.kind] ?? AIM_WIDTH.chicken) / 2 });
      const men = (low) => mates.filter((q) => q.body.visible && Math.hypot(q.body.position.x - player.x, q.body.position.z - player.z) < MAP_SIDE.second)
        .map((q) => bodyOnGlass(place, q.body.position, c.width, c.height, q.fall || q.gait.floor ? MAP_SIDE.lying : { low }));
      const others = [
        beast(it), beast(it && secondBeast(birds, target, player, MAP_SIDE.second)),   
        sign && bodyOnGlass(place, sign, c.width, c.height, sign),
        foe && bodyOnGlass(place, { x: foe.x + Math.sin(foe.yaw) * 1.4, z: foe.z + Math.cos(foe.yaw) * 1.4 }, c.width, c.height, { low: 1.2, top: 2.6, half: 0.7 })];
      const use = tall && spot && (splitOn ? $('bar') : $('useBtn'));   
      const low = use && use.offsetHeight > 0 ? { left: MAP_SIDE.low3, top: onIt(use).top - MAP_SIDE.low3 - (spot.bottom - spot.top),
        bodies: [bodyOnGlass(place, player, c.width, c.height, { low: 0 }), ...men(0), ...others] } : null;
      const away = stepMapSide(mapSide, spot, [bodyOnGlass(place, player, c.width, c.height), ...men(), ...others], dtCam, !tall, low, aimLatch.up);
      let found = !splitOn && !aimLatch.up && mapOverFind(ctx.finds, player, place, spot, c.width, c.height);   
      if (put) found = true;
      if (!splitOn && (leading || killHorse()) && !(fight.dead && fight.boulderT > KILL_HOLD)) found = true;   
      document.body.classList.toggle('mapAway', found);
      document.body.classList.toggle('mapGhost', mapSide.ghost || (tall && meetSeen(fight?.meet)));   
      document.body.classList.toggle('mapThin', splitOn && mapSide.thin);
      document.body.classList.toggle('mapLeft', away && tall);
      document.body.classList.toggle('mapUp', away && !tall);
      document.body.classList.toggle('mapLow', tall && mapSide.third);
    }
    function placeCamera(dtCam) {
    const wideLens = navigator.maxTouchPoints > 1 || touch.active;
    const killNow = killHorse() || ledHorse();
    
    const thumbsTop = () => (!splitOn && camera.aspect < 1
      ? lyingBandOf($('stick').getBoundingClientRect(), [$('useBtn'), $('aimBtn')].map((b) => b.getBoundingClientRect()), canvas.getBoundingClientRect()) : null);
    gunLens = lensToGun(gunLens, aimLatch.up, target, player);
    const camOpts = {
      
      
      
      
      
      
      
      
      mobile: wideLens,
      
      
      
      
      back: camBack,
      aspect: splitOn ? lensAspect(camera.aspect) : camera.aspect,
      
      
      aimMax: splitOn ? SPLIT_AIM : 1,
      
      
      
      aiming: gunLens,
      aimAt: gunLens ? aimAt : null,   
      beside: gunLens ? secondBeast(birds, target, player) : null,   
      fell: gunLens ? lay : null,   
      tall: gunLens ? solidProps.filter((q) => q.tall) : null,   
      
      
      
      
      
      
      
      
      
      
      
      shutBay: !liftCar || liftCar.kind !== 'arrival',
      
      
      
      
      
      grab: (player.struggle && player.latchedBy) ? { x: player.latchedBy.x, z: player.latchedBy.z, h: bodyHeightOf(player.latchedBy.kind) } : null,
      
      
      
      hudBand: (player.struggle && player.latchedBy)
        ? (grabBandOf($('qte').getBoundingClientRect(), $('bar').getBoundingClientRect(),
          yourHalf(canvas.getBoundingClientRect(), splitOn)) ?? undefined) : undefined,
      promptEdge: (player.struggle && player.latchedBy)   
        ? promptEdgeOf($('qte').getBoundingClientRect(), yourHalf(canvas.getBoundingClientRect(), splitOn)) : null,
      
      
      mate: splitOn ? coopMate() : null,
      held: heldWay,
      frameAspect: camera.aspect,
      half: splitOn,   
      mateBand: splitOn
        ? (hudBandOf($('bar').getBoundingClientRect(), yourHalf(canvas.getBoundingClientRect(), true)) ?? undefined) : undefined,
      
      
      look: (isBoss && fight && !fight.dead && fight.boulder === 'hung')
        ? { x: deck.boulder.x, z: deck.boulder.z, top: ARENA.height } : null,
      
      sign: hallSign(),
      
      
      
      
      beast: splitOn ? bossNear() : null,
      kill: killNow ? { x: deck.boulder.x, z: deck.boulder.z, top: ARENA.height, horse: { x: killNow.x, z: killNow.z }, lead: leading, cut: fight.boulder === 'falling', band: thumbsTop() } : null,
      
      foe: splitOn || (fight && fight.dead) ? null : bossNear(),
      
      
      
      
      
      
      
      touchBand: (!splitOn && camera.aspect < 1)
        ? ((floor ? thumbsTop()
          : touchBandOf($('stick').getBoundingClientRect(), canvas.getBoundingClientRect())) ?? undefined) : undefined,
      lying: lyingHalf(floor),   
    };
    let camWant = 'auto';
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    liftLensFree = !!liftCar && lensFree(liftLensFree, ride, Math.hypot(player.x - liftCar.x, player.z - liftCar.z));
    if (liftCar && ride.phase !== 'idle' && ride.phase !== 'opening' && ride.phase !== 'boarding'
      && (ride.phase !== 'clear' || (ride.rise > 0 && !liftLensFree))) {
      camWant = 'fixed';
      
      
      
      
      
      
      const lies = player.dead || !!floor;
      const mate = ridesBeside(coopNet?.session?.id);
      if (!liftShotCorner) liftShotCorner = liftShotSide(carLocal(liftCar, player.x, player.z).v, !lies && mate && mate.head ? carLocal(liftCar, mate.x, mate.z).v : null);
      camOpts.fixed = liftShot({
        car: liftCar, player: lies ? laidAt(floor && floor.up !== null ? layOf({ mine: true }) : player) : player, lies, aspect: camera.aspect, band: camOpts.touchBand, side: liftShotCorner, mate,
      });
    } else liftShotCorner = 0;
    const pieceLens = player.dead ? null : pieceShot(camera.aspect, liftShotCorner);   
    if (pieceLens) { camWant = 'fixed'; camOpts.fixed = pieceLens; camOpts.rates = pieceLens.rates; }
    if (player.dead && lastShot) { camWant = 'fixed'; camOpts.fixed = lastShot; camOpts.rates = DEATH_SHOT.rates; }
    
    
    
    
    
    
    
    
    
    
    
    
    if (target && target.alive) aimBearing = Math.atan2(-(target.x - player.x), target.z - player.z);
    const mid = lyingMiddle(floor, floorMoved);   
    const camPlayer = { x: player.x - Math.sin(player.yaw) * mid, z: player.z + Math.cos(player.yaw) * mid, yaw: gunLens ? aimBearing : player.yaw, vx: camVel.x, vz: camVel.z };
    
    
    
    const lens = keepLens(numbers, camState, () => createCameraState(deck, camPlayer, camWant, camOpts),
      (st) => cameraFor(deck, camPlayer, camWant, st, dtCam, camOpts));
    const { place } = lens; camState = lens.state;
    
    
    const mateAims = splitOn && !player.struggle ? aimedBy(coopNet?.seatBodies().find((s) => !s.mine)?.body, birds) : null;   
    holdNow = 0;
    for (const b of birds) {
      if (!b.mesh) continue;
      const was = b.mesh.userData.keyU || 0;
      const lens = player.struggle && b === player.latchedBy ? camState?.grab || 0 : null; const struck = !!shaken && shaken.b === b;
      const share = keyShare(was, lens, struck, dtCam);
      b.mesh.userData.holdU = keyShare(b.mesh.userData.holdU || 0, lens, struck, dtCam);   
      holdNow = Math.max(holdNow, b.mesh.userData.holdU);
      b.mesh.userData.keyU = b.kind === 'horse' && fight?.meet ? meetKey(fight.meet) : aimKey(was, share, aimLatch.up && b === target && b.alive ? aimAt.d : (mateAims?.b === b ? mateAims.d : null), dtCam);   
    }
    const real = dtCam; if (camState && camState.snaps !== fadeSnaps) { fadeSnaps = camState.snaps; dtCam = 9; }   
    camMode = place.mode;
    heldWay = null;
    camEye = place.eye;
    camTarget = place.target;
    
    
    const more = mustSee(meSeen(), mateSeen()).slice(1);
    const pair = more.length > (floor && floor.up === null ? 2 : 0);
    const mine = more.length ? [player, ...more] : player;
    const sight = [].concat(sightOf(player, aimLatch.up, aimSpot), lyingNear(birds, player, bodyHeightOf, DEATH_LIE), more);   
    fadeProps(props, place.eye, sight, dtCam, hideLocker ? hideLocker.mesh : null);
    const horse = isBoss ? birds.find((b) => b.kind === 'horse') : null;
    const charge = chargeInSight(horse, player) ? horse : null;   
    const inSight = [player, killNow, charge, ...more].filter(Boolean);   
    for (const p of [...arenaPillars, ...wires]) p.fade = killNow ? KILL_CLEAR : undefined;   
    fadeProps(arenaPillars, place.eye, inSight, dtCam);
    fadeProps(wires, place.eye, inSight, dtCam);
    fadeProps(deckGroup.userData.doors, place.eye, sight, dtCam);
    fadeProps(swingers, place.eye, mine, dtCam);   
    if (deckGroup.userData.hung) fadeProps(deckGroup.userData.hung, place.eye, [].concat(mine, player.latchedBy || []), dtCam);   
    fadeProps(gateMeshes, place.eye, mine, dtCam);   
    fadeProps([headAt(hisHead, splitOn ? null : player)], place.eye, player, dtCam);   
    fadeProps([manAt(mate.man, mate.body.visible && !pair ? mate.body.position : null, !!(mate.fall || mate.gait.floor))], place.eye, player, dtCam);   
    fadeProps(pickups, place.eye, mine, dtCam);   
    if (deckGroup.userData.bench) fadeProps([deckGroup.userData.bench, deckGroup.userData.shelf], place.eye, sight, dtCam);   
    if (deckGroup.userData.board) fadeProps([deckGroup.userData.board], place.eye, mine, dtCam);   
    fadeProps([deckGroup.userData.restSign, ...(deckGroup.userData.goodsSigns || [])].filter(Boolean), place.eye, mine, dtCam);
    
    if (boulder) {
      const hung = rockInSight(boulder.position, ARENA.boulderR, ARENA.height);
      fadeProps([Object.assign(rockFade.rock, hung.rock), Object.assign(rockFade.cable, hung.cable)], place.eye, mine, dtCam);
    }
    if (isBoss) fadeProps(birds, place.eye, mine, dtCam);   
    else fadeProps(markBystanders(birds, player.struggle && player.latchedBy, bodyHeightOf), place.eye, mine, dtCam);   
    dtCam = real;
    if (liftShell && liftCar) fadeShell(liftShell, !splitOn && camWant !== 'fixed' && lensLeftIn(liftCar, place.eye, player), dtCam, SHELL.rate);   
    if (player.struggle && player.latchedBy) {   
      const lefts = [player, player.latchedBy].map((b) => leftEdge(projectPoint(place, { x: b.x, y: 1, z: b.z }, camera.aspect), place.fov, camera.aspect));
      words = wordsStep(words, $('qte').offsetHeight > 0 ? camOpts.promptEdge : undefined, lefts, dtCam);   
      $('qte').style.opacity = words.on ? '1' : '0';
    } else if (words) { words = null; $('qte').style.opacity = ''; }
    placeMap(place, dtCam);
    
    
    
    audio.listen(player.x, player.z, place.eye, place.target);
    
    
    camera.fov = place.fov;
    camera.updateProjectionMatrix();
    
    
    
    camera.projectionMatrix.elements[9] = -(place.shift || 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    
    if (player.struggle) shake = Math.min(0.9, Math.max(shake, player.struggle.progress * 0.25 + 0.35));
    
    rumble.step(dtCam, { shake, shots: fireStats.shots, held: !!player.struggle, hurt: hurtT < 0.05, device: lastInput, on: settings.rumble });
    shake = Math.max(0, shake - dtCam * 1.9);
    
    
    const shakeK = shakeScale(access);
    const sx = shake ? (Math.random() - 0.5) * shake * 0.34 * shakeK : 0;
    const sy = shake ? (Math.random() - 0.5) * shake * 0.28 : 0;
    camera.position.set(place.eye.x + sx, place.eye.y + sy, place.eye.z);
    camera.lookAt(place.target.x + sx * 0.4, place.target.y + sy * 0.4, place.target.z);
    camera.rotateX(camPunchNow());   
    const seen = isBoss && birds.find((b) => b.see);
    if (seen && splitOn) seen.see.value.set(0, 0, 0, 0);   
    else if (seen) { camera.updateMatrixWorld(); windowRound(seen.see, camera, player, renderer.domElement.width, renderer.domElement.height); }   
    }
    if (studio) {
      
      
      
      
      
      
      
      
      
      
      const a = player.yaw + Math.PI + (studio.bearing ?? 0);
      camera.fov = studio.fov ?? 34;
      camera.updateProjectionMatrix();
      const d = studio.dist ?? 3.2;
      
      
      
      
      
      
      
      
      
      const cx = studio.at ? studio.at.x : player.x;
      const cz = studio.at ? studio.at.z : player.z;
      camera.position.set(cx + Math.sin(a) * d, studio.eye ?? 1.05, cz + Math.cos(a) * d);
      camera.lookAt(cx, studio.aim ?? 0.95, cz);
      
      
      
      
      
      if (studio.solo) {
        if (!soloSaved) {
          soloSaved = new Map(scene.children.map((c) => [c, c.visible]));
        }
        for (const c of scene.children) c.visible = (c === xRig || c === shadowRig);
        
        
        
        const bgWant = studio.bg ?? 0x11161a;
        if (!studioBg || studioBg.getHex() !== bgWant) studioBg = new THREE.Color(bgWant);
        scene.background = studioBg;
      }
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (!studio && soloSaved) {
      for (const [c, v] of soloSaved) c.visible = v;
      soloSaved = null;
      scene.background = null;
    }

    
    
    
    
    
    
    
    
    
    
    
    
    if (player.vitals.health < flinchHp - 2 && !player.dead
        && !player.struggle && !player.latchedBy) {
      flinchT = 0;
      
      
      
      
      let near = null;
      let nd = Infinity;
      for (const b of birds) {
        if (!b.alive) continue;
        const d2 = Math.hypot(b.x - player.x, b.z - player.z);
        if (d2 < nd) { nd = d2; near = b; }
      }
      if (near) {
        
        
        
        
        
        
        
        
        
        const rx2 = Math.cos(player.yaw);
        const rz2 = Math.sin(player.yaw);
        const right = (near.x - player.x) * rx2 + (near.z - player.z) * rz2;
        const ahead = (near.x - player.x) * -Math.sin(player.yaw) + (near.z - player.z) * Math.cos(player.yaw);
        flinchBearing = Math.atan2(right, ahead);
        flinchSide = Math.sign(right) || 1;
      }
    }
    flinchHp = player.vitals.health;

    
    
    
    
    
    
    
    
    
    
    const moving = !player.dead && !player.struggle && !floor && !kneeling && lastMoved > 0.02;
    
    
    
    
    
    
    
    
    
    let dYaw = player.yaw - prevYaw;
    dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
    
    if (shaking() && kickT >= offBy.out && (moving || fireT < FIRE_TIME)) kickT = 99;
    const turning = !player.dead && !player.struggle && !floor && !kneeling && !moving
      && !shaking() && reachT >= REACH_TIME && fireT >= FIRE_TIME
      && dt > 0 && Math.abs(dYaw) / dt > TURN_RATE_MIN;
    let lean = 0;
    let bob = 0;
    
    
    
    
    let posed = null;
    let studioPose = null;
    
    
    
    
    let stepOffU = -1;
    
    
    
    
    
    
    
    let poseClip = 'idle';
    let bakedStep = 0;       
    
    
    
    
    
    
    
    
    
    
    let poseSupport = null;
    
    
    
    if (!player.struggle) { struggleAt = 0; player.holdPalms = null; player.holdLow = false; }
    
    
    
    
    
    let fall = 0;
    
    let show = null;

    
    
    
    
    
    
    if (!moving && settle <= 0) { startDist = 0; startPhase = 0; steppedOff = false; }
    
    
    
    
    
    
    
    
    if (moving || turning) settle = SETTLE_TIME;
    else if (settle > 0) {
      const st = settleStep(walkPhase, settle, dt);
      walkPhase = st.phase;
      
      
      
      
      
      
      
      
      
      startPhase = walkPhase;
      settle = st.settle;
    }

    if (player.dead) {
      deathT = Math.min(DEATH_TIME, deathT + dt);
      poseClip = 'death';
      const f = deathFrame(deathT, DEATH_FRAMES);
      if (xander.geometry !== deathGeo[f]) xander.geometry = deathGeo[f];
      
      
      show = deathShow[f];
      fall = show.pitch;
      if (lastFall) player.yaw = deathYaw(lastFall, deathT / DEATH_TIME);
      
      
      const was = deadFor;
      deadFor += dt;
      if (was < DEATH_LANDS.knees && deadFor >= DEATH_LANDS.knees) sfxSheet.play('bodyFallSmall', { gain: 0.7 });   
      if (was < DEATH_LANDS.body && deadFor >= DEATH_LANDS.body) { shake = Math.max(shake, 0.35); sfxSheet.play('bodyFallLarge', { gain: 0.9 }); }
      if (was < DEATH_CARD_AT && deadFor >= DEATH_CARD_AT) { hud.dead({ room: splitOn }); reportRun('died'); }
    } else if (floor && floor.up === null) {
      
      poseClip = 'death';
      const f = deathFrame(floor.t, DEATH_FRAMES);
      if (xander.geometry !== deathGeo[f]) xander.geometry = deathGeo[f];
      show = deathShow[f];
      fall = show.pitch;
      player.yaw = deathYaw(floorFall, floor.t / DEATH_TIME);
    } else if (floor) {
      poseClip = 'rise';
    } else if (player.struggle) {
      const drive = player.struggle.progress ?? 0;
      poseClip = 'struggle';
      
      
      
      
      
      
      
      
      
      
      
      
      
      const rate = 0.85 + drive * 0.45;
      
      
      struggleAt = (struggleAt + (dt * rate) / him.holdSeconds(player.holdLow ? 'boot' : 'off')) % 1;
    } else if (shaking()) {
      
      
      poseClip = 'kick';
    } else if (kneeling) {
      poseClip = 'kneel';
    } else if (fireT < FIRE_TIME || blowing(blow)) {
      const f = Math.min(FIRE_FRAMES - 1, Math.floor((fireT / FIRE_TIME) * FIRE_FRAMES));
      poseClip = 'fire';
      if (xander.geometry !== fireGeo[f]) xander.geometry = fireGeo[f];
      lean = -Math.exp(-fireT * 14) * 0.10;      
    } else if (reachT < REACH_TIME) {
      
      
      
      const f = Math.min(REACH_FRAMES - 1, Math.floor((reachT / REACH_TIME) * REACH_FRAMES));
      poseClip = 'reach';
      if (xander.geometry !== reachGeo[f]) xander.geometry = reachGeo[f];
      lean = reachPose(reachT).lean;             
    } else if (moving || turning || settle > 0) {
      const running = sprintNow && moving;
      
      
      
      
      
      
      
      
      
      
      
      
      
      const gunUp = !player.dead && gunLatch.up && !running;
      
      
      
      
      if (!wasGaitBranch) walkArmsShown = gunUp;
      wasGaitBranch = true;
      
      
      
      
      
      
      
      const turnOnly = turning && !moving;
      if (turnOnly) { walkPhase = turnStep(walkPhase, dYaw, dt); wasTurnStep = true; }
      if (moving) wasTurnStep = false;
      const useShuffle = turnOnly || (!moving && wasTurnStep);
      
      
      
      
      
      
      
      const set = useShuffle ? shuffleGeo
        : (running ? sprintGeo : (walkArmsShown ? walkAimGeo : walkGeo));
      const n = useShuffle ? SHUFFLE_FRAMES
        : (running ? SPRINT_FRAMES : WALK_FRAMES);
      const stride = running ? SPRINT_STRIDE : STRIDE;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const stepping = moving && !running && set === walkGeo && startDist < STEP_OFF_DIST && groundNow >= 0;
      if (moving && !stepping) {
        
        
        
        startPhase = phaseAfter(startPhase, groundNow, stride);
      }
      const ph = (walkPhase = moving
        ? startPhase
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        : walkPhase);
      
      
      
      poseClip = stepping ? 'stepoff'
        : (useShuffle ? 'shuffle' : (running ? 'sprint' : (walkArmsShown ? 'walkaim' : 'walk')));
      if (stepping) {
        
        
        
        const su = clamp(startDist / STEP_OFF_DIST, 0, 1);
        const sfr = Math.min(STEP_OFF_FRAMES - 1, Math.floor(su * (STEP_OFF_FRAMES - 1) + 0.5));
        if (xander.geometry !== stepOffGeo[sfr]) xander.geometry = stepOffGeo[sfr];
        stepOffU = su;
        
        
        poseSupport = [su <= STEP_OFF_LOAD, true];
        walkPhase = 0;
        startPhase = 0;
        lastGait = 0;
        
        
        
        lean = stepOffPose(sfr / (STEP_OFF_FRAMES - 1)).lean;
      } else {
        stepOffU = -1;
        const frame = Math.floor(ph * n) % n;
        if (xander.geometry !== set[frame]) xander.geometry = set[frame];
        
        
        const sup = support(ph, useShuffle ? 'shuffle' : (running ? 'sprint' : 'walk'));
        poseSupport = [sup.left, sup.right];
      }
      
      
      
      
      if (moving && !stepping && !steppedOff && !running && !useShuffle) {
        bakedStep = 1;
      }
      if (moving) steppedOff = true;

      
      
      
      
      
      
      
      
      
      
      
      if (!stepping && bootLands(lastGait, ph, groundNow < 0)) {
        bakedStep = running ? 2 : 1;
        walkArmsShown = gunUp;
      }
      lastGait = ph;
      
      
      
      
      
      bob = 0;
      
      
      
      if (!stepping) lean = useShuffle ? 0.015 : (running ? 0.16 : 0.05);
    } else if (!player.dead && gunLatch.u > 0.001) {
      
      
      
      
      
      
      
      walkPhase = 0;
      wasGaitBranch = false;
      if (gunLatch.u < 1) {
      poseClip = 'aim';
        
        
        
        const fr = Math.round(gunLatch.u * (RAISE_FRAMES - 1));
        if (xander.geometry !== raiseGeo[fr]) xander.geometry = raiseGeo[fr];
      } else {
        
        
        
        
        const span = AIM_FRAMES * 2 - 2;
        const k = Math.floor(now * 9) % span;
        const fa = k < AIM_FRAMES ? k : span - k;
        if (xander.geometry !== aimGeo[fa]) xander.geometry = aimGeo[fa];
      }
    } else if (restNow) {
      
      
      
      
      walkPhase = 0;
      wasGaitBranch = false;
      if (restNow.seated) {
      poseClip = 'rest';
        const seat = injuredNow ? 1 : 0;
        if (xander.geometry !== seatGeo[seat]) xander.geometry = seatGeo[seat];
        restRigPitch = seatPitch[seat];
        restRigLift = seatLift[seat];
      } else {
        const fr3 = Math.min(REST_FRAMES - 1, Math.round(restNow.k * (REST_FRAMES - 1)));
        if (xander.geometry !== restGeo[fr3]) xander.geometry = restGeo[fr3];
        restRigPitch = restPitch[fr3];
        restRigLift = restLift[fr3];
      }
    } else if (injuredNow) {
      
      walkPhase = 0;
      wasGaitBranch = false;
      poseClip = 'hurtidle';
    } else {
      walkPhase = 0;
      wasGaitBranch = false;
      
      
      poseClip = 'idle';
      
      
      
      const span = IDLE_FRAMES * 2 - 2;
      const k = Math.floor((now / IDLE_TIME) * span) % span;
      const f = k < IDLE_FRAMES ? k : span - k;
      if (xander.geometry !== idleGeo[f]) xander.geometry = idleGeo[f];
    }
    
    
    
    if (studio && studio.clip) {
      poseClip = `studio:${studio.clip}`;
      const SETS = {
        idle: [xGeo], walk: walkGeo, sprint: sprintGeo,
        fire: fireGeo, struggle: holdGeo, boot: bootGeo, death: deathGeo,
        kick: kickGeo, reach: reachGeo, shuffle: shuffleGeo,
        
        
        
        stepoff: stepOffGeo,
        ...(studio.clip === 'rise' ? { rise: riseFrames() } : {}),
      };
      const set = SETS[studio.clip] || [xGeo];
      const f = Math.max(0, Math.min(set.length - 1, Math.floor((studio.phase ?? 0) * set.length)));
      if (xander.geometry !== set[f]) xander.geometry = set[f];
      lean = studio.lean ?? 0;
      bob = 0;
      
      
      
      if (studio.clip === 'death') { show = deathShow[f]; fall = show.pitch; }
      
      
      
      
      
      
      
      
      
      
      
      
      const ph = f / set.length;
      
      
      
      const phEnd = f / Math.max(1, set.length - 1);
      studioPose = studio.clip === 'idle'
        ? standPose(0)
        : studio.clip === 'death' ? show.pose
        : ['kick', 'struggle', 'boot', 'rise'].includes(studio.clip) ? standPose(0)
          : studio.clip === 'reach' ? reachPose(phEnd * REACH_TIME)
            
            
            : studio.clip === 'stepoff' ? { ...standPose(0), ...stepOffPose(phEnd) }
              : gaitPose(ph, (studio.clip === 'sprint' || studio.clip === 'shuffle') ? studio.clip : 'walk');
      
      
      
      if (studio.clip === 'reach' || studio.clip === 'stepoff') {
        lean = studioPose.lean;
      }
    }

    
    
    
    liveNow = null;
    const inPiece = player.dead ? null : pieceBody(moving || fireT < FIRE_TIME || blowing(blow) || !BRACES_FROM.has(poseClip));   
    if (inPiece) {
      if (inPiece.hold) liveNow = him.hold(dt, inPiece.phase, inPiece.hold, inPiece.turn, inPiece.lean);
      else him.play(dt, 'rise', inPiece.seconds, inPiece.grip);
      lean = 0; bob = 0; bakedStep = 0;
    } else if (poseClip === 'rise' || poseClip === 'kneel') {
      liveNow = poseClip === 'rise' ? him.rise(dt, riseAt(floor)) : him.rise(dt, kneelAt(help.kneel), 'tend');
      lean = 0; bob = 0; bakedStep = 0;
    } else if (poseClip === 'kick' && !(studio && studio.clip)) {
      liveNow = offBy.clip === 'boot' ? him.hold(dt, blowPhase(offBy, kickT), 'boot') : him.strike(dt, kickT, 'kick');
      player.holdPalms = liveNow.palms;   
    } else if (poseClip === 'struggle' && !(studio && studio.clip)) {
      const has = player.latchedBy;
      liveNow = him.hold(dt, struggleAt, player.holdLow ? 'boot' : 'off', 0, 1, has && has.anim ? flinchFrom(has.kind, player.holdLow ? 0 : 1, has.anim.t) : null);
      player.holdPalms = liveNow.palms;
      
      const it = player.latchedBy;
      if (it && it.mesh && it.kind === 'chicken' && !player.holdLow) {
        const to = latchHold(it.kind, 1, now, it.holdShape || null, liveNow.palms);
        const at = fistsWorld(player, to);
        it.mesh.position.set(at.x, to.y, at.z);
      }
    } else if (!player.dead && !(studio && studio.clip) && LIVE_CLIPS.has(poseClip)) {
      const v = dt > 0 ? lastMoved / dt : 0;
      const kick = shotKick();
      const wallOut = injuredNow && deck ? wallAlong(deck, player.x, player.z, Math.cos(player.yaw), Math.sin(player.yaw)) : null;
      liveNow = him.move(dt, {
        x: player.x, z: player.z, yaw: player.yaw, ground: groundNow, speed: v, moving: v > 0.25,
        running: !!sprintNow, backing: groundNow < 0, aim: gunLatch.u, look: -headLook, raise: gunRaise * gunLatch.u, waist: -gunYaw, blade: sideOn,
        wound: dangerNow ? 2 : (injuredNow ? 1 : 0),
        wallLeft: !WALL_HAND || wallOut === null ? null : wallOut - Math.sin(wallRoll) * HAND_UP,   
        blow: { t: blow.t, share: blowShare(blow) },
        say: sayingFor(barks), shot: fireT < FIRE_TIME * 1.6 || blowing(blow), kick: kick * Math.min(1.4, feelOf(player.weapon.id).kick / 0.05),
      });
      lean = 0; bob = 0; bakedStep = 0;
      for (const e of liveNow.events) { footSfx(e.x, e.z, !!sprintNow && moving, floorSurface(), e.foot, e.soft); stepCount += 1; }
    } else {
      if (xander.geometry !== him.geo) bakedNow = xander.geometry;
      him.show(dt, bakedNow, !!studio);
    }
    if (bakedStep) { footSfx(player.x, player.z, bakedStep === 2, floorSurface(), stepCount % 2); stepCount += 1; }
    xander.geometry = him.geo;

    
    
    
    
    
    
    
    {
      
      
      
      
      
      
      
      
      if (player.dead || poseClip === 'death') posed = show.pose;
      else if (poseClip === 'rise' || poseClip === 'kneel') posed = standPose(0);
      else if (player.struggle || shaking()) posed = standPose(0);   
      else if (fireT < FIRE_TIME) posed = firePose(fireT);
      else if (reachT < REACH_TIME) posed = reachPose(reachT);
      else if (turning && !moving) posed = gaitPose(walkPhase, 'shuffle');
      
      
      
      
      
      else if (stepOffU >= 0) {
        
        
        
        
        
        
        
        
        
        posed = { ...standPose(0), ...stepOffPose(stepOffU) };
      } else if (moving) {
        
        
        const ph2 = walkPhase;
        const g = gaitPose(ph2, sprintNow ? 'sprint' : 'walk');
        
        
        
        
        
        
        posed = (walkArmsShown && !sprintNow) ? aimedGait(g, aimPose(ph2 * (1 / 0.9))) : g;
      } else if (settle > 0) {
        
        
        
        
        
        
        const g = gaitPose(walkPhase, wasTurnStep ? 'shuffle' : 'walk');
        posed = (walkArmsShown && !wasTurnStep) ? aimedGait(g, aimPose(walkPhase * (1 / 0.9))) : g;
      } else if (!player.dead && gunLatch.u > 0.001) {
        
        
        
        if (gunLatch.u < 1) {
          const k = Math.round(gunLatch.u * (RAISE_FRAMES - 1)) / (RAISE_FRAMES - 1);
          posed = raiseMix(standPose(0), aimPose(0), k);
        } else {
          const span = AIM_FRAMES * 2 - 2;
          const kk = Math.floor(now * 9) % span;
          const fa = kk < AIM_FRAMES ? kk : span - kk;
          posed = { ...standPose(0), ...aimPose((fa / AIM_FRAMES) * (1 / 0.9)) };
        }
      } else if (restNow) {
        posed = restNow.seated ? restPose(injuredNow).pose : restTravel(restNow.k, true).pose;
      } else posed = standPose(now);
      if (studioPose) posed = studioPose;
      
      if (liveNow) {
        posed = {
          ...posed, drop: 0, feet: liveNow.feet.map((f) => [f[0] / XANDER_H, f[2] / XANDER_H]),
          hands: [[liveNow.hand[0] / XANDER_H, liveNow.hand[2] / XANDER_H], posed.hands[1]],
        };
        poseSupport = liveNow.down;
      }
      
      
      lastPosedFeet = posed.feet ? posed.feet.map((f) => [+f[0].toFixed(4), +f[1].toFixed(4)]) : null;
      const hand = posed.hands[0];

      gun.position.set(hand[0] * XANDER_H, liveNow ? liveNow.hand[1] : 0.17, hand[1] * XANDER_H);
      
      const waist = (liveNow && liveNow.waist) || 0;
      if (waist) him.unturn(gun.position);
      
      
      
      const ready = (fireT < FIRE_TIME * 2.2) || !!target;
      layGun(gun, ready ? 0.02 : 0.78, ready ? 0 : -0.25);
      if (liveNow) {
        
        gun.rotation.y = 0.02 + 0.76 * (1 - liveNow.aim) - gunRaise * gunLatch.u; gun.rotation.z = 0;
        const swung = liveNow.palms ? toolShare(blow) : 0;   
        if (swung > 0) {
          const line = toolLine(liveNow.palms[1], liveNow.palms[0]);
          gun.rotation.y += (line.pitch - gun.rotation.y) * swung; gun.rotation.z += (line.turn - gun.rotation.z) * swung;
        }
        gunGrip.copy(GUN_GRIP); gunGrip.x -= BLOW.choke.back * swung; gunGrip.z += BLOW.choke.up * swung;
        gun.position.sub(gunGrip.applyEuler(gun.rotation));
      }
      
      if (him.share < 1) gun.position.lerpVectors(gunWas, gun.position, him.share); else gunWas.copy(gun.position);
      
      
      
      
      
      
      if (fireT < FIRE_TIME) {
        const kick = feelOf(player.weapon.id).kick;
        
        gun.translateX(-kick * shotKick() * (liveNow ? 0.35 : 1));
      }
      if (liveNow && liveNow.aim > 0.5 && !toolShare(blow)) {   
        const held = buttHeld(gun.position.x, stock, gun.rotation.y, waist);
        if (held > 0) { gun.rotation.y -= held * BUTT.climb * (fireT < FIRE_TIME ? 1 : 0); gun.translateX(buttHeld(gun.position.x, stock, gun.rotation.y, waist)); }
      }
      if (waist) { him.unturn(gun.position, true); gun.quaternion.premultiply(gunRound.setFromAxisAngle(HIS_UP, waist)); }   
      
      
      
      
      
      
      
      
      
      gun.visible = !player.dead && !floor && !kneeling && !shaking() && (!player.struggle || !!player.weapon.spec?.breaksGrapple) && (!him.letting || fireT < FIRE_TIME) && (ready || !!target || (!!liveNow && liveNow.aim > 0.3));
      if (inPiece) gun.visible = false;   
      
      
      
      
      const fk = flashHeld ? 1 : Math.max(0, 1 - fireT / 0.055);
      flashMat.opacity = fk * fk * 1.0;
      
      if (fireT < 0.004) {
        flash.rotation.z = Math.random() * Math.PI * 2;
        flashCross.rotation.z = Math.random() * Math.PI * 2;
        
        
        const sc = (0.85 + Math.random() * 0.4) * feelOf(player.weapon.id).flashSize;
        flash.scale.set(sc, sc, sc);
        flashCross.scale.set(sc * 0.9, sc * 0.9, sc * 0.9);
      }
      
      
      
      {
        
        
        
        
        
        
        
        
        
        FLASH_WORLD.set(
          player.x - Math.sin(player.yaw + gunYaw) * MUZZLE_OUT * Math.cos(gunRaise),
          MUZZLE_UP + MUZZLE_OUT * Math.sin(gunRaise),
          player.z + Math.cos(player.yaw + gunYaw) * MUZZLE_OUT * Math.cos(gunRaise),
        );
        for (const fm of FLASH_MATS) {
          if (!fm.uniforms.uFlash) continue;
          fm.uniforms.uFlashPos.value.copy(FLASH_WORLD);
          fm.uniforms.uFlash.value = fk * fk;
        }
        
        
        
        const lit = fk * fk;
        flashTicks += 1;
        for (const p of props) {
          if (lit <= 0.01) { if (p.mat.opacity !== 0) p.mat.opacity = 0; continue; }
          const ox = p.x - FLASH_WORLD.x; const oz = p.z - FLASH_WORLD.z;
          const d = Math.hypot(ox, oz) || 1;
          if (d > 9) { p.mat.opacity = 0; continue; }
          
          
          
          const long = Math.min(4.2, (p.h * d) / Math.max(0.35, FLASH_WORLD.y));
          p.shadow.scale.set(p.r * 2.1, long, 1);
          p.shadow.position.set(p.x + (ox / d) * long * 0.5, 0.012, p.z + (oz / d) * long * 0.5);
          p.shadow.rotation.z = -Math.atan2(ox, oz);
          p.mat.opacity = Math.min(0.72, lit * 0.85) * Math.max(0, 1 - d / 9);
        }
      }
      flash.rotation.y = now * 9;      
    }

    
    
    
    
    
    
    
    
    
    
    neck.position.z = neckHomeZ - ((posed && posed.drop) || 0) * XANDER_H;
    
    neck.position.x = headMid.x + (show ? show.headSink : 0);
    neck.position.y = headMid.y;

    
    
    
    
    
    
    
    
    let flinchRollAdd = 0;
    if (!studio && !player.dead && !floor && flinchT < FLINCH_TIME) {
      
      
      
      
      
      
      const add = flinchAdd(flinchT, flinchBearing);
      lean += add.lean;
      bob += add.bob;
      flinchRollAdd = add.roll;
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    let idleRoll = 0;
    if (!studio && !player.dead && !player.struggle && !floor && !kneeling && !moving && !turning) {
      const sh = idleShift(now);
      lean += sh.lean;
      bob += sh.bob;
      idleRoll = sh.roll;
    }

    
    {
      const was = hide.phase;
      hide = stepHide(hide, dt, { wantToggle: hideWant });
      hideWant = false;
      if (hide.event === 'creak' && hideLocker) creakSfx(hideLocker.x, hideLocker.z);
      if (hide.event === 'clank' && hideLocker) hitSfx();
      if (was === 'out' && hide.phase === 'opening') {
        hideFrom = { x: player.x, z: player.z };
      }
      if (hideLocker) {
        
        hideLocker.door.rotation.y = hide.door * 1.83 * (hideLocker.side || 1);
        
        if (hideFrom && !hideSettled(hide)) {
          const u = hide.step;
          player.x = hideFrom.x + (hideLocker.inX - hideFrom.x) * u;
          player.z = hideFrom.z + (hideLocker.inZ - hideFrom.z) * u;
          
          player.yaw = Math.atan2(-(hideFrom.x - hideLocker.inX), hideFrom.z - hideLocker.inZ);
        }
        if (hide.phase === 'out') { hideLocker = null; hideFrom = null; }
      }
      
      
      hidden = hideProtects(hide);
    }
    xRig.visible = watching ? false : !player.dead ? hideDrawsPlayer(hide) : xRig.visible;
    
    
    
    
    xRig.rotation.x = restRigPitch;
    
    const ahead = show ? show.ahead : 0;
    xRig.position.set(
      player.x - Math.sin(player.yaw) * ahead,
      inPiece ? inPiece.y : (show ? show.lift : bob + restRigLift * XANDER_H),
      player.z + Math.cos(player.yaw) * ahead,
    );
    
    
    
    xRig.rotation.y = -player.yaw;

    
    
    
    
    
    
    {
      const fwdX = -Math.sin(player.yaw); const fwdZ = Math.cos(player.yaw);
      const sideX = Math.cos(player.yaw); const sideZ = Math.sin(player.yaw);
      
      const HALF = XANDER_SPANS.hip * 0.5 * XANDER_H;
      const feet = posed.feet || [[0, 0], [0, 0]];
      for (let i = 0; i < 2; i += 1) {
        const at = show ? carried(show, feet[i][0], feet[i][1], XANDER_H) : null;
        const f = at ? at.fore : feet[i][0] * XANDER_H;
        const lift = at ? Math.max(0, at.up) : feet[i][1] * XANDER_H;
        const lat = liveNow ? liveNow.feet[i][1] : (i === 0 ? 1 : -1) * HALF;
        blobs[i].position.x = fwdX * f + sideX * lat;
        blobs[i].position.z = fwdZ * f + sideZ * lat;
        
        
        
        
        const k = Math.min(1, lift / 0.30);
        blobs[i].scale.setScalar(0.20 * (1 + k * 0.85));
        shadowMats[i].opacity = 0.46 * (1 - k) ** 1.5;
      }
      
      
      if (show) layShadow(blobs[2], show, 0.42, fwdX, fwdZ);
      else if (floor) layShadow(blobs[2], deathShow[DEATH_FRAMES - 1], 0.42, fwdX, fwdZ, Math.max(0, 1 - riseAt(floor) / RISE_CLIP.seconds / 0.6), floorMoved);
      else { blobs[2].position.set(fwdX * 0.04, 0.02, fwdZ * 0.04); blobs[2].scale.setScalar(0.36); }
      shadowMats[2].opacity = 0.17 + (show ? 0.2 * show.u : 0);
      shadowRig.position.set(player.x, 0, player.z);
      shadowRig.visible = !watching && !hidden && !(inPiece && inPiece.y);

      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      if (dt > 0 && dt < 0.2 && !player.dead && !studio) {
        const jumped = Math.hypot(player.x - footPlantPrev.px, player.z - footPlantPrev.pz) > 0.6;
        
        
        
        
        
        const sameClip = poseClip === footPlantPrev.clip;
        if (!poseSupport) footPlantPrev.down[0] = footPlantPrev.down[1] = false;
        for (let i = 0; i < 2; i += 1) {
          const wx = player.x + blobs[i].position.x;
          const wz = player.z + blobs[i].position.z;
          const lift = (posed.feet ? posed.feet[i][1] : 0) * XANDER_H;
          
          
          
          
          
          
          
          const down = !!(poseSupport && poseSupport[i]) && lift <= FOOT_PLANT_LIFT;
          const wasDown = footPlantPrev.down[i];
          
          
          const fx = posed.feet ? posed.feet[i][0] : 0;
          const along = groundNow + (fx - footPlantPrev.fx[i]) * XANDER_H;
          if (down && wasDown && !jumped && footPlantPrev.t > 0 && sameClip
              && LOCOMOTION_CLIP.test(poseClip)) {
            const v = Math.abs(along) / dt;
            const raw = Math.hypot(wx - footPlantPrev.x[i], wz - footPlantPrev.z[i]) / dt;
            if (raw > footPlant.rawMax) footPlant.rawMax = raw;
            
            
            
            
            
            
            
            
            
            
            
            
            
            const bucket = moving ? footPlant : footPlant.settle;
            bucket.samples += 1;
            bucket.sum += v;
            if (v > bucket.max) {
              bucket.max = v;
              bucket.worst = {
                v: +v.toFixed(4), foot: i, clip: poseClip, moving, sprint: !!sprintNow,
                stepping: stepOffU >= 0, dist: +startDist.toFixed(3),
                
                
                
                
                dm: +Math.hypot(player.x - footPlantPrev.px, player.z - footPlantPrev.pz).toFixed(4),
                ground: +groundNow.toFixed(4),
                fx: [+footPlantPrev.fx[i].toFixed(4), +fx.toFixed(4)],
                lift: +lift.toFixed(4), dt: +dt.toFixed(4),
                yawRate: +(Math.abs(dYaw) / dt).toFixed(3),
              };
            }
            if (v >= FOOT_SKATE_FLOOR) bucket.over += 1;
          } else if (!sameClip && down && wasDown && !jumped && footPlantPrev.t > 0) {
            const m = Math.hypot(wx - footPlantPrev.x[i], wz - footPlantPrev.z[i]);
            footPlant.pops += 1;
            if (m > footPlant.popMax) {
              footPlant.popMax = m;
              footPlant.popWorst = {
                m: +m.toFixed(4), foot: i, from: footPlantPrev.clip, to: poseClip,
              };
            }
          }
          
          
          
          
          
          
          
          
          
          
          
          
          
          
          if (!moving) footPlantPrev.dclip[i] = '';
          if (down && !wasDown) {
            footPlantPrev.dsum[i] = 0;
            footPlantPrev.dclip[i] = moving ? poseClip : '';
          }
          else if (down && wasDown && !jumped && sameClip) footPlantPrev.dsum[i] += along;
          else if (!down && wasDown && LOCOMOTION_CLIP.test(poseClip)
                   && footPlantPrev.dclip[i] === poseClip) {
            const drift = Math.abs(footPlantPrev.dsum[i]);
            footPlant.stances += 1;
            if (drift > footPlant.driftMax) {
              footPlant.driftMax = drift;
              footPlant.driftWorst = { m: +drift.toFixed(4), foot: i, clip: poseClip };
            }
          }
          footPlantPrev.x[i] = wx; footPlantPrev.z[i] = wz; footPlantPrev.down[i] = down;
          footPlantPrev.fx[i] = posed.feet ? posed.feet[i][0] : 0;
        }
        footPlantPrev.px = player.x; footPlantPrev.pz = player.z; footPlantPrev.t = now;
        footPlantPrev.clip = poseClip;
        
        
        
        
        
        
        
        
        
        footPlant.clips[poseClip] = (footPlant.clips[poseClip] || 0) + 1;
      }
    }
    
    
    
    
    
    
    
    let stumbleLean = 0;
    if (stumbleT >= 0) {
      const su = stumbleT / INJURY.stumbleTime;
      stumbleLean = Math.sin(Math.PI * (su ** 0.65)) * 0.22;
    }
    
    
    
    if (!restNow) { restRigPitch = 0; restRigLift = 0; }
    
    xTilt.rotation.x = show ? fall : lean + fall + stumbleLean;
    
    
    
    
    
    const bank = clamp(-dYaw * 0.9, -0.05, 0.05);
    bankRoll += (bank - bankRoll) * Math.min(1, dt * 7);
    
    
    
    
    
    
    xTilt.rotation.z = show ? 0 : clamp(
      wallRoll + bankRoll + flinchRollAdd + idleRoll, -0.16, 0.16,
    );

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    let wantLook = 0;
    
    const torsoTo = (at) => {
      let rel = Math.atan2(player.x - at.x, at.z - player.z) - player.yaw;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      return rel;
    };
    let seen = Infinity;
    for (const b of birds) {
      if (player.dead || floor) break; 
      if (!b.alive) continue;
      const d = Math.hypot(b.x - player.x, b.z - player.z);
      if (d >= seen || d > 26) continue;
      const rel = torsoTo(b);
      if (Math.abs(rel) > Math.PI / 2) continue;      
      seen = d;
      wantLook = clamp(rel * 0.55, -1.08, 1.08);      
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (!Number.isFinite(seen)) {
      const rate = dt > 0 ? (player.yaw - prevYaw) / dt : 0;
      wantLook = clamp(rate * 0.16, -0.5, 0.5);
      
      
      
      
      
      
      
      
      if (stillFor > 10 && Math.abs(wantLook) < 0.05) {
        const gt = stillFor - glanceAt;
        if (gt >= 0 && gt < 1.4) wantLook = glanceDir * 0.42;
        else if (gt >= 1.4) {
          glanceAt = stillFor + 4 + Math.random() * 6;
          glanceDir = Math.random() < 0.5 ? -1 : 1;
        }
      }
      
      const heard = !player.dead && !floor && heardPlace();
      if (heard) wantLook = clamp(torsoTo(heard) * 0.9, -1.08, 1.08);
    }
    
    
    if (moving || turning || player.dead || player.struggle || floor || kneeling || target
        || shaking() || reachT < REACH_TIME || fireT < FIRE_TIME) {
      if (stillFor > 0) { stillFor = 0; glanceAt = 10 + Math.random() * 4; }
    } else {
      stillFor += dt;
    }
    prevYaw = player.yaw;

    
    
    
    headLook = headLook + (wantLook - headLook) * (1 - Math.exp(-6.5 * dt));
    
    
    
    
    
    
    neck.rotation.set(0, 0, show ? -headLook * (1 - show.u) + show.headTurn : -headLook);
    if (liveNow || inPiece) { neck.position.copy(him.head.at); neck.quaternion.copy(him.head.turn); }
    him.headAfter(neck);

    
    const w = canvas.clientWidth || 960; const h = canvas.clientHeight || 540;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      turnSnapGrid(camera.aspect);
      camera.updateProjectionMatrix();
    }

    
    
    
    
    
    
    
    
    
    const stillWorld = !!(calm || access.reducedMotion);
    stepGoodsLights(ctx, now, dt, { calm: stillWorld });
    stepHoleLights(ctx, dt, { calm: stillWorld });
    if (look) look.step(now, dt, { calm: stillWorld });
    stepEyeShine(birds, { look, eye: camera.position, now, dt, calm: stillWorld });
    
    
    if (swingers.length) {
      const bodies = [];
      const body = (key, x, z) => { const p = swingPrev.get(key); bodies.push({ x, z, px: p ? p[0] : x, pz: p ? p[1] : z }); swingPrev.set(key, [x, z]); };
      body(player, player.x, player.z);
      for (const b of birds) if (b.alive) body(b, b.x, b.z);
      swingStats.brushed += stepSwingers(swingers, dt, { calm: stillWorld, bodies });
      for (const w of swingers) { const t = tiltOf(w.s); w.g.rotation.x = t.rx; w.g.rotation.z = t.rz; }
    }
    
    
    if (airDrift) {
      const focus = [{ x: player.x, z: player.z }];
      for (const { body: q } of mates) if (q.visible) focus.push({ x: q.position.x, z: q.position.z });
      airDrift.step(dt, { focus, beasts: birds.filter((b) => b.alive), split: splitOn, calm: stillWorld, camera, look, heightPx: canvas.height || 900 });
    }
    
    if (deckGroup.userData.idle) {
      const focus = [player]; for (const { body: q } of mates) if (q.visible) focus.push(q.position);
      deckGroup.userData.idle.step(dt, { focus, split: splitOn, calm: stillWorld, stillAir: !!(look && look.stillAir), camera, look, heightPx: canvas.height || 900 });
    }

    
    if (rockFx && rockFx.step(dt, { split: splitOn, camera, look, heightPx: canvas.height || 900 })) shake = Math.max(shake, 0.9);

    
    
    
    
    
    stepHazards(ctx, dt);
    
    
    
    
    
    
    
    
    
    if (!(coopNet && coopNet.told)) { stepBeats(ctx, dt); stepEncounters(ctx, dt, stageWaits()); stepSuspense(ctx, dt); }
    if (!(coopNet && coopNet.told)) stepPiece(ctx, dt);   
    stepLight(ctx, dt);   

    
    if (decals) decals.step(dt);
    if (impacts) impacts.step(dt);
    if (ricochets) ricochets.step(dt);
    if (tracers) tracers.step(dt);
    {
      
      
      const c = casings.step(dt);
      if (c.landedAt) {
        const at = audio.at(c.landedAt[0], c.landedAt[2]);
        if (at) sfxSheet.play('shellDrop', { dest: at, gain: 0.35, rate: 0.9 + Math.random() * 0.2 });
      }
    }
    for (const l of leaks) l.step(dt);
    for (const w of wires) w.step(now);

    creakIn -= dt;
    if (creakIn <= 0) {
      creakIn = 9 + Math.random() * 16;
      
      
      
      
      
      const gx = player.x + (Math.random() - 0.5) * 9;
      const gz = player.z + (Math.random() - 0.5) * 22;
      if (!(Math.random() < 0.25 && settleSfx(gx, gz))) creakSfx(gx, gz);
    }

    sparkIn -= dt;
    if (sparkIn <= 0 && wires.length) {
      sparkIn = 3.5 + Math.random() * 6;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const inRange = wires.filter(
        (q) => Math.hypot(q.tip[0] - player.x, q.tip[2] - player.z) < 16,
      );
      const pool = inRange.length ? inRange : wires;
      const w = pool[Math.floor(Math.random() * pool.length)];
      sparkStats.fired += 1;
      if (Math.hypot(w.tip[0] - player.x, w.tip[2] - player.z) < 14) sparkStats.near += 1;
      sparkAt(w.tip);
      sparkFlash = 0.34;
      sparkSfx(w.tip[0], w.tip[2]);
    }
    if (actCardT > 0) { actCardT -= dt; if (actCardT <= 0) hud.msg(''); }
    
    
    
    if (gradeEl) gradeEl.style.background = 'rgba(2, 5, 4, 0.34)';
    if (!player.dead) tally.secs += dt;
    if (rideHome) {
      rideHome = stepRideHome(rideHome, dt);
      if (gradeEl) gradeEl.style.background = `rgba(0, 0, 0, ${rideHome.dark.toFixed(3)})`;
      if (rideHome.over) beginEnding();
    }
    
    
    
    
    
    if (library && library.screen) {
      const hum = 0.92 + Math.sin(now * 13.7) * 0.03 + Math.sin(now * 3.1) * 0.03;
      const drop = (Math.sin(now * 0.43) > 0.997) ? 0.55 : 1;
      
      
      
      library.screen.material.color.setHex(0x6ff0d8).multiplyScalar(hum * drop);
    }
    sparkFlash = Math.max(0, sparkFlash - dt);
    
    
    sparkPt.material.opacity = sparkFlash > 0
      ? (Math.random() > 0.35 ? 0.95 : 0.2) * flashScale(access) : 0;
    
    
    if (sparkFlash > 0 && sparkGeo) {
      const a = sparkGeo.attributes.position;
      for (let i = 0; i < SPARK_N; i += 1) {
        a.setY(i, a.getY(i) - dt * (0.9 + i * 0.15));
      }
      a.needsUpdate = true;
    }


    
    
    
    
    
    
    
    if (reticEl) {
      if (target) {
        
        
        
        
        const th = bodyHeightOf(target.kind);
        const ay = (aimLowNow ? legAimHeight(target.kind) : centreMassHeight(target.kind)) * th;
        tmpV.set(target.x, ay, target.z).project(camera);
        const at = onGlass(tmpV, splitOn);
        reticEl.style.opacity = at ? '0.92' : '0';
        if (at) {
          reticEl.style.left = `${at.left}%`;
          reticEl.style.top = `${at.top}%`;
        }
      } else {
        reticEl.style.opacity = '0';
      }
      
      
      
      reticHitT += dt;
      reticEl.classList.toggle('low', aimLowNow);
      reticEl.classList.toggle('hit', reticHitT < RETIC_HIT_S);
    }
    
    
    
    
    {
      const h = player.vitals.health;
      if (lastHealth !== null && h < lastHealth) hurtAcc += lastHealth - h;
      lastHealth = h;
      if (hurtAcc >= 3) { hurtAcc = 0; hurtT = 0; }
      hurtT += dt;
      if (hurtEl) {
        const k = hurtT < HURT_S ? 1 - hurtT / HURT_S : 0;
        hurtEl.style.opacity = k > 0 ? (0.88 * k * k).toFixed(3) : '0';
      }
    }

    
    
    const dread = dreadNow();
    showDread(dread.shut);
    if (player.away || player.scripted) {   
      paIn = Math.max(paIn, 9);
      if (barks.current?.who === 'pa') { barks.current = null; voxSheet.silence(); }
    }
    if (rideIsQuiet()) {   
      paIn = Math.max(paIn, 9);
      if (barks.current?.who === 'pa') { barks.current = null; voxSheet.silence(); }
    }
    if (!dread.quiet) paIn -= dt;
    if (paIn <= 0 && !player.dead && !tellsStory(barks)) {
      
      const last = goesHome(level, fight);
      paIn = last ? 1e9 : 22 + Math.random() * 26;
      tannoy(last ? ENDING.pa : null);
    }

    
    
    
    
    
    
    
    
    const barkSpotted = !player.dead
      && birds.some((b) => b.alive && b.anim && b.anim.state !== 'dormant'
        && Math.hypot(b.x - player.x, b.z - player.z) < 16);
    if (speakAs(barks, coopNet?.guest ? 'doyle' : 'xander')) voxSheet.hush();   
    if (coopNet?.guest) voxSheet.loadDoyle();   
    stepBarks(barks, dt, {
      busy: barkSpotted || !!player.struggle || !!player.latchedBy || !!player.away || !!player.scripted || rideIsQuiet()
        || player.dead || dread.quiet,
      horse: !isBoss ? null : !bossHoldsLift() ? 'down' : fight?.meet?.phase === 'wait' ? 'waits' : 'fights',
      find: findNear(ctx.finds || [], player)?.id,   
    });
    
    
    
    
    
    {
      const cb = currentBark(barks);
      const key = cb ? cb.who + '|' + cb.text : null;
      if (key !== mumbleState.lastKey) {
        mumbleState.lastKey = key;
        if (cb && cb.who === 'xander') {
          
          
          
          
          
          
          const dv = voxSheet.speak(clipOf(cb));
          if (dv > 0 && barks.current) {
            barks.current.until = Math.max(barks.current.until, barks.t + dv + 0.3);
            barks.quietUntil = Math.max(barks.quietUntil, barks.t + dv + 0.7);
          } else mumbleSay(cb.text);
        } else if (mumbleState.stop) { mumbleState.stop(); mumbleState.stop = null; }
      }
    }
    if (barkSpotted && !barkSpottedWas) {
      
      
      let near = null; let nearD = 16;
      for (const b of birds) {
        const d = Math.hypot(b.x - player.x, b.z - player.z);
        if (b.alive && b.anim && b.anim.state !== 'dormant' && d < nearD) { near = b; nearD = d; }
      }
      const of = near?.kind ?? null;
      if (!say(barks, 'firstSight', { of })) say(barks, 'sight', { of });
    }
    barkSpottedWas = barkSpotted;
    
    
    
    if (!player.dead) {
      if (player.vitals.health < 30 && barkHealthWas >= 30) say(barks, 'lowHealth');
      const bolts = ammoBark(barkAmmoWas, boltsLeft(player.weapon));
      if (bolts && !(bolts === 'lowAmmo' && bossHoldsLift())) say(barks, bolts);
    }
    barkHealthWas = player.vitals.health;
    barkAmmoWas = boltsLeft(player.weapon);

    
    const hunted = birds.some((b) => b.alive && Math.hypot(b.x - player.x, b.z - player.z) < 13);
    
    
    audio.duck(hunted && !inSafe);
    tape.rest(safeRoom && !player.dead ? restHeard(safeRoom, player) : 0);
    const still = goesHome(level, fight);   
    tape.hush(still ? 0 : dread.music);
    
    
    
    
    roomToneLevel(inSafe, still ? 0 : dread.air);

    
    
    
    breathIn -= dt;
    if (breathIn <= 0 && !player.dead) {
      const sp = player.vitals.stamina ?? 100;
      const spent = Math.max(0, 1 - sp / 100);
      if (spent > 0.25) {
        breathSfx(spent > 0.65);
        breathIn = 1.5 - spent * 0.85;
      } else {
        breathIn = 1.2;
      }
    }

    
    nearLocker = null;
    if (!player.dead && !player.struggle) {
      for (const l of lockers) {
        if (Math.hypot(player.x - l.x, player.z - l.z) < 1.05) { nearLocker = l; break; }
      }
    }
    
    
    
    
    
    if (hidden && !nearLocker && hideSettled(hide)) {
      hide = createHide(); hideLocker = null; hideFrom = null; hidden = false;
    }
    const hint = $('hint');
    if (hint) {
      
      
      
      
      
      const reloadUp = wantsReload(player.weapon) && !player.struggle && !player.dead && !hidden && !nearLocker;
      document.body.classList.toggle('reloadCall', reloadUp);
      const lowUp = !reloadUp && !aimLowNow && (target?.anim?.braceT || 0) > 0 && !player.struggle && !player.dead && !hidden && !nearLocker;
      document.body.classList.toggle('lowCall', lowUp);
      hint.style.display = (nearLocker || hidden || reloadUp || lowUp) ? 'block' : (hintShown ? 'block' : 'none');
      const want = (nearLocker || hidden) ? lockerHint(lastInput, hidden)
        : (reloadUp ? reloadCall(lastInput) : lowUp ? lowCall(lastInput) : (hintShown ? (hintFor(lastInput) || HINT_HTML) : null));
      if (want != null && hint.innerHTML !== want) hint.innerHTML = want;
    }
    
    {
      const fb = document.getElementById('fireBtn');
      const label = fireLabel(player.weapon, { struggling: !!player.struggle });
      if (fb && fb.textContent !== label) fb.textContent = label;
    }
    if (hidden) {
      
      player.x = nearLocker.x;
      player.z = nearLocker.z;
    }
    if (bars) bars.style.opacity = hidden ? '1' : '0';

    
    if (isBoss && boulder && fight) {
      const bp = deck.boulder;
      const floorY = ARENA.boulderR * 0.84;   
      let y = bp.y;
      if (fight.boulder === 'falling') {
        
        const u = Math.min(1, fight.boulderT / BOSS_HORSE.rockFall);   
        y = bp.y - (bp.y - floorY) * u * u;
      } else if (fight.boulder === 'landed') {
        y = floorY;
      } else if (fight.boulder === 'rewinding') {
        y = floorY + (bp.y - floorY) * Math.min(1, fight.boulderT / BOSS_HORSE.rewind);
      }
      
      const on = rockOnHorse(fight, birds.find((b) => b.kind === 'horse'), bp);
      if (on) y = on.y;
      boulder.position.set(on ? on.x : bp.x, y, on ? on.z : bp.z);
      
      const sway = fight.boulder === 'hung' ? 0.05 : 0;
      
      if (fight.boulder !== 'landed') boulder.rotation.set(Math.sin(now * 0.9) * sway, now * 0.21, Math.sin(now * 0.7) * sway);
      if (cable) {
        hangCable(cable, ARENA.height, y + ARENA.boulderR);
        cable.visible = fight.boulder === 'hung' || fight.boulder === 'rewinding';
      }
      
      const lamp = deckGroup.userData.rockLamp;
      if (lamp) {
        lamp.visible = cable ? cable.visible : true; lamp.position.y = Math.min(y + ARENA.boulderR + ROCK_LAMP.over, ARENA.height - 0.12);
        lamp.material.color.setHex(rockSays(fight.boulder, now, !!(calm || access.reducedMotion)));
      }
      if (fight.boulder !== 'rewinding') winchT = 0;
      else if ((winchT -= dt) <= 0) { winchT = 1.15 + Math.random() * 0.3; cue('chainRattle', { x: bp.x, z: bp.z, gain: 0.4, rate: 0.72 + Math.random() * 0.12 }); }
      if (rockWas === 'rewinding' && fight.boulder === 'hung') cue('hookSlide', { x: bp.x, z: bp.z, gain: 0.9, rate: 0.7 });
      rockWas = fight.boulder;
    }
    if (bossWonIn > 0) {
      bossWonIn -= dt;
      if (bossWonIn <= 0 && !player.dead) { feh_track('run_win', { deck: level }); reportRun('won'); }
    }

    
    
    
    
    
    
    
    
    
    if (pendingPickup && reachT >= REACH_TIME * 0.5) {
      const it = pendingPickup;
      pendingPickup = null;
      it.mesh.visible = false;
      
      
      
      
      
      if (it.ammo) player.weapon.reserve += it.n ?? 24;
      
      
      
      
      
      else if (it.medkit) player.vitals.health = MAX_HEALTH;
      else player.vitals.health = Math.min(MAX_HEALTH, player.vitals.health + (it.n ?? 35));
      liftChime();
      
      if (it.arena || (it.room && actCardT <= 0)) { hud.msg(it.ammo ? `+${it.n} BOLTS` : 'FIRST AID'); actCardT = 1.6; }
    }
    for (const it of pickups) {
      if (restock(it, isDry(player.weapon) && pendingPickup !== it, dt)) it.mesh.visible = true;   
      if (it.taken) continue;
      
      
      
      
      it.mesh.rotation.y = now * (it.spin ?? 1.1);
      it.mesh.position.y = (it.baseY ?? 0.15) + Math.sin(now * 2.2) * (it.bob ?? 0.03);
      
      
      
      
      
      
      if (!player.dead && !player.struggle && !floor && !kneeling && reachT >= REACH_TIME
          && Math.hypot(player.x - it.x, player.z - it.z) < 0.9) {
        it.taken = true;
        reachT = 0;
        pendingPickup = it;
      }
    }

    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const wasSafe = inSafe;
    inSafe = !player.dead && safeRoom
      && player.x > safeRoom.x0 && player.x < safeRoom.x1
      && player.z > safeRoom.z0 && player.z < safeRoom.z1;
    if (inSafe !== wasSafe) {
      if (inSafe) {
        liftChime();
        
        
        say(barks, 'safe');
      }
    }
    
    
    
    
    
    
    {
      
      
      
      
      
      
      const canRest = !player.dead && !player.struggle
        && !moving && !turning && !fireHeld && !hidden;
      const sp = player.vitals.stamina ?? 100;
      if (sp <= 1) blown = true;
      if (sp > 35 || !canRest) blown = false;
      const wantRest = canRest && (inSafe || blown);
      if (wantRest) safeIdle += dt; else safeIdle = 0;
      
      if (safeIdle > (blown ? 0.15 : REST_AFTER)) resting = true;
      if (!wantRest) resting = false;
      const RT = 1.45;
      restT = Math.max(0, Math.min(RT, restT + (resting ? dt : -dt * 1.6)));
      restNow = restT > 0 ? { k: restT / RT, seated: restT >= RT } : null;
    }
    if (inSafe) {
      player.vitals.health = Math.min(MAX_HEALTH, player.vitals.health + 5.5 * dt);
      if (!safeResupplied) {
        safeResupplied = true;
        player.weapon.ammo += 30;
      }
    }

    
    
    
    
    
    
    
    
    {
      const nearLib = !!library && !player.dead
        && Math.hypot(player.x - library.x, player.z - library.z) < 1.6;
      nearBench = !!workbench && !player.dead
        && Math.hypot(player.x - workbench.x, player.z - workbench.z) < 1.7;
      if (nearLib !== nearLibrary) {
        nearLibrary = nearLib;
        hud.readable(nearLib);
        if (nearLib) papers?.near(chapterFor(level));
      }
      if (nearLib) {
        const c = canvas.getBoundingClientRect(); const m = $('mapScreen').getBoundingClientRect();
        const b = $('readBtn'); const px = (q) => q && { x: (q.left / 100) * c.width, y: (q.top / 100) * c.height };
        const hair = px(onGlass(tmpV.set(player.x, HAIR_AT, player.z).project(camera), splitOn));
        tmpV.set(library.x, READ_AT, library.z).project(camera);
        const s = readSpot(onGlass(tmpV, splitOn), c.width, c.height, { w: b.offsetWidth, h: b.offsetHeight },
          m.width > 0 ? { left: m.left - c.left, right: m.right - c.left, top: m.top - c.top, bottom: m.bottom - c.top } : null, hair);
        b.style.left = `${s.x}px`; b.style.top = `${s.y}px`;
      }
      if (remarkT > 0 && (remarkT -= dt) <= 0) say(barks, 'paper', { force: true });
    }

    
    
    
    
    
    
    
    
    
    if (liftCar && !player.dead) {
      const toCar = Math.hypot(player.x - liftCar.x, player.z - liftCar.z);
      const near = toCar < LIFT.callRadius;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const inCar = insideCar(liftCar, player.x, player.z, LEAF.pad - 0.02, LEAF.pad + LEAF.halfThick);
      const was = ride.phase;
      
      
      
      
      
      
      
      
      
      const coopInside = coopNet ? coopNet.liftInside(inCar) : inCar;
      
      
      
      
      
      
      
      
      
      
      const lensInCar = !!camEye && !!deck && (cellAt(deck, camEye.x, camEye.z)?.kind === 'bay'
        
        || (!!coopCamState && cellAt(deck, coopCamera.position.x, coopCamera.position.z)?.kind === 'bay'));
      const away = toCar > LIFT.clearRadius && (!lensInCar || toCar > LIFT.clearRadius + 6);
      
      
      const freed = isBoss && !!fight && fight.dead && !bossHoldsLift(); const freeWas = liftFreeT;
      liftFreeT = freed ? liftFreeT + dt : 0; const called = liftFreeT > FREED_AFTER; const paired = !!(coopNet && coopNet.active);
      if (called && freeWas <= FREED_AFTER && paired) liftChime();
      ride = stepLift(ride, rideGoesOn() ? dt : 0, { near: near || (called && !paired), inside: coopInside, away, locked: bossHoldsLift() });
      
      
      
      
      
      
      
      
      if (sinceArrive >= 0) {
        sinceArrive += dt;
        if (ride.phase === 'clear' || ride.phase === 'idle') sinceArrive = -1;
        else if (sinceArrive > (LIFT.settle + LIFT.doorTime) * 2 + 1) {
          ride = { ...ride, phase: 'clear', t: 0, door: 1, sealed: false, event: 'ready' };
          liftForced += 1;
          sinceArrive = -1;
        }
      }

      
      
      
      
      
      
      
      
      
      
      
      
      if (was !== 'closing' && ride.phase === 'closing') {
        if (coopNet) coopNet.lift('closing', level);   
        for (const b of birds) {
          b.alive = false;
          b.latched = false;
          if (b.mesh) b.mesh.visible = false;
          if (b.flame) b.flame.visible = false;
          b.burn = null;
        }
        
        
        
        
        
        
        
        
        
        
        
        endStruggleWith();
      }
      
      
      
      
      
      if (ride.phase === 'riding') {
        const floorsGone = Math.floor(ride.rise * LIFT_FLOORS);
        if (floorsGone > liftFloorsHeard) {
          liftFloorsHeard = floorsGone;
          sfxSheet.play('liftPass', { gain: 0.5, rate: 0.96 + Math.random() * 0.08 });
        }
      } else if (ride.phase === 'idle' || ride.phase === 'opening') liftFloorsHeard = 0;
      
      
      
      
      if (ride.event === 'open') { liftChime(); if (coopNet) coopNet.lift('boarding', level); }
      
      
      
      else if (ride.event === 'reopen') { doorSfx(true); liftStats.reopens += 1; if (coopNet) coopNet.lift('opening', level); }
      else if (ride.event === 'shut') doorSfx(false);
      else if (ride.event === 'arrive') { sinceArrive = 0; }
      else if (ride.event === 'ready') {
        sinceArrive = -1;
      }
      else if (ride.event === 'depart' && goesHome(level, fight)) {
        if (coopNet && coopNet.active) coopNet.lift('riding', level);
        leaveStation();
      } else if (ride.event === 'depart') {
        
        
        
        level += 1;
        
        
        
        if (coopNet && coopNet.active) { coopNet.setPhase('lift'); coopNet.lift('riding', level); }
        
        
        
        
        newDeck(barks, level);
        liftStats.rides += 1;
        
        
        if (!coopNet?.watching) { saveProgress({ deck: level }); saveTally(tally); }   
        feh_track('deck_reached', { deck: level, act: actFor(level) });
        buildWorld(level);
        
        
        
        
        
        
        
        placeCar(deck.bays[0]);
        player.x = liftCar.x; player.z = liftCar.z;
        
        
        player.yaw = Math.atan2(-liftCar.face.x, liftCar.face.z);
        
        
        
        
        
        if (coopNet && coopNet.active) {
          coopNet.setPhase('deck', { level, seed: level });
          coopNet.lift('arriving', level);
          const mine = coopNet.spawn({ x: liftCar.x, z: liftCar.z, yaw: player.yaw });
          if (mine) { player.x = mine.x; player.z = mine.z; player.yaw = mine.yaw; }
        }
        
        
        
        if (floor && floor.up === null) {
          const lie = lieInCar(liftCar, player.x, player.z);
          player.x = lie.x; player.z = lie.z;
          floorFall = startDeath(player, XANDER_H, deckMove);
        }
        for (const m of mates) m.fall = null;
        coopCamState = null; coopCamState2 = null; rideCorner.fill(0);
        
        
        
        
        
        
        
        
        
        camState = null;
        placeCamera(0);
        
        
        
        
        hide = createHide(); hideLocker = null; hideFrom = null;
        hidden = false;
        inSafe = false;
        
        
        player.weapon = readyWeapon('boltDriver', { ammo: 48 });
        safeResupplied = false;
        liftHum(true);
        
        
        if (!rideIsQuiet()) say(barks, 'lift');   
      } else if (ride.event === 'arrive') {
        liftHum(false);
        
        
        
        if (!sfxSheet.play('liftChime', { gain: 0.9 })) {  }
        doorSfx(true);
      }
      
      
      
      
      
      
      
      
      
      if (ride.phase === 'idle' && liftCar && liftCar.kind === 'arrival') {
        placeCar(deck.bays[1]);
      }
      
      if (liftLamp && liftCar) {
        const sign = liftSign(bossHoldsLift(), liftMetres(), freed);
        
        lockSaid = Math.max(0, lockSaid - dt);
        if (sign.says && liftCar.kind !== 'arrival' && lockSaid <= 0) {
          lockSaid = LOCK_AGAIN; paIn = Math.max(paIn, 14);
          cue('klaxon', { x: liftCar.x, z: liftCar.z, gain: 0.45 }); tannoy('pa46');
        }
        liftLamp.color.setHex(sign.lamp);
        lift?.userData.lit?.color.setHex(sign.button);
      }
      if (was === 'idle' && ride.phase === 'opening') doorSfx(true);
      deckGroup.userData.carNumber?.userData.show(lampSays(ride, level));   
      hud.riding(rideHasHim(ride.phase));   

      
      
      if (liftDoors) {
        for (const d of liftDoors) {
          d.position.x = d.userData.homeX + d.userData.side * ride.door * (LIFT.width / 2);
        }
      }

      
      
      
      
      
      
      
      syncLiftColliders();
      liftStats.forced = liftForced;
      if (liftColliders && leafContact(liftColliders.all, player.x, player.z)) liftStats.leafHits += 1;
    }

    
    
    
    
    
    
    
    
    
    

    
    
    
    
    
    if (portrait) {
      const nearest = birds.reduce((d, b) => (b.alive
        ? Math.min(d, Math.hypot(b.x - player.x, b.z - player.z)) : d), Infinity);
      let expr = 'calm';
      if (player.dead) expr = 'dead';
      else if (player.struggle) expr = 'afraid';
      else if (player.vitals.health < 55) expr = 'hurt';
      else if (nearest < 7) expr = 'afraid';
      else if (nearest < 20) expr = 'alert';
      portrait.set(expr);
      
      faceMat.uniforms.uMap.value = faces[expr];
      portrait.draw(now);
    }

    if (mapCv) {
      
      
      
      
      
      
      
      const mb = Math.atan2(-(camTarget.x - camEye.x), camTarget.z - camEye.z);
      
      
      
      if (pieceBelow()) mapCv.getContext('2d').clearRect(0, 0, mapCv.width, mapCv.height);
      else drawMap(mapCv, player, birds, EXIT, level, deck, mb, rideIsShut(ride.phase) ? mapRise(ride, MAP.deckGap) : null, pickups);
    }

    
    
    
    
    const splitCams = coopCameraList(dt);
    
    
    
    if (splitOn && !splitCams) {
      camera.aspect = canvas.width / canvas.height;
      camera.updateProjectionMatrix();
    }
    splitOn = !!splitCams;
    if (splitCams) renderSplit({ renderer, scene, cameras: splitCams, width: canvas.width, height: canvas.height,
      before: (i) => coopFades[i]?.on(), after: (i) => coopFades[i]?.off() });
    else renderer.render(scene, camera);
    if (coopHud) paintCoopHud();
    frameCount += 1;
    shotFlash = Math.max(0, shotFlash - dt);
    
    
    const flashK = flashScale(access);
    hud.paint({
      health: player.vitals.health,
      maxHealth: MAX_HEALTH,
      stamina: player.vitals.stamina,
      struggle: player.struggle,
      lastInput,
      alive: !player.dead,
      
      
      
      
      
      
      
      
      
      
      
      
      
      remaining: birds.filter((b) => b.alive && b.anim
        && (b.kind === 'horse' || b.anim.state !== 'dormant') && !(b.fatigue && b.fatigue.gaveUp)).length,
      
      inView: pieceInView() || birds.some((b) => b.alive && b.mesh.visible && !entrances.some((q) => q.b === b && q.e.phase === 'telegraph')
        && plainToSee(b)),
      aimD: aimLatch.up && aimAt ? aimAt.d : null,   
      ammo: player.weapon.ammo,
      
      
      
      
      reserve: player.weapon.reserve,
      reloading: player.weapon.reloading > 0,
      needsReload: needsReload(player.weapon),
      range: Math.round(player.weapon.spec?.range ?? 0),
      
      
      
      
      
      
      
      
      
      
      ep: Math.max(0, 100 - gateMeshes.filter((m) => m.opened).length * 9
        - Math.min(30, (level - 1) * 3)),
      deckNo: level,
      flash: shotFlash > 0 && flashK > 0.3 && (now - lastFlashAt) >= flashGap(access),
      bark: currentBark(barks), barkT: barks.t,
    });
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  
  {
    const el = (id) => document.getElementById(id);
    
    
    let syncOptions = () => {};
    let leaveAnyway = false;
    const setPaused = (on) => {
      
      
      
      if (on && menuUp) return;
      if (on && (intro && !intro.done)) return;
      if (on && player.dead) return;
      if (on && paused) return;   
      paused = !!on;
      if (!paused) papers?.put();
      const p = el('pause');
      if (p) p.style.display = paused ? 'flex' : 'none';
      document.body.classList.toggle('modalOpen', paused);
      if (paused) {
        weaponSfx.quiet();
        leaveAnyway = false;
        menuPages.show('paused', 'home');
        
        const fr = el('pauseFriend'); if (fr) fr.hidden = !!(coopNet && coopNet.active);
        const w = el('pauseWhere');
        if (w) w.textContent = `DECK ${level}`;
        const st = el('saveState');
        const existing = readLocalSave();
        if (st) st.textContent = existing ? `Last save: ${describeSave(existing, Date.now())}` : 'No save yet.';
        
        
        
        const cl = el('saveCloud');
        if (cl) {
          cl.textContent = 'Checking your account…';
          cloudWho().then((who) => {
            cl.textContent = who
              ? `Signed in as ${who} — saves also go to your account.`
              : 'Saved on this browser only. Sign up on magesticanstudios.com to keep your save if you clear your browser or switch device.';
          }).catch(() => { cl.textContent = 'Saved on this browser only.'; });
        }
      }
    };
    
    
    
    
    
    
    
    
    
    
    {
      const KEY = 'feh.muted';
      audio.setMuted(readMuted(KEY, false));
      const wire = (host, id) => {
        if (!host) return;
        mountSoundToggle({
          host,
          id,
          className: 'menuBtn',
          isMuted: () => audio.muted,
          setMuted: (on) => { audio.setMuted(writeMuted(KEY, on)); },
        });
      };
      wire(el('bootRow'), 'bootSound');
      wire(el('pauseRow'), 'pauseSound');
      syncSoundToggles();
    }
    el('resumeBtn')?.addEventListener('click', () => setPaused(false));
    el('pause')?.addEventListener('click', (e) => { if (e.target === el('pause') && !papers.open) setPaused(false); });

    
    
    
    
    
    
    
    
    {
      const setSettings = (patch) => {
        settings = resolveSettings({ ...settings, ...patch });
        saveSettings(settings);
        applySettings();
        return settings;
      };
      
      
      
      const SLIDERS = [
        ['setCamDist', 'outCamDist', 'camDistance'],
        ['setSens', 'outSens', 'sensitivity'],
        ['setSubs', 'outSubs', 'subtitleScale'],
      ];
      for (const [inputId, outId, key] of SLIDERS) {
        const input = el(inputId); const out = el(outId);
        if (!input) continue;
        const show = () => { if (out) out.textContent = `${toPercent(settings[key])}%`; };
        input.value = String(toPercent(settings[key]));
        show();
        input.addEventListener('input', () => {
          setSettings({ [key]: fromPercent(input.value) });
          
          
          
          input.value = String(toPercent(settings[key]));
          show();
        });
      }
      const inv = el('setInvert');
      if (inv) {
        inv.checked = !!settings.invertStick;
        inv.addEventListener('change', () => setSettings({ invertStick: inv.checked }));
      }
      const rum = $('setRumble');
      if (rum) {
        rum.checked = settings.rumble;
        rum.addEventListener('change', () => setSettings({ rumble: rum.checked }));
      }
      const ACCESS_BOX = { reducedMotion: 'psReduced', noFlash: 'psFlash', holdStruggle: 'psHold', bigText: 'psText' };
      const syncAccessBoxes = () => { for (const k of ACCESS_KEYS) { const a = el(ACCESS_BOX[k]); if (a) a.checked = !!access[k]; } };
      for (const k of ACCESS_KEYS) {
        const box = el(ACCESS_BOX[k]);
        if (!box) continue;
        box.addEventListener('change', () => {
          access = resolveAccess({ ...access, [k]: box.checked }, { prefersReducedMotion: !!calm });
          saveAccess(access);
          applySettings();
          syncAccessBoxes();
        });
      }
      
      syncOptions = () => {
        syncAccessBoxes();
        for (const [inputId, outId, key] of SLIDERS) {
          const input = el(inputId); const out = el(outId);
          if (input) input.value = String(toPercent(settings[key]));
          if (out) out.textContent = `${toPercent(settings[key])}%`;
        }
        if (inv) inv.checked = !!settings.invertStick;
        if (rum) rum.checked = settings.rumble;
      };
    }
    menuPages = installMenuPages({ onShow: (card, page, from) => { if (page === 'options') syncOptions(); if (page === 'papers') papers.list(); onMenuPage(card, page, from); } });
    papers = installPapers({
      show: (page) => menuPages.show('paused', page), pause: setPaused,
      onRead: () => { remarkT = 0.9; barks.current = null; },
    });
    
    
    const toStartMenu = (page) => {
      const own = !(coopNet && coopNet.active) || coopNet.mode === 'host';
      if (own && !leaveAnyway) {
        const save = makeSave(runState(), Date.now());
        if (!writeLocalSave(save)) {
          leaveAnyway = true;
          const st = el('saveState'); if (st) st.textContent = 'This browser refused to store the save. Press again to leave without it.';
          return;
        }
        saveProgress({ deck: save.deck, seenIntro: true }); saveTally(tally);
      }
      try { if (page) sessionStorage.setItem('feh.open', page); } catch {  }
      const u = new URL(window.location.href); u.searchParams.delete('join');
      if (u.href === window.location.href) window.location.reload(); else window.location.replace(u.href);
    };
    el('pauseHome')?.addEventListener('click', () => toStartMenu(''));
    el('pauseFriend')?.addEventListener('click', () => toStartMenu('friend'));
    el('saveBtn')?.addEventListener('click', async () => {
      const btn = el('saveBtn');
      const st = el('saveState');
      if (btn) btn.disabled = true;
      const save = makeSave(runState(), Date.now());
      const okLocal = writeLocalSave(save);
      
      
      saveProgress({ deck: save.deck, seenIntro: true }); saveTally(tally);
      if (st) st.textContent = okLocal ? 'Saved on this browser…' : 'This browser refused to store the save.';
      if (okLocal) {
        const up = await cloudPush(save);
        if (st) {
          st.textContent = up
            ? `Saved — ${describeSave(save, Date.now())} — and copied to your account.`
            : `Saved — ${describeSave(save, Date.now())} — on this browser.`;
        }
        feh_track('game_saved', { deck: save.deck, cloud: up });
      }
      if (btn) btn.disabled = false;
    });
    
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      if (menuUp) return;                    
      if (intro && !intro.done) return;      
      e.preventDefault();
      setPaused(!paused);
    });
    
    
    window.addEventListener('blur', () => { if (!player.dead) setPaused(true); });
    api_setPaused = setPaused;
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  return {
    beginIntro,
    
    
    progress: () => loadProgress(),
    markIntroSeen: () => saveProgress({ seenIntro: true }),
    
    
    
    loadSave(raw) {
      const save = normaliseSave(raw);
      if (!save) return null;
      level = Math.max(1, save.deck);
      setPlayed(save.pieces);
      buildWorld(level);
      ride = parkedOpen();
      syncLiftColliders();
      
      
      
      
      if (insideLevel(deck, save.x, save.z, 0.4)) {   
        player.x = save.x; player.z = save.z; player.yaw = save.yaw;
      } else {
        player.x = deck.start.x; player.z = deck.start.z;
      }
      player.vitals.health = Math.max(1, save.health);
      if (player.vitals.stamina !== undefined) player.vitals.stamina = save.stamina;
      if (save.weapon) {
        try { player.weapon = readyWeapon(save.weapon, { ammo: save.ammo }); } catch {  }
      }
      camState = null;   
      
      player.latchedBy = null; player.struggle = null;
      for (const b of birds) b.latched = false;
      saveProgress({ deck: level, seenIntro: true });
      return level;
    },
    
    
    
    
    
    
    
    
    
    
    resumeAt(deckNo) {
      const n = Math.max(1, Math.floor(deckNo) || 1);
      level = n;
      buildWorld(n);
      ride = parkedOpen();
      syncLiftColliders();
      
      
      player.x = deck.start.x;
      player.z = deck.start.z;
      player.vitals.health = MAX_HEALTH;
      
      
      
      camState = null;
      saveProgress({ deck: n });
      return level;
    },
    
    
    retry() {
      if (!player.dead || splitOn || (coopNet && coopNet.active)) return false;
      endStruggleWith();
      player.dead = false; player.vitals = spawnVitals(); player.weapon = readyWeapon('boltDriver', { ammo: 8, reserve: 40 }); player.staggerT = 0;
      deathT = 0; deadFor = 0; lastFall = null; lastLine = null; lastShot = null;
      floor = null; floorDown = false; floorFall = null;
      runReported = false; bossWonIn = 0; flinchHp = MAX_HEALTH;
      target = null; fallen = null; lay = null; aimLatch = createAimLatch(); gunLatch = createAimLatch(); gunYaw = 0; dropBlow(blow);
      hide = createHide(); hideLocker = null; hideFrom = null; hidden = false; inSafe = false; safeResupplied = false;
      document.body.classList.remove('dead', 'floored');
      hud.msg(''); this.resumeAt(level); player.yaw = 0;
      document.getElementById('over').style.display = 'none';
      feh_track('run_retry', { deck: level });
      return true;
    },
    
    setAccess(patch) {
      access = resolveAccess({ ...access, ...patch }, { prefersReducedMotion: !!calm });
      saveAccess(access);
      applyAccess();
      return { ...access };
    },
    getAccess() { return { ...access }; },
    introActive: () => !!(intro && !intro.done),
    
    get papers() { return papers; },
    skipIntro: () => introSkipPress(),
    newRun: () => { tally = newTally(); saveTally(tally); },
    
    
    
    
    
    
    
    beginRun() { menuUp = false; },
    player, birds, touch, faces, head: xHead, neck,
    
    
    
    
    get lockers() { return lockers; },
    get safeRoom() { return safeRoom; },
    get deck() { return deck; },
    debug: createDebug(ctx),
  };
}

export { promptFor };


























function wireCoopMenu(api, go) {
  const coop = () => (api.debug && api.debug.coop) || null;
  const el = (id) => document.getElementById(id);
  const statusEl = el('coopStatus');
  const card = el('coopCard');
  const idEl = el('coopId');
  const linkEl = el('coopLink');
  const joinRow = el('coopJoin');
  if (!statusEl) return;

  
  
  
  const newCode = newCodeButton(el('coopShare'), {
    lang: document.documentElement.lang || 'en',
    onReset: () => {
      const c = coop();
      if (!c || c.mode !== 'host') return;
      c.newCode();
      show();
      statusEl.textContent = 'New code. Read this one out.';
    },
  });
  if (newCode.button) newCode.button.textContent = newCode.button.textContent.toUpperCase();

  const show = () => {
    const c = coop();
    if (!c) return;
    statusEl.textContent = c.status || '';
    newCode.show(c.mode === 'host' && !!c.code);
    if (!c.code) { card.style.display = 'none'; return; }
    card.style.display = 'block';
    idEl.textContent = (c.spoken || c.code).toUpperCase();
    const link = c.mode === 'host' && globalThis.location
      ? `${globalThis.location.origin}${globalThis.location.pathname}?join=${encodeURIComponent(c.code)}`
      : '';
    linkEl.textContent = link;
    el('coopHostRow').hidden = c.mode !== 'host';
  };
  
  const pick = (which) => {
    for (const w of ['host', 'join', 'watch']) el(`${w}Btn`)?.setAttribute('aria-pressed', String(w === which));
    joinRow.style.display = which === 'join' || which === 'watch' ? 'block' : 'none';
    joinRow.dataset.watch = which === 'watch' ? '1' : '0';
    el('coopHelp').hidden = !!which;
    el('coopAsk').textContent = which === 'watch' ? "Type your friend's code to watch" : "Type your friend's code to play";
  };
  
  const leaveRoom = () => { const c = coop(); if (c && c.leave) c.leave(); show(); };
  
  
  
  const poll = setInterval(show, 500);

  const begin = () => { clearInterval(poll); go(); };

  el('hostBtn')?.addEventListener('click', () => {
    const c = coop();
    if (!c) return;
    if (c.mode !== 'host') leaveRoom();
    pick('host');
    c.host();
    show();
    
    
    
    
    
    
    statusEl.textContent = 'Room open. Start when your friend is in.';
  });
  const ask = (which) => { leaveRoom(); pick(which); statusEl.textContent = ''; el('coopCode')?.focus({ preventScroll: true }); };
  el('joinBtn')?.addEventListener('click', () => ask('join'));
  el('watchBtn')?.addEventListener('click', () => ask('watch'));
  el('coopStart')?.addEventListener('click', () => begin());
  
  
  el('coopShare')?.addEventListener('click', () => {
    shareLink({ link: linkEl.textContent, gameName: 'Evil Hills', code: idEl.textContent, button: el('coopShare') });
  });
  const doJoin = () => {
    const c = coop();
    if (!c) return;
    const typed = el('coopCode')?.value || '';
    const r = c.join(typed, joinRow.dataset.watch === '1');
    show();
    
    if (r && r.error) { statusEl.textContent = r.error; return; }
    setTimeout(begin, 60);
  };
  el('coopGo')?.addEventListener('click', doJoin);
  el('coopCode')?.addEventListener('keydown', (e) => { if (e.code === 'Enter') doJoin(); });
  el('localBtn')?.addEventListener('click', () => {
    const c = coop();
    if (!c) return;
    leaveRoom();
    c.local();
    show();
    setTimeout(begin, 60);
  });

  
  
  
  
  const linked = coop()?.mode === 'off' ? joinFromUrl() : null;
  if (linked) {
    menuPages.show('boot', 'friend');
    pick('join');
    el('coopCode') && (el('coopCode').value = linked);
    statusEl.textContent = 'Joining from a link...';
    setTimeout(doJoin, 200);
  }
}


function joinFromUrl() {
  try {
    const u = new URL(globalThis.location.href);
    const v = u.searchParams.get('join');
    
    
    return v && /^[A-Za-z0-9-]{3,20}$/.test(v) ? v : null;
  } catch { return null; }
}

async function start() {
  lockZoom();
  
  
  
  
  installAudioUnlock();
  
  
  
  
  
  
  
  
  
  
  try { sfxSheet.load(); } catch {  }
  weaponSfx.load();   
  hurtSfx.load();     
  stepSfx.load('straw');   
  try { voxSheet.load(); voxSheet.loadCalls(1); } catch {  }
  
  
  try { initAnalytics(); trackEvent('game_open', { game: 'farmy-evil-hills' }); } catch {  }
  $('tapeMini').addEventListener('click', () => {
    const playing = tape.toggle();
    $('tapeMini').classList.toggle('on', tape.audible);
    $('tapeCap').textContent = playing ? tape.sideName : 'OFF';
  });
  $('again').addEventListener('click', () => {
    try { if (window.__feh.retry()) { $('again').blur(); return; } } catch (e) { console.warn('[feh] no retry in the page:', e); }   
    try { sessionStorage.setItem(RETRY_KEY, '1'); } catch {  }
    window.location.reload();
  });
  $('qteBtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const st = window.__feh && window.__feh.player && window.__feh.player.struggle;
    if (st) st.press('tap');
  });

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  {
    const pad = $('qtePad');
    const dot = $('qteDot');
    const toUnit = (e) => {
      const r = pad.getBoundingClientRect();
      const half = r.width / 2;
      if (!(half > 0)) return null;
      return {
        x: (e.clientX - (r.left + half)) / half,
        
        
        
        y: -(e.clientY - (r.top + r.height / 2)) / half,
      };
    };
    const showDot = (p) => {
      if (!p) { dot.style.opacity = '0'; return; }
      const r = pad.getBoundingClientRect();
      const half = r.width / 2;
      dot.style.transform = `translate(${p.x * half}px, ${-p.y * half}px)`;
      dot.style.opacity = '0.9';
    };
    let drawing = false;
    const sample = (e) => {
      const st = window.__feh && window.__feh.player && window.__feh.player.struggle;
      if (!st) return;
      const p = toUnit(e);
      if (!p) return;
      st.point(p.x, p.y);
      showDot(p);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      drawing = true;
      try { pad.setPointerCapture(e.pointerId); } catch {  }
      sample(e);
    });
    pad.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      sample(e);
    });
    const end = (e) => {
      if (!drawing) return;
      drawing = false;
      showDot(null);
      const st = window.__feh && window.__feh.player && window.__feh.player.struggle;
      
      
      
      if (st && typeof st.release === 'function') st.release();
      if (e && e.pointerId != null) {
        try { pad.releasePointerCapture(e.pointerId); } catch {  }
      }
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('pointerleave', end);
  }

  
  
  
  
  
  
  
  try {
    await breath();
    const api = await boot($('game'), hud);
    await breath();
    
    let retry = false;
    try { retry = !!sessionStorage.getItem(RETRY_KEY); sessionStorage.removeItem(RETRY_KEY); } catch {  }
    
    introMusic.load(); introSfx.load(); plates.load();
    window.__feh = api;
    if (api) {
      let started = false;
      
      
      
      
      
      
      
      document.body.classList.add('modalOpen', 'bootOpen');
      let resumeDeck = 0;
      
      let resumeSave = null;
      let canContinue = false;   
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const go = () => {
        if (started) return;
        
        
        
        
        if (api.introActive && api.introActive()) return;
        started = true;
        
        
        
        
        if (api.beginRun) api.beginRun();
        $('boot').style.display = 'none';
        
        
        document.body.classList.remove('modalOpen', 'bootOpen');
        $('hint').style.display = 'block';
        
        
        
        audio.ensure();
        
        
        
        
        
        
        try { if (api.debug.coop.active) api.debug.coop.begin(); } catch {  }
        
        
        
        const seen = !!(api.progress && api.progress() && api.progress().seenIntro);
        
        
        
        
        
        let inRoom = false;
        try { inRoom = !!(api.debug && api.debug.coop.active); } catch { inRoom = false; }
        if (!resumeSave && !resumeDeck && (!retry || canContinue) && api.newRun) api.newRun();   
        if (api.beginIntro && filmPlays({ seen, retry, continues: canContinue, resumes: !!resumeDeck, inRoom })) {
          
          
          
          
          if (api.markIntroSeen) api.markIntroSeen();
          api.beginIntro(startStationAudio);
          return;
        }
        if (resumeSave && api.loadSave) api.loadSave(resumeSave);
        else if (resumeDeck && api.resumeAt) api.resumeAt(resumeDeck);
        startStationAudio();
      };
      
      
      
      
      
      const startStationAudio = () => {
        if (!tape.audible) {
          tape.toggle();
          $('tapeMini').classList.toggle('on', tape.audible);
          $('tapeCap').textContent = tape.sideName;
        }
        roomTone();
      };
      
      
      
      
      import('../../../web-engine/progress/levelChip.js')
        .then((m) => m.mountLevelChip(document.getElementById('bootChip')))
        .then(() => tellNews(document, sessionStorage)).catch(() => {});
      $('startBtn').addEventListener('click', () => { resumeDeck = 0; go(); });
      
      {
        const prog = api.progress ? api.progress() : null;
        
        
        
        
        
        let saved = null;
        try { saved = normaliseSave(localStorage.getItem(SAVE_KEY)); } catch { saved = null; }
        canContinue = !!(saved || (prog && prog.deck > 1));
        if (canContinue) {
          const btn = $('contBtn');
          const num = $('contDeck');
          if (btn && num) {
            num.textContent = String(saved ? saved.deck : prog.deck);
            btn.style.display = '';
            
            
            
            
            
            btn.classList.add('primary');
            $('startBtn')?.classList.remove('primary');
            $('startBtn').textContent = 'NEW RUN';
            btn.addEventListener('click', () => {
              resumeDeck = saved ? saved.deck : prog.deck;
              resumeSave = saved;
              go();
            });
          }
        }
        
        $('bootNote').textContent = saved ? describeSave(saved, Date.now()) : (retry && prog && prog.seenIntro ? '' : 'Opens with a short film');
      }
      
      
      
      
      
      
      wireCoopMenu(api, go);
      
      
      
      
      
      
      try {
        mountLiveBadge({
          host: $('liveHost'),
          mine: () => (window.__feh && window.__feh.debug.coop.code) || null,
          onJoin: (room) => {
            const path = LIVE_PATH[room.game];
            if (!path) return false;
            globalThis.location.href = `${path}?join=${encodeURIComponent(room.code)}`;
            return true;
          },
        });
      } catch {  }
      
      
      
      
      
      
      document.addEventListener('keydown', (e) => {
        const a = document.activeElement;
        if (started || menuPages.page('boot') !== 'home') return;
        if (bootKeyStarts(e.code, a && a !== document.body ? a.tagName : '')) document.querySelector('#bootBtns .primary').click();
      });
      
      
      
      let gate = null;
      const input = installMenuInput({
        pause: () => api.debug.setPaused(true),
        resume: () => api.debug.setPaused(false),
        skipFilm: () => api.skipIntro(),
        filmActive: () => !!(api.introActive && api.introActive()),
        page: (screen) => (screen === 'boot' || screen === 'paused' ? menuPages.page(screen) : 'home'),
        home: (screen) => { if (api.papers?.open) api.papers.close(); else menuPages.show(screen, 'home'); },
        onScreen: () => gate?.shown(),
      });
      
      gate = installOnePress({ name: () => (document.body.classList.contains('introMode') ? 'film' : input.top() || 'run') });
      onMenuPage = (card, page, from) => {
        gate.shown();
        if (page === 'home' && from !== 'home') input.focusFirst(card, `[data-open="${from}"]`); else input.focusFirst(card);
      };
      
      const wake = () => window.__fehWaking.done();
      if (window.__fehWaking.kept) Promise.race([voxSheet.load(), new Promise((r) => { setTimeout(r, 2500); })]).then(wake, wake);
      else wake();
    }
  } catch (err) {
    hud.fatal(`The station did not come up.<br><small style="opacity:.6">${String(err).slice(0, 300)}</small>`);
    throw err;
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
