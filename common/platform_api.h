/*
 * platform_api.h - 跨平台抽象接口
 * 
 * 定义统一的平台抽象接口，支持Linux、Android、RTOS、Windows
 */

#ifndef _PLATFORM_API_H_
#define _PLATFORM_API_H_

#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>

#ifdef __cplusplus
extern "C" {
#endif

/* 平台类型 */
typedef enum {
    PLATFORM_LINUX,
    PLATFORM_ANDROID,
    PLATFORM_RTOS,
    PLATFORM_WINDOWS,
    PLATFORM_UNKNOWN
} platform_type_t;

/* 图像格式 */
typedef enum {
    IMG_FMT_YUYV = 0x56595559,      /* YUYV 4:2:2 */
    IMG_FMT_MJPEG = 0x47504A4D,     /* MJPEG */
    IMG_FMT_RGB24 = 0x33424752,     /* RGB24 */
    IMG_FMT_NV12 = 0x3231564E,      /* NV12 */
    IMG_FMT_UNKNOWN = 0
} image_format_t;

/* 图像缓冲区 */
typedef struct {
    void *data;                     /* 图像数据指针 */
    size_t size;                    /* 数据大小 */
    uint32_t width;                 /* 图像宽度 */
    uint32_t height;                /* 图像高度 */
    image_format_t format;          /* 图像格式 */
    uint64_t timestamp;             /* 时间戳 */
    void *platform_private;         /* 平台私有数据 */
} image_buffer_t;

/* 设备指纹 */
typedef struct {
    uint8_t mac_addr[6];            /* MAC地址 */
    uint64_t cpu_id;                /* CPU ID */
    uint64_t timestamp;             /* 时间戳 */
    uint8_t device_serial[16];      /* 设备序列号 */
    uint32_t checksum;              /* 校验和 */
} device_fingerprint_t;

/* 统计信息 */
typedef struct {
    uint64_t frames_processed;      /* 处理的帧数 */
    uint64_t frames_dropped;        /* 丢弃的帧数 */
    uint64_t total_time_ns;         /* 总处理时间（纳秒） */
    uint64_t max_time_ns;           /* 最大处理时间 */
    uint64_t min_time_ns;           /* 最小处理时间 */
} watermark_stats_t;

/* 设备句柄（平台相关） */
typedef void* device_handle_t;

/* 平台操作函数指针结构 */
typedef struct platform_ops {
    /* 平台信息 */
    platform_type_t platform_type;
    const char *platform_name;
    
    /* 初始化和清理 */
    int (*init)(void);
    void (*cleanup)(void);
    
    /* 设备操作 */
    int (*open_device)(const char *device_path, device_handle_t *handle);
    int (*close_device)(device_handle_t handle);
    int (*start_capture)(device_handle_t handle);
    int (*stop_capture)(device_handle_t handle);
    int (*capture_frame)(device_handle_t handle, image_buffer_t *buf, int timeout_ms);
    
    /* 水印处理 */
    int (*apply_watermark)(image_buffer_t *buf, 
                          const device_fingerprint_t *fp,
                          int strength);
    int (*extract_watermark)(const image_buffer_t *buf,
                            device_fingerprint_t *fp);
    
    /* 设备信息 */
    int (*get_device_fingerprint)(device_fingerprint_t *fp);
    
    /* 统计信息 */
    int (*get_stats)(watermark_stats_t *stats);
    int (*reset_stats)(void);
    
    /* 配置 */
    int (*set_watermark_enabled)(bool enabled);
    int (*set_watermark_strength)(int strength);
    int (*set_perf_mode)(bool enabled);
} platform_ops_t;

/* 平台注册和获取 */
int platform_register(const platform_ops_t *ops);
const platform_ops_t *platform_get_ops(platform_type_t type);
platform_type_t platform_detect(void);

/* 全局平台操作指针（当前激活的平台） */
extern const platform_ops_t *g_current_platform;

/* 便捷宏定义 */
#define PLATFORM_CALL(func, ...) \
    (g_current_platform && g_current_platform->func ? \
     g_current_platform->func(__VA_ARGS__) : -1)

#ifdef __cplusplus
}
#endif

#endif /* _PLATFORM_API_H_ */

