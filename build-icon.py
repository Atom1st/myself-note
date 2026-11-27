"""纯标准库生成一个 256x256 的 .ico 图标（内嵌 PNG），极简硬朗风格。"""
import struct, zlib, os

SIZE = 256

def png_chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

def make_png(size):
    # 背景深色 #12151B，中央一个亮色锐角「S」折线 + 右下角强调色块
    bg = (0x12, 0x15, 0x1B, 0xFF)
    accent = (0x2F, 0x81, 0xFF, 0xFF)   # 亮蓝
    white = (0xF2, 0xF5, 0xFA, 0xFF)

    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            c = bg
            # 中央菱形笔尖轮廓（硬朗棱角）
            cx, cy = size / 2, size / 2
            dx, dy = abs(x - cx), abs(y - cy)
            # 菱形边界
            if abs((dx + dy) - size * 0.30) < 6:
                c = white
            # 内部填充块（下半）用强调色
            if dx + dy < size * 0.30 and y > cy + size * 0.06:
                c = accent
            # 顶部横杠（抽象「书写线」）
            if size * 0.40 < x < size * 0.60 and size * 0.18 < y < size * 0.22:
                c = white
            row += bytes(c)
        rows.append(bytes(row))

    raw = b''.join(b'\x00' + r for r in rows)  # 每行 filter=0
    w = struct.pack('>I', size)
    ihdr = png_chunk(b'IHDR', w + w + bytes([8, 6, 0, 0, 0]))
    idat = png_chunk(b'IDAT', zlib.compress(raw, 9))
    iend = png_chunk(b'IEND', b'')
    return b'\x89PNG\r\n\x1a\n' + ihdr + idat + iend

def make_ico(png, size):
    # ICONDIR + ICONDIRENTRY，指向内嵌 PNG；ICO 中 256 用字节 0 表示
    dim = 0 if size >= 256 else size
    header = struct.pack('<HHH', 0, 1, 1)
    entry = struct.pack('<BBBBHHII', dim, dim, 0, 0, 1, 32, len(png), 6 + 16)
    return header + entry + png

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'icon.ico')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    png = make_png(SIZE)
    with open(out, 'wb') as f:
        f.write(make_ico(png, SIZE))
    print('written:', out, os.path.getsize(out), 'bytes')
