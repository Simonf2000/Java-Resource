# Java VisualVM

## 1、生成dump文件

生产环境下，需要将项目中的OOM相关信息存储下来，方便后期排错。这里我们将输出dump文件：

**在D盘创建tmp目录，设置JVM启动参数：**启动OOMDemo

```shell
-Xms60m -Xmx60m -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=D:\tmp 
```



**执行程序：**生成D:\tmp\java_pidxxxxx.hprof文件

![image-20220812020132226](assets/image-20220812020132226.png)



## 2、查看dump文件

生成的这个文件怎么打开？jdk自带了该类型文件的解读工具：**jvisualvm.exe**

![image-20220812020510423](assets/image-20220812020510423.png)



**双击打开：**

![image-20220812020759326](assets/image-20220812020759326.png)



**选择：文件 => 装入 => 选择要打开的文件**

 ![image-20220812021039240](assets/image-20220812021039240.png)



**装入后：**

![image-20220812021211710](assets/image-20220812021211710.png)



## 3、分析运行中的程序

**OOMDemo**



![image-20220812025838235](assets/image-20220812025838235.png)



## 4、GC演示

```java
/**
 * -Xms600m -Xmx600m
 */
public class HeapInstanceTest {

    byte[] buffer = new byte[new Random().nextInt(1024 * 20)];

    public static void main(String[] args) {

        ArrayList<HeapInstanceTest> list = new ArrayList<>();
        while (true) {
            list.add(new HeapInstanceTest());
            try {
                Thread.sleep(1);
            } catch (InterruptedException e) {
                e.printStackTrace();
            }
        }
    }
}
```



**在Java Visual中安装Visual GC插件：**

![image-20231108063518971](assets/image-20231108063518971.png)



**监控程序：**

![image-20220813010045663](assets/image-20220813010045663.png)



# JDK自带工具

## 常用命令行（了解）

查看java进程：`jps -l`

查看某个java进程所有参数：`jinfo 进程号`

查看某个java进程总结性垃圾回收统计：`jstat -gc 进程号`

**参数说明：**

```
S0C：第一个幸存区的大小
S1C：第二个幸存区的大小
S0U：第一个幸存区的使用大小
S1U：第二个幸存区的使用大小
EC：伊甸园区的大小
EU：伊甸园区的使用大小
OC：老年代大小
OU：老年代使用大小
MC：方法区大小
MU：方法区使用大小
CCSC:压缩类空间大小
CCSU:压缩类空间使用大小
YGC：年轻代垃圾回收次数
YGCT：年轻代垃圾回收消耗时间
FGC：老年代垃圾回收次数
FGCT：老年代垃圾回收消耗时间
GCT：垃圾回收消耗总时间
```

