const SOUND_ENGAGE =
  "data:audio/wav;base64,UklGRsgJAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YaQJAAA15e81hhxbBJz/5QUeMAkl9Om741MPyPH4AW4RfiReCqg/+AlDRsEeGDoYEKUhyv2FBkz2UxzwBEMimxfcE6Um8xaPRB4wYS5JMDYLORenHJ0dLyVoH4gx+DAvPLAd5js0Ou80tRqsFH8eMR8hGS4YChp1GxMXJCBoJ8MijxuoJ8ofixfqBgIJOBW3/SYOEBHAG/UO2iKhEO0cUw0JEmYRYgDt+sj5SP/A/l0HOBAaD1kDmxHQCdL+tvk5BKvy/O6s94rzdfcc/p0AHvsPA6r/WwMkAcH6sPFw717py+3T7XjnTfQ89gL4xPPB+gjyrfVj8zLu8uhj60rpOeZ/5WzuJ+yN7lztmfH574LwvvC06/HtKOgd6JfkROr0583rwu+H8wf0rPGz9JHxE/EM8V7t7+hF7AztIe4v7v70rfdF9435ufbc9PPzFPSB9aDwS/R48f30Yfap9/z6Tvx+/gsA5f/w/q79mvwP+7X5MPw6/hr+dv8/BP8CAQY3B5AGUAVmAywCNwIRApwCzQIdBMcG1AgJCpsKZQz1CqoKOwm7CMkH/gZ5CKwHxAheCm8LCg7+DeYOSA67DTgMIwtUC7QKkgniCpALGgtsDNENpg5zDnwNxA0gDeEL+QllCWIJxQjhCf8JKAr+ChgLlwuuC+8KvQlCCH4H0wYJBpAFgwUtBssGHgcgB18H/AZMBl0FqQTBA7ICBAKuAf8AugELArUBbAItAjECPgFwAKv/H//H/aX9Bf23/KH8S/0f/cD9sv1v/SP9ZfyW++f6Pvr4+W/5g/lt+YP5y/k2+lH6b/pI+rn5O/m8+CT43/eA95H3kPfb9034jfjh+DD5GfkE+YD4PvjY94z3g/dz9973I/h3+O74Xfma+bH5sPmj+Wz5Z/kT+Tr5N/l2+df5TvrV+j37mPv0+xj8+fsB/O37z/vq+/j7Svyc/Cj9i/0Y/m3+u/75/gD/Bv/y/vv+8/4q/1n/vv8gAH4A+wBMAagBzwHpAdgB2gHhAeMB7wEjAk4CrwILA1MDmwPfA/4DCAQABPUD5APZA9MD4gMPBEQEggS7BPYEHQUqBSQFFQXuBMoEsQSeBI8EoAS3BNYE9wQWBSMFHAUMBekEwwSUBGEENwQeBAkEDQQRBB4EIQQlBBIE+gPNA5QDXAMgA+YCwAKfApECgQKDAnsCbQJVAjgCBQLPAY4BVAEZAekAyACwAJoAlACJAHsAYQBEABcA5/+v/3j/R/8Y//T+3f7N/sP+v/6y/qX+j/5v/kv+IP71/c39qv2O/X/9eP13/Xj9d/11/Wz9W/1G/Sv9D/31/OP81fzQ/NL83fzo/PX8AP0E/QT9AP30/Or83vzZ/Nj83/zr/AD9F/0t/UT9Vf1i/Wr9b/1x/XP9eP2C/ZH9p/3A/d79/f0a/jT+S/5c/mj+c/5+/or+mP6s/sX+4f4B/yL/Qv9f/3f/jP+c/6r/t//E/9T/5v/9/xYAMgBQAG0AhwCeALAAvwDLANUA3gDqAPcACAEbATEBRwFdAXEBgQGOAZcBnQGhAaQBpwGtAbUBvwHLAdgB5QHwAfgB/AH+AfwB+AH0Ae8B7AHrAesB7gHxAfQB9gH2AfIB7AHkAdkBzQHBAbYBrQGmAaABmwGXAZEBiwGCAXYBaAFYAUgBNwEoARkBDQECAfgA7wDlANsAzwDBALEAoACNAHsAagBaAEwAPwA0ACoAIAAVAAkA/f/u/97/zv++/67/oP+T/4j/f/93/27/Zv9e/1T/Sf8+/zH/Jf8a/xD/B/8B//v+9/7z/vD+7P7n/uL+3P7W/tD+yv7F/sL+wP7A/sH+wv7E/sb+x/7H/sf+x/7G/sb+x/7J/sz+0P7W/tz+4v7p/u7+9P75/v3+Af8F/wr/EP8X/x//J/8x/zr/RP9N/1X/Xf9k/2v/cv95/4H/if+T/53/p/+y/7z/xv/P/9j/4P/n/+//9v/+/wUADgAXACAAKgAzADwARABLAFIAWABeAGMAaQBvAHUAfACDAIoAkACWAJwAoQClAKgAqwCuALAAswC2ALkAvQDAAMMAxgDIAMkAygDKAMkAyQDIAMcAxwDGAMYAxgDFAMQAwwDBAL8AvAC5ALUAsQCuAKoApwCjAKAAnQCaAJYAkgCNAIgAggB9AHcAcgBsAGcAYgBdAFgAVABOAEkAQwA+ADcAMQArACUAHwAZABQADwAKAAUAAAD8//b/8f/r/+b/4P/b/9b/0f/M/8j/xP/A/7z/uf+1/7H/rf+p/6X/of+e/5v/mP+W/5T/kv+Q/47/jP+K/4n/h/+F/4T/gv+C/4H/gf+B/4H/gf+C/4L/gv+D/4P/hP+F/4X/h/+I/4r/jP+O/5D/kv+U/5f/mf+b/53/oP+i/6X/qP+r/67/sf+1/7j/vP+//8L/xv/J/8z/z//T/9b/2v/e/+H/5f/p/+3/8P/0//f/+//+/wAAAwAHAAoADQARABQAGAAbAB4AIQAjACYAKQArAC4AMAAyADUANwA5ADwAPgBAAEIAQwBFAEYARwBIAEkASgBMAE0ATQBOAE8AUABQAFAAUABQAFAAUABQAE8ATwBPAE4ATgBNAEwASwBKAEkASABHAEUARABCAEEAPwA+ADwAOwA5ADcANQAzADEALwAtACsAKQAnACQAIgAgAB4AHAAaABgAFQATABEADgAMAAoABwAFAAMAAQAAAP7//P/5//f/9f/z//H/7//t/+v/6v/o/+b/5f/j/+L/4P/f/93/3P/a/9n/2P/X/9b/1f/U/9P/0v/S/9H/0P/Q/8//z//O/87/zv/N/83/zf/N/87/zv/O/87/zv/P/8//0P/Q/9H/0f/S/9P/1P/U/9X/1v/X/9j/2f/a/9v/3P/d/9//4P/h/+L/5P/l/+f/6P/p/+v/7P/t/+//8P/y//P/9P/2//f/+f/6//z//f/+/wAAAAABAAMABAAFAAcACAAJAAsADAANAA4ADwAQABEAEgATABQAFQAWABcAGAAZABkAGgAbABsAHAAcAB0AHQAeAB4AHgAfAB8AHwAfACAAIAAgACAAIAAgACAAHwAfAB8AHwAfAB4AHgAeAB0AHQAcABwAGwAbABoAGgAZABgAGAAXABYAFgAVABQAEwASABIAEQAQAA8ADgANAAwACwALAAoACQAIAAcABgAFAAQAAwACAAIAAQAAAAAA///+//3//f/8//v/+v/5//n/+P/3//b/9v/1//X/9P/z//P/8v/y//H/8f/w//D/7//v/+//7v/u/+7/7f/t/+3/7f/t/+z/7P/s/w==";

const SOUND_RELEASE =
  "data:audio/wav;base64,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RQFIAU4BVgFfAWcBbgFyAXQBcgFtAWcBYAFZAVMBUAFOAVABUwFYAVwBYAFjAWMBYAFaAVMBSgFBATgBMQEsASoBKQEqASwBLgEvAS0BKQEjARoBEAEGAfwA8wDrAOYA4wDhAOEA4ADfAN0A2ADSAMkAwAC1AKoAnwCWAI8AigCGAIQAggCAAH4AegB0AGwAYgBYAE0AQgA5ADEAKwAmACMAIQAfABwAGQAUAA0ABQD9//P/6f/g/9j/0v/N/8r/yP/G/8X/wv+//7r/tP+s/6T/nP+U/43/h/+D/4D/f/9+/33/fP97/3j/dP9v/2n/Yv9c/1f/Uv9P/03/TP9M/03/Tv9O/03/TP9J/0X/Qf89/zn/Nv80/zP/NP81/zf/Of87/zz/Pf88/zv/Of83/zX/M/8z/zP/NP83/zr/Pf9B/0T/Rv9I/0n/Sf9I/0j/SP9I/0n/TP9P/1P/WP9c/2D/ZP9n/2r/a/9s/23/bv9w/3L/dP94/33/gv+H/4z/kf+V/5j/m/+d/5//oP+i/6X/qP+s/7D/tf+6/8D/xf/J/83/0f/T/9X/2P/a/9z/3//i/+b/6//w//X/+v/+/wEABQAIAAoADAAOABAAEgAVABgAHAAgACQAKQAtADEANAA2ADgAOgA7ADwAPgBAAEIARQBIAEsATwBSAFUAVwBZAFsAXABcAF0AXQBeAF8AYQBjAGUAZwBqAGwAbQBuAG8AbwBvAG8AbwBuAG4AbwBwAHEAcgBzAHQAdQB1AHUAdABzAHIAcQBwAG8AbgBuAG4AbgBuAG4AbgBuAG0AbABqAGgAZwBlAGMAYQBgAF8AXgBdAF0AXABbAFoAWABWAFQAUgBPAE0ASwBJAEcARQBEAEMAQgBAAD8APQA7ADgANgAzADAALgAsACoAKAAmACUAIwAiACAAHgAcABoAFwAUABIADwANAAsACQAHAAYABAADAAEAAAD///z/+v/4//X/8//x/+//7f/s/+r/6f/o/+f/5f/k/+L/4f/f/93/2//Z/9j/1v/V/9T/0//S/9L/0f/Q/8//zv/M/8v/yv/I/8f/xv/G/8X/xf/E/8T/xP/E/8P/w//C/8H/wf/A/7//v/++/77/vv+//7//v//A/8D/wP/A/8D/wP+//7//v//A/8D/wf/B/8L/w//D/8T/xf/F/8b/xv/G/8f/x//I/8n/yf/K/8v/zf/O/8//0P/R/9L/0v/T/9T/1f/V/9b/1//Z/9r/2//d/97/3//g/+L/4//j/+T/5f/m/+f/6P/q/+v/7P/u/+//8f/y//P/9P/1//b/9//4//n/+v/7//3//v///wAAAQACAAMABAAFAAYABwAIAAkACgAKAAwADQAOAA8AEAARABIAEwAUABQAFQAWABYAFwAXABgAGQAaABsAGwAcAB0AHgAeAB4AHwAfACAAIAAgACEAIQAiACIAIwAjACMAJAAkACQAJAAkACQAJAAkACQAJAAlACUAJQAlACUAJQAlACUAJQAlACQAJAAkACMAIwAjACMAIwAjACIAIgAiACIAIQAhACAAIAAfAB8AHgAeAB0AHQAdABwAHAAbABsAGgAZABkAGAAXABcAFgAWABUAFAAUABMAEwASABIAEQAQAA8ADwAOAA0ADQAMAAsACwAKAAkACQAIAAgABwAGAAUABQAEAAMAAwACAAEAAQAAAAAAAAD//////v/+//3//P/8//v/+v/6//n/+f/4//j/9//3//b/9v/1//X/9P/0//P/8//y//L/8v/x//H/8f/w//D/8P/v/+//7//u/+7/7v/t/+3/7f/t/+3/7P/s/+z/7P/s/+z/7P/s/+z/6//r/+v/6//r/+v/6//r/+v/6//r/+v/7P/s/+z/7P/s/+z/7P/s/+z/7P/t/+3/7f/t/+3/7v/u/+7/7v/u/+//7//v/+//8P/w//D/8f/x//H/8v/y//L/8//z//P/8//0//T/9P/1//X/9v/2//b/9//3//j/+P/4//n/+f/5//r/+v/7//v/+//8//z//f/9//3//v/+//7/////////AAAAAAAAAAAAAAEAAQABAAIAAgACAAMAAwADAAQABAAEAAUABQAFAAUABgAGAAYABwAHAAcABwAHAAgACAAIAAgACQAJAAkACQAJAAoACgAKAAoACgAKAAoACwALAAsACwALAAsACwALAAsACwALAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAsACwALAAsACwALAAsACwALAAsACwALAAoACgAKAAoACgAKAAoACQAJAAkACQAJAAkACQAIAAgACAAIAAgABwAHAAcABwAHAAYABgAGAAYABgAFAAUABQAFAAUABAAEAAQABAADAAMAAwADAAMAAgACAAIAAgACAAEAAQABAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAD//////////////v/+//7//v/+//7//f/9//3//f/9//3//P/8//z//P/8//z//P/8//v/+//7//v/+//7//v/+//7//v/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//r/+v/6//v/+//7//v/+//7//v/+//7//v/+//7//z//P/8//z//P/8//z//P/8//3//f/9//3//f/9//3//f/+//7//v/+//7//v/+//7//v//////////////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAEAAQABAAEAAQABAAEAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA///////////////////////////////////////////////////////////////////+//7//v/+//7//v/+/w==";

let sharedAudioCtx: AudioContext | null = null;
let engageBuffer: AudioBuffer | null = null;
let releaseBuffer: AudioBuffer | null = null;
let isDecoding = false;

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64.replace(/^data:audio\/\w+;base64,/, ""));
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function playDecodedBuffer(ctx: AudioContext, type: "engage" | "release"): boolean {
  const buffer = type === "engage" ? engageBuffer : releaseBuffer;
  if (!buffer) return false;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.value = type === "engage" ? 0.65 : 0.85;

  source.connect(gain);
  gain.connect(ctx.destination);
  source.start(0);
  return true;
}

export async function initAudio(): Promise<AudioContext | null> {
  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }

  if (!engageBuffer && !isDecoding) {
    isDecoding = true;
    try {
      const [decodedEngage, decodedRelease] = await Promise.all([
        sharedAudioCtx.decodeAudioData(base64ToArrayBuffer(SOUND_ENGAGE)),
        sharedAudioCtx.decodeAudioData(base64ToArrayBuffer(SOUND_RELEASE)),
      ]);
      engageBuffer = decodedEngage;
      releaseBuffer = decodedRelease;
    } catch {
      // Decode fallback
    } finally {
      isDecoding = false;
    }
  }

  return sharedAudioCtx;
}

export function playToggleSfx(type: "engage" | "release", enableAudio = true): void {
  if (!enableAudio) return;

  try {
    const AudioCtx = getAudioContextCtor();
    if (AudioCtx) {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      const ctx = sharedAudioCtx;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      if (playDecodedBuffer(ctx, type)) return;

      initAudio()
        .then(() => {
          playDecodedBuffer(ctx, type);
        })
        .catch(() => {});
      return;
    }

    const audio = new Audio(
      type === "engage"
        ? "/components/theme-toggle-redesign/lamp_engage.wav"
        : "/components/theme-toggle-redesign/lamp_release.wav",
    );
    audio.volume = type === "engage" ? 0.65 : 0.85;
    audio.play().catch(() => {});
  } catch {
    // Audio autoplay blocked
  }
}
