"""
FastAPI后端服务
提供图像水印处理的API接口
"""

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel
from typing import Optional
import uvicorn
import numpy as np
from PIL import Image
import io
import hashlib
import platform
import socket
import subprocess
import time
import re
import psutil
import threading
from watermark_dct import (
    encode_fingerprint_to_watermark,
    decode_watermark_to_fingerprint,
    apply_watermark_dct,
    extract_watermark_dct
)

app = FastAPI(
    title="图像水印系统 API",
    description="基于操作系统内核的图像水印系统后端API",
    version="1.0.0"
)

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 数据模型
class DeviceFingerprint(BaseModel):
    mac: str
    cpu_id: str
    computer_name: str
    timestamp: str
    checksum: str

class WatermarkRequest(BaseModel):
    strength: int = 5
    perf_mode: bool = True

class ExtractResult(BaseModel):
    mac: str
    cpu_id: str
    computer_name: Optional[str] = None
    timestamp: str
    checksum: Optional[str] = None
    custom_text: Optional[str] = None
    verified: bool
    has_watermark: bool = True

# 获取设备指纹
def get_device_fingerprint() -> DeviceFingerprint:
    """获取当前设备的真实指纹信息"""
    # MAC地址 - 从网络接口获取
    mac = "00:00:00:00:00:00"
    try:
        if platform.system() == "Windows":
            # Windows: 使用getmac命令获取MAC地址
            result = subprocess.run(['getmac', '/fo', 'csv', '/nh'], 
                                  capture_output=True, text=True, timeout=5)
            if result.returncode == 0 and result.stdout:
                lines = result.stdout.strip().split('\n')
                for line in lines:
                    if line and line.strip():
                        parts = line.split(',')
                        if len(parts) >= 2:
                            mac_str = parts[0].strip().strip('"')
                            adapter_type = parts[1].strip().strip('"') if len(parts) > 1 else ''
                            # 移除连字符，转换为标准格式
                            mac_str = mac_str.replace('-', ':')
                            # 检查是否是有效的MAC地址（排除00:00:00:00:00:00）
                            if len(mac_str) == 17 and mac_str != "00:00:00:00:00:00":
                                # 优先选择物理适配器（以太网或Wi-Fi）
                                if 'Ethernet' in adapter_type or 'Wi-Fi' in adapter_type or 'Wireless' in adapter_type:
                                    mac = mac_str.upper()
                                    break
                                elif mac == "00:00:00:00:00:00":
                                    # 如果没有找到物理适配器，使用第一个非零MAC
                                    mac = mac_str.upper()
            # 如果getmac失败，尝试使用wmic
            if mac == "00:00:00:00:00:00":
                result = subprocess.run(['wmic', 'path', 'win32_networkadapter', 'where', 'PhysicalAdapter=True', 'get', 'MACAddress', '/format:list'], 
                                      capture_output=True, text=True, timeout=5)
                if result.returncode == 0 and result.stdout:
                    import re
                    matches = re.findall(r'MACAddress=([0-9A-F]{2}[:-][0-9A-F]{2}[:-][0-9A-F]{2}[:-][0-9A-F]{2}[:-][0-9A-F]{2}[:-][0-9A-F]{2})', 
                                       result.stdout, re.IGNORECASE)
                    for match in matches:
                        mac_str = match.replace('-', ':').upper()
                        if mac_str != "00:00:00:00:00:00":
                            mac = mac_str
                            break
        else:
            # Linux/Mac: 使用ip或ifconfig命令
            try:
                result = subprocess.run(['ip', 'link', 'show'], 
                                      capture_output=True, text=True, timeout=5)
                if result.returncode == 0:
                    import re
                    matches = re.findall(r'link/ether ([0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2})', 
                                       result.stdout, re.IGNORECASE)
                    for match in matches:
                        mac_str = match.upper()
                        if mac_str != "00:00:00:00:00:00":
                            mac = mac_str
                            break
            except:
                try:
                    result = subprocess.run(['ifconfig'], 
                                          capture_output=True, text=True, timeout=5)
                    if result.returncode == 0:
                        import re
                        matches = re.findall(r'ether ([0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2})', 
                                           result.stdout, re.IGNORECASE)
                        for match in matches:
                            mac_str = match.upper()
                            if mac_str != "00:00:00:00:00:00":
                                mac = mac_str
                                break
                except:
                    pass
    except Exception as e:
        print(f"获取MAC地址失败: {e}")
        import traceback
        traceback.print_exc()
    
    # CPU ID - 从CPU获取真实ID
    cpu_id = "0x0000000000000000"
    try:
        if platform.system() == "Windows":
            # Windows: 使用wmic获取CPU ProcessorId
            result = subprocess.run(['wmic', 'cpu', 'get', 'ProcessorId', '/value'], 
                                  capture_output=True, text=True, timeout=5)
            if result.returncode == 0 and result.stdout:
                for line in result.stdout.split('\n'):
                    if line.startswith('ProcessorId='):
                        cpu_id_str = line.split('=')[1].strip()
                        if cpu_id_str:
                            # 转换为十六进制格式
                            try:
                                cpu_id = f"0x{cpu_id_str}"
                            except:
                                # 如果已经是十六进制，直接使用
                                if cpu_id_str.startswith('0x'):
                                    cpu_id = cpu_id_str
                                else:
                                    cpu_id = f"0x{cpu_id_str}"
                            break
        else:
            # Linux: 从/proc/cpuinfo获取
            try:
                with open('/proc/cpuinfo', 'r') as f:
                    for line in f:
                        if 'Serial' in line or 'processor' in line.lower():
                            parts = line.split(':')
                            if len(parts) > 1:
                                cpu_id_str = parts[1].strip()
                                if cpu_id_str:
                                    cpu_id = f"0x{cpu_id_str[:16]}"
                                    break
            except:
                pass
    except Exception as e:
        print(f"获取CPU ID失败: {e}")
    
    # 计算机名
    computer_name = platform.node()

    # 时间戳（Unix时间戳，秒）- 每次调用时更新，包含在指纹中
    timestamp = int(time.time())
    timestamp_str = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(timestamp))

    # 校验和 - 基于所有信息（MAC + CPU ID + 计算机名 + 时间戳）
    checksum_str = mac + cpu_id + computer_name + str(timestamp)
    checksum = hashlib.md5(checksum_str.encode()).hexdigest()[:8].upper()

    return DeviceFingerprint(
        mac=mac,
        cpu_id=cpu_id,
        computer_name=computer_name,
        timestamp=timestamp_str,  # 返回可读的时间戳字符串
        checksum=f"0x{checksum}"
    )

# API路由
@app.get("/")
async def root():
    return {
        "message": "图像水印系统 API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}

@app.get("/api/fingerprint", response_model=DeviceFingerprint)
async def get_fingerprint():
    """获取设备指纹"""
    try:
        fp = get_device_fingerprint()
        if fp is None:
            raise HTTPException(status_code=500, detail="无法获取设备指纹")
        return fp
    except Exception as e:
        print(f"获取设备指纹失败: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"获取设备指纹失败: {str(e)}")

@app.post("/api/watermark/apply")
async def apply_watermark(
    file: UploadFile = File(...),
    strength: int = Form(5),
    perf_mode: bool = Form(True),
    custom_text: str = Form("")
):
    """应用水印到图像"""
    try:
        # 读取图像
        image_data = await file.read()
        image = Image.open(io.BytesIO(image_data))
        
        # 限制图像最大尺寸，提高处理速度
        max_size = 2048  # 最大宽度或高度
        if image.width > max_size or image.height > max_size:
            # 等比例缩放
            ratio = min(max_size / image.width, max_size / image.height)
            new_width = int(image.width * ratio)
            new_height = int(image.height * ratio)
            image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)
        
        # 转换为RGB
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # 转换为numpy数组
        img_array = np.array(image)
        
        # 获取设备指纹
        fp = get_device_fingerprint()
        if fp is None:
            raise HTTPException(status_code=500, detail="无法获取设备指纹")
        
        # 使用完整的DCT域水印算法
        # 编码设备指纹为水印序列（包含时间戳）
        try:
            # 直接使用当前时间戳（整数），确保时间戳正确编码
            # fp.timestamp 是字符串格式，但我们直接使用当前时间戳更可靠
            current_timestamp = int(time.time())
            
            # 确保custom_text是字符串
            custom_text_value = custom_text if custom_text else ""
            
            watermark_bytes = encode_fingerprint_to_watermark(
                mac=fp.mac,
                cpu_id=fp.cpu_id,
                timestamp=current_timestamp,  # 传入整数时间戳
                computer_name=fp.computer_name,
                checksum=fp.checksum,
                custom_text=custom_text_value  # 添加自定义文本
            )
        except Exception as e:
            print(f"编码水印失败: {e}")
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"编码水印失败: {str(e)}")
        
        # 应用DCT域水印（记录处理时间）
        start_time = time.time()
        try:
            watermarked = apply_watermark_dct(img_array, watermark_bytes, strength=strength)
            # 计算处理延迟
            delay_ms = (time.time() - start_time) * 1000
            update_processing_stats(delay_ms)
        except Exception as e:
            print(f"DCT水印嵌入失败: {e}")
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"DCT水印嵌入失败: {str(e)}")
        
        # 转换回PIL Image
        try:
            result_image = Image.fromarray(watermarked)
        except Exception as e:
            print(f"图像转换失败: {e}")
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"图像转换失败: {str(e)}")
        
        # 保存到字节流
        output = io.BytesIO()
        result_image.save(output, format='PNG')
        output.seek(0)
        image_bytes = output.getvalue()
        
        # 使用Response返回字节流，而不是FileResponse
        return Response(
            content=image_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": 'attachment; filename="watermarked.png"',
                "X-Watermark-MAC": fp.mac,
                "X-Watermark-CPU-ID": fp.cpu_id,
                "X-Watermark-Timestamp": fp.timestamp,
                "X-Watermark-Checksum": fp.checksum,
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"添加水印失败: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"添加水印失败: {str(e)}")

@app.post("/api/watermark/extract", response_model=ExtractResult)
async def extract_watermark(file: UploadFile = File(...), strength: int = 5):
    """从图像中提取水印（使用完整的DCT域算法）"""
    try:
        # 读取图像
        image_data = await file.read()
        image = Image.open(io.BytesIO(image_data))
        
        # 转换为RGB
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # 转换为numpy数组
        img_array = np.array(image)

        # 使用DCT域算法提取水印（使用与嵌入时相同的强度）
        watermark_bytes = extract_watermark_dct(img_array, strength=strength, watermark_len=256)
        
        # 验证提取的水印是否有效
        # 检查填充区域（最后的部分应该是0xAA）
        padding_region = watermark_bytes[-50:]  # 检查最后50字节
        padding_count = padding_region.count(0xAA)
        
        # 如果填充区域中0xAA少于30%，可能没有有效水印
        if padding_count < len(padding_region) * 0.3:
            return ExtractResult(
                mac="N/A",
                cpu_id="N/A",
                computer_name="N/A",
                timestamp="N/A",
                checksum="N/A",
                custom_text=None,
                verified=False,
                has_watermark=False
            )
        
        # 解码水印为设备指纹
        fp_data = decode_watermark_to_fingerprint(watermark_bytes)
        
        if fp_data:
            # 验证提取的数据是否合理
            mac = fp_data.get('mac', '')
            cpu_id = fp_data.get('cpu_id', '')
            computer_name = fp_data.get('computer_name', '')
            checksum = fp_data.get('checksum', '')
            
            # 检查MAC地址是否有效（不是全0）
            if mac and mac != "00:00:00:00:00:00" and mac != "N/A":
                # 验证CPU ID是否有效
                if cpu_id and cpu_id != "0x0000000000000000" and cpu_id != "N/A":
                    # 返回所有提取的数据，即使某些字段可能为空
                    custom_text = fp_data.get('custom_text', '')
                    # 确保custom_text是字符串，如果存在且不为空，返回它；否则返回None
                    custom_text_str = custom_text if custom_text and custom_text.strip() else None
                    return ExtractResult(
                        mac=fp_data.get('mac', 'N/A'),
                        cpu_id=fp_data.get('cpu_id', 'N/A'),
                        computer_name=computer_name if computer_name and computer_name.strip() else 'N/A',
                        timestamp=fp_data.get('timestamp', 'N/A'),
                        checksum=checksum if checksum and checksum != '0x00000000' else 'N/A',
                        custom_text=custom_text_str,  # 如果为空，返回None
                        verified=True,
                        has_watermark=True
                    )
        
        # 如果解码失败或数据无效
        return ExtractResult(
            mac="N/A",
            cpu_id="N/A",
            computer_name="N/A",
            timestamp="N/A",
            checksum="N/A",
            verified=False,
            has_watermark=False
        )
    except Exception as e:
        # 提取失败，返回未检测到水印
        import traceback
        print(f"水印提取错误: {e}")
        print(traceback.format_exc())
        return ExtractResult(
            mac="N/A",
            cpu_id="N/A",
            computer_name="N/A",
            timestamp="N/A",
            checksum="N/A",
            verified=False,
            has_watermark=False
        )

# 全局统计信息
stats_lock = threading.Lock()
processing_stats = {
    "frames_processed": 0,
    "total_delay_ms": 0.0,
    "processing_times": [],  # 保留最近100次的处理时间
}

def update_processing_stats(delay_ms: float):
    """更新处理统计信息"""
    with stats_lock:
        processing_stats["frames_processed"] += 1
        processing_stats["total_delay_ms"] += delay_ms
        processing_stats["processing_times"].append(delay_ms)
        # 只保留最近100次
        if len(processing_stats["processing_times"]) > 100:
            processing_stats["processing_times"].pop(0)

@app.get("/api/stats")
async def get_stats():
    """获取系统统计信息"""
    with stats_lock:
        frames = processing_stats["frames_processed"]
        processing_times = processing_stats["processing_times"]
        
        # 计算平均延迟
        if len(processing_times) > 0:
            avg_delay = sum(processing_times) / len(processing_times)
        else:
            avg_delay = 0.0
        
        # 获取系统资源使用情况
        try:
            cpu_usage = psutil.cpu_percent(interval=0.1)
            memory = psutil.virtual_memory()
            memory_usage_mb = memory.used / (1024 * 1024)  # 转换为MB
            memory_total_mb = memory.total / (1024 * 1024)  # 总内存MB
            memory_percent = memory.percent  # 内存使用百分比
        except Exception:
            cpu_usage = 0.0
            memory_usage_mb = 0.0
            memory_total_mb = 8192.0  # 默认8GB
            memory_percent = 0.0
    
    return {
        "frames_processed": frames,
        "avg_delay_ms": round(avg_delay, 2),
        "cpu_usage": round(cpu_usage, 1),
        "memory_usage": round(memory_usage_mb, 1),
        "memory_total": round(memory_total_mb, 1),
        "memory_percent": round(memory_percent, 1),
    }

if __name__ == "__main__":
    # 监听所有接口（IPv4和IPv6）
    # 注意：reload需要以模块方式运行，直接运行时不启用reload
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == '--reload':
        uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
    else:
        uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)

