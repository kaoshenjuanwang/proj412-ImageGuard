/*
 * img_watermark.c - 基于操作系统内核的图像水印模块
 * 
 * 在Linux内核层面拦截V4L2图像流，添加水印和设备指纹信息
 */

#include <linux/module.h>
#include <linux/kernel.h>
#include <linux/init.h>
#include <linux/fs.h>
#include <linux/cdev.h>
#include <linux/device.h>
#include <linux/uaccess.h>
#include <linux/slab.h>
#include <linux/vmalloc.h>
#include <linux/mm.h>
#include <linux/proc_fs.h>
#include <linux/seq_file.h>
#include <linux/sched.h>
#include <linux/workqueue.h>
#include <linux/mutex.h>
#include <linux/kthread.h>
#include <linux/delay.h>
#include <linux/time.h>
#include <linux/ktime.h>

#include "v4l2_hook.h"
#include "watermark_alg.h"
#include "device_fp.h"
#include "perf_opt.h"

#define MODULE_NAME "img_watermark"
#define MODULE_VERSION "1.0.0"
#define PROC_DIR_NAME "img_watermark"

MODULE_LICENSE("GPL");
MODULE_AUTHOR("Proj412 Team");
MODULE_DESCRIPTION("Kernel-level image watermarking for V4L2 devices");
MODULE_VERSION(MODULE_VERSION);

/* 模块参数 */
static int watermark_enabled = 1;
module_param(watermark_enabled, int, 0644);
MODULE_PARM_DESC(watermark_enabled, "Enable/disable watermarking (1=enabled, 0=disabled)");

static int watermark_strength = 5;
module_param(watermark_strength, int, 0644);
MODULE_PARM_DESC(watermark_strength, "Watermark strength (1-10, default=5)");

static int perf_mode = 1;
module_param(perf_mode, int, 0644);
MODULE_PARM_DESC(perf_mode, "Performance mode: 0=normal, 1=optimized");

/* 统计信息 */
struct watermark_stats {
    u64 frames_processed;
    u64 frames_dropped;
    u64 total_processing_time_ns;
    u64 max_processing_time_ns;
    u64 min_processing_time_ns;
    u64 watermark_errors;
    struct mutex lock;
};

static struct watermark_stats stats;

/* Proc文件系统 */
static struct proc_dir_entry *proc_dir;
static struct proc_dir_entry *proc_status;
static struct proc_dir_entry *proc_stats;
static struct proc_dir_entry *proc_config;

/* 工作队列 */
static struct workqueue_struct *watermark_wq;

/* 设备指纹缓存 */
static struct device_fingerprint cached_fp;
static bool fp_cached = false;
static DEFINE_MUTEX(fp_cache_lock);

/* 初始化统计信息 */
static void init_stats(void)
{
    mutex_init(&stats.lock);
    stats.frames_processed = 0;
    stats.frames_dropped = 0;
    stats.total_processing_time_ns = 0;
    stats.max_processing_time_ns = 0;
    stats.min_processing_time_ns = U64_MAX;
    stats.watermark_errors = 0;
}

/* 更新统计信息 */
static void update_stats(u64 processing_time_ns, bool success)
{
    mutex_lock(&stats.lock);
    
    if (success) {
        stats.frames_processed++;
        stats.total_processing_time_ns += processing_time_ns;
        
        if (processing_time_ns > stats.max_processing_time_ns)
            stats.max_processing_time_ns = processing_time_ns;
        
        if (processing_time_ns < stats.min_processing_time_ns)
            stats.min_processing_time_ns = processing_time_ns;
    } else {
        stats.frames_dropped++;
        stats.watermark_errors++;
    }
    
    mutex_unlock(&stats.lock);
}

/* 获取设备指纹（带缓存） */
static int get_device_fingerprint(struct device_fingerprint *fp)
{
    int ret;
    
    mutex_lock(&fp_cache_lock);
    
    if (fp_cached) {
        *fp = cached_fp;
        mutex_unlock(&fp_cache_lock);
        return 0;
    }
    
    ret = collect_device_fingerprint(&cached_fp);
    if (ret == 0) {
        fp_cached = true;
        *fp = cached_fp;
    }
    
    mutex_unlock(&fp_cache_lock);
    return ret;
}

/* 处理图像buffer的工作函数 */
static void process_image_work(struct work_struct *work)
{
    struct watermark_work *wm_work = container_of(work, struct watermark_work, work);
    ktime_t start_time, end_time;
    u64 processing_time_ns;
    int ret;
    struct device_fingerprint fp;
    
    start_time = ktime_get();
    
    /* 获取设备指纹 */
    if (get_device_fingerprint(&fp) != 0) {
        pr_warn("Failed to get device fingerprint\n");
        update_stats(0, false);
        goto out;
    }
    
    /* 应用水印 */
    ret = apply_watermark(wm_work->data, wm_work->width, wm_work->height,
                         wm_work->format, &fp, watermark_strength, perf_mode);
    
    end_time = ktime_get();
    processing_time_ns = ktime_to_ns(ktime_sub(end_time, start_time));
    
    update_stats(processing_time_ns, (ret == 0));
    
out:
    /* 释放工作结构 */
    if (wm_work->data)
        vfree(wm_work->data);
    kfree(wm_work);
}

/* V4L2 buffer处理回调 */
int watermark_process_buffer(void *data, u32 width, u32 height, u32 format, 
                            u32 size, void (*callback)(void *), void *cb_data)
{
    struct watermark_work *wm_work;
    void *work_data;
    
    if (!watermark_enabled)
        return 0;
    
    /* 分配工作结构 */
    wm_work = kmalloc(sizeof(*wm_work), GFP_ATOMIC);
    if (!wm_work) {
        pr_err("Failed to allocate watermark work\n");
        return -ENOMEM;
    }
    
    /* 复制图像数据 */
    work_data = vmalloc(size);
    if (!work_data) {
        kfree(wm_work);
        pr_err("Failed to allocate work data buffer\n");
        return -ENOMEM;
    }
    
    memcpy(work_data, data, size);
    
    /* 初始化工作结构 */
    INIT_WORK(&wm_work->work, process_image_work);
    wm_work->data = work_data;
    wm_work->width = width;
    wm_work->height = height;
    wm_work->format = format;
    wm_work->size = size;
    wm_work->callback = callback;
    wm_work->cb_data = cb_data;
    
    /* 提交到工作队列 */
    if (!queue_work(watermark_wq, &wm_work->work)) {
        vfree(work_data);
        kfree(wm_work);
        return -EBUSY;
    }
    
    return 0;
}

/* Proc文件系统：状态 */
static int proc_status_show(struct seq_file *m, void *v)
{
    seq_printf(m, "Image Watermark Module Status\n");
    seq_printf(m, "=============================\n\n");
    seq_printf(m, "Version: %s\n", MODULE_VERSION);
    seq_printf(m, "Enabled: %s\n", watermark_enabled ? "Yes" : "No");
    seq_printf(m, "Watermark Strength: %d\n", watermark_strength);
    seq_printf(m, "Performance Mode: %s\n", perf_mode ? "Optimized" : "Normal");
    seq_printf(m, "V4L2 Hook: %s\n", v4l2_hook_active() ? "Active" : "Inactive");
    
    mutex_lock(&fp_cache_lock);
    seq_printf(m, "Device Fingerprint: %s\n", fp_cached ? "Cached" : "Not cached");
    mutex_unlock(&fp_cache_lock);
    
    return 0;
}

static int proc_status_open(struct inode *inode, struct file *file)
{
    return single_open(file, proc_status_show, NULL);
}

static const struct proc_ops proc_status_ops = {
    .proc_open = proc_status_open,
    .proc_read = seq_read,
    .proc_lseek = seq_lseek,
    .proc_release = single_release,
};

/* Proc文件系统：统计信息 */
static int proc_stats_show(struct seq_file *m, void *v)
{
    u64 avg_time_ns = 0;
    
    mutex_lock(&stats.lock);
    
    seq_printf(m, "Image Watermark Statistics\n");
    seq_printf(m, "==========================\n\n");
    seq_printf(m, "Frames Processed: %llu\n", stats.frames_processed);
    seq_printf(m, "Frames Dropped: %llu\n", stats.frames_dropped);
    seq_printf(m, "Watermark Errors: %llu\n", stats.watermark_errors);
    
    if (stats.frames_processed > 0) {
        avg_time_ns = stats.total_processing_time_ns / stats.frames_processed;
        seq_printf(m, "Average Processing Time: %llu ns (%.2f ms)\n",
                  avg_time_ns, avg_time_ns / 1000000.0);
    }
    
    if (stats.max_processing_time_ns > 0) {
        seq_printf(m, "Max Processing Time: %llu ns (%.2f ms)\n",
                  stats.max_processing_time_ns, stats.max_processing_time_ns / 1000000.0);
    }
    
    if (stats.min_processing_time_ns != U64_MAX) {
        seq_printf(m, "Min Processing Time: %llu ns (%.2f ms)\n",
                  stats.min_processing_time_ns, stats.min_processing_time_ns / 1000000.0);
    }
    
    mutex_unlock(&stats.lock);
    
    return 0;
}

static int proc_stats_open(struct inode *inode, struct file *file)
{
    return single_open(file, proc_stats_show, NULL);
}

static const struct proc_ops proc_stats_ops = {
    .proc_open = proc_stats_open,
    .proc_read = seq_read,
    .proc_lseek = seq_lseek,
    .proc_release = single_release,
};

/* Proc文件系统：配置 */
static ssize_t proc_config_write(struct file *file, const char __user *buffer,
                                 size_t count, loff_t *pos)
{
    char cmd[32];
    int value;
    
    if (count >= sizeof(cmd))
        return -EINVAL;
    
    if (copy_from_user(cmd, buffer, count))
        return -EFAULT;
    
    cmd[count] = '\0';
    
    /* 简单的配置接口 */
    if (sscanf(cmd, "enabled=%d", &value) == 1) {
        watermark_enabled = (value != 0) ? 1 : 0;
    } else if (sscanf(cmd, "strength=%d", &value) == 1) {
        if (value >= 1 && value <= 10)
            watermark_strength = value;
    } else if (sscanf(cmd, "perf_mode=%d", &value) == 1) {
        perf_mode = (value != 0) ? 1 : 0;
    }
    
    return count;
}

static int proc_config_show(struct seq_file *m, void *v)
{
    seq_printf(m, "Configuration\n");
    seq_printf(m, "=============\n\n");
    seq_printf(m, "enabled=%d\n", watermark_enabled);
    seq_printf(m, "strength=%d\n", watermark_strength);
    seq_printf(m, "perf_mode=%d\n", perf_mode);
    seq_printf(m, "\nTo modify: echo 'enabled=1' > /proc/img_watermark/config\n");
    
    return 0;
}

static int proc_config_open(struct inode *inode, struct file *file)
{
    return single_open(file, proc_config_show, NULL);
}

static const struct proc_ops proc_config_ops = {
    .proc_open = proc_config_open,
    .proc_read = seq_read,
    .proc_write = proc_config_write,
    .proc_lseek = seq_lseek,
    .proc_release = single_release,
};

/* 初始化Proc文件系统 */
static int init_proc_files(void)
{
    proc_dir = proc_mkdir(PROC_DIR_NAME, NULL);
    if (!proc_dir) {
        pr_err("Failed to create proc directory\n");
        return -ENOMEM;
    }
    
    proc_status = proc_create("status", 0444, proc_dir, &proc_status_ops);
    proc_stats = proc_create("stats", 0444, proc_dir, &proc_stats_ops);
    proc_config = proc_create("config", 0644, proc_dir, &proc_config_ops);
    
    if (!proc_status || !proc_stats || !proc_config) {
        pr_err("Failed to create proc files\n");
        return -ENOMEM;
    }
    
    return 0;
}

/* 清理Proc文件系统 */
static void cleanup_proc_files(void)
{
    if (proc_config)
        proc_remove(proc_config);
    if (proc_stats)
        proc_remove(proc_stats);
    if (proc_status)
        proc_remove(proc_status);
    if (proc_dir)
        proc_remove(proc_dir);
}

/* 模块初始化 */
static int __init img_watermark_init(void)
{
    int ret;
    
    pr_info("Image Watermark Module v%s loading...\n", MODULE_VERSION);
    
    /* 初始化统计信息 */
    init_stats();
    
    /* 初始化设备指纹收集 */
    ret = device_fp_init();
    if (ret) {
        pr_err("Failed to initialize device fingerprint: %d\n", ret);
        return ret;
    }
    
    /* 初始化水印算法 */
    ret = watermark_alg_init();
    if (ret) {
        pr_err("Failed to initialize watermark algorithm: %d\n", ret);
        goto err_watermark;
    }
    
    /* 初始化性能优化 */
    ret = perf_opt_init();
    if (ret) {
        pr_err("Failed to initialize performance optimization: %d\n", ret);
        goto err_perf;
    }
    
    /* 创建工作队列 */
    watermark_wq = create_singlethread_workqueue("img_watermark");
    if (!watermark_wq) {
        pr_err("Failed to create workqueue\n");
        ret = -ENOMEM;
        goto err_wq;
    }
    
    /* 初始化V4L2 Hook */
    ret = v4l2_hook_init(watermark_process_buffer);
    if (ret) {
        pr_err("Failed to initialize V4L2 hook: %d\n", ret);
        goto err_hook;
    }
    
    /* 初始化Proc文件系统 */
    ret = init_proc_files();
    if (ret) {
        pr_err("Failed to initialize proc files: %d\n", ret);
        goto err_proc;
    }
    
    pr_info("Image Watermark Module loaded successfully\n");
    pr_info("  Enabled: %s\n", watermark_enabled ? "Yes" : "No");
    pr_info("  Strength: %d\n", watermark_strength);
    pr_info("  Performance Mode: %s\n", perf_mode ? "Optimized" : "Normal");
    
    return 0;

err_proc:
    v4l2_hook_cleanup();
err_hook:
    destroy_workqueue(watermark_wq);
err_wq:
    perf_opt_cleanup();
err_perf:
    watermark_alg_cleanup();
err_watermark:
    device_fp_cleanup();
    
    return ret;
}

/* 模块清理 */
static void __exit img_watermark_exit(void)
{
    pr_info("Image Watermark Module unloading...\n");
    
    /* 清理Proc文件系统 */
    cleanup_proc_files();
    
    /* 清理V4L2 Hook */
    v4l2_hook_cleanup();
    
    /* 等待工作队列完成 */
    flush_workqueue(watermark_wq);
    destroy_workqueue(watermark_wq);
    
    /* 清理各子系统 */
    perf_opt_cleanup();
    watermark_alg_cleanup();
    device_fp_cleanup();
    
    pr_info("Image Watermark Module unloaded\n");
}

module_init(img_watermark_init);
module_exit(img_watermark_exit);

