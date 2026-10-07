import * as THREE from "three";

export type StudioWorld = "atrium" | "terrace" | "garden";
export function readStudioPalette(selector = ".ai-hub-page") {
  const element = document.querySelector(selector);
  const css = getComputedStyle(element ?? document.documentElement);
  const read = (name: string) => css.getPropertyValue(`--studio-${name}`).trim();
  return {
    white: read("white"), stone: read("stone"), joint: read("joint"), metal: read("metal"),
    mint: read("mint"), cyan: read("cyan"), rose: read("rose"), gold: read("gold"),
    skin: read("skin"), skinLight: read("skin-light"), skinDeep: read("skin-deep"), skinWarm: read("skin-warm"), hairBrown: read("hair-brown"), ink: read("ink"), grass: read("grass"),
  };
}
export type StudioPalette = ReturnType<typeof readStudioPalette>;

export function createStoneTexture(palette: StudioPalette, garden: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = garden ? palette.grass : palette.white;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73.31) % 256, y = (i * 39.77) % 256;
      ctx.globalAlpha = garden ? .24 : .12;
      ctx.fillStyle = i % 2 ? palette.stone : palette.joint;
      ctx.fillRect(x, y, garden ? 1 : 2, garden ? 3 : 1);
    }
    ctx.globalAlpha = .3;
    ctx.strokeStyle = palette.metal;
    ctx.strokeRect(1, 1, 254, 254);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
}