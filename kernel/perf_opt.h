/*
 * perf_opt.h - 性能优化头文件
 */

#ifndef _PERF_OPT_H_
#define _PERF_OPT_H_

#include <linux/types.h>

/* 初始化性能优化 */
int perf_opt_init(void);

/* 清理性能优化 */
void perf_opt_cleanup(void);

/* 优化的DCT变换（SIMD版本） */
void dct_2d_8x8_optimized(s16 *input, s16 *output);

/* 优化的IDCT变换（SIMD版本） */
void idct_2d_8x8_optimized(s16 *input, s16 *output);

/* 检查SIMD支持 */
bool has_simd_support(void);

#endif /* _PERF_OPT_H_ */

