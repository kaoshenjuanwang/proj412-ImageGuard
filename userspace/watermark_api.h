/*
 * watermark_api.h - 用户空间水印API
 */

#ifndef _WATERMARK_API_H_
#define _WATERMARK_API_H_

#include <stdint.h>
#include <time.h>

/* 设备指纹结构（与内核一致） */
struct device_fingerprint {
    uint8_t mac_addr[6];
    uint64_t cpu_id;
    uint64_t timestamp;
    uint8_t device_serial[16];
    uint32_t checksum;
};

/* 水印信息 */
struct watermark_info {
    struct device_fingerprint fp;
    time_t extract_time;
    int confidence;  /* 提取置信度 (0-100) */
};

/* 从图像提取水印 */
int extract_watermark(const char *image_path, struct watermark_info *info);

/* 验证图像中的水印 */
int verify_watermark(const char *image_path, const struct device_fingerprint *fp);

/* 获取当前设备指纹 */
int get_current_device_fingerprint(struct device_fingerprint *fp);

#endif /* _WATERMARK_API_H_ */

