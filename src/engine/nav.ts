/** Late-bound navigation, so places can send the player elsewhere without import cycles. */
export const nav = {
  toPlace: async (_id: string, _spawn?: { x: number; y: number }) => {},
  toMap: async () => {},
  carnet: () => {},
  minigame: async (_id: string): Promise<number> => 0,
};
