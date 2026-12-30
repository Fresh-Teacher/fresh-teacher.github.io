/** Takes a picture from the chosen movie, inside the browser, to use as a cover. */
export function coverFromVideo(file: File, at = 0.15): Promise<File> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video"),
      url = URL.createObjectURL(file);
    const end = (e?: string) => {
      clearTimeout(t);
      URL.revokeObjectURL(url);
      if (e) reject(Error(e));
    };
    const t = setTimeout(
      () => end("Could not take a picture from this video. Upload a cover instead."),
      20000,
    );
    v.muted = true;
    v.preload = "auto";
    v.playsInline = true;
    v.onerror = () => end("Could not read this video. Upload a cover instead.");
    v.onloadedmetadata = () => {
      v.currentTime = Math.max(0.1, (v.duration || 10) * at);
    };
    v.onseeked = () => {
      const k = Math.min(1, 1280 / v.videoWidth),
        c = document.createElement("canvas");
      c.width = Math.round(v.videoWidth * k);
      c.height = Math.round(v.videoHeight * k);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(
        (b) => {
          if (!b) return end("Could not take a picture from this video.");
          end();
          resolve(new File([b], "cover.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.88,
      );
    };
    v.src = url;
  });
}
