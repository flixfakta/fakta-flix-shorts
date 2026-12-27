#!/usr/bin/env python3
"""Streaming frame-diff motion measure: grayscale 360x640, mean abs diff.
Low-motion thresholds reported at <1/<2/<3/<5 (no single hidden definition)."""
import subprocess, sys
import numpy as np
path = sys.argv[1]; W, H = 360, 640; FS = W * H
proc = subprocess.Popen(['ffmpeg','-v','error','-i',path,'-vf',f'scale={W}:{H},format=gray','-f','rawvideo','-'],
                        stdout=subprocess.PIPE)
prev = None; diffs = []
while True:
    buf = proc.stdout.read(FS)
    if len(buf) < FS: break
    cur = np.frombuffer(buf, np.uint8).astype(np.float32)
    if prev is not None: diffs.append(float(np.abs(cur - prev).mean()))
    prev = cur
proc.wait()
d = np.array(diffs)
print(f'frames={len(d)+1} diffs={len(d)} median={np.median(d):.2f} mean={d.mean():.2f} p10={np.percentile(d,10):.2f} p90={np.percentile(d,90):.2f}')
for th in (1,2,3,5): print(f'low<{th}: {(d<th).mean()*100:.1f}%')
for s in range(0, len(d), 30):
    seg = d[s:s+30]
    print(f'{s//30:02d}s median={np.median(seg):.2f} low<2={(seg<2).mean()*100:.0f}%')
