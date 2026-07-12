import hmac, hashlib, struct, time, base64

key = base64.b32decode('RLFCVLVONNTPVJBUPB532YFJEDEKEHUN')
t = int(time.time()) // 30
h = hmac.new(key, struct.pack('>Q', t), hashlib.sha1).digest()
o = h[-1] & 15
code = (struct.unpack('>I', h[o:o+4])[0] & 0x7fffffff) % 1000000
remaining = 30 - (int(time.time()) % 30)
print(f"TOTP Code: {code:06d}")
print(f"Valid for: {remaining} seconds")
