/*
 * camera_capture.cpp - Windows摄像头图像捕获和水印添加
 * 
 * 实现从摄像头设备获取原始图像，添加水印后保存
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
#include <string.h>

#pragma comment(lib, "mf.lib")
#pragma comment(lib, "mfplat.lib")
#pragma comment(lib, "mfreadwrite.lib")
#pragma comment(lib, "mfuuid.lib")
#pragma comment(lib, "shlwapi.lib")
#pragma comment(lib, "iphlpapi.lib")

#include "../common/platform_api.h"
#include "../common/watermark_alg.h"

// 设备指纹结构
typedef struct {
    uint8_t mac_addr[6];
    uint64_t cpu_id;
    uint64_t timestamp;
    char device_serial[16];
    uint32_t checksum;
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
    fp->cpu_id = ((uint64_t)cpuInfo[3] << 32) | (uint32_t)cpuInfo[0];
    
    // 获取时间戳
    FILETIME ft;
    GetSystemTimeAsFileTime(&ft);
    fp->timestamp = ((uint64_t)ft.dwHighDateTime << 32) | ft.dwLowDateTime;
    
    // 获取计算机名
    char computerName[MAX_COMPUTERNAME_LENGTH + 1];
    DWORD size = sizeof(computerName);
    if (GetComputerNameA(computerName, &size)) {
        strncpy_s(fp->device_serial, sizeof(fp->device_serial), computerName, _TRUNCATE);
    }
    
    // 计算校验和
    uint32_t sum = 0;
    for (int i = 0; i < 6; i++) sum += fp->mac_addr[i];
    sum += (uint32_t)(fp->cpu_id & 0xFFFFFFFF);
    sum += (uint32_t)((fp->cpu_id >> 32) & 0xFFFFFFFF);
    sum += (uint32_t)(fp->timestamp & 0xFFFFFFFF);
    sum += (uint32_t)((fp->timestamp >> 32) & 0xFFFFFFFF);
    for (int i = 0; i < 16; i++) sum += (uint8_t)fp->device_serial[i];
    fp->checksum = sum;
    
    return 0;
}

// 转换设备指纹格式
void convert_fingerprint(const device_fingerprint_t *src, device_fingerprint_t *dst)
{
    if (!src || !dst) return;
    memcpy(dst, src, sizeof(*dst));
}

// 枚举摄像头设备
void enumerate_cameras()
{
    IMFAttributes *pAttributes = NULL;
    IMFActivate **ppDevices = NULL;
    UINT32 count = 0;
    
    HRESULT hr = MFCreateAttributes(&pAttributes, 1);
    if (FAILED(hr)) return;
    
    hr = pAttributes->SetGUID(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE,
                             MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID);
    if (FAILED(hr)) {
        pAttributes->Release();
        return;
    }
    
    hr = MFEnumDeviceSources(pAttributes, &ppDevices, &count);
    if (FAILED(hr)) {
        pAttributes->Release();
        return;
    }
    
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
    
    if (ppDevices) {
        for (UINT32 i = 0; i < count; i++) {
            if (ppDevices[i]) ppDevices[i]->Release();
        }
        CoTaskMemFree(ppDevices);
    }
    pAttributes->Release();
}

// 从摄像头捕获一帧图像并添加水印
HRESULT capture_and_watermark(int deviceIndex, const char *outputFile, device_fingerprint_t *fp)
{
    IMFMediaSource *pSource = NULL;
    IMFSourceReader *pReader = NULL;
    IMFMediaType *pType = NULL;
    IMFSample *pSample = NULL;
    IMFMediaBuffer *pBuffer = NULL;
    HRESULT hr = S_OK;
    
    // 创建属性
    IMFAttributes *pAttributes = NULL;
    hr = MFCreateAttributes(&pAttributes, 1);
    if (FAILED(hr)) goto done;
    
    hr = pAttributes->SetGUID(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE,
                             MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID);
    if (FAILED(hr)) goto done;
    
    // 枚举设备
    IMFActivate **ppDevices = NULL;
    UINT32 count = 0;
    hr = MFEnumDeviceSources(pAttributes, &ppDevices, &count);
    if (FAILED(hr) || deviceIndex >= (int)count) {
        hr = E_INVALIDARG;
        goto done;
    }
    
    // 激活设备
    hr = ppDevices[deviceIndex]->ActivateObject(IID_PPV_ARGS(&pSource));
    if (FAILED(hr)) goto done;
    
    // 创建Source Reader
    hr = MFCreateSourceReaderFromMediaSource(pSource, pAttributes, &pReader);
    if (FAILED(hr)) goto done;
    
    // 设置输出格式（RGB24）
    hr = MFCreateMediaType(&pType);
    if (FAILED(hr)) goto done;
    
    hr = pType->SetGUID(MF_MT_MAJOR_TYPE, MFMediaType_Video);
    if (FAILED(hr)) goto done;
    
    hr = pType->SetGUID(MF_MT_SUBTYPE, MFVideoFormat_RGB24);
    if (FAILED(hr)) goto done;
    
    hr = pReader->SetCurrentMediaType((DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM,
                                     NULL, pType);
    if (FAILED(hr)) goto done;
    
    // 读取一帧
    DWORD streamIndex, flags;
    LONGLONG timestamp;
    hr = pReader->ReadSample((DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM,
                            0, &streamIndex, &flags, &timestamp, &pSample);
    if (FAILED(hr)) goto done;
    
    if (flags & MF_SOURCE_READERF_STREAMTICK) {
        hr = E_FAIL;
        goto done;
    }
    
    // 获取图像数据
    hr = pSample->ConvertToContiguousBuffer(&pBuffer);
    if (FAILED(hr)) goto done;
    
    BYTE *pData = NULL;
    DWORD cbData = 0;
    hr = pBuffer->Lock(&pData, NULL, &cbData);
    if (FAILED(hr)) goto done;
    
    // 获取图像尺寸
    UINT32 width = 0, height = 0;
    hr = MFGetAttributeSize(pType, MF_MT_FRAME_SIZE, &width, &height);
    
    printf("\nCaptured image:\n");
    printf("  Size: %dx%d\n", width, height);
    printf("  Data size: %d bytes\n", cbData);
    
    // 创建图像缓冲区
    image_buffer_t imgBuf;
    imgBuf.data = pData;
    imgBuf.size = cbData;
    imgBuf.width = width;
    imgBuf.height = height;
    imgBuf.format = IMG_FMT_RGB24;
    
    // 转换设备指纹
    device_fingerprint_t wmFp;
    convert_fingerprint(fp, &wmFp);
    device_fingerprint_t algFp;
    memcpy(algFp.mac_addr, wmFp.mac_addr, 6);
    algFp.cpu_id = wmFp.cpu_id;
    algFp.timestamp = wmFp.timestamp;
    memcpy(algFp.device_serial, wmFp.device_serial, 16);
    algFp.checksum = wmFp.checksum;
    
    // 应用水印
    printf("\nApplying watermark...\n");
    printf("  Device MAC: %02X:%02X:%02X:%02X:%02X:%02X\n",
           fp->mac_addr[0], fp->mac_addr[1], fp->mac_addr[2],
           fp->mac_addr[3], fp->mac_addr[4], fp->mac_addr[5]);
    printf("  CPU ID: 0x%016llX\n", fp->cpu_id);
    
    int ret = apply_watermark_common(&imgBuf, &algFp, 5);
    if (ret == 0) {
        printf("  Watermark applied successfully!\n");
    } else {
        printf("  Warning: Watermark application returned %d\n", ret);
    }
    
    // 保存图像为BMP文件
    FILE *f = NULL;
    errno_t err = fopen_s(&f, outputFile, "wb");
    if (f && err == 0) {
        // BMP文件头
        #pragma pack(push, 1)
        struct {
            WORD bfType;
            DWORD bfSize;
            WORD bfReserved1;
            WORD bfReserved2;
            DWORD bfOffBits;
        } bmfh = {0x4D42, 0, 0, 0, 54}; // "BM"
        
        struct {
            DWORD biSize;
            LONG biWidth;
            LONG biHeight;
            WORD biPlanes;
            WORD biBitCount;
            DWORD biCompression;
            DWORD biSizeImage;
            LONG biXPelsPerMeter;
            LONG biYPelsPerMeter;
            DWORD biClrUsed;
            DWORD biClrImportant;
        } bmih = {40, (LONG)width, -(LONG)height, 1, 24, 0, cbData, 0, 0, 0, 0};
        #pragma pack(pop)
        
        bmfh.bfSize = sizeof(bmfh) + sizeof(bmih) + cbData;
        
        fwrite(&bmfh, sizeof(bmfh), 1, f);
        fwrite(&bmih, sizeof(bmih), 1, f);
        fwrite(pData, cbData, 1, f);
        fclose(f);
        
        printf("\nWatermarked image saved to: %s\n", outputFile);
    } else {
        printf("\nWarning: Failed to save image file\n");
    }
    
    pBuffer->Unlock();
    
done:
    if (pBuffer) pBuffer->Release();
    if (pSample) pSample->Release();
    if (pType) pType->Release();
    if (pReader) pReader->Release();
    if (pSource) pSource->Release();
    if (pAttributes) pAttributes->Release();
    if (ppDevices) {
        for (UINT32 i = 0; i < count; i++) {
            if (ppDevices[i]) ppDevices[i]->Release();
        }
        CoTaskMemFree(ppDevices);
    }
    
    return hr;
}

int main(int argc, char *argv[])
{
    device_fingerprint_t fp;
    const char *outputFile = "watermarked_image.bmp";
    int deviceIndex = 0;
    
    printf("========================================\n");
    printf("  Image Watermark - Camera Capture\n");
    printf("  Operating System Level Watermarking\n");
    printf("========================================\n\n");
    
    // 初始化COM和Media Foundation
    HRESULT hr = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);
    if (FAILED(hr)) {
        printf("Failed to initialize COM: 0x%08x\n", hr);
        return 1;
    }
    
    hr = MFStartup(MF_VERSION);
    if (FAILED(hr)) {
        printf("Failed to initialize Media Foundation: 0x%08x\n", hr);
        CoUninitialize();
        return 1;
    }
    
    // 获取设备指纹
    printf("Collecting device fingerprint...\n");
    if (get_device_fingerprint(&fp) != 0) {
        printf("Failed to get device fingerprint\n");
        MFShutdown();
        CoUninitialize();
        return 1;
    }
    
    printf("Device Fingerprint:\n");
    printf("  MAC: %02X:%02X:%02X:%02X:%02X:%02X\n",
           fp.mac_addr[0], fp.mac_addr[1], fp.mac_addr[2],
           fp.mac_addr[3], fp.mac_addr[4], fp.mac_addr[5]);
    printf("  CPU ID: 0x%016llX\n", fp.cpu_id);
    printf("  Computer: %s\n", fp.device_serial);
    
    // 枚举摄像头
    enumerate_cameras();
    
    // 解析命令行参数
    if (argc > 1) {
        deviceIndex = atoi(argv[1]);
    }
    if (argc > 2) {
        outputFile = argv[2];
    }
    
    printf("\n========================================\n");
    printf("Capturing image from camera device %d...\n", deviceIndex);
    printf("This demonstrates:\n");
    printf("  1. Capturing raw image from device\n");
    printf("  2. Adding watermark at OS level\n");
    printf("  3. Saving watermarked image\n");
    printf("========================================\n\n");
    
    // 捕获并添加水印
    hr = capture_and_watermark(deviceIndex, outputFile, &fp);
    
    if (SUCCEEDED(hr)) {
        printf("\n========================================\n");
        printf("Success! Watermarked image saved.\n");
        printf("========================================\n");
        printf("\nNote: In full implementation, this would be done\n");
        printf("      in kernel space (WDF driver) to intercept\n");
        printf("      all image capture operations.\n\n");
    } else {
        printf("\nFailed to capture image: 0x%08x\n", hr);
        if (hr == E_INVALIDARG) {
            printf("Invalid device index. Use 0 for first camera.\n");
        }
    }
    
    MFShutdown();
    CoUninitialize();
    
    printf("Press any key to exit...\n");
    _getch();
    
    return SUCCEEDED(hr) ? 0 : 1;
}

