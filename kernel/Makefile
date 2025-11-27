# Makefile for img_watermark kernel module

obj-m += img_watermark.o

img_watermark-objs := img_watermark.o \
                      v4l2_hook.o \
                      watermark_alg.o \
                      device_fp.o \
                      perf_opt.o

KDIR ?= /lib/modules/$(shell uname -r)/build
PWD := $(shell pwd)

# 编译标志
ccflags-y := -Wall -Wextra -O2
ccflags-y += -DCONFIG_IMG_WATERMARK

# 调试版本
ifeq ($(DEBUG),1)
    ccflags-y += -DDEBUG -g
endif

all:
	$(MAKE) -C $(KDIR) M=$(PWD) modules

clean:
	$(MAKE) -C $(KDIR) M=$(PWD) clean
	rm -f *.o *.ko *.mod.c *.mod *.symvers *.order

install: all
	$(MAKE) -C $(KDIR) M=$(PWD) modules_install
	depmod -a

.PHONY: all clean install

