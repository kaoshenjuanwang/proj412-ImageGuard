/*
 * watermark_alg.h - 水印算法头文件
 */

#ifndef _WATERMARK_ALG_H_
#define _WATERMARK_ALG_H_

#include <linux/types.h>
#include "device_fp.h"

/* 图像格式 */
#define FORMAT_YUYV    0x56595559  /* YUYV 4:2:2 */
#define FORMAT_MJPEG   0x47504A4D  /* MJPEG */
#define FORMAT_RGB24   0x33424752  /* RGB24 */

/* 初始化水印算法 */
int watermark_alg_init(void);

/* 清理水印算法 */
void watermark_alg_cleanup(void);

/* 应用水印到图像
 * data: 图像数据指针
 * width: 图像宽度
 * height: 图像高度
 * format: 图像格式
 * fp: 设备指纹
 * strength: 水印强度 (1-10)
 * perf_mode: 性能模式 (0=normal, 1=optimized)
 */
int apply_watermark(void *data, u32 width, u32 height, u32 format,
                   struct device_fingerprint *fp, int strength, int perf_mode);

/* 从图像提取水印信息 */
int extract_watermark(void *data, u32 width, u32 height, u32 format,
                     struct device_fingerprint *fp);

#endif /* _WATERMARK_ALG_H_ */

