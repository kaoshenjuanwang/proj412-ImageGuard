# Windows平台演示程序

## 概述

Windows平台的图像水印演示程序，使用用户空间实现，无需驱动签名。

## 功能

1. **设备指纹收集**
   - MAC地址
   - CPU ID
   - 计算机名
   - 时间戳

2. **摄像头枚举**
   - 使用Media Foundation API
   - 列出所有可用摄像头

3. **水印处理框架**
   - 跨平台水印算法接口
   - 为完整实现预留接口

## 编译要求

- Visual Studio 2015或更高版本
- Windows SDK 10.0或更高版本
- Media Foundation支持

## 编译方法

### 方法1：使用Visual Studio Developer Command Prompt

```batch
cd Proj412-Image-watermark
build\build_windows.bat
```

### 方法2：使用Visual Studio IDE

1. 打开Visual Studio
2. 创建新的控制台应用程序项目
3. 添加源文件：
   - `userspace/windows/watermark_demo.cpp`
   - `common/platform_api.c`
   - `common/watermark_alg.c`
4. 配置项目：
   - 添加包含目录：`common`, `userspace/common`
   - 链接库：`mf.lib`, `mfplat.lib`, `mfreadwrite.lib`, `mfuuid.lib`, `shlwapi.lib`, `iphlpapi.lib`
5. 编译运行

## 运行

```batch
build\windows\Release\watermark_demo.exe
```

## 输出示例

```
========================================
  Image Watermark - Windows Demo
========================================

Device Fingerprint:
  MAC: 00:11:22:33:44:55
  CPU ID: 0x000306a900010687
  Computer: DESKTOP-ABC123

Platform: Windows
Status: Initialized

Found 2 camera device(s):
  [0] Integrated Camera
  [1] USB Camera

========================================
Demo Features:
  1. Device fingerprint collection
  2. Watermark algorithm (simulated)
  3. Camera enumeration

Note: Full capture requires DirectShow filter
      or Media Foundation source reader
========================================

Press any key to exit...
```

## 未来扩展

1. **完整图像捕获**
   - 使用Media Foundation Source Reader
   - 实时视频流处理

2. **DirectShow Filter**
   - 创建DirectShow Filter
   - 集成到视频处理管道

3. **WDF驱动**
   - 内核空间实现
   - 完整的零拷贝处理

## 注意事项

- 当前实现是演示版本，水印算法为框架代码
- 完整功能需要实现DirectShow Filter或WDF驱动
- 驱动开发需要Windows Driver Kit (WDK)

