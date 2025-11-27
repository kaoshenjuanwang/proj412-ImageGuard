"""
完整的DCT域盲水印算法实现
基于kernel/watermark_alg.c的真实实现
"""

import numpy as np
from scipy.fftpack import dct, idct
import struct
import time

# DCT块大小
DCT_BLOCK_SIZE = 8

# Zigzag扫描顺序（8x8块）
ZIGZAG_ORDER = np.array([
    [0,  1,  5,  6, 14, 15, 27, 28],
    [2,  4,  7, 13, 16, 26, 29, 42],
    [3,  8, 12, 17, 25, 30, 41, 43],
    [9, 11, 18, 24, 31, 40, 44, 53],
    [10, 19, 23, 32, 39, 45, 52, 54],
    [20, 22, 33, 38, 46, 51, 55, 60],
    [21, 34, 37, 47, 50, 56, 59, 61],
    [35, 36, 48, 49, 57, 58, 62, 63]
])

# 中频系数位置（用于嵌入水印）
MID_FREQ_POSITIONS = [10, 11, 12, 19, 20, 27, 28, 35]


def zigzag_to_2d(zigzag_idx):
    """将Zigzag索引转换为2D坐标"""
    for i in range(8):
        for j in range(8):
            if ZIGZAG_ORDER[i, j] == zigzag_idx:
                return i, j
    return None, None


def dct_2d_8x8(block):
    """对8x8块进行2D DCT变换"""
    # 使用scipy的dct，但需要手动实现2D DCT
    # 先对行进行DCT，再对列进行DCT
    temp = dct(block, axis=1, norm='ortho')
    result = dct(temp, axis=0, norm='ortho')
    return result


def idct_2d_8x8(block):
    """对8x8块进行2D IDCT变换"""
    # 先对列进行IDCT，再对行进行IDCT
    temp = idct(block, axis=0, norm='ortho')
    result = idct(temp, axis=1, norm='ortho')
    return result


def encode_fingerprint_to_watermark(mac, cpu_id, timestamp, computer_name, checksum, custom_text=""):
    """
    将设备指纹编码为水印序列
    格式：MAC(6) + CPU_ID(8) + Timestamp(8) + ComputerName(16) + Checksum(4) + CustomText(64) + Padding
    总长度：256字节
    """
    watermark = bytearray(256)
    pos = 0
    
    # MAC地址 (6 bytes)
    try:
        mac_clean = mac.replace(':', '').replace('-', '').replace(' ', '')
        if len(mac_clean) == 12:  # 12个十六进制字符 = 6字节
            mac_bytes = bytes.fromhex(mac_clean)
            for i in range(min(6, len(mac_bytes))):
                watermark[pos] = mac_bytes[i]
                pos += 1
        else:
            # MAC地址格式不正确，填充0
            for i in range(6):
                watermark[pos] = 0
                pos += 1
    except Exception as e:
        # MAC地址解析失败，填充0
        for i in range(6):
            watermark[pos] = 0
            pos += 1
    
    # CPU ID (8 bytes) - 从十六进制字符串解析
    try:
        cpu_id_int = int(cpu_id, 16) if isinstance(cpu_id, str) else cpu_id
    except:
        cpu_id_int = 0
    cpu_id_bytes = struct.pack('>Q', cpu_id_int)  # 大端序，8字节
    for i in range(8):
        watermark[pos] = cpu_id_bytes[i]
        pos += 1
    
    # 时间戳 (8 bytes) - Unix时间戳（秒）
    # 确保时间戳是整数
    if isinstance(timestamp, str):
        # 尝试解析时间戳字符串
        try:
            ts = int(time.mktime(time.strptime(timestamp, "%Y-%m-%d %H:%M:%S")))
        except Exception:
            ts = int(time.time())
    else:
        # 如果已经是数字，直接使用
        ts = int(timestamp) if timestamp else int(time.time())
    
    # 确保时间戳是有效的（大于0）
    if ts <= 0:
        ts = int(time.time())
    
    # 编码时间戳为大端序8字节
    timestamp_bytes = struct.pack('>Q', ts)  # 大端序，8字节
    for i in range(8):
        watermark[pos] = timestamp_bytes[i]
        pos += 1
    
    # 计算机名 (16 bytes)
    try:
        if computer_name:
            # 智能截断：确保不超过16字节，但不截断多字节UTF-8字符
            # 先尝试编码，如果超过16字节则智能截断
            name_bytes = computer_name.encode('utf-8')
            original_len = len(name_bytes)
            
            if len(name_bytes) > 16:
                # 从字符串层面截断，确保不超过16字节
                # 逐步减少字符，直到编码后不超过16字节
                max_len = len(computer_name)
                for i in range(max_len, 0, -1):
                    test_str = computer_name[:i]
                    test_bytes = test_str.encode('utf-8')
                    if len(test_bytes) <= 16:
                        name_bytes = test_bytes
                        break
                else:
                    # 如果所有字符都超过16字节（不太可能），截断到15字节
                    name_bytes = name_bytes[:15]
                    # 确保不截断多字节字符
                    while len(name_bytes) > 0 and (name_bytes[-1] & 0xC0) == 0x80:
                        name_bytes = name_bytes[:-1]
            
            # 验证：确保不超过16字节
            if len(name_bytes) > 16:
                name_bytes = name_bytes[:16]
                # 再次确保不截断多字节字符
                while len(name_bytes) > 0 and (name_bytes[-1] & 0xC0) == 0x80:
                    name_bytes = name_bytes[:-1]
            
            # 写入字节
            for i in range(len(name_bytes)):
                watermark[pos] = name_bytes[i]
                pos += 1
            
            # 调试信息：如果原始长度超过16字节，记录截断信息
            if original_len > 16:
                try:
                    decoded = name_bytes.decode('utf-8')
                    print(f"DEBUG: 计算机名被截断: '{computer_name}' -> '{decoded}' (原始{original_len}字节 -> {len(name_bytes)}字节)")
                except:
                    pass
        # 填充到16字节
        while pos < 6 + 8 + 8 + 16:
            watermark[pos] = 0
            pos += 1
    except Exception as e:
        print(f"编码计算机名失败: {e}, computer_name={computer_name}")
        # 填充0
        while pos < 6 + 8 + 8 + 16:
            watermark[pos] = 0
            pos += 1
    
    # 校验和 (4 bytes)
    try:
        # 移除0x前缀（如果有）
        checksum_str = checksum.replace('0x', '').replace('0X', '') if isinstance(checksum, str) else str(checksum)
        checksum_int = int(checksum_str, 16) if isinstance(checksum, str) and checksum_str else 0
        checksum_bytes = struct.pack('>I', checksum_int & 0xFFFFFFFF)  # 大端序，4字节
        for i in range(4):
            watermark[pos] = checksum_bytes[i]
            pos += 1
    except Exception as e:
        print(f"编码校验和失败: {e}, checksum={checksum}")
        # 填充0
        for i in range(4):
            watermark[pos] = 0
            pos += 1
    
    # 自定义文本 (64 bytes)
    try:
        if custom_text:
            text_bytes = custom_text.encode('utf-8')[:64]
            for i in range(len(text_bytes)):
                watermark[pos] = text_bytes[i]
                pos += 1
        # 填充到64字节
        while pos < 6 + 8 + 8 + 16 + 4 + 64:
            watermark[pos] = 0
            pos += 1
    except Exception as e:
        # 填充0
        while pos < 6 + 8 + 8 + 16 + 4 + 64:
            watermark[pos] = 0
            pos += 1
    
    # 填充到256字节（使用0xAA模式）
    while pos < 256:
        watermark[pos] = 0xAA
        pos += 1
    
    return bytes(watermark)


def decode_watermark_to_fingerprint(watermark):
    """从水印序列解码设备指纹"""
    if len(watermark) < 42:
        return None
    
    pos = 0
    
    # MAC地址 (6 bytes)
    mac_bytes = watermark[pos:pos+6]
    mac = ':'.join(f'{b:02X}' for b in mac_bytes)
    pos += 6
    
    # CPU ID (8 bytes)
    cpu_id_bytes = watermark[pos:pos+8]
    cpu_id_int = struct.unpack('>Q', cpu_id_bytes)[0]
    cpu_id = f'0x{cpu_id_int:X}'
    pos += 8
    
    # 时间戳 (8 bytes)
    timestamp_bytes = watermark[pos:pos+8]
    timestamp = 'N/A'
    try:
        if len(timestamp_bytes) >= 8:
            # 解码时间戳（大端序8字节，与编码时一致）
            ts_big = struct.unpack('>Q', timestamp_bytes)[0]
            
            # 如果值异常大，可能是读取位置不对，或者时间戳在嵌入过程中被损坏
            # 从提取的字节来看，后4字节可能是有效时间戳
            # 尝试使用后4字节作为32位时间戳
            ts = None
            if ts_big > 4102444800:
                # 尝试使用后4字节作为32位时间戳
                ts_32bit = struct.unpack('>I', timestamp_bytes[4:8])[0]
                if 1000000000 <= ts_32bit < 4102444800:
                    ts = ts_32bit
                else:
                    # 尝试前4字节
                    ts_32bit = struct.unpack('>I', timestamp_bytes[0:4])[0]
                    if 1000000000 <= ts_32bit < 4102444800:
                        ts = ts_32bit
            else:
                ts = ts_big if 1000000000 <= ts_big < 4102444800 else None
            
            # 尝试转换时间戳
            if ts and ts > 0:
                try:
                    timestamp = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(ts))
                except (OSError, ValueError, OverflowError):
                    try:
                        timestamp = time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime(ts))
                    except:
                        timestamp = 'N/A'
    except Exception:
        timestamp = 'N/A'
    pos += 8
    
    # 计算机名 (16 bytes)
    name_bytes = watermark[pos:pos+16]
    try:
        # 移除尾部的0字节，然后解码
        name_clean = name_bytes.rstrip(b'\x00')
        if len(name_clean) > 0:
            # 使用 errors='replace' 而不是 'ignore'，这样损坏的字节会被替换而不是忽略
            # 但更好的方法是找到最后一个完整的UTF-8字符边界
            computer_name = name_clean.decode('utf-8', errors='replace').strip()
            # 移除替换字符（如果有）
            computer_name = computer_name.replace('\ufffd', '')
            # 如果解码后为空，使用N/A
            if not computer_name:
                computer_name = 'N/A'
        else:
            computer_name = 'N/A'
    except Exception as e:
        print(f"解码计算机名失败: {e}, name_bytes={name_bytes.hex()}")
        computer_name = 'N/A'
    pos += 16
    
    # 校验和 (4 bytes)
    try:
        checksum_bytes = watermark[pos:pos+4]
        checksum_int = struct.unpack('>I', checksum_bytes)[0]
        checksum = f'0x{checksum_int:08X}'
    except Exception as e:
        print(f"解码校验和失败: {e}")
        checksum = 'N/A'
    pos += 4
    
    # 自定义文本 (64 bytes)
    text_bytes = watermark[pos:pos+64]
    try:
        text_clean = text_bytes.rstrip(b'\x00')
        if len(text_clean) > 0:
            custom_text = text_clean.decode('utf-8', errors='ignore').strip()
            # 如果解码后为空字符串，保持为空字符串
            if not custom_text:
                custom_text = ''
        else:
            custom_text = ''
    except Exception as e:
        # 解码失败时返回空字符串
        custom_text = ''
    
    return {
        'mac': mac,
        'cpu_id': cpu_id,
        'timestamp': timestamp,
        'computer_name': computer_name,
        'checksum': checksum,
        'custom_text': custom_text
    }


def embed_watermark_bit(dct_coeffs, bit, bit_pos, strength):
    """
    在DCT系数中嵌入水印位
    使用量化嵌入法，最小化对图像的影响
    """
    # 选择中频系数位置
    zigzag_idx = MID_FREQ_POSITIONS[bit_pos % len(MID_FREQ_POSITIONS)]
    i, j = zigzag_to_2d(zigzag_idx)
    
    if i is None or j is None:
        return False
    
    coeff = float(dct_coeffs[i, j])
    # 使用更小的量化步长，减少对图像的影响（强度降低一半）
    quant = float(strength * 2)  # 从 strength * 4 改为 strength * 2，减少影响
    
    # 量化嵌入
    if quant > 0:
        # 计算量化后的值
        q_value = int(round(coeff / quant))
        
        if bit == 1:
            # 嵌入1：使系数为quant的奇数倍
            if (q_value % 2) == 0:
                # 如果是偶数倍，需要变成奇数倍
                if q_value >= 0:
                    q_value += 1
                else:
                    q_value -= 1  # 负数时减1
        else:
            # 嵌入0：使系数为quant的偶数倍
            if (q_value % 2) != 0:
                # 如果是奇数倍，需要变成偶数倍
                if q_value >= 0:
                    q_value -= 1  # 正数时减1
                else:
                    q_value += 1  # 负数时加1
        
        quantized = q_value * quant
        dct_coeffs[i, j] = quantized
        return True
    
    return False


def extract_watermark_bit(dct_coeffs, bit_pos, strength):
    """
    从DCT系数中提取水印位
    """
    zigzag_idx = MID_FREQ_POSITIONS[bit_pos % len(MID_FREQ_POSITIONS)]
    i, j = zigzag_to_2d(zigzag_idx)
    
    if i is None or j is None:
        return 0
    
    coeff = float(dct_coeffs[i, j])
    # 使用与嵌入时相同的量化步长
    quant = float(strength * 2)
    
    if quant > 0:
        # 提取水印位：检查量化后的值是否为奇数倍
        q_value = int(round(coeff / quant))
        # 注意：需要保持符号，因为负数也有奇偶性
        # 例如：-3是奇数，-4是偶数
        return 1 if (q_value % 2) != 0 else 0
    
    return 0


def apply_watermark_dct(image_array, watermark_bytes, strength=5):
    """
    使用DCT域算法将水印嵌入图像
    image_array: numpy数组，形状为(H, W, 3)的RGB图像
    watermark_bytes: 水印字节序列
    strength: 水印强度 (1-10)
    """
    h, w = image_array.shape[:2]
    
    # 转换为YUV格式（提取Y分量）
    # RGB to YUV转换（使用标准公式，ITU-R BT.601）
    rgb_float = image_array.astype(np.float32)
    
    # Y分量（亮度）- 只修改这个分量来嵌入水印
    y_plane = (0.299 * rgb_float[:, :, 0] + 
               0.587 * rgb_float[:, :, 1] + 
               0.114 * rgb_float[:, :, 2]).astype(np.float32)
    
    # 保存原始RGB用于后续转换（不修改U和V，避免颜色失真）
    # 我们只修改Y分量，然后从修改后的Y和原始RGB计算新的RGB
    original_rgb = rgb_float.copy()
    
    # 计算块数
    blocks_x = (w + 7) // 8
    blocks_y = (h + 7) // 8
    
    # 将水印转换为位序列
    # 重要：从最低位到最高位提取（LSB first）
    watermark_bits = []
    for byte in watermark_bytes:
        for i in range(8):
            # 提取第i位（i=0是最低位，i=7是最高位）
            bit = (byte >> i) & 1
            watermark_bits.append(bit)
    
    bit_pos = 0
    watermark_len = len(watermark_bits)
    
    # 优化：使用numpy数组操作，减少循环
    # 只处理需要的块数（水印长度对应的块数，加上一些冗余）
    blocks_needed = min(watermark_len + 100, blocks_x * blocks_y)  # 只需要处理必要的块
    
    # 处理每个8x8块（优化：只处理必要的块）
    block_count = 0
    for by in range(blocks_y):
        for bx in range(blocks_x):
            if block_count >= blocks_needed:
                break
            
            # 使用numpy切片提取8x8块（更高效）
            y_start = by * 8
            y_end = min(y_start + 8, h)
            x_start = bx * 8
            x_end = min(x_start + 8, w)
            
            # 提取块并中心化
            block = y_plane[y_start:y_end, x_start:x_end].copy() - 128.0
            
            # 如果块不完整，填充0
            if block.shape != (8, 8):
                full_block = np.zeros((8, 8), dtype=np.float32)
                full_block[:block.shape[0], :block.shape[1]] = block
                block = full_block
            
            # DCT变换
            dct_block = dct_2d_8x8(block)
            
            # 嵌入水印位
            if bit_pos < watermark_len:
                bit = watermark_bits[bit_pos]
                embed_watermark_bit(dct_block, bit, bit_pos, strength)
                bit_pos += 1
            
            # IDCT变换
            idct_block = idct_2d_8x8(dct_block)
            
            # 写回图像（使用numpy切片，更高效）
            idct_block = idct_block + 128.0
            idct_block = np.clip(idct_block, 0, 255)
            
            # 只写回实际存在的部分
            actual_h = y_end - y_start
            actual_w = x_end - x_start
            y_plane[y_start:y_end, x_start:x_end] = idct_block[:actual_h, :actual_w]
            
            block_count += 1
        
        if block_count >= blocks_needed:
            break
    
    # 将修改后的Y分量转换回RGB
    # 使用标准YUV到RGB转换，保持U和V完全不变（从原始RGB计算）
    # 这样可以最大程度保持原始颜色，几乎看不出变化
    
    # 从原始RGB计算U和V分量（ITU-R BT.601标准）
    # U = -0.168736*R - 0.331264*G + 0.5*B + 128
    # V = 0.5*R - 0.418688*G - 0.081312*B + 128
    u_plane = (-0.168736 * original_rgb[:, :, 0] - 
               0.331264 * original_rgb[:, :, 1] + 
               0.5 * original_rgb[:, :, 2] + 128.0)
    v_plane = (0.5 * original_rgb[:, :, 0] - 
               0.418688 * original_rgb[:, :, 1] - 
               0.081312 * original_rgb[:, :, 2] + 128.0)
    
    # 使用修改后的Y和原始的U、V计算新的RGB
    # 这样U和V完全不变，只有Y变化，颜色几乎不变
    u_centered = u_plane - 128.0
    v_centered = v_plane - 128.0
    
    result = np.zeros_like(image_array, dtype=np.uint8)
    # R = Y + 1.402 * (V - 128)
    result[:, :, 0] = np.clip(y_plane + 1.402 * v_centered, 0, 255).astype(np.uint8)
    # G = Y - 0.344136 * (U - 128) - 0.714136 * (V - 128)
    result[:, :, 1] = np.clip(y_plane - 0.344136 * u_centered - 0.714136 * v_centered, 0, 255).astype(np.uint8)
    # B = Y + 1.772 * (U - 128)
    result[:, :, 2] = np.clip(y_plane + 1.772 * u_centered, 0, 255).astype(np.uint8)
    
    return result.astype(np.uint8)


def extract_watermark_dct(image_array, strength=5, watermark_len=256):
    """
    从图像中提取水印
    image_array: numpy数组，形状为(H, W, 3)的RGB图像
    strength: 水印强度（必须与嵌入时相同）
    watermark_len: 水印字节长度
    """
    h, w = image_array.shape[:2]
    
    # 转换为YUV格式（提取Y分量）
    yuv = np.zeros_like(image_array, dtype=np.float32)
    yuv[:, :, 0] = 0.299 * image_array[:, :, 0] + 0.587 * image_array[:, :, 1] + 0.114 * image_array[:, :, 2]
    
    y_plane = yuv[:, :, 0].astype(np.float32)
    
    # 计算块数
    blocks_x = (w + 7) // 8
    blocks_y = (h + 7) // 8
    
    watermark_bits = []
    bit_count = watermark_len * 8
    
    # 优化：只处理必要的块数
    blocks_needed = min(bit_count + 100, blocks_x * blocks_y)
    
    # 处理每个8x8块（优化：只处理必要的块）
    block_count = 0
    for by in range(blocks_y):
        for bx in range(blocks_x):
            if len(watermark_bits) >= bit_count or block_count >= blocks_needed:
                break
            
            # 使用numpy切片提取8x8块（更高效）
            y_start = by * 8
            y_end = min(y_start + 8, h)
            x_start = bx * 8
            x_end = min(x_start + 8, w)
            
            # 提取块并中心化
            block = y_plane[y_start:y_end, x_start:x_end].copy() - 128.0
            
            # 如果块不完整，填充0
            if block.shape != (8, 8):
                full_block = np.zeros((8, 8), dtype=np.float32)
                full_block[:block.shape[0], :block.shape[1]] = block
                block = full_block
            
            # DCT变换
            dct_block = dct_2d_8x8(block)
            
            # 提取水印位
            if len(watermark_bits) < bit_count:
                bit = extract_watermark_bit(dct_block, len(watermark_bits), strength)
                watermark_bits.append(bit)
            
            block_count += 1
        
        if len(watermark_bits) >= bit_count or block_count >= blocks_needed:
            break
    
    # 将位序列转换为字节（必须与嵌入时的顺序完全一致）
    # 嵌入时：从最低位到最高位（LSB first）
    # 提取时：也要从最低位到最高位重组
    
    # 确保位序列长度足够
    expected_bits = watermark_len * 8
    if len(watermark_bits) < expected_bits:
        # 如果提取的位数不足，补0
        watermark_bits.extend([0] * (expected_bits - len(watermark_bits)))
    elif len(watermark_bits) > expected_bits:
        # 如果提取的位数过多，截断
        watermark_bits = watermark_bits[:expected_bits]
    
    watermark_bytes = bytearray()
    for i in range(0, expected_bits, 8):
        byte = 0
        for j in range(8):
            # 嵌入时：bit = (byte >> j) & 1，所以提取时：byte |= (bit << j)
            # j=0是最低位，j=7是最高位
            bit = watermark_bits[i + j]
            byte |= (bit << j)
        watermark_bytes.append(byte)
    
    return bytes(watermark_bytes[:watermark_len])

