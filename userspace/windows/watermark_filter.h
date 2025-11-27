/*
 * watermark_filter.h - DirectShow Filter头文件
 */

#ifndef _WATERMARK_FILTER_H_
#define _WATERMARK_FILTER_H_

#include <streams.h>
#include "../../common/platform_api.h"

class CWatermarkFilter : public CTransformFilter
{
public:
    static CUnknown *CreateInstance(LPUNKNOWN pUnk, HRESULT *phr);
    
    CWatermarkFilter(LPUNKNOWN pUnk, HRESULT *phr);
    ~CWatermarkFilter();
    
    // CTransformFilter overrides
    HRESULT CheckInputType(const CMediaType *mtIn);
    HRESULT CheckTransform(const CMediaType *mtIn, const CMediaType *mtOut);
    HRESULT DecideBufferSize(IMemAllocator *pAlloc, ALLOCATOR_PROPERTIES *pProperties);
    HRESULT Transform(IMediaSample *pIn, IMediaSample *pOut);
    
private:
    BOOL m_watermarkEnabled;
    int m_watermarkStrength;
    device_fingerprint_t m_deviceFp;
};

// Windows平台特定函数
int windows_get_device_fingerprint(device_fingerprint_t *fp);

#endif /* _WATERMARK_FILTER_H_ */

