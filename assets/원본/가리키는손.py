"""가리키는 손: 둥근 원뿔을 부드럽게 이어 붙인 입체(SDF)를 광선으로 찍는다. 실행: py -3 손빚기.py <폭> <저장>"""
import sys, numpy as np
from PIL import Image, ImageFilter
폭 = int(sys.argv[1]); 저장 = sys.argv[2]
X0, X1, Y0, Y1 = -1.15, 1.05, -1.95, 1.75
W = 폭; H = round(W * (Y1 - Y0) / (X1 - X0))
A = lambda *v: np.array(v, np.float32)

def 원뿔(p, a, b, r1, r2):   # 굵기가 다른 두 끝을 잇는 둥근 막대
    a, b = A(*a), A(*b); ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[:, None] * ba, axis=1) - (r1 + (r2 - r1) * h)
def 이음(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)

def 살(p):
    q = p * A(1, 1, 1.18)   # 손바닥은 납작하게
    뿌리 = (0.03, -0.78, 0)
    손 = 원뿔(q, 뿌리, (-0.36, 0.22, 0.03), .30, .25)
    for m, r in (((-0.07, 0.27, 0.05), .245), ((0.21, 0.2, 0.02), .235), ((0.45, 0.06, -0.04), .215)): 손 = 이음(손, 원뿔(q, 뿌리, m, .30, r), .16)
    손 = 이음(손, 원뿔(q, (0.03, -0.75, 0), (0.06, -1.4, 0), .30, .29), .14)
    검지 = 이음(원뿔(p, (-0.36, 0.25, 0.02), (-0.40, 0.86, 0.07), .222, .198), 원뿔(p, (-0.40, 0.86, 0.07), (-0.385, 1.44, 0.05), .198, .172), .02)
    손 = 이음(손, 검지, .09)
    for a, b, c, r in (((-0.06, 0.3, 0.05), (-0.04, 0.57, -0.06), (-0.03, 0.4, -0.45), .205), ((0.235, 0.24, 0.01), (0.27, 0.49, -0.1), (0.27, 0.3, -0.46), .195), ((0.49, 0.1, -0.05), (0.54, 0.32, -0.16), (0.53, 0.15, -0.46), .172)):
        손 = 이음(손, np.minimum(원뿔(p, a, b, r, r * .97), 원뿔(p, b, c, r * .97, r * .9)), .045)
    엄지 = 이음(원뿔(p, (-0.16, -0.66, 0.05), (-0.62, -0.14, 0.13), .25, .185), 원뿔(p, (-0.62, -0.14, 0.13), (-0.73, 0.27, 0.13), .185, .158), .03)
    return 이음(손, 엄지, .13)
def 소매(p):
    x, y, z = p.T; r = np.sqrt((x - 0.06) ** 2 + (z * 1.14) ** 2)
    def 통(cy, h, R, 둥): d = np.stack([r - R + 둥, np.abs(y - cy) - h + 둥], 1); return np.minimum(d.max(1), 0) + np.linalg.norm(np.maximum(d, 0), axis=1) - 둥
    주름 = 0.014 * np.sin(y * 11 + 1.6 * np.sin(x * 2.4 + 1))
    return 이음(통(-1.24, 0.17, 0.46, 0.09), 통(-1.75, 0.42, 0.50 + 0.04 * np.clip((-1.4 - y) / .5, 0, 1), 0.12) + 주름, .03)
장면 = lambda p: np.minimum(살(p), 소매(p))

yy, xx = np.mgrid[0:H, 0:W]
px = X0 + (xx.ravel() + .5) / W * (X1 - X0); py = Y1 - (yy.ravel() + .5) / H * (Y1 - Y0)
기 = 0.16; 앞 = A(0, np.sin(기), -np.cos(기)); 앞 = 앞 * A(1, -1, 1)   # 살짝 위에서 내려다봄
윗 = A(0, np.cos(기), -np.sin(기))
O = np.stack([px, np.zeros_like(px), np.zeros_like(px)], 1).astype(np.float32) + py[:, None].astype(np.float32) * 윗 - 앞 * 2.2
t = np.zeros(len(O), np.float32); 산 = np.arange(len(O)); 맞 = np.zeros(len(O), bool)
for _ in range(70):
    d = 장면(O[산] + t[산, None] * 앞); t[산] += d * .9; 맞[산] = d < .0025
    산 = 산[(d >= .0025) & (t[산] < 4.6)]
    if not len(산): break
i = np.nonzero(맞)[0]; P = O[i] + t[i, None] * 앞
e = .004; N = np.stack([장면(P + A(*v)) - 장면(P - A(*v)) for v in ((e, 0, 0), (0, e, 0), (0, 0, e))], 1); N /= np.linalg.norm(N, axis=1, keepdims=True)
옷 = 소매(P) < 살(P)
빛 = A(-.55, .55, .75); 빛 /= np.linalg.norm(빛)
ao = np.ones(len(P), np.float32)
for k in range(1, 6): h = .055 * k; ao -= (h - np.clip(장면(P + N * h), 0, h)) * 2.6 / 1.55 ** k
ao = np.clip(ao, 0, 1)
그늘 = np.ones(len(P), np.float32); s = np.full(len(P), .04, np.float32)
for _ in range(22): d = 장면(P + N * .015 + 빛 * s[:, None]); 그늘 = np.minimum(그늘, np.clip(.5 + 5 * d / s, 0, 1)); s += np.clip(d, .03, .12)
퍼짐 = np.clip((N @ 빛 + .35) / 1.35, 0, 1) * (.45 + .55 * 그늘)
하늘 = .5 + .5 * N[:, 1]; 밝 = np.clip(.16 + .24 * 하늘 * ao + .66 * 퍼짐, 0, 1.2) * (.5 + .5 * ao)
def 띠(값, 색들): xs, cs = zip(*색들); return np.stack([np.interp(값, xs, [c[j] for c in cs]) for j in range(3)], 1)
살색 = 띠(밝, [(0.12, (128, 66, 46)), (.35, (186, 116, 88)), (.62, (222, 160, 128)), (.88, (243, 194, 163)), (1.08, (252, 216, 190))])
옷색 = 띠(밝, [(0.12, (104, 66, 16)), (.35, (160, 108, 32)), (.62, (204, 150, 52)), (.88, (226, 178, 80)), (1.08, (240, 202, 116))])
# 손끝·마디의 붉은 기, 손톱
for (cx, cy, r, 세) in ((-.385, 1.46, .3, .34), (-.41, .88, .16, .16), (-.36, .27, .2, .14), (-.05, .5, .17, .16), (.26, .43, .17, .16), (.53, .26, .16, .16), (-.73, .29, .25, .30)):
    w = 세 * np.exp(-((P[:, 0] - cx) ** 2 + (P[:, 1] - cy) ** 2) / (r * r)); 살색 = 살색 * (1 - w[:, None]) + 살색 * A(1.0, .86, .82) * w[:, None]
for (cx, cy, a, b, 돌) in ((-.387, 1.455, .098, .128, .03), (-.738, .30, .083, .108, .24)):
    dx, dy = P[:, 0] - cx, P[:, 1] - cy; u = dx * np.cos(돌) + dy * np.sin(돌); v = -dx * np.sin(돌) + dy * np.cos(돌)
    f = (np.abs(u / a) ** 2.6 + np.abs(v / b) ** 2.6) ** (1 / 2.6); 안 = np.clip((1 - f) / .10, 0, 1) * (N[:, 2] > .3); 테 = np.exp(-((f - 1.03) / .07) ** 2) * (N[:, 2] > .3)
    살색 = 살색 * (1 - 테[:, None] * A(.10, .20, .22)); 살색 = 살색 * (1 - .6 * 안[:, None]) + (A(250, 196, 178) * np.clip(밝 + .12, .5, 1.02)[:, None]) * .6 * 안[:, None]
색 = np.where(옷[:, None], 옷색, 살색)
반 = 빛 - 앞; 반 /= np.linalg.norm(반); 색 += (np.clip(N @ 반, 0, 1) ** 26 * 그늘 * np.where(옷, 6, 26))[:, None]
색 += ((1 - np.clip(-(N @ 앞), 0, 1)) ** 3 * np.where(옷, 8, 12))[:, None] * A(1, .82, .7)
R = np.zeros((H * W, 4), np.float32); R[i, :3] = np.clip(색, 0, 255); R[i, 3] = 255
Image.fromarray(R.reshape(H, W, 4).astype(np.uint8)).save(저장)
