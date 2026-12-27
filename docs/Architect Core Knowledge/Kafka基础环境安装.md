# JDK17安装

1. 下载openjdk17免安装包，压缩包到本地(从课后资料中获取)

   ```json
   wget  https://download.java.net/java/GA/jdk17.0.2/dfd4a8d0985749f896bed50d7138ee7f/8/GPL/openjdk-17.0.2_linux-x64_bin.tar.gz
   ```

    ![image-20240326233055955](assets/image-20240326233055955.png)

2. 将压缩包上传到centos系统 /opt目录下

3. 解压安装包

   ```shell
   tar -zxvf openjdk-17.0.2_linux-x64_bin.tar.gz
   ```

4. 配置环境变量，注意：java17没有jre

   ```
   vim /etc/profile
   # 新增以下环境 变量
   export JAVA_HOME=/opt/jdk-17.0.2
   export CLASSPATH=$JAVA_HOME/lib:$CLASSPATH
   export PATH=$JAVA_HOME/bin:$PATH
   ```

5. 使变量马上生效

   ```
   source /etc/profile
   ```

6. 测试是否成功

   ```
   java -version
   ```