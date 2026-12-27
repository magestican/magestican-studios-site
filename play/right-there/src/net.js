




import { createStarGuest, createStarHost, keyFor, phoneId } from '../../../web-engine/net/starRoom.js';
import { roomSeat } from '../../../web-engine/net/roomSeat.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { cleanName, normaliseCode, roomCode, shareLinkFor } from '../../../web-engine/words/coop.js';
import { MSG } from './room.js';



export const PREFIX = 'lst-';
const stickyCode = stickyRoomCode(PREFIX);

export const canLink = () => typeof window !== 'undefined' && !!window.Peer && typeof RTCPeerConnection !== 'undefined';
export const joinCodeFrom = (search) => normaliseCode(new URLSearchParams(search || '').get('join') || '', PREFIX);
export const codeFromTyping = (text) => normaliseCode(text, PREFIX);
export const linkFor = (code) => shareLinkFor(location.href.split('?')[0], code);

export const shownCode = (code) => String(code ?? '').slice(PREFIX.length);

export const clientId = (storage = globalThis.localStorage) => phoneId('right-there:client', storage);

export const myKey = (code) => keyFor(clientId(), code);

export const seat = () => roomSeat(PREFIX);

export const createHostLink = (o) => createStarHost({
  msg: MSG, sticky: stickyCode, newCode: () => roomCode(Math.random, PREFIX), cleanName, linkable: canLink, ...o,
});
export const createGuestLink = (code, { client = clientId(), ...o }) => createStarGuest(code, { msg: MSG, client, ...o });
