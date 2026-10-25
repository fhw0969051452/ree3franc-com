import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PiPProvider, usePiP } from "@/contexts/PiPContext";

let mockAudio: {
  src: string;
  volume: number;
  paused: boolean;
  onended: (() => void) | null;
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
};

function ContextControls() {
  const { playVideo, closeVideo, toggleSoundtrack, nextSoundtrack, soundtrackTrack, soundtrackPlaying } = usePiP();
  return (
    <div>
      <button onClick={() => playVideo("video-id", "gaming action")}>Open video</button>
      <button onClick={toggleSoundtrack}>Toggle soundtrack</button>
      <button onClick={nextSoundtrack}>Next soundtrack</button>
      <button onClick={closeVideo}>Close video</button>
      <output>{soundtrackTrack?.title ?? "No track"}:{String(soundtrackPlaying)}</output>
    </div>
  );
}

describe("floating video PiP audio", () => {
  beforeEach(() => {
    mockAudio = {
      src: "",
      volume: 1,
      paused: true,
      onended: null,
      play: vi.fn().mockImplementation(() => {
        mockAudio.paused = false;
        return Promise.resolve();
      }),
      pause: vi.fn().mockImplementation(() => {
        mockAudio.paused = true;
      }),
    };
    vi.stubGlobal("Audio", class { constructor() { return mockAudio as unknown as HTMLAudioElement; } });
  });

  it("starts an attributed soundtrack from the video click and stops it when the PiP closes", async () => {
    render(<PiPProvider><ContextControls /></PiPProvider>);

    fireEvent.click(screen.getByRole("button", { name: "Open video" }));

    expect(mockAudio.play).toHaveBeenCalledOnce();
    expect(mockAudio.volume).toBe(0.42);
    expect(mockAudio.src).toContain("SRS02306");
    expect(mockAudio.onended).toBeTypeOf("function");
    await waitFor(() => expect(screen.getByText(/:true$/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    expect(mockAudio.pause).toHaveBeenCalledOnce();
    expect(screen.getByText("No track:false")).toBeInTheDocument();
  });

  it("provides manual pause and skip controls", async () => {
    render(<PiPProvider><ContextControls /></PiPProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Open video" }));
    await waitFor(() => expect(screen.getByText(/:true$/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Toggle soundtrack" }));
    expect(mockAudio.pause).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Next soundtrack" }));
    expect(mockAudio.play).toHaveBeenCalledTimes(2);
  });
});
