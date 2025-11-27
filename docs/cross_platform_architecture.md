# 跨平台架构设计文档

## 1. 设计目标

支持多种操作系统平台：
- **Linux**：标准内核模块（已有实现）
- **Android**：Android内核模块（基于Linux但需适配）
- **RTOS**：实时操作系统（FreeRTOS、RT-Thread等）
- **Windows**：WDM/WDF驱动模型

## 2. 跨平台抽象层设计

### 2.1 架构层次

```
┌─────────────────────────────────────────────────┐
│          应用层（用户空间）                        │
│  - watermark_tool (跨平台)                       │
│  - test_capture (平台特定)                       │
└──────────────────┬──────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────┐
│        跨平台抽象层 (Platform Abstraction)        │
│  ┌──────────────────────────────────────────┐  │
│  │  platform_api.h - 统一接口定义            │  │
│  │  - 图像捕获接口                           │  │
│  │  - 水印处理接口                           │  │
│  │  - 设备信息接口                           │  │
│  └──────────────────────────────────────────┘  │
└──────────────────┬──────────────────────────────┘
                   │
        ┌──────────┼──────────┬──────────┐
        │          │          │          │
┌───────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌───▼────┐
│  Linux    │ │Android │ │ RTOS   │ │Windows │
│  Platform │ │Platform│ │Platform│ │Platform│
│  Layer    │ │ Layer  │ │ Layer  │ │ Layer  │
└───────────┘ └────────┘ └────────┘ └────────┘
        │          │          │          │
┌───────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌───▼────┐
│  V4L2     │ │V4L2/   │ │Camera  │ │Direct  │
│  Driver   │ │Camera2 │ │Driver  │ │Show/   │
│           │ │        │ │        │ │WDM     │
└───────────┘ └────────┘ └────────┘ └────────┘
```

### 2.2 平台抽象接口

```c
/* platform_api.h - 跨平台统一接口 */

/* 平台类型 */
typedef enum {
    PLATFORM_LINUX,
    PLATFORM_ANDROID,
    PLATFORM_RTOS,
    PLATFORM_WINDOWS
} platform_type_t;

/* 图像格式 */
typedef enum {
    IMG_FMT_YUYV,
    IMG_FMT_MJPEG,
    IMG_FMT_RGB24,
    IMG_FMT_NV12
} image_format_t;

/* 图像缓冲区 */
typedef struct {
    void *data;
    size_t size;
    u32 width;
    u32 height;
    image_format_t format;
    u64 timestamp;
} image_buffer_t;

/* 设备指纹 */
typedef struct {
    u8 mac_addr[6];
    u64 cpu_id;
    u64 timestamp;
    u8 device_serial[16];
    u32 checksum;
} device_fingerprint_t;

/* 平台操作函数指针 */
typedef struct {
    /* 初始化 */
    int (*init)(void);
    void (*cleanup)(void);
    
    /* 图像捕获 */
    int (*open_device)(const char *device_path);
    int (*close_device)(int fd);
    int (*start_capture)(int fd);
    int (*stop_capture)(int fd);
    int (*capture_frame)(int fd, image_buffer_t *buf);
    
    /* 水印处理 */
    int (*apply_watermark)(image_buffer_t *buf, 
                          device_fingerprint_t *fp,
                          int strength);
    int (*extract_watermark)(image_buffer_t *buf,
                            device_fingerprint_t *fp);
    
    /* 设备信息 */
    int (*get_device_fingerprint)(device_fingerprint_t *fp);
    
    /* 统计信息 */
    int (*get_stats)(void *stats);
} platform_ops_t;

/* 平台注册 */
int platform_register(platform_type_t type, platform_ops_t *ops);
platform_ops_t *platform_get_ops(platform_type_t type);
```

## 3. 各平台实现策略

### 3.1 Linux平台

**实现方式**：
- 使用现有内核模块实现
- V4L2接口
- 内核空间处理

**适配层**：
```c
static platform_ops_t linux_ops = {
    .init = linux_platform_init,
    .cleanup = linux_platform_cleanup,
    .open_device = linux_open_device,
    .capture_frame = linux_capture_frame,
    .apply_watermark = linux_apply_watermark,
    // ...
};
```

### 3.2 Android平台

**实现方式**：
- Android内核模块（基于Linux）
- Camera2 API或V4L2
- HAL层集成

**特点**：
- 需要处理Android权限系统
- 可能需要SELinux策略
- 支持Camera2 API

### 3.3 RTOS平台

**实现方式**：
- 轻量级实现
- 直接访问摄像头硬件
- 最小化内存占用

**特点**：
- 实时性要求高
- 资源受限
- 简化版水印算法

### 3.4 Windows平台

**实现方式**：
- WDM/WDF驱动模型
- DirectShow/Media Foundation
- 用户空间处理（演示用）

**特点**：
- 驱动签名要求
- 用户空间演示程序
- DirectShow Filter

## 4. Windows平台详细设计

### 4.1 Windows驱动模型（WDF）

**架构**：
```
应用程序
    ↓
User-Mode Driver Framework (UMDF)
    ↓
Kernel-Mode Driver Framework (KMDF)
    ↓
Windows Camera Driver Stack
```

**实现策略**：
1. **KMDF驱动**：内核空间处理（完整功能）
2. **UMDF驱动**：用户空间处理（开发/演示用）
3. **DirectShow Filter**：用户空间演示

### 4.2 Windows用户空间演示

**使用DirectShow**：
- 创建DirectShow Filter
- 拦截视频流
- 应用水印处理

**优势**：
- 无需驱动签名
- 易于开发和调试
- 快速演示

## 5. 构建系统设计

### 5.1 CMake跨平台构建

```cmake
# CMakeLists.txt
cmake_minimum_required(VERSION 3.10)
project(ImageWatermark)

# 检测平台
if(WIN32)
    set(PLATFORM_WINDOWS ON)
elseif(ANDROID)
    set(PLATFORM_ANDROID ON)
elseif(RTOS)
    set(PLATFORM_RTOS ON)
else()
    set(PLATFORM_LINUX ON)
endif()

# 根据平台选择源文件
if(PLATFORM_LINUX)
    add_subdirectory(kernel/linux)
elseif(PLATFORM_WINDOWS)
    add_subdirectory(kernel/windows)
    add_subdirectory(userspace/windows)
endif()

# 公共代码
add_subdirectory(common)
```

### 5.2 平台特定构建

**Linux**：
```bash
cd kernel/linux && make
```

**Windows**：
```batch
cd kernel/windows && build_wdf.bat
cd userspace/windows && build_directshow.bat
```

**Android**：
```bash
cd kernel/android && ndk-build
```

## 6. 代码组织结构

```
Proj412-Image-watermark/
├── common/                  # 公共代码
│   ├── watermark_alg.c      # 水印算法（平台无关）
│   ├── device_fp.c          # 设备指纹（平台适配）
│   └── platform_api.h       # 平台抽象接口
├── kernel/
│   ├── linux/               # Linux实现
│   ├── android/             # Android实现
│   ├── rtos/                # RTOS实现
│   └── windows/             # Windows WDF驱动
├── userspace/
│   ├── common/              # 跨平台工具
│   ├── linux/               # Linux特定工具
│   └── windows/             # Windows演示程序
└── build/
    ├── CMakeLists.txt       # CMake构建
    ├── build_linux.sh
    ├── build_windows.bat
    └── build_android.sh
```

## 7. 平台差异处理

### 7.1 内存管理

| 平台 | 分配函数 | 释放函数 |
|------|---------|---------|
| Linux | kmalloc/vmalloc | kfree/vfree |
| Windows | ExAllocatePool | ExFreePool |
| RTOS | pvPortMalloc | vPortFree |

**抽象**：
```c
void *platform_alloc(size_t size);
void platform_free(void *ptr);
```

### 7.2 同步机制

| 平台 | 互斥锁 | 信号量 |
|------|--------|--------|
| Linux | mutex | semaphore |
| Windows | KMUTEX | KSEMAPHORE |
| RTOS | xSemaphoreCreateMutex | xSemaphoreCreateBinary |

### 7.3 设备访问

| 平台 | 接口 |
|------|------|
| Linux | V4L2 |
| Android | Camera2/V4L2 |
| Windows | DirectShow/WDM |
| RTOS | 直接硬件访问 |

## 8. 实现优先级

1. **Phase 1**：Linux（已完成）+ Windows用户空间演示
2. **Phase 2**：Windows WDF驱动
3. **Phase 3**：Android适配
4. **Phase 4**：RTOS支持

