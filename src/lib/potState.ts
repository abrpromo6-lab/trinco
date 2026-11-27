/** Estado do pote 3D (separado da cena para não puxar three/cena no bundle principal). */
export type PotState = { open: number; fill: number; frame: number; yaw: number; sheen: number };

/** Pote fechado e cheio, câmera próxima, sem brilho. */
export const POT_CLOSED: PotState = { open: 0, fill: 1, frame: 0, yaw: 0, sheen: -2 };
