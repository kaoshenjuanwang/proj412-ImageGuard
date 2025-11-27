/*
 * watermark_alg.h - 跨平台水印算法头文件
 */

#ifndef _WATERMARK_ALG_H_
#define _WATERMARK_ALG_H_

#include "platform_api.h"

#ifdef __cplusplus
extern "C" {
#endif

/* 初始化水印算法 */
int watermark_alg_init(void);

/* 清理水印算法 */
void watermark_alg_cleanup(void);

/* 应用水印（公共实现，平台无关） */
int apply_watermark_common(image_buffer_t *buf, 
                          const device_fingerprint_t *fp, 
                          int strength);

/* 提取水印（公共实现） */
int extract_watermark_common(const image_buffer_t *buf,
                            device_fingerprint_t *fp);

/* 计算设备指纹校验和 */
uint32_t calculate_fingerprint_checksum(const device_fingerprint_t *fp);

#ifdef __cplusplus
}
#endif

#endif /* _WATERMARK_ALG_H_ */

