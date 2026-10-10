import { describe, it, expect } from "vitest";
import { actionPose, dancePose, DANCE_DURATION, solveLeg, steerVisitor, visitorRoute } from "@/components/bots/studioMotion";

describe("human Studio motion", () => {
  it("authors a finite three-minute programme with diverse poses and a seamless neutral ending", () => {
    expect(DANCE_DURATION).toBe(180);
    const poses = Array.from({ length: 1800 }, (_, i) => dancePose(i / 10, "house", .8));
    expect(poses.every(p => Object.values(p).every(Number.isFinite))).toBe(true);
    expect(new Set(poses.map(p => p.armL.toFixed(2))).size).toBeGreaterThan(50);
    expect(dancePose(180)).toEqual(dancePose(0));
    expect(dancePose(89).hips).toBeGreaterThan(.6);
  });
  it("keeps the foot orientation level for two-bone IK", () => {
    for (const height of [.61, .8, .99]) {
      const result = solveLeg(height, .15);
      expect(result.hip + result.knee + result.foot).toBeCloseTo(0);
      expect(result.knee).toBeGreaterThan(0);
    }
  });
  it("separates walking, running, crouching and seated poses", () => {
    expect(actionPose("run", .2).lean).toBeGreaterThan(actionPose("walk", .2).lean);
    expect(actionPose("crouch", 3).hips).toBeLessThan(.7);
    expect(actionPose("sit", 3).footLZ).toBeGreaterThan(.4);
    expect(actionPose("drink", 3).elbowR).toBeLessThan(-1.8);
  });
  it("steers around neighboring visitors and the fountain", () => {
    const clear = steerVisitor(3, 0, 3, -8, []);
    const crowded = steerVisitor(3, 0, 3, -8, [{ x: 3.3, z: -.2 }]);
    expect(clear.dx).toBe(0);
    expect(crowded.dx).toBeLessThan(0);
    expect(visitorRoute(0)).not.toEqual(visitorRoute(1));
  });
});