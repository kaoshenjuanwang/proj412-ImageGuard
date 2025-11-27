/*
 * v4l2_hook.h - V4L2拦截层头文件
 */

#ifndef _V4L2_HOOK_H_
#define _V4L2_HOOK_H_

#include <linux/types.h>

/* 水印处理回调函数类型 */
typedef int (*watermark_callback_t)(void *data, u32 width, u32 height, 
                                    u32 format, u32 size,
                                    void (*callback)(void *), void *cb_data);

/* 初始化V4L2 Hook */
int v4l2_hook_init(watermark_callback_t callback);

/* 清理V4L2 Hook */
void v4l2_hook_cleanup(void);

/* 检查Hook是否激活 */
bool v4l2_hook_active(void);

/* 水印工作结构（在img_watermark.c中定义） */
struct watermark_work {
    struct work_struct work;
    void *data;
    u32 width;
    u32 height;
    u32 format;
    u32 size;
    void (*callback)(void *);
    void *cb_data;
};

#endif /* _V4L2_HOOK_H_ */

