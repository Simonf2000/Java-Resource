# 1. 消息队列概述

## 1.1  开发中遇到的问题

- 非必要的业务逻辑以同步（串行）的方式运行，太耗费时间

![kafka-tongbu](assets/Kafka-tongbu.png)

- 系统间耦合性太强

![kafka-jieouhe](assets/Kafka-jieouhe.png)

- 流量激增导致宕机

![kafka-xuefengtiangu](assets/Kafka-xuefengtiangu.png)

## 1.2 消息队列Message Queue

### 1.2.1  消息队列是什么

![image-20230606195328011](assets/image-20230606195328011.png)

不同进程（process）之间传递消息时，两个进程之间耦合度过高，改动一个进程，引发必须修改另一个进程，为了隔离这两个进程，在两进程间抽离出一层（一个模块），所有两进程之间传递的消息，通过这一层来传递，**降低上下游进程的耦合度**。

不同进程（process）之间传递消息时，为了实现标准化，将消息的格式规范化了，如果某一个进程接受的消息太多，一下无法处理，就需要**对收到的消息进行排队**，因此诞生了事实上的消息队列；

消息队列是典型的生产者、消费者模型。生产者不断向队列中生产消息，消费者不断从队列中获取消息。因为消息的生产和消费都是异步的，而且只关心消息的发送和接收，没有业务逻辑的侵入，这样就实现了**生产者和消费者的解耦。**



### 1.2.2 消息队列的作用

![kafka-duiliezuoyong](assets/Kafka-duiliezuoyong.png)



- 异步处理：用户注册后，需要发注册邮件和注册短信。传统串行方式会等所有业务执行完成后，再返回结果。并行方式发送注册邮件的同时，发送注册短信，可以加快响应速度。

- 应用解耦：利用消息队列存储消息，需要消费消息的系统只需要订阅消息队列即可，有新的业务加入时无需修改原本的代码。

- 流量削锋：高并发请求可能会导致数据库卡死导致宕机。将请求消息保存到消息队列，系统可以按照自己的能力来消费消息。



### 1.2.3 消息队列主流产品概述

- Apache Kafka：Apache Kafka是一个**分布式流处理平台**，具有高吞吐量、低延迟和可靠性等特点。广泛应用于实时数据处理、日志收集、消息队列等场景。

- 基于JMS的产品：JMS（Java Message Service API：Java消息服务）只能在Java中使用

  - Apache ActiveMQ：比较成熟的产品

  - RocketMQ：阿里巴巴产品，目前交由Apache基金会

- 基于AMQP的产品：AMQP（Advanced Message Queuing Protocol：高级消息队列协议）
  - RabbitMQ：erlang语言开发，稳定性好，响应快。




主流消息队列对比表：

| 特性       | ActiveMQ                               | RabbitMQ                                                     | RocketMQ                                                     | Kafka                                                        |
| ---------- | -------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------ |
| 语言       | java                                   | erlang                                                       | java                                                         | scala                                                        |
| 单机吞吐量 | 万级                                   | 万级                                                         | 10万级                                                       | 100万级                                                      |
| 时效性     | ms                                     | us                                                           | ms                                                           | ms级以内                                                     |
| 可用性     | 高（主从）                             | 高（主从）                                                   | 非常高（分布式）                                             | 非常高（分布式）                                             |
| 功能特性   | 成熟的产品、较全的文档、各种协议支持好 | 并发能力强、性能好、延迟低，社区活跃度高，数据量没有那么大，优先选择功能比较完备的RabbitMQ | MQ功能比较完善，扩展性佳，可靠性要求高的金融互联网领域使用多,稳定性高，经历了多次阿里双11考验 | 只支持主要的MQ功能，大数据领域使用多，追求高吞吐量，适合产生大量数据的互联网服务的数据收集业务 |



### 1.2.4 消息分类

![image-20230804170122667](assets/image-20230804170122667.png)



- 推消息模型(**Push**)：消息生产者将消息发送给消息服务器后，消息服务器主动地将消息“推送”给消费者。

- 拉消息模型(**Pull**)：消息生产者将消息发送给消息服务器后，由消息消费者主动从消息服务器中拉取该消息。Pull模型中不管服务端数据有无更新，客户端每隔定长时间拉取一次数据，可能有更新数据返回，也可能什么都没有。

- **Long-Polling**：Long-Polling是Pull模式的变种。指客户端发起Long Polling，此时如果服务端没有消息，会hold住请求，直到服务端有可消费的消息，或者到达超时时间才会返回请求。返回后，客户端又会立即再次发起下一次Long Polling。这种方式解决了Pull模式数据通知不及时的问题，且减少了大量的无效轮询次数。

## 1.3 Kafka

### 1.3.1 Kafka的前世今生

Kafka是Apache开源的一款基于zookeeper协调的分布式消息系统，具有高吞吐率、高性能、实时、高可靠等特点，可实时处理流式数据。它最初由LinkedIn公司开发，使用Scala语言编写。

Kafka历经数年的发展，从最初纯粹的消息引擎，到近几年开始在流处理平台生态圈发力，多个组织或公司发布了各种不同特性的产品。常见产品如下：

- Apache Kafka ：最正统的Kafka也是开源版，它是后面其他所有发行版的基础。
- Cloudera/Hortonworks Kafka：集成了目前主流的大数据框架，能够帮助用户实现从分布式存储、集群调度、流处理到机器学习、实时数据库等全方位的数据处理。
- Confluent Kafka ：主要提供基于Kafka的企业级流处理解决方案。

**Apache Kafka**，它现在依然是开发人数最多、版本迭代速度最快的Kafka，我们使用此产品学习。



### 1.3.2 Kafka特点

- 高吞吐量、低延迟。即使是非常普通的硬件也可以支持每秒数百万的消息，它的延迟最低只有几毫秒。
- 持久性：支持消息持久化，即使数TB级别的消息也能够保持长时间的稳定性能。
- 可靠性：支持数据备份防止丢失
- 容错性：允许集群中的节点失败（若分区副本数量为n，则允许n-1个节点失败）
- 高并发：单机可支持数千个客户端同时读写，支持在线水平扩展。可无缝对接hadoop、strom、spark等。



### 1.3.3 Kafka和其他MQ产品的比较

- 消费模型：传统消息队列的p2p模型是点对点发送消息，发布-订阅模型，是一对多发送消息。而Kafka采用了发布-订阅模型的变体，允许多个消费者以**消费者组**的形式订阅同一个主题（topic），并以并行的方式独立消费消息。

- 存储机制：Kafka使用基于磁盘的持久化存储，能够保留大量的消息数据；传统消息队列通常采用内存存储，容量有限。

- 实时处理：Kafka支持按批次发送消息和批量消费消息的能力，Kafka具有高吞吐量的特点，更注重数据的大规模处理；传统消息队列更注重消息的可靠性传递。

- 分布式设计：Kafka被设计为一个分布式、可水平扩展的系统，它通过将消息分散到多个broker节点来实现高吞吐量和可靠性；传统消息队列通常是单节点或主从结构，无法轻松实现水平扩展。



## 1.4 尚硅谷MQ视频资料

- ActiveMQ： https://www.bilibili.com/video/BV164411G7aB?p=1
- RabbitMQ：https://www.bilibili.com/video/BV1cb4y1o7zz?p=1
- RocketMQ：https://www.bilibili.com/video/BV164411G7aB?p=1



# 2. Kafka分布式集群搭建

- Kafka是天然支持集群的，哪怕是一个节点实际上也是集群模式
- Kafka集群依赖于Zookeeper进行协调
- Kafka节点只要注册到同一个Zookeeper上就代表它们是同一个集群的
- Kafka通过broker id来区分集群中的不同节点



## 2.1 下载

| kafka官网 | https://kafka.apache.org/          |
| --------- | ---------------------------------- |
| kafka下载 | https://kafka.apache.org/downloads |

![image-20231019182555638](assets/image-20231019182555638.png)

## 2.2 解压

```shell
cd /opt
tar -zxvf kafka_2.13-3.6.0.tgz
# 修改解压后的文件夹名称为Kafka
mv kafka_2.13-3.6.0 kafka
```

## 2.3 目录结构

![image-20230609180142754](assets/image-20230609180142754.png)

## 2.4 配置环境变量

### 2.4.1 编辑profile且kafka命令入bin

* 使用kafka前提是：Linux服务器上已经有Java环境并配置好

```shell
vim /etc/profile
# 将kafka加入到系统bin命令下配置，这样随时可以直接使用kafka命令
```

**文件最后的内容如下：**

![image-20231114072103736](assets/image-20231114072103736.png)

```properties
JAVA_HOME=/opt/jdk-17.0.8
KAFKA_HOME=/opt/kafka
PATH=/opt/jdk-17.0.8/bin:/opt/kafka/bin:$PATH
export JAVA_HOME KAFKA_HOME PATH
```



### 2.4.2 激活profile

```shell
source /etc/profile
```



### 2.4.3 查看Kafka版本

```shell
kafka-topics.sh -version
```

![image-20231114131953992](assets/image-20231114131953992.png)

## 2.5 集群搭建

### 2.5.1 集群配置

为了测试方便，我们选择搭建伪分布式Kafka集群，在同一台虚拟机上启动：**1个zookeeper实例，3个Kafka实例**

集群配置如下：

|           | server1                              | server2                              | server3                              |
| --------- | ------------------------------------ | ------------------------------------ | ------------------------------------ |
| zookeeper | 192.168.100.111:2181                 | 192.168.100.111:2181                 | 192.168.100.111:2181                 |
| kafka     | 192.168.100.111:9095                 | 192.168.100.111:9096                 | 192.168.100.111:9097                 |
| 配置文件  | /opt/kafka/config/server1.properties | /opt/kafka/config/server2.properties | /opt/kafka/config/server3.properties |
| 日志文件  | /opt/kafkacluster-logs1              | /opt/kafkacluster-logs2              | /opt/kafkacluster-logs3              |



### 2.5.2 配置server.properties模板

Kafka需要使用Zookeeper，默认下载包里面已经集成了Zookeeper，可以直接使用。

```shell
cd /opt/kafka
vim config/server.properties
```

server.properties，kafka默认端口9092，zookeeper默认端口2181

```bash
broker.id=0 #默认
listeners=PLAINTEXT://192.168.100.111:9092 #kafka绑定的地址（云服务器写0.0.0.0）
advertised.listeners=PLAINTEXT://192.168.100.111:9092#暴露给外部的listeners（如在阿里云主机上部署 kafka，写外网地址）
log.dirs=/opt/kafka-logs #可选修改
zookeeper.connect=192.168.100.111:2181 #阿里云服务器写外网地址
```



### 2.5.3 配置server.properties

```shell
# 进入/opt/kafka/config路径下，准备Kafka配置文件，参考原来单机版server.properties
cd config
cp server.properties server1.properties
cp server.properties server2.properties
cp server.properties server3.properties
```

server1.properties修改内容如下：

```properties
broker.id=1
listeners=PLAINTEXT://192.168.100.111:9095   #内网地址
advertised.listeners=PLAINTEXT://192.168.100.111:9095 #外网地址
log.dirs=/opt/kafkacluster-logs1
zookeeper.connect=192.168.100.111:2181
```



server2.properties修改内容如下：

```properties
broker.id=2
listeners=PLAINTEXT://192.168.100.111:9096
advertised.listeners=PLAINTEXT://192.168.100.111:9096
log.dirs=/opt/kafkacluster-logs2
zookeeper.connect=192.168.100.111:2181
```



server3.properties修改内容如下：

```properties
broker.id=3
listeners=PLAINTEXT://192.168.100.111:9097
advertised.listeners=PLAINTEXT://192.168.100.111:9097
log.dirs=/opt/kafkacluster-logs3
zookeeper.connect=192.168.100.111:2181
```



### 2.5.4 修改Kafka和zk的启动内存

**修改Kafka启动内存大小：**

```shell
vim /opt/kafka/bin/kafka-server-start.sh
```

修改内容如下：

```
if [ "x$KAFKA_HEAP_OPTS" = "x" ]; then
    export KAFKA_HEAP_OPTS="-Xmx256M -Xms256M"
```



**修改zk启动内存大小:**

```shell
vim /opt/kafka/bin/zookeeper-server-start.sh
```

修改内容如下：

```
if [ "x$KAFKA_HEAP_OPTS" = "x" ]; then
    export KAFKA_HEAP_OPTS="-Xmx256M -Xms256M"
```



### 2.5.5 启动zookeeper

```shell
# 等待2秒钟后请用命令lsof -i:2181查看zk是否成功启动，务必保证zk先OK
# /kafka路径下，启动
cd /opt/kafka
zookeeper-server-start.sh -daemon  config/zookeeper.properties

#查看启动是否成功
jps -l | grep -v jps
```



### 2.5.6 启动Kafka

```shell
# /kafka路径下，启动Kafka实例1
kafka-server-start.sh -daemon config/server1.properties
# /kafka路径下，启动Kafka实例2
kafka-server-start.sh -daemon config/server2.properties
# /kafka路径下，启动Kafka实例3
kafka-server-start.sh -daemon config/server3.properties

#查看启动是否成功
jps -l | grep -v jps
```



### 2.5.7 停止集群

一定要先停止Kafka，再停止zookeeper

```shell
# 停止Kafka：
kafka-server-stop.sh
# 停止zk
zookeeper-server-stop.sh
```



# 3. Kafka基础架构和术语名词

## 3.1 Kafka的核心组件

| 核心组件                | 概念                                                         |
| ----------------------- | ------------------------------------------------------------ |
| Broker                  | Broker是一个kafka实例，简单说就是一台kafka服务器             |
| Producer                | 生产者，向Broker发送消息的客户端                             |
| Consumer                | 消费者，从Broker订阅取消息的客户端                           |
| Topic                   | 主题，每一类的消息称之为一个主题。如果把Kafka看做为一个数据库，topic可以理解为数据库中的一张表，topic的名字即为表名。 |
| Partition               | Topic的分区，每个 Topic 可以有多个分区，同一个Topic 在不同分区的数据是不重复的，每个Partition是一个有序的队列。**分区作用是做负载**，提高 kafka 的吞吐量。 |
| Replication             | Partition(分区)的副本。每个分区可以有多个Replication，由一个Leader和若干个Follower组成。Leader负责接收生产者发送的消息和消费者消费消息。Follower会实时从自己的Leader中同步数据保持同步。Leader故障时，某个Follower会上位为新的Leader，**保证高可用**。 |
| ConsumerGroup(CG)       | 消费者组，由多个Consumer组成，每个ConsumerGroup中可以有多个consumer，每个consumer属于一个ConsumerGroup。同一个Topic下的某一个分区只能被某个消费者组内的同一个消费者所消费，但可以被多个ConsumerGroup消费。 |
| In-sync Replicas（ISR） | （ISR）已同步副本：表示存活且副本都已和Leader同步的的broker集合，是Leader所有replicas副本的子集。如果某个副本节点宕机，该副本就会从ISR集合中剔除。 |
| ZooKeeper               | Kafka使用ZooKeeper来进行集群管理、协调和元数据存储。Kafka中的Broker、Topic、Consumer都会注册到zookeeper |



![image-20231114133022487](assets/Kafka架构图.png)



## 3.2 Partition 的扩展能力

一个 Kafka 集群由多个 Broker（就是 Server） 构成，每个 Broker 中含有集群的部分数据。Kafka 把 Topic 的多个 Partition 分布在多个 Broker 中。

![image-20230819214225116](assets/image-20230819214225116.png)

## 3.3 Offset 偏移量

Partition 中的每条记录都会被分配一个唯一的序号，称为 **Offset**（偏移量）。Offset 是一个递增的数字，由 Kafka 自动维护。当一条记录写入 Partition 的时候，它就被追加到末尾，并被分配一个序号，作为 Offset。

![image-20230819213456271](assets/image-20230819213456271.png)

如上图，这个 Topic 有 3 个 Partition 分区，向 Topic 发送消息的时候，实际上是被写入某一个 Partition，并赋予 Offset。消息的顺序性需要注意，一个 Topic 如果有多个 Partition 的话，那么从 Topic 这个层面来看，消息是无序的。但单独看 Partition 的话，Partition 内部消息是有序的。所以，**一个 Partition 内部消息有序，一个 Topic 跨 Partition 是无序的**。如果强制要求 Topic 整体有序，就只能让 Topic 只有1个 Partition。



# 4. Kafka常用命令

## 4.1 主题命令

```bash
kafka-topics.sh
```

常用参数列表：

| 参数                                              | 描述                                 |
| ------------------------------------------------- | ------------------------------------ |
| --bootstrap-server <String: server toconnect to>  | 连接的Kafka Broker主机名称和端口号。 |
| --topic <String: topic>                           | 操作的topic名称。                    |
| --create                                          | 创建主题。                           |
| --delete                                          | 删除主题。                           |
| --alter                                           | 修改主题。                           |
| --list                                            | 查看所有主题。                       |
| --describe                                        | 查看主题详细描述。                   |
| --partitions <Integer: # of partitions>           | 设置分区数。                         |
| --replication-factor<Integer: replication factor> | 设置分区副本。                       |
| --config <String: name=value>                     | 更新系统默认的配置。                 |



### 4.1.1 创建主题

```shell
# 建立3个分区并给每个分区建立3个副本
kafka-topics.sh --bootstrap-server 192.168.100.111:9095,192.168.100.111:9096,192.168.100.111:9097 --create --partitions 3 --replication-factor 3 --topic myclustertopic

# 或只写一个启动服务器即可
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --create --partitions 3 --replication-factor 3 --topic myclustertopic
```

![image-20231117100131816](assets/image-20231117100131816.png)



### 4.1.2 查看主题

```shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --describe --topic myclustertopic
```

![image-20231117100151933](assets/image-20231117100151933.png)

**查询结果解释：**

第一行显示所有partitions的概要信息：列出了Topic名字，partition总数，副本的数量。

其他每一行是一个partition的详细信息

| Topic     | 主题                                                         |
| --------- | ------------------------------------------------------------ |
| Partition | 分区编号                                                     |
| Leader    | 当前Partiton所有broker中担任leader的broker id，每个broker都有可能成为leader |
| Replicas  | 显示该partiton所有副本所在的broker  id，包括leader           |
| Isr       | in-sync replicas的简写，表示存活且副本都已同步的的broker集合，是replicas的子集 |



### 4.1.3 列表查询

```shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --list
```



### 4.1.4 删除主题

```shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --delete --topic myclustertopic
```



## 4.2 消费者和生产者命令

```
kafka-console-consumer.sh
```

**参数列表：**

| 参数                                             | 描述                                 |
| ------------------------------------------------ | ------------------------------------ |
| --bootstrap-server <String: server toconnect to> | 连接的Kafka Broker主机名称和端口号。 |
| --topic <String: topic>                          | 操作的topic名称。                    |
| --from-beginning                                 | 从头重新消费topic中的消息            |
| --group <String: consumer group id>              | 指定消费者组名称。                   |



### 4.2.1 消费消息

```shell
#重新创建主题
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --create --partitions 3 --replication-factor 3 --topic myclustertopic

#启动消费者
kafka-console-consumer.sh --bootstrap-server 192.168.100.111:9095 --topic myclustertopic

#从头重新消费topic中的消息
kafka-console-consumer.sh --bootstrap-server 192.168.100.111:9095 --from-beginning --topic myclustertopic
```

![image-20231117124621094](assets/image-20231117124621094.png)



### 4.2.2 生产消息

```shell
kafka-console-producer.sh --bootstrap-server 192.168.100.111:9095 --topic myclustertopic
```

![image-20231117124659167](assets/image-20231117124659167.png)



## 4.3 消费者组命令

### 4.3.1 消费组查看list

```shell
kafka-consumer-groups.sh  --bootstrap-server 192.168.100.111:9095 --list
```

![image-20240115042419078](assets/image-20240115042419078.png)

每新建一个消费者，如果没有为消费者分组，则自动给分配到不同的消费者组中，组名叫做console-consumer-xxxx，如上图可知，一共有三个消费者组



### 4.3.2 点对点

一条消息只能被同一个消费组里的一个消费者消费，组内有竞争先到先得，案例如下：

两个消费者都在同一个消费组，然后往主题里发送消息，结果只有一个消费者客户端能消费到。

也即，一个分区只能被一个消费组里面的一个消费者消费，

- **同一组是竞争关系，先到先到；**
- **不同组是发布订阅，人人有份。**

```shell
# 新建topic kafkav1，1个分区1个副本
kafka-topics.sh --create  --topic kafkav1 --bootstrap-server 192.168.100.111:9095
```



- 发送消息

  ```shell
  kafka-console-producer.sh  --topic kafkav1 --bootstrap-server 192.168.100.111:9095
  ```

  ![image-20240115043150524](assets/image-20240115043150524.png)

  

- 两个消费者分别在不同的命令终端，但它两在同一个消费组却只有一个消费者能收到消息

  ```shell
  # 关键参数：--consumer-property group.id=group01
  # --from-beginning 新的一组到来，从头取到尾
  kafka-console-consumer.sh --topic kafkav1 --from-beginning --bootstrap-server 192.168.100.111:9095 --consumer-property group.id=group01
  ```

  ![image-20231115062457762](assets/image-20231115062457762.png)

- 消费者2号，也在group01同一个组里面，消费不到消息

  ```
  kafka-console-consumer.sh --topic kafkav1 --from-beginning --bootstrap-server 192.168.100.111:9095 --consumer-property group.id=group01
  ```

  

- 消费组查看list

```bash
# 消费组查看list
kafka-consumer-groups.sh  --bootstrap-server 192.168.100.111:9095 --list
```

![image-20240115043432353](assets/image-20240115043432353.png)

上图说明，我们只有一个消费组group01，但是同一组的2个消费者只有1个可以消费消息。



### 4.3.3 发布订阅

一条消息能被多个消费者消费，发布订阅模式，保证不同的消费者分属不同的消费组即可做到，结果两个客户端都能收到消息

```bash
# 新增一个消费者后可以看到新的分组+消费到消息
kafka-console-consumer.sh --topic kafkav1 --from-beginning --bootstrap-server 192.168.100.111:9095 --consumer-property group.id=group02
```

**第2个组的消费者可以消费到消息：**

![image-20240115043618210](assets/image-20240115043618210.png)



### 4.3.4 消费者-消费组总结

![image-20230818223919146](assets/image-20230818223919146.png)



# 5. Kafka原生API

## 5.1 发送消息

### 5.1.1 项目搭建

创建SpringBoot项目：kafka-demo

SpringBoot版本：3.1.0



添加依赖：

```xml
 <dependencies>
     <dependency>
         <groupId>org.springframework.boot</groupId>
         <artifactId>spring-boot-starter</artifactId>
     </dependency>

     <dependency>
         <groupId>org.springframework.boot</groupId>
         <artifactId>spring-boot-starter-test</artifactId>
         <scope>test</scope>
     </dependency>

     <dependency>
         <groupId>org.apache.kafka</groupId>
         <artifactId>kafka-clients</artifactId>
         <version>3.6.0</version>
     </dependency>
</dependencies>
```



### 5.1.2 producer发送消息

需求：创建Kafka生产者，采用**异步**的方式发送消息到Kafka Broker

官方文档：

| https://kafka.apache.org/36/javadoc/org/apache/kafka/clients/producer/KafkaProducer.html |
| ------------------------------------------------------------ |



**新建主题：**topic:hellokafka

```shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --create --topic hellokafka
```



**启动消费者：**执行测试代码前推荐先启动消费者，在控制台开启Kafka消费者监听hellokafka主题

```shell
kafka-console-consumer.sh --topic hellokafka  --bootstrap-server 192.168.100.111:9095
```



测试代码：

```java
package com.atguigu.kafkademo.producer;

public class MyProducerDemo {

    public static void main(String[] args) throws InterruptedException {

        Properties props = new Properties();
        props.put("bootstrap.servers", "192.168.100.111:9095");
        props.put("linger.ms", 3000); //默认值0
        props.put("batch.size", 256); //默认值16384字节（16 KB
        props.put("key.serializer", "org.apache.kafka.common.serialization.StringSerializer");
        props.put("value.serializer", "org.apache.kafka.common.serialization.StringSerializer");

        Producer<String, String> producer = new KafkaProducer<>(props);
        for (int i = 0; i < 100; i++){
            Thread.sleep(50);
            producer.send(new ProducerRecord<>("hellokafka", Integer.toString(i), Integer.toString(i)));
        }


        producer.close();
    }
}
```



执行测试代码后，消费者中可以看到接收的消息

![image-20240115051838574](assets/image-20240115051838574.png)



## 5.2 消费消息

官方文档：

| https://kafka.apache.org/36/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html |
| ------------------------------------------------------------ |

```java
package com.atguigu.kafkademo.consumer;

public class MyConsumerDemo {

    public static void main(String[] args) {

        // 1. 创建Kafka生产者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息：bootstrap.servers
        properties.put("bootstrap.servers", "192.168.100.111:9095");
        //消费者组
        properties.setProperty("group.id", "test");
        //消息消费后，自动提交，消费者重启后，已经消费并提交的消息不会再次被消费
        //如果设置成false，消费的消息不会被提交，重启后，消息会再次被消费
        properties.setProperty("enable.auto.commit", "true");
        //消费后，消息自动提交的时间，
        properties.setProperty("auto.commit.interval.ms", "1000");//消息被消费1秒后，offset信息被提交给kafaka
        properties.setProperty("key.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");
        properties.setProperty("value.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");

        //创建消费对象
        KafkaConsumer<String, String> consumer = new KafkaConsumer<>(properties);
        //设置消费的主题
        consumer.subscribe(Arrays.asList("hellokafka"));

        while (true) {
            //每隔一秒拉取一条消息

            // 如果有记录可用，该方法将立即返回。否则，它将等待指定的超时时间。
            // 如果超时时间到期，将返回一个空的记录集。
            ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(100));
            for (ConsumerRecord<String, String> record : records) {
                System.out.println("接收：" + new Date());
                System.out.printf("offset = %d, key = %s, value = %s%n", record.offset(), record.key(), record.value());
            }
        }
    }
}
```

在消费者端使用如下命令查看当前的OFFSET

```bash
kafka-consumer-groups.sh --bootstrap-server 192.168.100.111:9095 --describe --group test
```

![image-20240115131308068](assets/image-20240115131308068.png)

| 关键字         | 解释                                                         |
| -------------- | ------------------------------------------------------------ |
| CURRENT-OFFSET | 当前消费者群组最近提交的offset，也就是消费者分区里读取的当前位置 |
| LOG-END-OFFSET | **LEO(Log End Offset)**即日志末端位移(log end offset)，记录了该副本底层日志(log)中下一条消息的位移值。注意是下一条消息。 |
| LAG            | 消费者的CURRENT-OFFSET与broker的LOG-END-OFFSET之间的差距     |



## 5.3 异步发送消息

Kafka producer默认是异步发送不阻塞，如果需要使用同步发送，可以在每次发送之后调用get方法，因为producer.send方法返回一个Future类型的结果，Future的get方法会一直阻塞直到该线程的任务得到返回值，也就是broker返回发送成功。



### 5.3.1 异步发送

```java
//异步发送消息: 默认
//无需等待服务器端的ACk确认(broker确认发送成功),即可发送下一条消息
kafkaProducer.send(new ProducerRecord<>("second","Kafka" + i));
```



### 5.3.1 同步发送

```java
//同步发消息：
//因为send方法的返回值是Future，因此可以用get()方法获取返回结果，返回结果中包含了RecordMetadata，也就是消息的元数据信息
//但是同步发送消息的方式中需要等待get方法返回结果,才能发送下一条消息,因为get方法会阻塞线程的执行
//get方法会等待服务器端的ACK确认(broker确认发送成功),当服务器确认成功收到消息后,get解除阻塞,并返回结果
RecordMetadata recordMetadata = producer.send(new ProducerRecord<>(TOPIC_NAME, "key" + i, "hellokafka~aaa" + i)).get();
System.out.println(recordMetadata.topic());
System.out.println(recordMetadata.partition());

```

## 5.4 异步发送且Callback回调

异步发送消息时如何获取recordMetadata呢？通过回调函数

```java
package com.atguigu.kafkademo.producer;
public class KafkaProducerCallbackDemo{
    public static final String TOPIC_NAME = "hellokafka";

  public static void main(String[] args)
    {
        // 1. 创建Kafka生产者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息
        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");
        // key,value序列化（必须）：key.serializer，value.serializer
        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        // 3. 创建Kafka生产者对象
        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);

        // 4. 调用send方法,发送消息
        for (int i = 0; i < 5; i++) {
            // 添加回调
            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, "atguigu " + i), new Callback() {
                //回调函数会在producer收到ack时调用，该方法有两个参数:元数据信息（RecordMetadata）和异常信息（Exception）。
                // 如果Exception为null，说明消息发送成功，否则消息发送失败。
                //注意：消息发送失败会自动重试，不需要我们在回调函数中手动重试。
                @Override
                public void onCompletion(RecordMetadata metadata, Exception exception) {
                    if (exception == null) {
                        // 没有异常,输出信息到控制台
                        // 提交信息后，kafka给你一个反馈信息：当前消息发送到了哪个分区，现在的偏移量是什么
                        System.out.println("主题：" + metadata.topic() + "->"  + "分区：" + metadata.partition()+"->"+"偏移量: "+metadata.offset());
                    } else {
                        // 出现异常打印
                        exception.printStackTrace();
                    }
                }
            });
        }
        // 5. 关闭资源
        kafkaProducer.close();
    }
}
```

