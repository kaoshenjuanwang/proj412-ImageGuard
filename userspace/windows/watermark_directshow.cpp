/*
 * watermark_directshow.cpp - Windows DirectShow Filter实现
 * 
 * 这是一个用户空间的DirectShow Filter，用于演示水印功能
 * 无需驱动签名，易于开发和测试
 */

#include <windows.h>
#include <streams.h>
#include <initguid.h>
#include <dvdmedia.h>
#include "watermark_filter.h"
#include "../../common/platform_api.h"
#include "../../common/watermark_alg.h"

// Filter GUID
DEFINE_GUID(CLSID_WatermarkFilter,
    0x12345678, 0x1234, 0x1234, 0x12, 0x34, 0x12, 0x34, 0x12, 0x34, 0x12, 0x34);

// 注册表信息
const AMOVIESETUP_MEDIATYPE sudPinTypes[] = {
    { &MEDIATYPE_Video, &MEDIASUBTYPE_YUY2 },
    { &MEDIATYPE_Video, &MEDIASUBTYPE_RGB24 },
    { &MEDIATYPE_Video, &MEDIASUBTYPE_MJPG }
};

const AMOVIESETUP_PIN sudPins[] = {
    { L"Input", FALSE, FALSE, FALSE, FALSE, &CLSID_NULL, NULL, 1, &sudPinTypes[0] },
    { L"Output", FALSE, TRUE, FALSE, FALSE, &CLSID_NULL, NULL, 1, &sudPinTypes[0] }
};

const AMOVIESETUP_FILTER sudFilter = {
    &CLSID_WatermarkFilter,
    L"Image Watermark Filter",
    MERIT_DO_NOT_USE,
    2,
    sudPins
};

// CFactoryTemplate
CFactoryTemplate g_Templates[] = {
    { L"Image Watermark Filter", &CLSID_WatermarkFilter, 
      CWatermarkFilter::CreateInstance, NULL, &sudFilter }
};

int g_cTemplates = sizeof(g_Templates) / sizeof(g_Templates[0]);

// DLL入口点
extern "C" BOOL WINAPI DllMain(HINSTANCE hInstance, DWORD dwReason, LPVOID lpReserved)
{
    return TRUE;
}

// DLL导出函数
STDAPI DllRegisterServer()
{
    return AMovieDllRegisterServer2(TRUE);
}

STDAPI DllUnregisterServer()
{
    return AMovieDllRegisterServer2(FALSE);
}

extern "C" STDMETHODIMP DllGetClassObject(REFCLSID rclsid, REFIID riid, void **ppv)
{
    return CreateClassFactory(rclsid, riid, ppv);
}

// CWatermarkFilter实现
CWatermarkFilter::CWatermarkFilter(LPUNKNOWN pUnk, HRESULT *phr)
    : CTransformFilter(NAME("Image Watermark Filter"), pUnk, CLSID_WatermarkFilter)
{
    m_watermarkEnabled = TRUE;
    m_watermarkStrength = 5;
    m_deviceFp = {0};
    
    // 初始化设备指纹
    windows_get_device_fingerprint(&m_deviceFp);
}

CWatermarkFilter::~CWatermarkFilter()
{
}

CUnknown *CWatermarkFilter::CreateInstance(LPUNKNOWN pUnk, HRESULT *phr)
{
    return new CWatermarkFilter(pUnk, phr);
}

HRESULT CWatermarkFilter::CheckInputType(const CMediaType *mtIn)
{
    if (mtIn->majortype != MEDIATYPE_Video) {
        return E_INVALIDARG;
    }
    
    // 支持YUY2, RGB24, MJPEG
    if (mtIn->subtype == MEDIASUBTYPE_YUY2 ||
        mtIn->subtype == MEDIASUBTYPE_RGB24 ||
        mtIn->subtype == MEDIASUBTYPE_MJPG) {
        return S_OK;
    }
    
    return E_INVALIDARG;
}

HRESULT CWatermarkFilter::CheckTransform(const CMediaType *mtIn, const CMediaType *mtOut)
{
    // 输入输出格式相同
    if (mtIn->majortype == mtOut->majortype &&
        mtIn->subtype == mtOut->subtype) {
        return S_OK;
    }
    return E_INVALIDARG;
}

HRESULT CWatermarkFilter::DecideBufferSize(IMemAllocator *pAlloc, ALLOCATOR_PROPERTIES *pProperties)
{
    if (m_pInput->IsConnected() == FALSE) {
        return E_UNEXPECTED;
    }
    
    HRESULT hr = m_pInput->GetAllocator(&pAlloc);
    if (FAILED(hr)) {
        return hr;
    }
    
    ALLOCATOR_PROPERTIES InputProps;
    hr = pAlloc->GetProperties(&InputProps);
    if (FAILED(hr)) {
        return hr;
    }
    
    pProperties->cBuffers = InputProps.cBuffers;
    pProperties->cbBuffer = InputProps.cbBuffer;
    pProperties->cbAlign = InputProps.cbAlign;
    pProperties->cbPrefix = InputProps.cbPrefix;
    
    ALLOCATOR_PROPERTIES Actual;
    hr = pAlloc->SetProperties(pProperties, &Actual);
    if (FAILED(hr)) {
        return hr;
    }
    
    return S_OK;
}

HRESULT CWatermarkFilter::Transform(IMediaSample *pIn, IMediaSample *pOut)
{
    BYTE *pInBuffer, *pOutBuffer;
    long lInSize, lOutSize;
    
    HRESULT hr = pIn->GetPointer(&pInBuffer);
    if (FAILED(hr)) {
        return hr;
    }
    
    hr = pOut->GetPointer(&pOutBuffer);
    if (FAILED(hr)) {
        return hr;
    }
    
    lInSize = pIn->GetActualDataLength();
    lOutSize = pOut->GetSize();
    
    // 复制时间戳
    REFERENCE_TIME rtStart, rtStop;
    if (pIn->GetTime(&rtStart, &rtStop) == NOERROR) {
        pOut->SetTime(&rtStart, &rtStop);
    }
    
    LONGLONG MediaStart, MediaStop;
    if (pIn->GetMediaTime(&MediaStart, &MediaStop) == NOERROR) {
        pOut->SetMediaTime(&MediaStart, &MediaStop);
    }
    
    // 复制同步点标志
    if (pIn->IsSyncPoint() == S_OK) {
        pOut->SetSyncPoint(TRUE);
    }
    
    if (pIn->IsDiscontinuity() == S_OK) {
        pOut->SetDiscontinuity(TRUE);
    }
    
    // 应用水印
    if (m_watermarkEnabled && lInSize <= lOutSize) {
        // 获取视频格式信息
        CMediaType *pmt = &m_pInput->CurrentMediaType();
        VIDEOINFOHEADER *pvi = (VIDEOINFOHEADER *)pmt->pbFormat;
        
        if (pvi) {
            image_buffer_t imgBuf;
            imgBuf.data = pInBuffer;
            imgBuf.size = lInSize;
            imgBuf.width = pvi->bmiHeader.biWidth;
            imgBuf.height = abs(pvi->bmiHeader.biHeight);
            
            // 确定格式
            if (pmt->subtype == MEDIASUBTYPE_YUY2) {
                imgBuf.format = IMG_FMT_YUYV;
            } else if (pmt->subtype == MEDIASUBTYPE_RGB24) {
                imgBuf.format = IMG_FMT_RGB24;
            } else if (pmt->subtype == MEDIASUBTYPE_MJPG) {
                imgBuf.format = IMG_FMT_MJPEG;
            }
            
            // 应用水印（直接修改输入缓冲区）
            if (apply_watermark_common(&imgBuf, &m_deviceFp, m_watermarkStrength) == 0) {
                memcpy(pOutBuffer, pInBuffer, lInSize);
                pOut->SetActualDataLength(lInSize);
            } else {
                // 水印失败，直接复制
                memcpy(pOutBuffer, pInBuffer, lInSize);
                pOut->SetActualDataLength(lInSize);
            }
        } else {
            // 无法获取格式信息，直接复制
            memcpy(pOutBuffer, pInBuffer, min(lInSize, lOutSize));
            pOut->SetActualDataLength(min(lInSize, lOutSize));
        }
    } else {
        // 水印未启用或缓冲区太小，直接复制
        memcpy(pOutBuffer, pInBuffer, min(lInSize, lOutSize));
        pOut->SetActualDataLength(min(lInSize, lOutSize));
    }
    
    return S_OK;
}

// 获取设备指纹（Windows实现）
int windows_get_device_fingerprint(device_fingerprint_t *fp)
{
    if (!fp) return -1;
    
    memset(fp, 0, sizeof(*fp));
    
    // 获取MAC地址
    IP_ADAPTER_INFO AdapterInfo[16];
    DWORD dwBufLen = sizeof(AdapterInfo);
    DWORD dwStatus = GetAdaptersInfo(AdapterInfo, &dwBufLen);
    
    if (dwStatus == ERROR_SUCCESS) {
        PIP_ADAPTER_INFO pAdapterInfo = AdapterInfo;
        if (pAdapterInfo) {
            memcpy(fp->mac_addr, pAdapterInfo->Address, 6);
        }
    }
    
    // 获取CPU ID
    int cpuInfo[4] = {-1};
    __cpuid(cpuInfo, 1);
    fp->cpu_id = ((uint64_t)cpuInfo[3] << 32) | cpuInfo[0];
    
    // 获取时间戳
    FILETIME ft;
    GetSystemTimeAsFileTime(&ft);
    fp->timestamp = ((uint64_t)ft.dwHighDateTime << 32) | ft.dwLowDateTime;
    
    // 获取计算机名作为序列号
    char computerName[MAX_COMPUTERNAME_LENGTH + 1];
    DWORD size = sizeof(computerName);
    if (GetComputerNameA(computerName, &size)) {
        strncpy_s((char*)fp->device_serial, sizeof(fp->device_serial), 
                 computerName, _TRUNCATE);
    }
    
    // 计算校验和
    fp->checksum = calculate_fingerprint_checksum(fp);
    
    return 0;
}

