/*
 * device_fp.h - 设备指纹收集头文件
 */

#ifndef _DEVICE_FP_H_
#define _DEVICE_FP_H_

#include <linux/types.h>

/* 设备指纹结构 */
struct device_fingerprint {
    u8 mac_addr[6];          /* 网络接口MAC地址 */
    u64 cpu_id;              /* CPU ID */
    u64 timestamp;           /* 时间戳 */
    u8 device_serial[16];    /* 设备序列号 */
    u32 checksum;            /* 校验和 */
};

/* 初始化设备指纹收集 */
int device_fp_init(void);

/* 清理设备指纹收集 */
void device_fp_cleanup(void);

/* 收集设备指纹 */
int collect_device_fingerprint(struct device_fingerprint *fp);

/* 验证设备指纹 */
int verify_device_fingerprint(struct device_fingerprint *fp);

#endif /* _DEVICE_FP_H_ */

