/*
 * device_fp.c - 设备指纹收集实现
 * 
 * 收集系统硬件信息作为设备指纹
 */

#include <linux/module.h>
#include <linux/kernel.h>
#include <linux/netdevice.h>
#include <linux/if_arp.h>
#include <linux/rtnetlink.h>
#include <linux/string.h>
#include <linux/crypto.h>
#include <crypto/hash.h>
#include <linux/time.h>
#include <linux/ktime.h>
#include <linux/dmi.h>

#include "device_fp.h"

/* 计算校验和 */
static u32 calculate_checksum(struct device_fingerprint *fp)
{
    u32 sum = 0;
    int i;
    
    for (i = 0; i < 6; i++)
        sum += fp->mac_addr[i];
    
    sum += (u32)(fp->cpu_id & 0xFFFFFFFF);
    sum += (u32)((fp->cpu_id >> 32) & 0xFFFFFFFF);
    sum += (u32)(fp->timestamp & 0xFFFFFFFF);
    sum += (u32)((fp->timestamp >> 32) & 0xFFFFFFFF);
    
    for (i = 0; i < 16; i++)
        sum += fp->device_serial[i];
    
    return sum;
}

/* 获取网络接口MAC地址 */
static int get_mac_address(u8 *mac_addr)
{
    struct net_device *dev;
    int found = 0;
    
    rcu_read_lock();
    
    /* 遍历所有网络设备，找到第一个以太网设备 */
    for_each_netdev_rcu(&init_net, dev) {
        if (dev->type == ARPHRD_ETHER && !(dev->flags & IFF_LOOPBACK)) {
            if (dev->addr_len == 6) {
                memcpy(mac_addr, dev->dev_addr, 6);
                found = 1;
                break;
            }
        }
    }
    
    rcu_read_unlock();
    
    if (!found) {
        /* 如果没有找到，使用默认值 */
        memset(mac_addr, 0, 6);
        pr_warn("No suitable network interface found for MAC address\n");
    }
    
    return found ? 0 : -ENOENT;
}

/* 获取CPU ID */
static u64 get_cpu_id(void)
{
    u32 eax, ebx, ecx, edx;
    u64 cpu_id = 0;
    
    /* 使用CPUID指令获取CPU信息 */
    eax = 1;
    asm volatile("cpuid"
                 : "=a" (eax), "=b" (ebx), "=c" (ecx), "=d" (edx)
                 : "a" (eax), "c" (0));
    
    /* 组合CPU特征信息 */
    cpu_id = ((u64)edx << 32) | eax;
    
    /* 获取处理器序列号（如果可用） */
    eax = 3;
    asm volatile("cpuid"
                 : "=a" (eax), "=b" (ebx), "=c" (ecx), "=d" (edx)
                 : "a" (eax), "c" (0));
    
    cpu_id ^= ((u64)ecx << 16) | ebx;
    
    return cpu_id;
}

/* 获取设备序列号 */
static int get_device_serial(u8 *serial, int max_len)
{
    const char *dmi_serial;
    int len;
    
    /* 从DMI/SMBIOS获取系统序列号 */
    dmi_serial = dmi_get_system_info(DMI_PRODUCT_SERIAL);
    
    if (dmi_serial && strlen(dmi_serial) > 0) {
        len = strlen(dmi_serial);
        if (len > max_len)
            len = max_len;
        memcpy(serial, dmi_serial, len);
        if (len < max_len)
            memset(serial + len, 0, max_len - len);
        return 0;
    }
    
    /* 如果DMI不可用，使用其他方法 */
    pr_warn("DMI serial number not available\n");
    memset(serial, 0, max_len);
    
    /* 可以使用其他硬件信息作为fallback */
    return -ENOENT;
}

/* 收集设备指纹 */
int collect_device_fingerprint(struct device_fingerprint *fp)
{
    int ret;
    ktime_t now;
    
    if (!fp)
        return -EINVAL;
    
    memset(fp, 0, sizeof(*fp));
    
    /* 获取MAC地址 */
    ret = get_mac_address(fp->mac_addr);
    if (ret != 0) {
        pr_warn("Failed to get MAC address: %d\n", ret);
    }
    
    /* 获取CPU ID */
    fp->cpu_id = get_cpu_id();
    
    /* 获取时间戳 */
    now = ktime_get_real();
    fp->timestamp = ktime_to_ns(now);
    
    /* 获取设备序列号 */
    ret = get_device_serial(fp->device_serial, 16);
    if (ret != 0) {
        pr_warn("Failed to get device serial: %d\n", ret);
    }
    
    /* 计算校验和 */
    fp->checksum = calculate_checksum(fp);
    
    pr_debug("Device fingerprint collected:\n");
    pr_debug("  MAC: %02x:%02x:%02x:%02x:%02x:%02x\n",
            fp->mac_addr[0], fp->mac_addr[1], fp->mac_addr[2],
            fp->mac_addr[3], fp->mac_addr[4], fp->mac_addr[5]);
    pr_debug("  CPU ID: 0x%016llx\n", fp->cpu_id);
    pr_debug("  Timestamp: %llu\n", fp->timestamp);
    pr_debug("  Checksum: 0x%08x\n", fp->checksum);
    
    return 0;
}

/* 验证设备指纹 */
int verify_device_fingerprint(struct device_fingerprint *fp)
{
    u32 calculated_checksum;
    
    if (!fp)
        return -EINVAL;
    
    calculated_checksum = calculate_checksum(fp);
    
    if (calculated_checksum != fp->checksum) {
        pr_warn("Device fingerprint checksum mismatch\n");
        return -EINVAL;
    }
    
    return 0;
}

/* 初始化设备指纹收集 */
int device_fp_init(void)
{
    pr_info("Device fingerprint collection initialized\n");
    return 0;
}

/* 清理设备指纹收集 */
void device_fp_cleanup(void)
{
    pr_info("Device fingerprint collection cleaned up\n");
}

