"""Intel Open Image Denoise, called through its C library (from the `oidn` package)."""

import ctypes as C, numpy as np, os

L = C.CDLL("libOpenImageDenoise.so.1.4.3")
V = C.c_void_p
for n, r, a in (
    ("oidnNewDevice", V, [C.c_int]),
    ("oidnCommitDevice", None, [V]),
    ("oidnNewFilter", V, [V, C.c_char_p]),
    ("oidnSetSharedFilterImage", None, [V, C.c_char_p, V, C.c_int] + [C.c_size_t] * 5),
    ("oidnSetFilter1b", None, [V, C.c_char_p, C.c_bool]),
    ("oidnCommitFilter", None, [V]),
    ("oidnExecuteFilter", None, [V]),
    ("oidnGetDeviceError", C.c_int, [V, C.POINTER(C.c_char_p)]),
):
    f = getattr(L, n)
    f.restype = r
    f.argtypes = a


def den(a):
    a = np.ascontiguousarray(np.clip(np.nan_to_num(a), 0, 40), np.float32)
    o = np.zeros_like(a)
    h, w = a.shape[:2]
    d = L.oidnNewDevice(0)
    L.oidnCommitDevice(d)
    f = L.oidnNewFilter(d, b"RT")
    L.oidnSetSharedFilterImage(f, b"color", a.ctypes.data, 3, w, h, 0, 0, 0)
    L.oidnSetSharedFilterImage(f, b"output", o.ctypes.data, 3, w, h, 0, 0, 0)
    L.oidnSetFilter1b(f, b"hdr", True)
    L.oidnCommitFilter(f)
    L.oidnExecuteFilter(f)
    m = C.c_char_p()
    e = L.oidnGetDeviceError(d, C.byref(m))
    if e:
        print("OIDN", e, m.value)
    return o
