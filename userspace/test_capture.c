/*
 * test_capture.c - 测试图像捕获程序
 * 
 * 用于测试内核模块的水印功能
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <linux/videodev2.h>
#include <jpeglib.h>
#include <errno.h>

#define CLEAR(x) memset(&(x), 0, sizeof(x))

struct buffer {
    void *start;
    size_t length;
};

static char *dev_name = "/dev/video0";
static struct buffer *buffers;
static unsigned int n_buffers;
static int fd = -1;

/* 打开设备 */
static int xioctl(int fh, int request, void *arg)
{
    int r;
    
    do {
        r = ioctl(fh, request, arg);
    } while (-1 == r && EINTR == errno);
    
    return r;
}

/* 初始化设备 */
static int init_device(void)
{
    struct v4l2_capability cap;
    struct v4l2_cropcap cropcap;
    struct v4l2_crop crop;
    struct v4l2_format fmt;
    unsigned int min;
    
    if (-1 == xioctl(fd, VIDIOC_QUERYCAP, &cap)) {
        if (EINVAL == errno) {
            fprintf(stderr, "%s is no V4L2 device\n", dev_name);
            exit(EXIT_FAILURE);
        } else {
            perror("VIDIOC_QUERYCAP");
            exit(EXIT_FAILURE);
        }
    }
    
    if (!(cap.capabilities & V4L2_CAP_VIDEO_CAPTURE)) {
        fprintf(stderr, "%s is no video capture device\n", dev_name);
        exit(EXIT_FAILURE);
    }
    
    if (!(cap.capabilities & V4L2_CAP_STREAMING)) {
        fprintf(stderr, "%s does not support streaming i/o\n", dev_name);
        exit(EXIT_FAILURE);
    }
    
    CLEAR(cropcap);
    cropcap.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    
    if (0 == xioctl(fd, VIDIOC_CROPCAP, &cropcap)) {
        crop.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        crop.c = cropcap.defrect;
        xioctl(fd, VIDIOC_S_CROP, &crop);
    }
    
    CLEAR(fmt);
    fmt.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    fmt.fmt.pix.width = 1920;
    fmt.fmt.pix.height = 1080;
    fmt.fmt.pix.pixelformat = V4L2_PIX_FMT_YUYV;
    fmt.fmt.pix.field = V4L2_FIELD_INTERLACED;
    
    if (-1 == xioctl(fd, VIDIOC_S_FMT, &fmt)) {
        perror("VIDIOC_S_FMT");
        exit(EXIT_FAILURE);
    }
    
    if (-1 == xioctl(fd, VIDIOC_G_FMT, &fmt)) {
        perror("VIDIOC_G_FMT");
        exit(EXIT_FAILURE);
    }
    
    printf("Device format: %dx%d, pixelformat: %c%c%c%c\n",
           fmt.fmt.pix.width, fmt.fmt.pix.height,
           (fmt.fmt.pix.pixelformat & 0xff),
           ((fmt.fmt.pix.pixelformat >> 8) & 0xff),
           ((fmt.fmt.pix.pixelformat >> 16) & 0xff),
           ((fmt.fmt.pix.pixelformat >> 24) & 0xff));
    
    min = fmt.fmt.pix.width * 2;
    if (fmt.fmt.pix.bytesperline < min)
        fmt.fmt.pix.bytesperline = min;
    min = fmt.fmt.pix.bytesperline * fmt.fmt.pix.height;
    if (fmt.fmt.pix.sizeimage < min)
        fmt.fmt.pix.sizeimage = min;
    
    return init_mmap();
}

/* 初始化内存映射 */
static int init_mmap(void)
{
    struct v4l2_requestbuffers req;
    
    CLEAR(req);
    req.count = 4;
    req.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    req.memory = V4L2_MEMORY_MMAP;
    
    if (-1 == xioctl(fd, VIDIOC_REQBUFS, &req)) {
        if (EINVAL == errno) {
            fprintf(stderr, "%s does not support memory mapping\n", dev_name);
            exit(EXIT_FAILURE);
        } else {
            perror("VIDIOC_REQBUFS");
            exit(EXIT_FAILURE);
        }
    }
    
    if (req.count < 2) {
        fprintf(stderr, "Insufficient buffer memory on %s\n", dev_name);
        exit(EXIT_FAILURE);
    }
    
    buffers = calloc(req.count, sizeof(*buffers));
    if (!buffers) {
        fprintf(stderr, "Out of memory\n");
        exit(EXIT_FAILURE);
    }
    
    for (n_buffers = 0; n_buffers < req.count; ++n_buffers) {
        struct v4l2_buffer buf;
        
        CLEAR(buf);
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = n_buffers;
        
        if (-1 == xioctl(fd, VIDIOC_QUERYBUF, &buf)) {
            perror("VIDIOC_QUERYBUF");
            exit(EXIT_FAILURE);
        }
        
        buffers[n_buffers].length = buf.length;
        buffers[n_buffers].start = mmap(NULL, buf.length,
                                       PROT_READ | PROT_WRITE,
                                       MAP_SHARED, fd, buf.m.offset);
        
        if (MAP_FAILED == buffers[n_buffers].start) {
            perror("mmap");
            exit(EXIT_FAILURE);
        }
    }
    
    return 0;
}

/* 开始捕获 */
static int start_capturing(void)
{
    unsigned int i;
    enum v4l2_buf_type type;
    
    for (i = 0; i < n_buffers; ++i) {
        struct v4l2_buffer buf;
        
        CLEAR(buf);
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = i;
        
        if (-1 == xioctl(fd, VIDIOC_QBUF, &buf)) {
            perror("VIDIOC_QBUF");
            return -1;
        }
    }
    
    type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    if (-1 == xioctl(fd, VIDIOC_STREAMON, &type)) {
        perror("VIDIOC_STREAMON");
        return -1;
    }
    
    return 0;
}

/* 停止捕获 */
static void stop_capturing(void)
{
    enum v4l2_buf_type type;
    
    type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    xioctl(fd, VIDIOC_STREAMOFF, &type);
}

/* 读取一帧 */
static int read_frame(void)
{
    struct v4l2_buffer buf;
    
    CLEAR(buf);
    buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    buf.memory = V4L2_MEMORY_MMAP;
    
    if (-1 == xioctl(fd, VIDIOC_DQBUF, &buf)) {
        switch (errno) {
        case EAGAIN:
            return 0;
        case EIO:
        default:
            perror("VIDIOC_DQBUF");
            return -1;
        }
    }
    
    /* 此时buffer已经通过内核模块处理，包含水印 */
    /* 可以保存到文件或进行其他处理 */
    
    if (-1 == xioctl(fd, VIDIOC_QBUF, &buf)) {
        perror("VIDIOC_QBUF");
        return -1;
    }
    
    return 1;
}

/* 清理 */
static void uninit_device(void)
{
    unsigned int i;
    
    for (i = 0; i < n_buffers; ++i) {
        if (-1 == munmap(buffers[i].start, buffers[i].length)) {
            perror("munmap");
        }
    }
    
    free(buffers);
}

int main(int argc, char **argv)
{
    const char *output_file = "captured.jpg";
    int frame_count = 1;
    
    if (argc > 1) {
        dev_name = argv[1];
    }
    if (argc > 2) {
        output_file = argv[2];
    }
    if (argc > 3) {
        frame_count = atoi(argv[3]);
    }
    
    fd = open(dev_name, O_RDWR | O_NONBLOCK, 0);
    if (fd == -1) {
        perror("open");
        exit(EXIT_FAILURE);
    }
    
    if (init_device() < 0) {
        fprintf(stderr, "Failed to initialize device\n");
        exit(EXIT_FAILURE);
    }
    
    if (start_capturing() < 0) {
        fprintf(stderr, "Failed to start capturing\n");
        exit(EXIT_FAILURE);
    }
    
    printf("Capturing %d frame(s) from %s...\n", frame_count, dev_name);
    printf("Note: Images are watermarked by kernel module\n");
    
    /* 读取帧 */
    for (int i = 0; i < frame_count; i++) {
        for (;;) {
            fd_set fds;
            struct timeval tv;
            int r;
            
            FD_ZERO(&fds);
            FD_SET(fd, &fds);
            
            tv.tv_sec = 2;
            tv.tv_usec = 0;
            
            r = select(fd + 1, &fds, NULL, NULL, &tv);
            
            if (-1 == r) {
                if (EINTR == errno)
                    continue;
                perror("select");
                break;
            }
            
            if (0 == r) {
                fprintf(stderr, "select timeout\n");
                break;
            }
            
            if (read_frame() > 0) {
                printf("Frame %d captured (watermarked by kernel)\n", i + 1);
                break;
            }
        }
    }
    
    stop_capturing();
    uninit_device();
    close(fd);
    
    printf("Capture complete. Use watermark_tool to extract watermark info.\n");
    
    return 0;
}

