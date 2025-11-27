/*
 * watermark_tool.c - 用户空间水印提取和验证工具
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/ioctl.h>
#include <linux/videodev2.h>
#include <jpeglib.h>
#include <png.h>

#include "watermark_api.h"

/* 打印使用说明 */
static void print_usage(const char *prog_name)
{
    printf("Usage: %s <command> [options]\n", prog_name);
    printf("\nCommands:\n");
    printf("  extract <image_file>    Extract watermark from image\n");
    printf("  verify <image_file>     Verify watermark in image\n");
    printf("  info                    Show device fingerprint info\n");
    printf("\nOptions:\n");
    printf("  -o <output>             Output file (for extract)\n");
    printf("  -v                      Verbose output\n");
    printf("\n");
}

/* 提取水印 */
static int cmd_extract(const char *image_file, const char *output_file, int verbose)
{
    struct watermark_info info;
    FILE *fp;
    int ret;
    
    if (verbose)
        printf("Extracting watermark from: %s\n", image_file);
    
    ret = extract_watermark(image_file, &info);
    if (ret != 0) {
        fprintf(stderr, "Failed to extract watermark: %d\n", ret);
        return 1;
    }
    
    if (output_file) {
        fp = fopen(output_file, "w");
        if (!fp) {
            perror("Failed to open output file");
            return 1;
        }
        
        fprintf(fp, "Device Fingerprint Information\n");
        fprintf(fp, "==============================\n\n");
        fprintf(fp, "MAC Address: %02x:%02x:%02x:%02x:%02x:%02x\n",
                info.fp.mac_addr[0], info.fp.mac_addr[1], info.fp.mac_addr[2],
                info.fp.mac_addr[3], info.fp.mac_addr[4], info.fp.mac_addr[5]);
        fprintf(fp, "CPU ID: 0x%016llx\n", info.fp.cpu_id);
        fprintf(fp, "Timestamp: %llu\n", info.fp.timestamp);
        fprintf(fp, "Device Serial: %s\n", info.fp.device_serial);
        fprintf(fp, "Checksum: 0x%08x\n", info.fp.checksum);
        fprintf(fp, "Extraction Time: %s", ctime(&info.extract_time));
        
        fclose(fp);
        printf("Watermark information saved to: %s\n", output_file);
    } else {
        printf("Device Fingerprint Information\n");
        printf("==============================\n\n");
        printf("MAC Address: %02x:%02x:%02x:%02x:%02x:%02x\n",
                info.fp.mac_addr[0], info.fp.mac_addr[1], info.fp.mac_addr[2],
                info.fp.mac_addr[3], info.fp.mac_addr[4], info.fp.mac_addr[5]);
        printf("CPU ID: 0x%016llx\n", info.fp.cpu_id);
        printf("Timestamp: %llu\n", info.fp.timestamp);
        printf("Device Serial: %s\n", info.fp.device_serial);
        printf("Checksum: 0x%08x\n", info.fp.checksum);
    }
    
    return 0;
}

/* 验证水印 */
static int cmd_verify(const char *image_file, int verbose)
{
    struct device_fingerprint fp;
    int ret;
    
    if (verbose)
        printf("Verifying watermark in: %s\n", image_file);
    
    /* 获取当前设备指纹 */
    ret = get_current_device_fingerprint(&fp);
    if (ret != 0) {
        fprintf(stderr, "Failed to get device fingerprint: %d\n", ret);
        return 1;
    }
    
    ret = verify_watermark(image_file, &fp);
    if (ret == 0) {
        printf("Watermark verification: PASSED\n");
        return 0;
    } else {
        printf("Watermark verification: FAILED\n");
        return 1;
    }
}

/* 显示设备信息 */
static int cmd_info(int verbose)
{
    struct device_fingerprint fp;
    int ret;
    
    ret = get_current_device_fingerprint(&fp);
    if (ret != 0) {
        fprintf(stderr, "Failed to get device fingerprint: %d\n", ret);
        return 1;
    }
    
    printf("Current Device Fingerprint\n");
    printf("==========================\n\n");
    printf("MAC Address: %02x:%02x:%02x:%02x:%02x:%02x\n",
            fp.mac_addr[0], fp.mac_addr[1], fp.mac_addr[2],
            fp.mac_addr[3], fp.mac_addr[4], fp.mac_addr[5]);
    printf("CPU ID: 0x%016llx\n", fp.cpu_id);
    printf("Timestamp: %llu\n", fp.timestamp);
    printf("Device Serial: %s\n", fp.device_serial);
    printf("Checksum: 0x%08x\n", fp.checksum);
    
    return 0;
}

int main(int argc, char *argv[])
{
    const char *prog_name = argv[0];
    const char *command = NULL;
    const char *image_file = NULL;
    const char *output_file = NULL;
    int verbose = 0;
    int opt;
    
    if (argc < 2) {
        print_usage(prog_name);
        return 1;
    }
    
    command = argv[1];
    
    /* 解析选项 */
    while ((opt = getopt(argc, argv, "o:v")) != -1) {
        switch (opt) {
        case 'o':
            output_file = optarg;
            break;
        case 'v':
            verbose = 1;
            break;
        default:
            print_usage(prog_name);
            return 1;
        }
    }
    
    /* 获取图像文件参数 */
    if (optind < argc) {
        image_file = argv[optind];
    }
    
    /* 执行命令 */
    if (strcmp(command, "extract") == 0) {
        if (!image_file) {
            fprintf(stderr, "Error: image file required for extract command\n");
            return 1;
        }
        return cmd_extract(image_file, output_file, verbose);
    } else if (strcmp(command, "verify") == 0) {
        if (!image_file) {
            fprintf(stderr, "Error: image file required for verify command\n");
            return 1;
        }
        return cmd_verify(image_file, verbose);
    } else if (strcmp(command, "info") == 0) {
        return cmd_info(verbose);
    } else {
        fprintf(stderr, "Unknown command: %s\n", command);
        print_usage(prog_name);
        return 1;
    }
    
    return 0;
}

