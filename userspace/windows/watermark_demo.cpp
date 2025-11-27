/*
 * watermark_demo.cpp - Windows演示程序
 * 
 * 使用Windows Media Foundation或DirectShow捕获摄像头图像
 * 并应用水印处理
 */

#include <windows.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <mferror.h>
#include <shlwapi.h>
#include <iphlpapi.h>
#include <stdio.h>
#include <conio.h>
#include <intrin.h>

#include "../common/platform_api.h"
#include "../common/watermark_alg.h"

#pragma comment(lib, "mf.lib")
#pragma comment(lib, "mfplat.lib")
#pragma comment(lib, "mfreadwrite.lib")
#pragma comment(lib, "mfuuid.lib")
#pragma comment(lib, "shlwapi.lib")
#pragma comment(lib, "iphlpapi.lib")

// Windows平台操作实现
static int windows_init(void);
static void windows_cleanup(void);
static int windows_get_device_fingerprint(device_fingerprint_t *fp);
static int windows_apply_watermark(image_buffer_t *buf, const device_fingerprint_t *fp, int strength);

static platform_ops_t windows_ops = {
    .platform_type = PLATFORM_WINDOWS,
    .platform_name = "Windows",
    .init = windows_init,
    .cleanup = windows_cleanup,
    .get_device_fingerprint = windows_get_device_fingerprint,
    .apply_watermark = windows_apply_watermark,
    // 其他函数暂时未实现
};

// 全局变量
static device_fingerprint_t g_deviceFp;
static bool g_initialized = false;

// 初始化
static int windows_init(void)
{
    HRESULT hr = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);
    if (FAILED(hr)) {
        printf("Failed to initialize COM: 0x%08x\n", hr);
        return -1;
    }
    
    hr = MFStartup(MF_VERSION);
    if (FAILED(hr)) {
        printf("Failed to initialize Media Foundation: 0x%08x\n", hr);
        CoUninitialize();
        return -1;
    }
    
    // 获取设备指纹
    if (windows_get_device_fingerprint(&g_deviceFp) == 0) {
        printf("Device Fingerprint:\n");
        printf("  MAC: %02x:%02x:%02x:%02x:%02x:%02x\n",
               g_deviceFp.mac_addr[0], g_deviceFp.mac_addr[1], g_deviceFp.mac_addr[2],
               g_deviceFp.mac_addr[3], g_deviceFp.mac_addr[4], g_deviceFp.mac_addr[5]);
        printf("  CPU ID: 0x%016llx\n", g_deviceFp.cpu_id);
        printf("  Computer: %s\n", g_deviceFp.device_serial);
    }
    
    g_initialized = true;
    return 0;
}

// 清理
static void windows_cleanup(void)
{
    if (g_initialized) {
        MFShutdown();
        CoUninitialize();
        g_initialized = false;
    }
}

// 获取设备指纹
static int windows_get_device_fingerprint(device_fingerprint_t *fp)
{
    if (!fp) return -1;
    
    memset(fp, 0, sizeof(*fp));
    
    // 获取MAC地址
    IP_ADAPTER_INFO AdapterInfo[16];
    DWORD dwBufLen = sizeof(AdapterInfo);
    DWORD dwStatus = GetAdaptersInfo(AdapterInfo, &dwBufLen);
    
    if (dwStatus == ERROR_SUCCESS) {
        PIP_ADAPTER_INFO pAdapterInfo = AdapterInfo;
        if (pAdapterInfo && pAdapterInfo->AddressLength == 6) {
            memcpy(fp->mac_addr, pAdapterInfo->Address, 6);
        }
    }
    
    // 获取CPU ID
    int cpuInfo[4] = {-1};
    __cpuid(cpuInfo, 1);
    fp->cpu_id = ((uint64_t)cpuInfo[3] << 32) | (uint32_t)cpuInfo[0];
    
    // 获取时间戳
    FILETIME ft;
    GetSystemTimeAsFileTime(&ft);
    fp->timestamp = ((uint64_t)ft.dwHighDateTime << 32) | ft.dwLowDateTime;
    
    // 获取计算机名
    char computerName[MAX_COMPUTERNAME_LENGTH + 1];
    DWORD size = sizeof(computerName);
    if (GetComputerNameA(computerName, &size)) {
        strncpy_s((char*)fp->device_serial, sizeof(fp->device_serial), 
                 computerName, _TRUNCATE);
    }
    
    // 计算校验和
    uint32_t sum = 0;
    for (int i = 0; i < 6; i++) sum += fp->mac_addr[i];
    sum += (uint32_t)(fp->cpu_id & 0xFFFFFFFF);
    sum += (uint32_t)((fp->cpu_id >> 32) & 0xFFFFFFFF);
    for (int i = 0; i < 16; i++) sum += fp->device_serial[i];
    fp->checksum = sum;
    
    return 0;
}

// 应用水印
static int windows_apply_watermark(image_buffer_t *buf, const device_fingerprint_t *fp, int strength)
{
    if (!buf || !fp) return -1;
    
    // 使用公共的水印算法
    return apply_watermark_common(buf, fp, strength);
}

// 枚举摄像头设备
void enumerate_cameras(void)
{
    IMFAttributes *pAttributes = NULL;
    IMFActivate **ppDevices = NULL;
    UINT32 count = 0;
    
    HRESULT hr = MFCreateAttributes(&pAttributes, 1);
    if (FAILED(hr)) goto done;
    
    hr = pAttributes->SetGUID(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE,
                             MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID);
    if (FAILED(hr)) goto done;
    
    hr = MFEnumDeviceSources(pAttributes, &ppDevices, &count);
    if (FAILED(hr)) goto done;
    
    printf("\nFound %d camera device(s):\n", count);
    for (UINT32 i = 0; i < count; i++) {
        WCHAR *name = NULL;
        UINT32 nameLength = 0;
        
        hr = ppDevices[i]->GetAllocatedString(MF_DEVSOURCE_ATTRIBUTE_FRIENDLY_NAME,
                                             &name, &nameLength);
        if (SUCCEEDED(hr)) {
            wprintf(L"  [%d] %s\n", i, name);
            CoTaskMemFree(name);
        }
    }
    
done:
    if (ppDevices) {
        for (UINT32 i = 0; i < count; i++) {
            if (ppDevices[i]) ppDevices[i]->Release();
        }
        CoTaskMemFree(ppDevices);
    }
    if (pAttributes) pAttributes->Release();
}

// 主函数
int main(int argc, char *argv[])
{
    printf("========================================\n");
    printf("  Image Watermark - Windows Demo\n");
    printf("========================================\n\n");
    
    // 注册Windows平台
    platform_register(&windows_ops);
    platform_set_current(PLATFORM_WINDOWS);
    
    // 初始化
    if (windows_init() != 0) {
        printf("Failed to initialize\n");
        return 1;
    }
    
    printf("\nPlatform: Windows\n");
    printf("Status: Initialized\n\n");
    
    // 枚举摄像头
    enumerate_cameras();
    
    printf("\n========================================\n");
    printf("Demo Features:\n");
    printf("  1. Device fingerprint collection\n");
    printf("  2. Watermark algorithm (simulated)\n");
    printf("  3. Camera enumeration\n");
    printf("\nNote: Full capture requires DirectShow filter\n");
    printf("      or Media Foundation source reader\n");
    printf("========================================\n\n");
    
    printf("Press any key to exit...\n");
    _getch();
    
    // 清理
    windows_cleanup();
    
    return 0;
}

