/** One transient decoder for visible thumbnail requests; never runs playback. */
const thumbnails = new Map<string, string>();
const requests = new Map<string, Promise<string | undefined>>();
let queue: Promise<unknown> = Promise.resolve();

export function getVideoThumbnail(url: string, needed: () => boolean): Promise<string | undefined> {
  if (thumbnails.has(url)) return Promise.resolve(thumbnails.get(url));
  const existing = requests.get(url);
  if (existing) return existing;
  const request = queue.then(async () => {
    if (!needed() || !url) return undefined;
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    try {
      const result = await new Promise<string | undefined>(resolve => {
        let finished = false;
        const finish = (image?: string) => {
          if (finished) return;
          finished = true;
          clearTimeout(timeout);
          resolve(image);
        };
        const capture = () => {
          if (!video.videoWidth || !needed()) { finish(); return; }
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 240;
            canvas.height = Math.round(240 * video.videoHeight / video.videoWidth);
            canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
            finish(canvas.toDataURL("image/jpeg", 0.75));
          } catch { finish(); }
        };
        const timeout = window.setTimeout(() => finish(), 10000);
        video.onloadeddata = () => {
          if (!needed()) { finish(); return; }
          if (Number.isFinite(video.duration) && video.duration > 1) video.currentTime = Math.min(0.5, video.duration / 4);
          else capture();
        };
        video.onseeked = capture;
        video.onerror = () => finish();
        video.src = url;
      });
      if (result) thumbnails.set(url, result);
      return result;
    } finally {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  });
  requests.set(url, request);
  queue = request.catch(() => undefined);
  void request.finally(() => requests.delete(url));
  return request;
}