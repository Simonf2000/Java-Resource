# 1 Sentinel组件

## 3.4 隔离处理

隔离处理：将错误隔离在可控的范围之内，不要让其影响到其他的程序的运行。

### 3.4.1 实现方式

线程隔离有两种方式实现：

1、线程池隔离

2、信号量隔离（sentinel默认采用）

如图：

![image-20230628102441429](assets/image-20230628102441429-168829026999557.png)) 

**线程池隔离**：给每个服务调用业务分配一个线程池，利用线程池本身实现隔离效果

**信号量隔离**：不创建线程池，而是计数器模式，记录业务使用的线程数量，达到信号量上限时，禁止新的请求



两者比对：

|      |                  线程池隔离                  |                 信号量隔离                 |
| ---- | :------------------------------------------: | :----------------------------------------: |
| 线程 | 请求线程和调用provider线程**不是**同一个线程 | 请求线程和调用provider线程**是**同一个线程 |
| 开销 |         存在线程上下文切换，开销较大         |       不存在线程上下文切换，开销较小       |
| 异步 |                     支持                     |                   不支持                   |
| 超时 |               支持主动超时处理               |             不支持主动超时处理             |

使用场景：

线程池隔离：请求并发量大，并且**耗时长**(请求耗时长一般计算量大，或者读数据库)：采用线程池隔离策略，这样的话，可以保证大量的**容器****(tomcat)线程**可用，不会由于服务原因，一直处于阻塞或者等待状态。



信号量隔离：请求并发量大，并且**耗时短**(请求耗时长一般计算量小，或者读缓存)：采用信号量隔离策略，因为这类服务的返回通常会**非常快**，不会占用**容器线程**太长时间，而且也减少了线程切换的开销，提高了缓存服务的效率。



### 3.4.2 sentinel实现

在添加限流规则时，可以选择两种阈值类型：

![image-20230628102716278](assets/image-20230628102716278-168829026999558.png)) 

1、QPS：就是每秒的请求数，在服务之外直接进行拦截处理(类似于：银行的保安)

2、并发线程数：设置该资源能使用的tomcat线程数的最大值，在服务之内通过指定的线程数来处理请求，线程处理不过来触发限流(类似于：银行业务员)



### 3.4.3 案例演示

需求：给spzx-cloud-order服务中的UserFeignClient的查询用户接口设置流控规则，线程数不能超过1，然后利用jemeter测试。

步骤：

1、在spzx-cloud-order微服务中添加sentinel的依赖

```xml
<!--sentinel-->
<dependency>
    <groupId>com.alibaba.cloud</groupId>
    <artifactId>spring-cloud-starter-alibaba-sentinel</artifactId>
</dependency>
```

2、feign整合sentinel

```yml
# 微服务整合sentinel
spring:
  cloud:
    sentinel:
      transport:
        dashboard: localhost:8080

# feign整合sentinel
feign:
  sentinel:
    enabled: true
```

3、重启服务，访问根据订单id查询订单接口方法，产生簇点链路

![image-20230628104104103](assets/image-20230628104104103-168829026999559.png)) 

4、配置隔离规则

![image-20230628103312771](assets/image-20230628103312771-168829026999560.png)) 

单机阈值设置为1表示针对这个资源最多同时有1个线程进行访问。

5、为了让测试效果更加明显一点，可以让访问/api/user/findUserByUserId/{userId}接口的线程主动休眠一段时间

```java
@SentinelResource("hot")
@GetMapping(value = "/findUserByUserId/{userId}")
public User findUserByUserId(@PathVariable(value = "userId") Long userId ,
                             @RequestHeader(name = "Truth" , required = false)String header) {
    log.info("UserController...findUserByUserId方法执行了... ,header: {} , dateformat: {} " , header , patternProperties.getDateformat());
    try {
        TimeUnit.SECONDS.sleep(1);
    } catch (InterruptedException e) {
        throw new RuntimeException(e);
    }
    return userService.findUserByUserId(userId) ;
}
```

6、jmeter测试

选择《阈值类型-线程数<2》

![image-20220320180841975](assets/image-20220320180841975-168829026999561.png))

1s内发生10个请求，10个请求由一个线程进行处理，而一个线程处理的请求时长是1s，有很大的可能一部分的请求处理不了就会报错。

查看运行结果：

![image-20230628104407024](assets/image-20230628104407024-168829026999562.png)) 

### 3.4.4 降级逻辑

上述请求失败以后，直接返回500的错误状态码给用户：

![image-20230628104558723](assets/image-20230628104558723-168829026999563.png)) 

而这个错误请求并不是由于用户访问查询订单信息报错导致的，而是由于根据订单查询用户时报错的。因此，直接给用户返回500的错误状态码其实不太友好，友好的做法当远程调用失败以后，返回一个默认的用户信息给前端，这种备用方案就是我们的降级方案。



实现步骤：

1、在spzx-feign-api模块中定义一个类让其实现**UserFeignClient**接口，重写queryById方法，在该方法中编写降级逻辑

```java
//  com.atguigu.spzx.cloud.feign.fallback;
@Slf4j
public class UserFeignClientFallback implements UserFeignClient {

    @Override
    public User queryById(Long userId) {
        log.info("UserFeignClientFallback...queryById...方法执行了...");
        return new User();
    }
    
}
```

2、在UserFeignClient接口中注册配置该降级类

```java
@FeignClient(value = "spzx-cloud-user", fallback = UserFeignClientFallback.class)		
public interface UserFeignClient {

    @GetMapping("/api/user/findUserByUserId/{userId}")
    public abstract User queryById(@PathVariable("userId") Long userId) ;	// 根据userId查询用户信息的接口方法

}
```

3、把该降级类纳入到spring容器中

方案一：在spzx-cloud-order的启动类上通过@Import注解进行导入

```java
@SpringBootApplication
//@EnableFeignClients //开启OpenFeign远程调用功能
//@EnableFeignClients(defaultConfiguration = DefaultFeignConfiguration.class)
@EnableFeignClients(basePackages = {"com.atguigu.spzx.cloud.feign.api"})
@Import(UserFeignClientFallback.class)
public class OrderApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderApplication.class);
    }
}
```

方案二：使用Spring Boot3的自动化配置原理完成

```java
@Component
@Slf4j
public class UserFeignClientFallback implements UserFeignClient{
    @Override
    public User findUserByUserId(Long id) {
        log.info("UserFeignClientFallback...queryById...方法执行了...");
        User user = new User();
        return user;
    }
}
```

4、重启服务，重新配置隔离规则，并进行测试

![image-20230628105619689](assets/image-20230628105619689-168829026999564.png)) 

此时发现所有请求都是成功的，但是有一部分的用户数据为空。

## 3.5 熔断处理

### 3.5.1 工作原理

熔断降级是解决雪崩问题的重要手段。其思路是由**断路器**统计服务调用的异常比例、异常数、慢请求比例，如果超出阈值则会**熔断**该服务。即拦截访问该服务的一切请求；而当服务恢复时，断路器会放行访问该服务的请求。

断路器控制熔断和放行是通过状态来完成的：

![image-20230628105744952](assets/image-20230628105744952-168829026999565.png)) 

状态机包括三个状态：

1、closed：关闭状态，断路器放行所有请求，并开始统计异常比例、异常数、慢请求比例。超过阈值则切换到open状态

2、open：打开状态，服务调用被**熔断**，访问被熔断服务的请求会被拒绝，快速失败，直接走降级逻辑。Open状态5秒后会进入half-open状态

3、half-open：半开状态，放行一次请求，根据执行结果来判断接下来的操作。

① 请求成功：则切换到closed状态

② 请求失败：则切换到open状态

**断路器熔断判断策略有三种：慢调用、异常比例、异常数**

### 3.5.2 慢调用比例

**慢调用**：业务的响应时长（RT）大于指定时长的请求认定为慢调用请求。sentinel会统计指定时间内，请求数量超过设定的最小数量的请求，以及超过比例阈值。

如果慢调用比例大于设定的阈值，则触发熔断。

例如下述配置：

![image-20230628105925241](assets/image-20230628105925241-168829026999566.png)) 

含义：RT超过50ms的调用是慢调用，统计最近1000ms内的请求，如果请求量超过5次，并且慢调用比例不低于0.4，则触发熔断，熔断时长为5秒。然后进入half-open状态，放行一次请求做测试。



**案例演示**

需求：给 UserFeginClient的查询用户接口设置降级规则，慢调用的RT阈值为50ms，统计时间为1秒，最小请求数量为5，失败阈值比例为0.4，熔断时长为5s

1、修改spzx-cloud-user中的/api/user/findUserByUserId/{userId}这个接口的业务。通过休眠模拟一个延迟时间

```java
@SentinelResource(value = "hot")
@GetMapping(value = "/findUserByUserId/{userId}")
public User findUserByUserId(@PathVariable(value = "userId") Long userId ,
                             @RequestHeader(name = "Truth" , required = false)String header) {
    log.info("UserController...findUserByUserId方法执行了... ,header: {} , dateformat: {} " , header , patternProperties.getDateformat());
    try {
        TimeUnit.MILLISECONDS.sleep(60);  // 休眠60ms
    } catch (InterruptedException e) {
        throw new RuntimeException(e);
    }
    return userService.findUserByUserId(userId) ;
}
```

此时，orderId=102的订单，关联的是id为2的用户，调用时长为60ms：

![image-20230628110320797](assets/image-20230628110320797-168829026999567.png)) 

2、设置熔断规则下面，给feign接口设置降级规则：

![image-20230628110431313](assets/image-20230628110431313-168829026999568.png)) 

超过50ms的请求都会被认为是慢请求。

3、测试

在浏览器访问：http://localhost:10200/api/order/findOrderByOrderId/102，快速刷新5次以上，可以发现：

![image-20230628110747710](assets/image-20230628110747710-168829026999570.png)) 

在浏览器访问：http://localhost:10200/api/order/findOrderByOrderId/103，竟然也被熔断了!



### 3.5.3 异常比例和异常数

**异常比例或异常数**：统计指定时间内的调用，如果，调用次数超过指定请求数，并且，出现异常的比例达到设定的比例阈值（或超过指定异常数），则触发熔断。

例如，一个异常比例设置：

|          | 配置示例                                                     | 含义                                                         |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| 异常比例 | <img src="./assets/image-20220320220813427.png" alt="image-20220320220813427" style="zoom:50%;" /> | 统计最近1000ms内的请求，如果请求量超过5次，并且异常比例不低于0.4，则触发熔断。 |
| 异常数   | <img src="./assets/image-20220320220955821.png" alt="image-20220320220955821" style="zoom:50%;" /> | 统计最近1000ms内的请求，如果请求量超过5次，并且异常数不低于2次，则触发熔断。 |



**案例演示**

需求：给 UserFeginClient的查询用户接口设置降级规则，统计时间为1秒，最小请求数量为5，异常失败阈值比例为0.4，熔断时长为5s。

步骤：

1、修改spzx-cloud-user中的/api/user/findUserByUserId/{userId}这个接口的业务。手动抛出异常，以触发异常比例的熔断：

```java
@SentinelResource("hot")
@GetMapping(value = "/findUserByUserId/{userId}")
public User findUserByUserId(@PathVariable(value = "userId") Long userId ,
                             @RequestHeader(name = "Truth" , required = false)String header) {
    log.info("UserController...findUserByUserId方法执行了... ,header: {} , dateformat: {} " , header , patternProperties.getDateformat());
    if(userId == 2) {
        throw new RuntimeException("手动抛出异常，触发异常比例熔断规则") ;
    }
    return userService.findUserByUserId(userId) ;
}
```

也就是说，id为2时，就会触发异常。

2、设置熔断规则

下面，给feign接口设置降级规则：

![image-20230628111748553](assets/image-20230628111748553-168829026999569.png)) 

在5次请求中，只要异常比例超过0.4，也就是有2次以上的异常，就会触发熔断。

3、测试

在浏览器快速访问：http://localhost:10200/api/order/findOrderByOrderId/102，快速刷新5次以上，触发熔断：

![image-20230628111911486](assets/image-20230628111911486-168829026999571.png)) 

此时，我们去访问本来应该正常的103：

![image-20230628111941037](assets/image-20230628111941037-168829026999572.png)) 



## 3.6 规则持久化

### 3.6.1 规则持久化概述

默认情况下sentinel没有对规则进行持久化，对服务进行重启以后，Sentinel规则将消失，生产环境需要将配置规则进行持久化。

持久化思想：

**将限流配置规则持久化进Nacos中保存**，只要刷新spzx-cloud-order某个rest地址，sentinel控制台的流控规则就能看到，只要Nacos里面的配置不删除，针对spzx-cloud-order，Sentinel上的流控规则持续有效。

### 3.6.2 规则持久化实战

#### Nacos添加规则配置

在nacos配置中心中添加规则配置

![image-20230628113302101](assets/image-20230628113302101-168829026999573.png))  

规则配置内容如下所示：

```yml
[
    {
         "resource": "/testA",
         "limitApp": "default",
         "grade": 1,
         "count": 1,
         "strategy": 0,
         "controlBehavior": 0,
         "clusterMode": false 
    }
]
```

规则说明：

![image-20230628113125212](assets/image-20230628113125212-168829026999574.png)) 

#### 读取nacos规则配置

微服务可以从nacos配置中心读取规则配置信息然后进行使用。

具体步骤如下所示：

1、在spzx-cloud-order微服务中的pom.xml文件中添加如下依赖

```xml
<dependency>
    <groupId>com.alibaba.csp</groupId>
    <artifactId>sentinel-datasource-nacos</artifactId>
</dependency>
```

2、在spzx-cloud-order微服务的application.yml文件添加如下配置

```yml
# 配置数据库的连接信息
spring:
  cloud:
    sentinel:
      transport:
        dashboard: localhost:8080
      datasource:
        ds1:
          nacos:
            serverAddr: localhost:8848
            dataId: sentinel-rules
            groupId: DEFAULT_GROUP
            dataType: json
            ruleType: flow
```

3、重启spzx-cloud-order微服务，访问任意一个接口，此时，就可以在sentinel的控制台看到对应的流控规则了

![image-20230628114515666](assets/image-20230628114515666-168829026999575.png))  

4、重新启动spzx-cloud-order微服务服务再看sentinel控制台是否还存在该规则信息

扎一看还是没有，稍等一会儿,多次调用 http://localhost:10200/api/order/findOrderByOrderId/101，重新配置出现了，持久化验证通过！

**注意**：不要在下面这里编辑或删除配置。应该在Nacos配置中心进行编辑和删除。

![1694110670778](assets/1694110670778.png))

# 2 微服务系统监控

## 2.1 监控系统的意义

微服务系统监控对于一个企业来说非常重要，因为它能够提供以下几个方面的价值：

**1、提高系统稳定性和可靠性**：微服务架构中的每个服务都是独立的，因此出现故障的概率也会增加。监控系统可以实时地检测并报告各个服务的状态和性能数据，及时发现并解决问题，提高系统的稳定性和可靠性。

**2、提高服务质量和用户体验**：微服务系统监控可以帮助企业追踪和分析服务性能数据，如：响应时间、请求成功率、错误率等，从而了解服务的运行情况，并及时采取措施来提高服务质量和用户体验。

**3、提高运维效率和降低成本**：微服务系统监控可以自动收集和分析各个服务的运行数据，帮助企业快速发现和解决问题，从而提高运维效率并降低成本。此外，监控数据还可以帮助企业优化资源分配和容量规划，减少资源浪费和成本开销。

**4、帮助企业预测和规避风险**：微服务系统监控可以帮助企业实时了解服务的运行情况，预测和规避可能出现的问题和风险，保障系统的稳定性和可靠性，从而避免损失和影响。

总之，微服务系统监控可以帮助企业及时发现和解决问题，提高系统稳定性和可靠性，优化服务质量和用户体验，提高运维效率和降低成本，预测和规避风险，是企业微服务架构中不可或缺的一部分。



## 2.2 SBA监控方案

官网地址：https://docs.spring-boot-admin.com/

**Spring Boot Admin**：Spring Boot Admin是一个用于管理和监控Spring Boot应用程序的开源项目。它提供了一个用户友好的Web界面，可以方便地查看和管理运行中的Spring Boot应用程序。

Spring Boot Admin具有以下主要功能：

1、应用程序监控：Spring Boot Admin可以监控注册到其上的Spring Boot应用程序的运行状态、健康状况、内存使用情况、线程信息等。它通过与Spring Boot Actuator集成来获取这些信息，并以可视化的方式展示在管理界面上。

2、集中式配置管理：Spring Boot Admin允许您在管理界面上对注册的Spring Boot应用程序进行配置管理。您可以动态修改应用程序的配置属性，而无需重新启动应用程序。

3、日志管理：Spring Boot Admin提供了对应用程序日志的集中式管理和查看功能。您可以在管理界面上查看应用程序的日志输出，并根据需要进行搜索和过滤。

4、通知和告警：Spring Boot Admin支持通过电子邮件、Slack等方式发送通知和告警。您可以设置特定的规则和阈值，当应用程序达到或超过这些规则时，将会触发相应的通知。

5、安全性和权限控制：Spring Boot Admin提供了安全性和权限控制机制，可以限制对管理界面的访问，并为不同的用户或角色分配不同的权限。



![image-20230628161538810](assets/image-20230628161538810.png)  



Spring Boot Admin是一个基于客户端-服务器架构的应用程序管理和监控工具。

它由两个主要组件组成：Admin Server（服务器）和Admin Client（客户端）。

1、**Admin Server**（服务器）： Admin Server是Spring Boot Admin的核心组件，负责提供Web界面和API接口，用于管理和监控注册到其上的Spring Boot应用程序。Admin Server通过HTTP或HTTPS与Admin Client进行通信，并收集应用程序的运行状态、健康状况、配置信息、日志等数据。它还提供了用户认证和权限控制机制，以确保安全访问。

2、**Admin Client**（客户端）： Admin Client是被管理的Spring Boot应用程序，它通过将Spring Boot Actuator与Admin Server集成来实现与Admin Server的通信。Admin Client在启动时会向Admin Server注册自己，并定期发送心跳信息和应用程序的运行状态、健康状况等数据给Admin Server。Admin Client还可以接收来自Admin Server的命令和配置更新，并根据需要执行相应的操作。



## 2.3 SBA实战

### 2.3.1 创建SBA服务端

具体步骤：

1、在spzx-cloud-parent创建一个监控微服务(spzx-cloud-sba)，加入如下依赖：

```xml
<dependencies>
    <dependency>
        <groupId>de.codecentric</groupId>
        <artifactId>spring-boot-admin-starter-server</artifactId>
        <version>3.1.0</version>
    </dependency>

    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>

    <dependency>
        <groupId>com.alibaba.cloud</groupId>
        <artifactId>spring-cloud-starter-alibaba-nacos-discovery</artifactId>
    </dependency>
</dependencies>
```

2、编写启动类

```java
package com.atguigu.spzx.cloud.sba;

import de.codecentric.boot.admin.server.config.EnableAdminServer;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@EnableAdminServer
public class AdminApplication {

    public static void main(String[] args) {
        SpringApplication.run(AdminApplication.class , args) ;
    }

}
```

3、创建配置文件

```yml
# application.yml文件内容
server:
  port: 20100

spring:
  application:
    name: spzx-cloud-sba
  cloud:
    nacos:
      discovery:
        server-addr: 192.168.136.142:8848
```

4、启动监控服务，通过http://localhost:20100访问监控服务后台管理系统

![image-20230811202600216](assets/image-20230811202600216.png))



### 2.3.2 微服务集成SBA

具体步骤如下所示：

1、在spzx-cloud-user模块中添加如下依赖

```xml
<dependency>
    <groupId>de.codecentric</groupId>
    <artifactId>spring-boot-admin-starter-client</artifactId>
    <version>3.1.0</version>
</dependency>
```

2、在指定的微服务配置文件中加入如下依赖

```yml
management:
  endpoints:
    web:
      exposure:
        include: "*"    # 开启所有需要监控的指标端点
  endpoint:
    health:
      show-details: always
```

3、重启微服务，通过sba服务端查看微服务相关信息

![image-20230811203019076](assets/image-20230811203019076.png)) 



## 2.4 微服务集成logback

在resources目录下创建一个logback-spring.xml文件，内容如下所示：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration scan="true" scanPeriod="60 seconds" debug="false">

    <!-- 日志存放路径 -->
    <property name="log.path" value="D://logs/spzx-cloud-order" />

    <!-- 日志输出格式 -->
    <property name="log.pattern" value="%d{HH:mm:ss.SSS} [%thread] %-5level %logger{20} - [%method,%line] - %msg%n" />

    <!-- 控制台输出 -->
    <appender name="console" class="ch.qos.logback.core.ConsoleAppender">
        <encoder>
            <pattern>%highlight${log.pattern}</pattern>
        </encoder>
    </appender>

    <!-- 系统日志输出 -->
    <appender name="file_info" class="ch.qos.logback.core.rolling.RollingFileAppender">
        <file>${log.path}/info.log</file>
        <!-- 循环政策：基于时间创建日志文件 -->
        <rollingPolicy class="ch.qos.logback.core.rolling.TimeBasedRollingPolicy">
            <!-- 日志文件名格式 -->
            <fileNamePattern>${log.path}/info.%d{yyyy-MM-dd}.log</fileNamePattern>
            <!-- 日志最大的历史 30天 -->
            <maxHistory>30</maxHistory>
        </rollingPolicy>
        <encoder>
            <pattern>${log.pattern}</pattern>
        </encoder>
    </appender>

    <!-- 系统模块日志级别控制  -->
    <logger name="com.atguigu" level="info" />

    <!-- Spring日志级别控制  -->
    <logger name="org.springframework" level="warn" />

    <root level="info">
        <appender-ref ref="console" />
        <appender-ref ref="file_info" />
    </root>

</configuration>
```

在application.yml配置文件中添加如下配置

```yml
management:
  endpoint:
    logfile:
      external-file: D://logs/spzx-cloud-order//info.log
```

此时就可以在SBA的监控界面查询到Spring Boot应用所产生的配置文件。



## 2.5 配置邮件告警

Spring Boot Admin 可以与多种告警系统集成，例如 PagerDuty、Slack、邮件等，以便在应用程序状态异常时通知管理员。在这里，我将为您介绍如何在 Spring Boot Admin 中集成邮件告警功能。

具体步骤如下所示：

1、开通邮件服务器(以163邮箱为例说明)

![image-20230628165820130](assets/image-20230628165820130.png) 

按照提示操作，会得到一个授权码，后期发送邮件的时候需要使用，注意授权码只会显示一次：

![image-20230628170015338](assets/image-20230628170015338.png) 

2、在SBA服务端添加如下依赖

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-mail</artifactId>
</dependency>
```

3、在配置文件中添加如下配置

```yml
spring:
  mail:
    host: smtp.163.com
    port: 465
    username: ${MAIL_USERNAME}
    password: ${MAIL_PASSWORD}
    properties:
      mail:
        smtp:
          auth: true
          starttls:   # 使用 SSL 安全协议，须如下配置
            enable: true
            required: true
    protocol: smtps   # 465端口使用的通讯协议为smtps
  boot:
    admin:
      notify:
        mail:
          to: dev111_atguigu@163.com
          from: dev111_atguigu@163.com
          enabled: true
        filter:
          health-status: DOWN       # 邮件通知策略，当微服务下线的时候发送通知邮件
      monitor:
        default-timeout: 30000
```

重启SBA服务，手动下线spzx-cloud-order进行测试。



# 3 Nginx

## 3.1 Nginx简介

Nginx是一款轻量级的Web服务器/反向代理服务器及电子邮件（IMAP/POP3）代理服务器。其特点是占有内存少，并发能力强，事实上nginx的并发能力在同类型的网页服务器中表现较好，中国大陆使用nginx的网站有：百度、京东、新浪、网易、腾讯、淘宝等。

Nginx是由**伊戈尔·赛索耶夫**为俄罗斯访问量第二的Rambler.ru站点（俄文：Рамблер）开发的，第一个公开版本0.1.0发布于2004年10月4日。 

官网：https://nginx.org/



## 3.2 下载和安装

### 3.2.1 下载

在Nginx的官网的下载页面中(http://nginx.org/en/download.html)，就展示了当前Nginx版本，并提供了下载的连接。 如下： 

![image-20230702174547573](assets/image-20230702174547573.png) 

在本项目中，我们所学习的Nginx选择的是windows版本的稳定版本的1.24.0这个版本，我们可以直接从官网下载，当然在我们的课程资料中也已经提供了该版本的安装包。



### 3.2.2 下载

windows版本的nginx安装比较简单，只需要将其解压到一个不带中文的目录下即可。



## 3.3 目录结构

安装完Nginx后，我们可以切换到Nginx的安装目录，先来熟悉一下Nginx的目录结构，如下图：

![image-20230702175005115](assets/image-20230702175005115.png) 

重点目录和文件如下: 

| 目录/文件       | 说明                                | 备注                                                      |
| --------------- | ----------------------------------- | --------------------------------------------------------- |
| conf            | 配置文件的存放目录                  |                                                           |
| conf/nginx.conf | Nginx的核心配置文件                 | conf下有很多nginx的配置文件，我们主要操作这个核心配置文件 |
| html            | 存放静态资源(html, css, )           | 部署到Nginx的静态资源都可以放在html目录中                 |
| logs            | 存放nginx日志(访问日志、错误日志等) |                                                           |
| nginx.exe       | 二进制文件，用于启动、停止Nginx服务 |                                                           |



## 3.4 常用命令

Nginx中，我们的二进制可执行文件就是nginx.exe，虽然只有一个可执行文件，但是我们可以通过该指令配合不同的参数达到更加强大的功能。接下来，我们就演示一下Nginx常见指令, 在执行下面的指令时,都需要在nginx的安装目录下执行。

常用命令如下所示：

```shell
nginx.exe -v     						# 查看nginx的版本
nginx.exe -t							# 检测配置文件
nginx.exe								# 启动nginx、nginx启动成功以后会有两个进程， 也可以通过直接双击exe文件进行启动
```

nginx启动成功以后，我们可以直接访问Nginx的80端口， http://localhost

![image-20230702175521952](assets/image-20230702175521952.png) 

```shell
nginx.exe -s stop                   # 停止nginx服务
nginx.exe -s reload				    # 重新加载nginx的配置文件
```



## 3.5 Nginx应用

介绍了并安装了Nginx之后，本章节将要讲解的是Nginx的使用，我们主要从以下四个方面进行讲解。

### 3.5.1 配置文件结构

nginx的配置文件(conf/nginx.conf)整体上分为三部分: 全局块、events块、http块。这三块的分别配置什么样的信息呢，看下表： 

| 区域     | 职责                                     |
| -------- | ---------------------------------------- |
| 全局块   | 配置和nginx运行相关的全局配置            |
| events块 | 配置和网络连接相关的配置                 |
| http块   | 配置代理、缓存、日志记录、虚拟主机等配置 |

具体结构图如下: 

![image-20230702180137312](assets/image-20230702180137312.png) 

注意：在全局块、events块以及http块中，我们经常配置的是http块。在http块中可以包含多个server块，每个server块可以配置多个location块。



### 3.5.2 部署静态资源

#### 概念介绍

Nginx可以作为静态web服务器来部署静态资源。这里所说的静态资源是指在服务端真实存在，并且能够直接展示的一些文件，比如常见的html页面、css文件、js文件、图片、视频等资源。

相对于Tomcat，**Nginx处理静态资源的能力更加高效**，所以在生产环境下，一般都会将静态资源部署到Nginx中。将静态资源部署到Nginx非常简单，只需要将文件复制到Nginx安装目录下的html目录中即可。

```properties
server {
    listen 80;				#监听端口	
    server_name localhost;	#服务器名称
    location / {			#匹配客户端请求url
        root html;			#指定静态资源根目录
        index index.html;	#指定默认首页
    }
}
```

在资料中，我们提供了一个静态的html文件，我们需要将这个文件部署到nginx中，然后通过nginx访问html静态资源。

#### 案例演示

在资料中，我们提供了一个静态的html文件，我们需要将这个文件部署到nginx中，然后通过nginx访问html静态资源。

1、将静态资源复制到 nginx安装目录的html目录中

![image-20230702205146379](assets/image-20230702205146379.png) 

2、启动nginx

3、打开浏览器进行访问：输入http://localhost/hello.html。

4、配置首页，当输入http://localhost地址的时候，默认访问的首页，首页的配置如下所示：

![image-20230702205507441](assets/image-20230702205507441.png) 

如果我们需要将hello.html作为nginx的首页，可以修改location的index指令，配置为hello.html，如下：

![image-20230702205543582](assets/image-20230702205543582.png) 

配置完毕后，我们可以通过指令，来检查配置文件是否配置正确： nginx -t

![image-20230702205639754](assets/image-20230702205639754.png) 

配置文件修改了，我们需要重新加载一下，才可以生效： 

```shell
nginx.exe -s reload
```

5、访问：http://localhost

![image-20230702205804177](assets/image-20230702205804177.png) 



### 3.5.3 反向代理

#### 概念介绍

> 正向代理

正向代理服务器是一个位于客户端和原始服务器(origin server)之间的服务器，为了从原始服务器取得内容，客户端向代理发送一个请求并指定目标(原始服务器)，然后，代理向原始服务器转交请求并将获得的内容返回给客户端。

正向代理的典型用途是为在防火墙内的局域网客户端提供访问Internet的途径。

正向代理一般是**在客户端设置代理服务器**，通过代理服务器转发请求，最终访问到目标服务器。在使用代理服务器的时候需要在客户端进行代理服务器地址的相关配置。

![image-20230702205932845](assets/image-20230702205932845.png) 

> 反向代理

反向代理服务器位于用户与目标服务器之间，但是对于用户而言，反向代理服务器就相当于目标服务器，即用户直接访问反向代理服务器就可以获得目标服务器的资源，反向代理服务器负责将请求转发给目标服务器。用户不需要知道目标服务器的地址，也无须在用户端作任何设定，对于用户来说，访问反向代理服务器是完全无感知的。

![image-20230702210054172](assets/image-20230702210054172.png) 

那么，在本小节，我们就是要使用nginx来作为反向代理服务器使用。 在nginx中，我们可以在nginx.conf中配置反向代理: 

```properties
server {
    listen 82;
    server_name localhost;
    location / {
        proxy_pass http://localhost:8081; 	# 反向代理配置，将请求转发到指定服务[网关服务]
    }
}
```

上述配置的含义为: 当我们访问nginx的82端口时，根据反向代理配置，会将请求转发到 http://localhost:8081 对应的服务上。

#### 案例演示

1、整体访问流程介绍

![image-20230702211209255](assets/image-20230702211209255.png) 

2、启动相关微服务(spzx-cloud-gateway、spzx-cloud-user)

![image-20230702211526321](assets/image-20230702211526321.png) 

3、在nginx中配置反向代理

找到nginx的配置文件nginx.conf，在http块中，再添加一个server块虚拟主机的配置，监听82端口，并配置反向代理**proxy_pass**: 

```properties
server {
    listen 82;
    server_name localhost;
    location / {
        proxy_pass http://localhost:8081; 	# 反向代理配置，将请求转发到指定服务[网关服务]
    }
}
```

4、检查配置文件，并重新加载

```shell
nginx.exe -t   				# 检查配置文件是否正确
nginx.exe -s reload			# 重新加载配置文件
```

5、访问： [localhost:82/api/user/findUserByUserId/1?authorization=admin](http://localhost:82/api/user/findUserByUserId/1?authorization=admin)

![image-20230702211807929](assets/image-20230702211807929.png) 



### 3.5.4 负载均衡

#### 概念介绍

早期的网站流量和业务功能都比较简单，单台服务器就可以满足基本需求，但是随着互联网的发展，业务流量越来越大并且业务逻辑也越来越复杂，单台服务器的性能及单点故障问题就凸显出来了，因此需要多台服务器组成应用集群，进行性能的水平扩展以及避免单点故障出现。

**应用集群：**将同一应用部署到多台机器上，组成应用集群，接收负载均衡器分发的请求，进行业务处理并返回响应数据

**负载均衡器：**将用户请求根据对应的负载均衡算法分发到应用集群中的一台服务器进行处理

![image-20230702212514371](assets/image-20230702212514371.png)  

此处的负载均衡器，我们将会使用Nginx来实现，而Nginx的负载均衡是基于反向代理的，只不过此时所代理的服务器不是一台，而是多台。

#### 案例演示

1、启动两个spzx-cloud-gateway服务，端口号分别是8081和8082，

可以通过配置启动参数进行实现：-Dserver.port=8082 

2、在nginx中配置负载均衡

打开nginx的配置文件nginx.conf并增加如下配置: 

```properties
#upstream指令可以定义一组服务器
upstream targetserver{	
	server localhost:8081;
	server localhost:8082;
}

server {
	listen       82;
	server_name  localhost;
	location / {
		proxy_pass http://targetserver;
	}
}
```

3、检查配置文件，并重新加载

```shell
nginx.exe -t   				# 检查配置文件是否正确
nginx.exe -s reload			# 重新加载配置文件
```

4、测试时，我们直接访问nginx的82端口(http://localhost:82/api/user/findUserByUserId/1?username=1)，此时nginx会根据负载均衡策略，将请求转发到代理的两台服务器。

#### 负载均衡算法

##### 常见算法介绍

在nginx中提供了很多的负载均衡算法，常见的负载均衡算法如下所示：

| **名称**    | **说明**         | 特点                                                         |
| ----------- | ---------------- | ------------------------------------------------------------ |
| round robin | 轮询方式         | 默认的负载均衡算法，按照请求的顺序依次分配给后端服务器。     |
| random      | 随机             | 随机选择一个后端服务器来处理请求                             |
| url_hash    | 依据url分配方式  | 根据客户端请求url的hash值，来分发请求, 同一个url请求, 会发转发到同一个服务器上 |
| ip_hash     | 依据ip分配方式   | 根据客户端请求的IP地址计算hash值， 根据hash值来分发请求, 同一个IP发起的请求, 会发转发到同一个服务器上 |
| weight      | 权重方式         | 根据权重分发请求,权重大的分配到请求的概率大                  |
| least_conn  | 依据最少连接方式 | 哪个服务器当前处理的连接少, 请求优先转发到这台服务器         |

##### random算法

```properties
#upstream指令可以定义一组服务器
upstream targetserver {
	random;
	server localhost:8081;
	server localhost:8082;
}
```

##### url_hash算法

```properties
#upstream指令可以定义一组服务器
upstream targetserver {
	hash $request_uri;
	server localhost:8081;
	server localhost:8082;
}
```

##### ip_hash算法

```properties
#upstream指令可以定义一组服务器
upstream targetserver {
	ip_hash;
	server localhost:8081;
	server localhost:8082;
}
```

##### weight算法

```properties
#upstream指令可以定义一组服务器
upstream targetserver {
	#权重值越大,处理请求数量越多
	server localhost:8081 weight=5;
	server localhost:8082 weight=1; 
}
```

##### least_conn算法

```properties
#upstream指令可以定义一组服务器
upstream targetserver {
	#优先选择活动连接最少的服务器
	least_conn;
	server localhost:8081;
	server localhost:8082;
}
```

