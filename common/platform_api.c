/*
 * platform_api.c - 跨平台抽象接口实现
 */

#include "platform_api.h"
#include <string.h>

/* 平台操作表 */
#define MAX_PLATFORMS 8
static const platform_ops_t *platform_table[MAX_PLATFORMS];
static int platform_count = 0;

/* 当前激活的平台 */
const platform_ops_t *g_current_platform = NULL;

/* 注册平台 */
int platform_register(const platform_ops_t *ops)
{
    if (!ops || platform_count >= MAX_PLATFORMS) {
        return -1;
    }
    
    platform_table[platform_count++] = ops;
    
    /* 如果是第一个平台，设为当前平台 */
    if (!g_current_platform) {
        g_current_platform = ops;
    }
    
    return 0;
}

/* 获取平台操作 */
const platform_ops_t *platform_get_ops(platform_type_t type)
{
    int i;
    for (i = 0; i < platform_count; i++) {
        if (platform_table[i] && platform_table[i]->platform_type == type) {
            return platform_table[i];
        }
    }
    return NULL;
}

/* 检测当前平台 */
platform_type_t platform_detect(void)
{
#ifdef _WIN32
    return PLATFORM_WINDOWS;
#elif defined(__ANDROID__)
    return PLATFORM_ANDROID;
#elif defined(RTOS)
    return PLATFORM_RTOS;
#elif defined(__linux__)
    return PLATFORM_LINUX;
#else
    return PLATFORM_UNKNOWN;
#endif
}

/* 设置当前平台 */
int platform_set_current(platform_type_t type)
{
    const platform_ops_t *ops = platform_get_ops(type);
    if (ops) {
        g_current_platform = ops;
        return 0;
    }
    return -1;
}

