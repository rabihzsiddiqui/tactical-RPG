import { describe, expect, it } from "vitest";
import { shortened } from "./speed.js";

describe("the graphics card's name", () => {
  it.each([
    ["ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)", "NVIDIA GeForce RTX 5080"],
    ["ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)", "AMD Radeon(TM) Graphics"],
    ["ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", "Apple M2"],
    ["ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2)", "Adreno (TM) 750"],
    ["NVIDIA GeForce GTX 980, or similar", "NVIDIA GeForce GTX 980"],
    ["Mali-G715", "Mali-G715"],
  ])("%s", (full, short) => expect(shortened(full)).toBe(short));
});
