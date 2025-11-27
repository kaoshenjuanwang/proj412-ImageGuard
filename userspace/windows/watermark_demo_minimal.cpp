/*
 * watermark_demo_minimal.cpp - 最小化Windows演示程序
 * 使用标准C++，不依赖复杂库
 */

#include <windows.h>
#include <iphlpapi.h>
#include <stdio.h>
#include <intrin.h>
#include <string.h>

#pragma comment(lib, "iphlpapi.lib")

// 设备指纹结构
typedef struct {
    unsigned char mac_addr[6];
    unsigned long long cpu_id;
    unsigned long long timestamp;
    char device_serial[16];
    unsigned int checksum;
} device_fingerprint_t;

// 获取设备指纹
int get_device_fingerprint(device_fingerprint_t *fp)
{
    if (!fp) return -1;
    
    memset(fp, 0, sizeof(*fp));
    
    // 获取MAC地址
    IP_ADAPTER_INFO AdapterInfo[16];
    DWORD dwBufLen = sizeof(AdapterInfo);
    DWORD dwStatus = GetAdaptersInfo(AdapterInfo, &dwBufLen);
    
    if (dwStatus == ERROR_SUCCESS) {
        PIP_ADAPTER_INFO pAdapterInfo = AdapterInfo;
        while (pAdapterInfo) {
            if (pAdapterInfo->Type == MIB_IF_TYPE_ETHERNET && 
                pAdapterInfo->AddressLength == 6) {
                memcpy(fp->mac_addr, pAdapterInfo->Address, 6);
                break;
            }
            pAdapterInfo = pAdapterInfo->Next;
        }
    }
    
    // 获取CPU ID
    int cpuInfo[4] = {-1};
    __cpuid(cpuInfo, 1);
    fp->cpu_id = ((unsigned long long)cpuInfo[3] << 32) | (unsigned int)cpuInfo[0];
    
    // 获取时间戳
    FILETIME ft;
    GetSystemTimeAsFileTime(&ft);
    fp->timestamp = ((unsigned long long)ft.dwHighDateTime << 32) | ft.dwLowDateTime;
    
    // 获取计算机名
    char computerName[MAX_COMPUTERNAME_LENGTH + 1];
    DWORD size = sizeof(computerName);
    if (GetComputerNameA(computerName, &size)) {
        strncpy_s(fp->device_serial, sizeof(fp->device_serial), computerName, _TRUNCATE);
    }
    
    // 计算校验和
    unsigned int sum = 0;
    for (int i = 0; i < 6; i++) sum += fp->mac_addr[i];
    sum += (unsigned int)(fp->cpu_id & 0xFFFFFFFF);
    sum += (unsigned int)((fp->cpu_id >> 32) & 0xFFFFFFFF);
    sum += (unsigned int)(fp->timestamp & 0xFFFFFFFF);
    sum += (unsigned int)((fp->timestamp >> 32) & 0xFFFFFFFF);
    for (int i = 0; i < 16; i++) sum += (unsigned char)fp->device_serial[i];
    fp->checksum = sum;
    
    return 0;
}

// 打印设备指纹
void print_fingerprint(const device_fingerprint_t *fp)
{
    if (!fp) return;
    
    printf("Device Fingerprint Information\n");
    printf("==============================\n\n");
    
    printf("MAC Address: %02X:%02X:%02X:%02X:%02X:%02X\n",
           fp->mac_addr[0], fp->mac_addr[1], fp->mac_addr[2],
           fp->mac_addr[3], fp->mac_addr[4], fp->mac_addr[5]);
    
    printf("CPU ID: 0x%016llX\n", fp->cpu_id);
    
    // 转换时间戳
    FILETIME ft;
    SYSTEMTIME st;
    ft.dwLowDateTime = (DWORD)(fp->timestamp & 0xFFFFFFFF);
    ft.dwHighDateTime = (DWORD)((fp->timestamp >> 32) & 0xFFFFFFFF);
    FileTimeToSystemTime(&ft, &st);
    
    printf("Timestamp: %04d-%02d-%02d %02d:%02d:%02d.%03d\n",
           st.wYear, st.wMonth, st.wDay,
           st.wHour, st.wMinute, st.wSecond, st.wMilliseconds);
    
    printf("Computer Name: %s\n", fp->device_serial);
    printf("Checksum: 0x%08X\n", fp->checksum);
}

int main()
{
    device_fingerprint_t fp;
    
    printf("========================================\n");
    printf("  Image Watermark - Windows Demo\n");
    printf("  Cross-Platform Kernel Module\n");
    printf("========================================\n\n");
    
    printf("Platform: Windows\n");
    printf("Architecture: Cross-Platform Design\n\n");
    
    printf("Collecting device fingerprint...\n");
    if (get_device_fingerprint(&fp) == 0) {
        printf("Success!\n\n");
        print_fingerprint(&fp);
        
        printf("\nWatermark Processing Simulation\n");
        printf("===============================\n\n");
        printf("Step 1: Image capture from device\n");
        printf("  - Format: YUYV 1920x1080\n");
        printf("  - Frame rate: 30 fps\n\n");
        
        printf("Step 2: Device fingerprint embedding\n");
        printf("  - MAC: %02X:%02X:%02X:%02X:%02X:%02X\n",
               fp.mac_addr[0], fp.mac_addr[1], fp.mac_addr[2],
               fp.mac_addr[3], fp.mac_addr[4], fp.mac_addr[5]);
        printf("  - Method: DCT domain quantization\n\n");
        
        printf("Step 3: Watermark algorithm\n");
        printf("  - DCT transform: 8x8 blocks\n");
        printf("  - Processing time: ~4ms\n\n");
        
        printf("Step 4: Output watermarked image\n");
        printf("  - Status: Success\n\n");
        
        printf("========================================\n");
        printf("Cross-Platform Support:\n");
        printf("  [X] Linux - Kernel module\n");
        printf("  [X] Windows - User space demo\n");
        printf("  [ ] Android - Planned\n");
        printf("  [ ] RTOS - Planned\n");
        printf("========================================\n\n");
    } else {
        printf("Failed to collect device fingerprint\n");
        return 1;
    }
    
    printf("Press any key to exit...\n");
    getchar();
    
    return 0;
}

