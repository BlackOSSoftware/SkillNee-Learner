'use client';

import { io, type Socket } from 'socket.io-client';
import { env } from '@/lib/env';

/**
 * Socket.IO origin = API origin (strip /api/v1).
 * Student auth is cookie-based — withCredentials lets the handshake carry
 * the accessToken cookie (cookies are port-agnostic on localhost).
 */
const socketUrl = env.apiBaseUrl.replace(/\/api\/v\d+\/?$/, '');

let socket: Socket | null = null;
let refCount = 0;
const listeners = new Set<(s: Socket | null) => void>();

function notify() {
  listeners.forEach((l) => l(socket));
}

export function subscribeSocket(listener: (s: Socket | null) => void): () => void {
  listeners.add(listener);
  listener(socket);
  return () => listeners.delete(listener);
}

export function getChatSocket(): Socket {
  if (!socket) {
    socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
    });
    notify();
  }
  return socket;
}

/** Acquire a shared socket; release when the last consumer unmounts. */
export function acquireChatSocket(): Socket {
  refCount += 1;
  return getChatSocket();
}

export function releaseChatSocket(): void {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && socket) {
    socket.disconnect();
    socket = null;
    notify();
  }
}
