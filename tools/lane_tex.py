"""Bakes -> game textures: albedo webp + six grey light maps (cube-root encoded, so dim corners keep their detail) and their scales."""
import cv2, json, os, numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = R+'/src/assets/'
al = cv2.imread(R+'/raw/albedo.png'); cv2.imwrite(A+'lane_albedo.webp', al, [cv2.IMWRITE_WEBP_QUALITY, 68]); S = {}
for k in ('sky', 'bare', 'hood', 'dusk', 'dawn', 'house'):
    f = R+f'/raw/lm_{k}.npy'
    if not os.path.exists(f): f = R+'/raw/lm_bare.npy'; print('placeholder', k)
    m = np.load(f).astype(np.float32); m = np.nan_to_num(m); lit = m[m > 1e-4]; s = float(np.percentile(lit, 99.6)); q = np.cbrt(np.clip(m/s, 0, 1)); q = cv2.medianBlur(q.astype(np.float32), 3)
    for _ in range(3): q = cv2.bilateralFilter(q, 9, 0.045, 3.0)          # smooths grain, keeps shadow edges
    q8 = np.clip(q*255 + np.random.default_rng(1).uniform(-.5, .5, q.shape), 0, 255).round().astype(np.uint8)
    if k not in ('bare', 'hood') and q8.shape[0] > 1024: q8 = cv2.resize(q8, (1024, 1024), interpolation=cv2.INTER_AREA)
    cv2.imwrite(A+f'lm_{k}.webp', cv2.cvtColor(q8, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 78])
    S[k] = {'sky': 1.0, 'bare': 1.0, 'hood': 1.0, 'dusk': 1.0, 'dawn': 1.0, 'house': 1.0}[k]; print(k, 'p99.6', round(s, 3), 'coverage', round(len(lit)/m.size, 2), os.path.getsize(A+f'lm_{k}.webp')//1024, 'KB')
json.dump(S, open(A+'lane_scale.json', 'w'))
