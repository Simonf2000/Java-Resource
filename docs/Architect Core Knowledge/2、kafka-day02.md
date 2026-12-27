# 6. Kafka原生API高级

## 6.1 生产者分区

### 6.1.1 生产者分区介绍

Kafka可以将主题划分为多个分区（Partition），会根据分区规则选择把消息存储到哪个分区中

**![image-20230624201927263](assets/image-20230624201927263-17001674284821.png)**



（1）便于合理使用存储资源，每个Partition在一个Broker上存储，可以把海量的数据按照分区切割成一块一块数据存储在多台Broker上。合理控制分区的任务，可以实现负载均衡的效果。

（2）提高并行度，**生产者可以以分区为单位发送数据**；**消费者可以以分区为单位进行消费数据**。

![image-20230910142921721](assets/image-20230910142921721-17001674284832.png)

### 6.1.2 生产者分区策略

生产者分区策略是决定⽣产者将消息发送到哪个分区的算法。Kafka 为我们提供了默认的分区策略，同时它也⽀持⾃定义分区策略。

在通过KafkaProducer的send方法发送包装成了ProducerRecord对象的消息时，必须要为ProducerRecord对象指定目标主题（topic）和消息内容（value），另外还有两个可选属性键：（key）和分区号（partition）。



### 6.1.3 默认分区器的策略

DefaultPartitioner默认分区器

准备一个用于测试的topic，分三个分区，三个副本

````shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --create --topic first --partitions 3 --replication-factor 3
````



#### 6.1.3.1 测试案例1：键为空，不指定分区值

```java
package com.atguigu.kafkademo.partitions;

public class CustomProducerCallbackPartitions {

    public static final String TOPIC_NAME = "first";
    
    public static void main(String[] args) throws InterruptedException {

        Properties properties = new Properties();
        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");
        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.BATCH_SIZE_CONFIG, 512); //批量发送字节数
        properties.put(ProducerConfig.LINGER_MS_CONFIG, 1000); //延迟1s发送一次记录

        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);

        for (int i = 0; i < 100; i++) {
            Thread.sleep(1000);
            // 不指定分区，key为空，多执行几次会明显看到分区到0/1/2号各不同区(消息发送到了对应的分区)
            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, "atguigu " + i+":"+ UUID.randomUUID()),(metadata, exception) -> {
                if (exception == null) {
                    System.out.println("主题：" + metadata.topic() + "->" + "分区：" + metadata.partition());
                } else {
                    exception.printStackTrace();
                }
            });
        }
        kafkaProducer.close();
    }
}
```

消费者测试代码：

```java
public class CustomConsumerCallbackPartitions {

    public static void main(String[] args) {

        //消费者参数配置
        Properties props = new Properties();
        //kafka集群地址
        props.setProperty("bootstrap.servers", "192.168.100.111:9095");
        props.setProperty("group.id", "firstgroup");
        props.setProperty("enable.auto.commit", "true"); //true自动提交，false不提交
        props.setProperty("auto.commit.interval.ms", "1000"); //5000毫秒（5秒）
        //序列化器
        props.setProperty("key.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");
        props.setProperty("value.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");


        //创建消费者对象
        KafkaConsumer<String, String> consumer = new KafkaConsumer<>(props);

        //消费者消费数据
        consumer.subscribe(Arrays.asList("first"));

        while (true) {
            ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(1000));
            for (ConsumerRecord<String, String> record : records){
                System.out.printf("partition = %d, offset = %d, key = %s, value = %s%n", record.partition(), record.offset(), record.key(), record.value());
            }
        }
    }
}
```

**执行结果：**

**![image-20230618172112600](assets/image-20230618172112600-17001674284833.png)**



#### 6.1.3.2 测试案例2：键为空，指定分区值

```java
package com.atguigu.kafkademo.partitions;
public class CustomProducerCallbackPartitions2 {

    public static final String TOPIC_NAME = "first";
    
    public static void main(String[] args) {
        // 1. 创建Kafka生产者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息
        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");
        // key,value序列化（必须）：key.serializer，value.serializer
        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);

        for (int i = 0; i < 10; i++) {
            // 指定分区，key为空
            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, 1, "","atguigu " + i+":"+ UUID.randomUUID()), (metadata, exception) -> {
                if (exception == null) {
                    System.out.println("主题：" + metadata.topic() + "->" + "分区：" + metadata.partition());
                } else {
                    exception.printStackTrace();
                }
            });
        }
        kafkaProducer.close();
    }
}
```

**测试结果：**

**![image-20230618172948921](assets/image-20230618172948921-17001674284835.png)**



#### 6.1.3.3  测试案例3：键不为空，不指定分区值

当前场景会将key的hash值与topic的partition数进行取余得到partition值。

```java
package com.atguigu.kafkademo.partitions;
public class CustomProducerCallbackPartitions3 {

    public static final String TOPIC_NAME = "first";
    
    public static void main(String[] args) {

        Properties properties = new Properties();

        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");

        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());

        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);

        for (int i = 0; i < 5; i++) {
            // 依次指定key值为a,b,f ，数据key的hash值与3个分区求余，分别发往1、2、0
            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, "a","atguigu " + i), (metadata, exception) -> {
                if (exception == null) {
                    System.out.println("主题：" + metadata.topic() + "->" + "分区：" + metadata.partition());
                } else {
                    exception.printStackTrace();
                }
            });
        }

        kafkaProducer.close();
    }
}
```

**测试结果：**

**①key="a"时**

**![image-20230618174131714](assets/image-20230618174131714-17001674284834.png)**

**②key="b"时**

**![image-20230618174216958](assets/image-20230618174216958-17001674284836.png)**

**③key="f"时**

**![image-20230618174028329](assets/image-20230618174028329-17001674284837.png)**



### 6.1.4 默认分区器的策略总结

上述分区案例策略逻辑总结如下：

**（1）键为空，不指定分区值**

Kafka采用Sticky Partition（黏性分区器），会随机选择一个分区，并**尽可能**一直使用该分区，待该分区的batch（默认16k）已满或者已完成，Kafka再随机一个分区进行使用。

- 例如：第一次随机选择0号分区，等0号分区当前批次满了， Kafka再随机一个分区进行使用

**（2）键为空，指定分区值**

指明partition的情况下，直接写入到指定partition分区；

- 例如：partition=0，所有数据写入分区0

**（3）键不空，不指定分区值**

没有指明partition值但有key的情况下，使用murmur2hash算法计算key的hash值与topic的partition数进行取余得到partition值；

- 例如：
  - key1的hash值=5， key2的hash值=6 ，topic的partition数=2，那么
  - key1 对应的value1写入1号分区(5÷2余数1)，key2对应的value2写入0号分区(6÷2余数0)。

保证同一个 Key 的所有消息都进入到相同的分区里。

```java
package com.atguigu.kafkademo.partitions;

public class HashTest {
	//murmur2hash
    public static void main(String[] args) {
        System.out.println("a".hashCode() % 3);  //1
        System.out.println("b".hashCode() % 3);  //2
        System.out.println("f".hashCode() % 3);  //0
    }
}
```



### 6.1.5 轮询分区器RoundRobinPartitioner

轮询分区器，将消息均匀地分配给每一个分区。

```java
package com.atguigu.kafkademo.partitions;
public class CustomProducerCallbackRoundRobinPartitioner {

    public static final String TOPIC_NAME = "first";
    
    public static void main(String[] args) {
        // 1. 创建Kafka生产者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息
        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");
        // key,value序列化（必须）：key.serializer，value.serializer
        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());

        //配置Kafka提供的RoundRobinPartitioner轮询分区器
        properties.put(ProducerConfig.PARTITIONER_CLASS_CONFIG,"org.apache.kafka.clients.producer.RoundRobinPartitioner");
        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);
        for (int i = 0; i < 100; i++) {
            Thread.sleep(1000);
            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, "atguigu " + i+":"+ UUID.randomUUID()), (metadata, exception) -> {
                if (exception == null) {
                    System.out.println("主题：" + metadata.topic() + "->" + "分区：" + metadata.partition());
                } else {
                    exception.printStackTrace();
                }
            });
        }
        kafkaProducer.close();
    }
}
```



### 6.1.6 自定义分区器

我们实现一个自定义分区器，发送过来的数据中如果包含atguigu发往0号分区，包含sgg发往1号分区，其他的发往2号分区。

#### 6.1.6.1 实现自定义分区器

```java
package com.atguigu.kafkademo.partitions;

public class MyPartitioner implements Partitioner {
    /**
     * 返回信息发往的分区
     * @param topic         主题
     * @param key           消息的key
     * @param keyBytes      消息的key序列化后的字节数组
     * @param value         消息的value
     * @param valueBytes    消息的value序列化后的字节数组
     * @param cluster       集群元数据可以查看分区信息
     * @return
     */
    @Override
    public int partition(String topic, Object key, byte[] keyBytes, Object value, byte[] valueBytes, Cluster cluster) {
        // 获取消息
        String msgValue = value.toString();
        // 创建partition
        int partition;
        // 判断消息是否包含atguigu
        if (msgValue.contains("atguigu")){
            partition = 0;
        }else if(msgValue.contains("sgg")){
            partition = 1;
        }else{
            partition = 2;
        }
        // 返回分区号
        return partition;
    }

    // 关闭资源
    @Override
    public void close() {
    }

    // 配置方法
    @Override
    public void configure(Map<String, ?> configs) {
    }
}
```



#### 6.1.6.2 发送消息配置使用自定义分区器

```java
package com.atguigu.kafkademo.partitions;

public class CustomProducerCallbackPartitionsBySelf {

    public static final String TOPIC_NAME = "first";
    public static void main(String[] args) {
        // 1. 创建Kafka生产者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息
        properties.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");
        // key,value序列化（必须）：key.serializer，value.serializer
        properties.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        properties.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        //配置Kafka提供的RoundRobinPartitioner轮询分区器
        properties.put(ProducerConfig.PARTITIONER_CLASS_CONFIG,"com.atguigu.kafkademo.partitions.MyPartitioner");
        KafkaProducer<String, String> kafkaProducer = new KafkaProducer<>(properties);

        String  myValue = "sgg";//分区：1
//        String  myValue = "atguigu";//分区：0
        //其它分区2

        for (int i = 0; i < 10; i++) {

            kafkaProducer.send(new ProducerRecord<>(TOPIC_NAME, myValue + i+":"+ UUID.randomUUID()), (metadata, exception) -> {
                if (exception == null) {
                    System.out.println("主题：" + metadata.topic() + "->" + "分区：" + metadata.partition());
                } else {
                    exception.printStackTrace();
                }
            });
        }
        kafkaProducer.close();
    }
}
```

测试结果：分别发送携带atguigu、sgg等信息测试。



## 6.2 offset提交

### 6.2.1 自动提交offset

Kafka中偏移量的自动提交是由参数`enable_auto_commit`和`auto_commit_interval_ms`控制的，当`enable_auto_commit=true`时，Kafka在消费时会以频率为`auto_commit_interval_ms`（默认5秒）将offset提交到Kafka的__consumer_offsets主题中。

**![image-20230619212042741](assets/image-20230619212042741-17001717588279.png)**

**消费者自动提交offset案例：**

准备一个用于测试的topic，分三个分区，三个副本

````shell
kafka-topics.sh --bootstrap-server 192.168.100.111:9095 --create --topic senior --partitions 3 --replication-factor 3
````



- 先在IDEA工具里面启动消费者开始监听
- 生产者端设置1s发送一次消息进行测试

```java
package com.atguigu.kafkademo.senior;

public class KafkaConsumerAutoCommitOffSetSeniorDemo {

    public static final String TOPIC_NAME = "senior";

    public static void main(String[] args) {

        // 1. 创建Kafka消费者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息：bootstrap.servers
        properties.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");

        // 消费者组指定ID，每个消费者都在一个消费者组里面，是消费者组去订阅了Topic
        properties.setProperty("group.id", "senior");
        //默认值为true，消费者会自动周期性地向服务器提交偏移量,true表示读过的就不来了
        properties.setProperty("enable.auto.commit", "true");
        //设置了 enable.auto.commit 的值为true， 则该值定义了消费者偏移量向Kafka提交的频率，默认5s。
        properties.setProperty("auto.commit.interval.ms", "10000");//设置的长一点，测试有些数据无法自动提交

        properties.setProperty("key.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");
        properties.setProperty("value.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");

        KafkaConsumer<String, String> consumer = new KafkaConsumer<>(properties);
        consumer.subscribe(Arrays.asList(TOPIC_NAME));


        while (true) {
            System.out.println("....进行中" + new Date());
            // 设置1秒消费一批数据
            ConsumerRecords<String, String> records = consumer.poll(Duration.ofSeconds(1));
            // 打印消费到的数据
            for (ConsumerRecord<String, String> record : records){
                System.out.printf("offset = %d, key = %s, value = %s%n", record.offset(), record.key(), record.value());
            }
        }
    }
}
```

- 生产者测试代码

```java
package com.atguigu.kafkademo.senior;

import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerRecord;

import java.util.Properties;
import java.util.concurrent.ExecutionException;

public class SeniorProducerDemo {

    public static void main(String[] args) throws InterruptedException, ExecutionException {

        Properties props = new Properties();
        //ProducerConfig
        props.put("bootstrap.servers", "192.168.100.111:9095");
        props.put("key.serializer", "org.apache.kafka.common.serialization.StringSerializer");
        props.put("value.serializer", "org.apache.kafka.common.serialization.StringSerializer");

        Producer<String, String> producer = new KafkaProducer<>(props);
        for (int i = 0; i < 500; i++){
            Thread.sleep(1000);
            System.out.println("发送消息" + i);
            producer.send(new ProducerRecord<>("senior", "senior" + i));
        }
        
        producer.close();
    }
}
```



**自动提交总结：**

Kafka的自动提交功能指的是消费者客户端在消费消息时自动将消费的偏移量提交给Kafka集群。尽管自动提交可以简化代码和管理，但它也存在一些潜在的缺点：

1. 无法精确控制提交时机：自动提交没有提供精确的控制，无法确定何时提交偏移量。默认情况下，自动提交会在每次拉取新消息后立即提交偏移量，这可能导致频繁的提交操作，增加了网络开销和降低了性能。
2. 容易造成数据重复消费：由于自动提交的偏移量不是实时提交的，如果在消费过程中发生故障，可能会导致某些消息被重复消费。当消费者再次启动时，它将从上一次提交的偏移量位置继续消费，而不是确保只消费一次。
3. 无法处理失败的情况：如果消费者在处理消息时发生错误或异常，自动提交的偏移量不会回滚。这意味着，无法确保已经成功处理的消息不会丢失，而且很难实现精确的消息处理语义。
4. 不适用于特定的消费场景：有些消费场景可能需要更细粒度的控制，例如事务性处理或精确的消息顺序。自动提交无法满足这些要求，并且需要手动控制偏移量的提交。

因此，在某些特定的消费场景下，**手动提交偏移量可能更加可靠和灵活**，因为它允许开发人员根据实际需求控制提交时机、处理失败情况以及确保消息消费的精确性。



### 6.2.2 手动提交offset

 鉴于Kafka自动提交offset的不灵活性和不精确性(只能按指定频率提交)，Kafka提供了手动提交offset策略。手动提交能对偏移量更加灵活精准地控制，以保证消息不被重复消费以及消息不被丢失。



**手动提交offset的方法有两种：**

- commitSync（手动提交offset之同步提交）：必须等待offset提交完毕，再去消费下一批数据。
- commitAsync（手动提交offset之异步提交）：发送完提交offset请求后，就开始消费下一批数据了。



**![image-20230619212251944](assets/image-20230619212251944-170017175882710.png)**



#### 6.2.2.1 同步提交offset

**由于同步提交offset有失败重试机制，故更加可靠，但是由于一直等待提交结果，提交的效率比较低。以下为同步提交offset的示例。**

```java
package com.atguigu.kafkademo.senior;

public class KafkaConsumerAutoCommitOffSetManualSeniorDemo {

    public static final String TOPIC_NAME = "senior";

    public static void main(String[] args) {
        // 1. 创建Kafka消费者的配置对象
        Properties properties = new Properties();
        // 2. 给Kafka配置对象添加配置信息：bootstrap.servers
        properties.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "192.168.100.111:9095");

        properties.setProperty("group.id", "senior");
        //默认值为true，修改为false关闭自动提交，如没有手动提交会重复消费消息
        properties.setProperty("enable.auto.commit", "false");
        properties.setProperty("auto.commit.interval.ms", "1000");


        properties.setProperty("key.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");
        properties.setProperty("value.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");

        KafkaConsumer<String, String> consumer = new KafkaConsumer<>(properties);
        consumer.subscribe(Arrays.asList(TOPIC_NAME));


        while (true) {
            System.out.println("....进行中");
            // 设置1秒消费一批数据
            ConsumerRecords<String, String> records = consumer.poll(Duration.ofSeconds(1));
            // 打印消费到的数据
            for (ConsumerRecord<String, String> record : records){
                System.out.printf("offset = %d, key = %s, value = %s%n", record.offset(), record.key(), record.value());
            }
            // !!!!!!!!!!!同步提交offset，必须等待offset提交完毕，再去消费下一批数据。
            consumer.commitSync(); //"enable.auto.commit"设置为"false"
        }
    }
}
```



#### 6.2.2.2 异步提交offset

虽然同步提交offset更可靠一些，但是由于其会阻塞当前线程，直到提交成功。因此吞吐量会受到很大的影响。因此更多的情况下，会选用异步提交offset的方式，然后配合回调函数在broker做出响应的时候记录错误信息。

```java
// !!!!!!!!!!异步提交offset
// commitAsync（手动提交offset之异步提交）：发送完提交offset请求后，就开始消费下一批数据了。
consumer.commitAsync();//"enable.auto.commit"设置为"false"
```



# 7. SpringBoot整合Kafka

## 7.1 介绍

官网：https://spring.io/projects/spring-kafka

SpringKafka提供了KafkaTemplate模板类和@KafkaListener注解简化了Kafka的使用

**![image-20230623211045190](assets/image-20230623211045190-170017876718320.png)**



## 7.2 生产者

### 7.2.1 项目搭建

#### 7.2.1.1 创建项目

创建springboot项目：spring-kafka-producer

**![image-20230625210331393](assets/image-20230625210331393-170017876718321.png)**



#### 7.2.1.2 引入依赖

修改springboot项目版本：3.1.0

引入spring-web和spring-Kafka依赖

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>

    <dependency>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
        <optional>true</optional>
    </dependency>
    
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
    
    <!--spring-kafka-->
    <dependency>
        <groupId>org.springframework.kafka</groupId>
        <artifactId>spring-kafka</artifactId>
    </dependency>
    
</dependencies>
```



#### 7.2.1.3 添加配置

application.yml配置----v1版

```yaml
server:
  port: 8110

# v1
spring:
  kafka:
    bootstrap-servers: 192.168.100.111:9095,192.168.100.111:9096,192.168.100.111:9097
    producer: # producer 生产者
      retries: 0 # 重试次数 0表示不重试
      acks: -1 # 应答级别:多少个分区副本备份完成时向生产者发送ack确认(可选0、1、-1/all)
      batch-size: 16384 # 批次大小 单位byte
      buffer-memory: 33554432 # 生产者缓冲区大小 单位byte
      key-serializer: org.apache.kafka.common.serialization.StringSerializer # key的序列化器
      value-serializer: org.apache.kafka.common.serialization.StringSerializer # value的序列化器
```



#### 7.2.1.4 ACK机制

**ACK机制 （Acknowledgment）应答级别** ：生产者数据可靠性配置

Kafka支持了ack机制，保证生产者可以将消息可靠的发送到达broker。

生产者发送消息时可以配置ack的值：**ProducerConfig.ACKS_CONFIG**

- acks=0：生产者发送数据后就不管了，生产者不会等待来自任何分区副本的确认（ack），这种设置具有最低的延迟，但也是最容易导致数据丢失的情况。
- acks=1：生产者会等待来自leader的ack，一旦leader确认接收到消息后就会向生产者发送ack。但是如果leader 挂掉，不确保是否复制已经完成，新leader也会导致数据丢失，可靠性中等，效率中等。
- acks=-1(all)：生产者会等待所有分区副本都确认收到消息后才会收到leader 发出的ack，这是最安全的设置，因为只有当所有副本都成功写入消息后才会收到确认。这种设置提供了最高的数据可靠性保证，但相应地会增加延迟。

**在生产环境中：**

- acks=0很少使用；
- acks=1，一般用于传输普通日志，允许丢个别数据；
- acks=-1(all)，一般用于传输重要不能丢失的数据(例如：钱、订单、积分等)，对可靠性要求比较高的场景。

选择适当的 ack 参数取决于对数据可靠性和延迟之间的权衡。

根据应用程序的需求和对数据丢失的容忍度，可以选择合适的 ack 参数来实现所需的可靠性级别。

### 7.2.2 新建主题

创建配置类

```java
package com.atguigu.springkafkaproducter.config;

@Configuration
public class KafkaConfig
{
    @Bean
    public NewTopic springTestTopic(){
        return TopicBuilder.name("spring_test_topic") //主题名称
                .partitions(3) //分区数量
                .replicas(3) //副本数量
                .build();
    }
}
```



启动生产者服务。

通过Eagle控制台可以查看到主题新建成功：

![image-20230625213505026](assets/image-20230625213505026-170017876718424.png)



### 7.2.3 发送消息

#### 7.2.3.1 发送简单消息

```java
package com.atguigu.springkafkaproducter;

@SpringBootTest
@Slf4j
class SpringKafkaProducterApplicationTests {
    
    @Resource
    KafkaTemplate kafkaTemplate;
    
    @Test
    void sendMsg() {
        //参数1：主题名称
        //参数2：消息内容
        kafkaTemplate.send("spring_test_topic","hello,Kafka");
    }
}
```



执行测试代码，通过Eagle控制台可以查看到消息发送成功：

![image-20230625215424568](assets/image-20230625215424568-170017876718423.png)



#### 7.2.3.2 生产者确认

通过回调确认消息是否发送成功

1、创建生产者监听器

```java
package com.atguigu.springkafkaproducter.listener;

@Component
@Slf4j
public class KafkaSendResultHandler implements ProducerListener {
    /**
     * Kafka发送成功回调
     * @param producerRecord
     * @param recordMetadata
     */
    @Override
    public void onSuccess(ProducerRecord producerRecord, RecordMetadata recordMetadata) {
        
        String topic = producerRecord.topic();
        String value = producerRecord.value().toString();
        log.info("topic：{}，value：{}， 发送成功回调",topic,value);
    }

    @Override
    public void onError(ProducerRecord producerRecord, RecordMetadata recordMetadata, Exception exception) {
        String topic = producerRecord.topic();
        String value = producerRecord.value().toString();
        log.info("topic：{}，value：{}， 发送失败，原因：{}",topic,value,exception.getMessage());
    }
}
```



2、发送消息测试

成功时，控制台可以看到成功回调输出的日志：

**![image-20230625221400542](assets/image-20230625221400542-170017876718426.png)**



#### 7.2.3.3 发送复杂消息

1、新建javabean

```java
package com.atguigu.springkafkaproducter.entity;

@Data
@AllArgsConstructor
public class UserDTO {
    private String name;
    private Integer age;
    private String mobile;
}
```



2、发送对象消息

```java
@Test
void sendMsgUserDTO() throws IOException {
    kafkaTemplate.send("spring_test_topic",new UserDTO("xiaogu",39,"13333333333"));
    //阻塞：避免回调未执行时线程结束
    //        System.in.read();
    //        或 while(true){}
}
```



**执行报错：**

```
Caused by: java.lang.ClassCastException: class com.atguigu.spring.Kafka.producter.bean.UserDTO cannot be cast to class java.lang.String (com.atguigu.spring.Kafka.producter.bean.UserDTO is in unnamed module of loader 'app'; java.lang.String is in module java.base of loader 'bootstrap')
```



**原因：**生产者值的**序列化器**配置的是**StringSerializer**

**解决：**appication.yml中修改生产者序列化器

```yaml
server:
  port: 8110

# v1
#spring:
#  kafka:
#    producer: # producer 生产者
#      value-serializer: org.apache.kafka.common.serialization.StringSerializer # value的序列化器
      
# v2      
spring:
  kafka:
    producer: # producer 生产者
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer # 配置json序列化器      
```

再次执行发送对象消息的代码，可以正常发送：

![image-20230625223106680](assets/image-20230625223106680-170017876718425.png)



#### 7.2.3.4 生产者拦截器

消息在通过 send() 方法发往 broker 的过程中，依次经过拦截、序列化器和分区器 的一系列作用之后才被真正地发往 broker。

生产者拦截器既可以用来在消息发送前做一些准备工作，比如按照检查、修改消息内容，也可以用来在发送回调逻辑前做一些定制化的需求，比如统计工作。

**需求：**统计消息发送的成功率

1、创建生产者拦截器

```java
package com.atguigu.kafka.interceptors;

@Component
@Slf4j
public class KafkaProducerInterceptor implements ProducerInterceptor<String,String>
{
    private volatile long success = 0;
    private volatile long failure = 0;
    
    //消息发送前执行：可以对消息内容进行处理
    @Override
    public ProducerRecord<String, String> onSend(ProducerRecord<String, String> producerRecord) {
        log.info("即将发送的消息内容:{}",producerRecord.value());
        //此处可以修改producerRecord的属性值然后return
        return producerRecord;
    }
    
    //Kafka服务端应答后，应答到达生产者确认回调前执行
    @Override
    public void onAcknowledgement(RecordMetadata recordMetadata, Exception e) {
        if(null==e){//成功
            success++;
            System.out.println("成功, success = " + success);
        }else{//失败
            failure++;
            System.out.println("失败, success = " + success);
        }
    }
    
    //拦截器销毁前执行
    @Override
    public void close() {
        log.info("消息发送统计,成功数量：{}，失败数量：{}，成功比例：{}",
                success,failure,(success*1.0/(success+failure))*100+"%");
    }

    @Override
    public void configure(Map<String, ?> map) {

    }
}
```



2、KafkaTemplate配置生产者拦截器

```java
@Resource
KafkaTemplate<String,String> kafkaTemplate;

@Resource
KafkaProducerInterceptor kafkaProducerInterceptor;

@PostConstruct
public void init()
{
    kafkaTemplate.setProducerInterceptor(kafkaProducerInterceptor);
    System.out.println("----init success over,KafkaTemplate配置生产者拦截器kafkaProducerInterceptor");
}
```



3、测试代码发送消息

```java
    @Test
    void sendMsgByProducerInterceptor() throws IOException {
        for (int i = 0; i < 10; i++) {
            kafkaTemplate.send("spring_test_topic",i/5,"",new UserDTO("pangju"+i,39,"13512345678"));
        }
    }
```



控制台日志：

**![image-20230625225817164](assets/image-20230625225817164-170017876718427.png)**

**<font color=red>备注：最后关闭自己的微服务，结果才出来表示触发了close()方法</font>** ,测试单元里面查看【Test Results】

![image-20230910171101193](assets/image-20230910171101193-170017876718428.png)



### 7.2.4 生产者数据有序

如何保证数据有序or怎么解决消费者乱序？

**解决方案：**

Kafka 最多只保证单分区内的消息是有序的，所以如果要保证业务全局严格有序，就要设置 Topic 为单分区。

数据发送失败后，如果进行了重试，重试的数据就会后到达。因此，需要设置`retries等于0`，不允许重试

```java
@Test
void sendMsgBysendMsgSamePartition() throws IOException{
    System.out.println(kafkaTemplate2.send("spring_test_topic", "b", "key=b,value=ordered_data1"));
    System.out.println(kafkaTemplate2.send("spring_test_topic", "b", "key=b,value=ordered_data2"));
}
```



### 7.2.5 生产者事务

#### 7.2.5.1 数据传递语义

- At Most Once（默认）：最多一次【允许为0次，数据可能丢失】

  Producer禁止重试

- At Least Once：至少一次【至少一次，允许多次，数据可能重复】

  Producer开启了重试机制，当发送的消息没有收到Kafka集群成功的应答时会再次发送数据

- Exactly Once：有且仅有一次【只有一次，精准数据传输】

  Kafka通过幂等性和事务这两个机制保证了精准一次

  

#### 7.2.5.2 幂等性

什么是幂等性?

幂等性就是指Producer不论向Broker发送多少次重复数据，Broker端都只会持久化一条，保证了不重复。

**![image-20230619204352039](assets/image-20230619204352039-17001996943611.png)**



#### 7.2.5.3 springkafka事务

**案例**

![image-20230924112438341](assets/image-20230924112438341-17001996943612.png)

![image-20230924112606883](assets/image-20230924112606883-17001996943613.png)



**Kafka事务是指一系列的生产者生产消息和消费者提交偏移量的操作在一个事务中，是一个原子操作，同时成功或者失败。**

**`Kafka`事务操作有一些要求：**

**首先`acks=all`，要确保每个节点都能同步消息，**

**同时`retries>0`，**

**满足这2个条件后，就可以使用`Kafka`事务。**

 

1、事务配置,yml---V3

**![image-20230626213637222](assets/image-20230626213637222-17001996943614.png)**

```yaml
      retries: 1 # 重试次数
      acks: -1
      # 事务前缀：配置后producer自动开启事务
      transaction-id-prefix: tx_
```



2、测试代码

测试发送两条消息，并在中间制造异常

```java
//添加事务注解：会自动回滚
@Transactional
@Test
public void sendKafkatxError()
{
    System.out.println("===================1111");
    kafkaTemplate.send("spring_test_topic","key",new UserDTO("事务31error",21,"13511111111"));
    System.out.println("===================2222");
    int i = 1/0;
    kafkaTemplate.send("spring_test_topic","key",new UserDTO("事务32error",22,"13522222222"));
    System.out.println("===================3333");
}
```

**执行测试，可以看到生产者监听器的消息发送失败的日志：**

```
KafkaSendResultHandler: topic：spring_test_topic，value：trans_data1， 发送失败，原因：Failing batch since transaction was aborted
```



3、测试代码2

**使用KafkaTemplate.executeInTransaction开启事务**

```java
    @Test
    public void sendKafkatxError2() {
        // 声明事务：后面报错消息不会发出去
        kafkaTemplate.executeInTransaction(operations -> {
            operations.send("spring_test_topic","test executeInTransaction: " + LocalDateTime.now());
            int i = 10/0;
            return null;
        });
    }
```



## 7.3 消费者

### 7.3.1 项目搭建

#### 7.3.1.1 创建项目

创建springboot项目：spring-kafka-consumer

**![image-20230629203614581](assets/image-20230629203614581-170017876718429.png)**



#### 9.3.1.2 引入依赖

修改springboot项目版本：3.1.0

引入spring-web和spring-Kafka依赖

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.kafka</groupId>
    <artifactId>spring-kafka</artifactId>
</dependency>
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
</dependency>
```



#### 9.3.1.3 添加配置

application.yml配置

```yaml
server:
  port: 8120

# v1
spring:
  Kafka:
    bootstrap-servers: 192.168.100.111:9095,192.168.100.111:9096,192.168.100.111:9097
    consumer: # consumer消费者配置
      group-id: consumer-group # 默认的消费组ID
      enable-auto-commit: true # 是否自动提交offset
      auto-commit-interval: 120000 # 自动提交offset时间间隔2分钟。这期间服务异常停止时，再次重启会导致重复消费
      auto-offset-reset: latest  # 指定Offset消费:earliest | latest | none
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      #value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      value-deserializer: org.apache.kafka.common.serialization.StringDeserializer
```



### 7.3.2 简单消费

#### 7.3.2.1 前面已经有了spring_test_topic主题

```java
@Configuration
public class KafkaInitConfig{
    @Bean
    public NewTopic springTestTopic(){
        return TopicBuilder.name("spring_test_topic") //主题名称
                .partitions(3) //分区数量
                .replicas(3) //副本数量
                .build();
    }
}
```



#### 7.3.2.2 创建消费者监听器

```java
@Component
public class KafkaListeners {
    /**
     * 简单消费：
     * topics：消费的主题列表
     *	接收消息的两种方式：
         *	1、记录对象
         *		ConsumerRecord<String, String> record
     *	2、通过注解获取			
     *             @Payload String data,
     *             @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
     *             @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
     *             @Header(KafkaHeaders.OFFSET) int offset,
     *             @Header(KafkaHeaders.RECEIVED_TIMESTAMP) long ts	
     */
    @KafkaListener(topics = {"spring_test_topic"})
    public void simpleConsumer(ConsumerRecord<String, String> record) {
        System.out.println("进入simpleConsumer方法");
        System.out.printf(
                "分区 = %d, 偏移量 = %d, key = %s, 内容 = %s, 时间戳 = %d%n",
                record.partition(),
                record.offset(),
                record.key(),
                record.value(),
                record.timestamp()
        );
    }
}
```

**启动消费者服务**



#### 7.3.2.3 测试

在生产者服务中执行以下代码发送消息：

```java
//注意：需要注释掉，生产者服务中的事务配置(transaction-id-prefix: tx_)
@Test
void sendSimpleMsg(){
    kafkaTemplate.send("spring_test_topic","simple_data1_"+ LocalDateTime.now());
}

// 或者直接使用命令
kafka-console-producer.sh --bootstrap-server 192.168.100.111:9095,192.168.100.111:9096,192.168.100.111:9097 --topic spring_test_topic
```

消费者控制台：

![image-20230629211709251](assets/image-20230629211709251-170017876718431.png)



### 7.3.3 消费指定分区

#### 7.3.3.1 消费者服务创建测试主题

```java
@Configuration
public class KafkaInitConfig {

    @Bean
    public NewTopic springTestPartitionTopic(){
        return TopicBuilder.name("spring_test_partition_topic") //主题名称
                .partitions(3) //分区数量
                .replicas(3) //副本数量
                .build();
    }
}
```



#### 7.3.3.2 消费者@KafkaListener代码

在KafkaListeners中添加方法consumeByPartition

```java
//消费指定分区,分别向0、1、2三个分区发送一条消息，但是我们指定消费分区，只消费0和2号分区的
@KafkaListener(
    topicPartitions = {
        @TopicPartition(topic = "spring_test_partition_topic", partitions = {"0","2"})
    }
)
public void consumeByPartition(ConsumerRecord<String, String> record) {
    System.out.println("consumeByPartition");
    System.out.printf(
        "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
        record.topic(),
        record.partition(),
        record.offset(),
        record.key(),
        record.value(),
        record.timestamp()
    );
}
```

**重启消费者服务**



#### 7.3.3.3 生产者发送消息

生产者服务发送消息代码：

```java
//消费指定分区,分别向0、1、2三个分区发送一条消息，但是我们指定消费分区，只消费0和2号分区的
@Test
void sendPartitionMsg(){
    kafkaTemplate.send("spring_test_partition_topic",0,"","simple_data发送分区"+0+"_"+ LocalDateTime.now());
    kafkaTemplate.send("spring_test_partition_topic",1,"","simple_data发送分区"+1+"_"+ LocalDateTime.now());
    kafkaTemplate.send("spring_test_partition_topic",2,"","simple_data发送分区"+2+"_"+ LocalDateTime.now());
}
```



在生产者服务中执行代码发送消息：

**消费者服务控制台：**分别向0、1、2三个分区发送一条消息，但是我们指定消费分区，只消费0和2号分区

![image-20230927113637470](assets/image-20230927113637470-170017876718432.png)



### 7.3.4 指定起始偏移量消费

#### 7.3.4.1 消费者服务创建测试主题

在KafkaInitConfig中添加Topic

```java
@Bean
public NewTopic springTestOffsetTopic(){
    return TopicBuilder.name("spring_test_offset_topic") //主题名称
        .partitions(3) //分区数量
        .replicas(3) //副本数量
        .build();
}
```



#### 7.3.4.2 消费者代码

```java
//消费指定分区+指定起始偏移量消费
@KafkaListener( 
    id = "consumer1",
    groupId = "sgg-group1",
    topicPartitions = {
        @TopicPartition(
            topic = "spring_test_offset_topic",
            partitionOffsets = @PartitionOffset(partition = "1",initialOffset = "15")
        )
    }
)
public void consumeByPartitionOffsets(ConsumerRecord<String, String> record) {
    System.out.println("consumeByPartitionOffsets");
    System.out.printf(
        "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
        record.topic(),
        record.partition(),
        record.offset(),
        record.key(),
        record.value(),
        record.timestamp()
    );
}
```



重启消费者服务，直接启动微服务即可看到效果

```java
initialOffset = 10的情况，一旦启动消费者微服务可以看到
```

![image-20230927124044075](assets/image-20230927124044075-170017876718433.png)



initialOffset = 15的情况，一旦启动消费者微服务可以看到

![image-20230927124247541](assets/image-20230927124247541-170017876718434.png)



#### 7.3.4.3 生产者发送消息

生产者服务执行测试代码发送消息，可以不做靠微服务启动即可看到

```java
//指定起始偏移量消费
@Test
void sendOffsetMsg(){
    for (int i = 1; i <= 5; i++) {
        kafkaTemplate.send("spring_test_offset_topic",1,"","offset_data:~~"+i+"_"+ LocalDateTime.now());
    }
}
```



### 7.3.5 手动提交offset

#### 7.3.5.1 手动提交配置

消费者服务 application.ym修改配置,V2版本出现

![image-20230702191014703](assets/image-20230702191014703-170017876718435.png)

```yaml
server:
  port: 8120
# v2
spring:
  Kafka:
    bootstrap-servers: 192.168.100.111:9095,192.168.100.111:9096,192.168.100.111:9097
    consumer: # consumer消费者配置
      group-id: consumer-group # 默认的消费组ID
      enable-auto-commit: false # 是否自动提交offset
      auto-commit-interval: 120000 # 自动提交offset时间间隔2分钟。这期间服务异常停止时，再次重启会导致重复消费
      auto-offset-reset: latest  # 指定Offset消费:earliest | latest | none
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
    listener:
      # 监听器消费消息运行的线程数，一般为 机器数*分区数
      # 这是因为每个分区可以由一个线程来处理，以实现并发处理消息的能力
      # 也就是为消息消费而创建的线程数量
      # 例如，如果有5台机器，每台机器有10个分区，那么可以将监听器消费消息运行的线程数设置为50（5 * 10）。
      # 需要注意的是，线程数的设置也取决于消费者应用程序的需求和机器的性能。如果消费者应用程序对处理消息的要求较高，
      # 可以增加线程数来增强并发处理能力。但是，过多的线程可能会导致资源竞争和性能下降，因此应谨慎调整线程数。
      concurrency: 3
      # 自动提交关闭，需要设置手动消息确认
      # MANUAL: 调用Acknowledgment.acknowledge()先将offset存放到map本地缓存，在下一次poll之前从缓存拿出来批量提交
      # manual_immediate: 调用Acknowledgment.acknowledge()后立即提交
      ack-mode: manual_immediate
      # 消费监听接口监听的主题不存在时，默认会报警告，所以设置为false忽略警告
      missing-topics-fatal: false
      # 两次poll之间的最大间隔，默认值为5分钟。如果超过这个间隔会触发reBalance
      # 也就是说，如果消费者在5分钟内没有调用poll()方法，Kafka将认为消费者失去了连接，并触发重新平衡（rebalance）。
      # 重新平衡是指当消费者加入或离开消费者组时，Kafka会重新分配分区给不同的消费者，以保持负载的均衡。
      poll-timeout: 600000
```



#### 7.3.5.2 消费者服务创建测试主题

```java
@Bean
public NewTopic springTestAckTopic(){
    return TopicBuilder.name("spring_test_ack_topic") //主题名称
        .partitions(3) //分区数量
        .replicas(3) //副本数量
        .build();
}
```



#### 7.3.5.3 消费者代码

```java
//手动提交offset
/**
     * concurrency = "3" 3 个并发消费者实例，
     * 每个实例都可以独立地处理来自 "spring_test_ack_topic" 主题的消息。提高了消息消费的效率和性能。
     */
@KafkaListener(topics = "spring_test_ack_topic", concurrency = "3")
public void consumeByAck(ConsumerRecord<String, String> record, Acknowledgment ack) {
    System.out.println("consumeByAck");
    System.out.printf(
        "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
        record.topic(),
        record.partition(),
        record.offset(),
        record.key(),
        record.value(),
        record.timestamp()
    );
    //手动ack
    ack.acknowledge();
}
```

**重启消费者服务**



#### 7.3.5.4 生产者发送消息

```java
//生产者发送消息，消费者手动提交消费ack
@Test
void sendAckMsg(){
    for (int i = 1; i < 5; i++) {
        kafkaTemplate.send("spring_test_ack_topic",0,"","offset_data"+i+"_"+ LocalDateTime.now());
    }
}
```



**发送消息测试**

测试结果

![image-20230819182844092](assets/image-20230819182844092-170017876718437.png)



### 7.3.6 消费异常处理

**背景 **

当消费者对消息消费时，如果发生了异常当然也需要处理一下异常。一般我们在@KafkaListener中，
只是监听topic中的主题并消费，如果再try catch捕获并处理的话，则会显得代码块非常臃肿不利于维护，
kafka为我们提供了专门的异常处理器**ConsumerAwareListenerErrorHandler**，通过它我们可以处理consumer在消费时发生的异常。



#### 7.3.6.1 注册异常处理器

**消费者新建类：**CustomListenerErrorHandler.java

```java
package com.atguigu.kafkademo.listeners;

@Configuration
public class CustomListenerErrorHandler {

    @Bean
    public ConsumerAwareListenerErrorHandler listenerErrorHandler(){
        return new ConsumerAwareListenerErrorHandler()
        {
            @Override
            public Object handleError(Message<?> message, ListenerExecutionFailedException exception, Consumer<?, ?> consumer)
            {
                System.out.println("--- 消费时发生异常 ---");
                return null;
            }
        };
    }
}
```



#### 7.3.6.2 消费者服务创建测试主题

```java
@Bean
public NewTopic springTestAckTopicWithExp(){
    return TopicBuilder.name("spring_test_ack_topic_withExp") //主题名称
        .partitions(3) //分区数量
        .replicas(3) //副本数量
        .build();
}  
```



#### 7.3.6.3 消费者使用异常处理器

```java
//消费者使用异常处理器
// listenerErrorHandler 是CustomListenerErrorHandler里面定义的方法
@KafkaListener(
    topics = "spring_test_ack_topic_withExp", 
    concurrency = "3", 
    errorHandler = "listenerErrorHandler"
)
public void consumeByAckWithExp(ConsumerRecord<String, String> record, Acknowledgment ack) {
    System.out.println("============> consumeByAckWithExp");
    System.out.printf(
        "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
        record.topic(),
        record.partition(),
        record.offset(),
        record.key(),
        record.value(),
        record.timestamp()
    );
    //故意写错抛出异常问题
    int i = 1/0;
    //手动ack
    ack.acknowledge();
}    
```



#### 7.3.6.4 发送消息测试

```java
//消费异常处理
@Test
void sendAckMsgWithExp(){
    kafkaTemplate.send("spring_test_ack_topic_withExp",0,"","offset_data"+"_withExp异常发生"+ LocalDateTime.now());
}
```

![image-20230819201901436](assets/image-20230819201901436-170017876718436.png)



### 7.3.7 消息重试和死信队列

在Kafka中，死信队列（Dead Letter Queue）是一种用于存储无法被正常处理的消息的特殊队列。当消息消费失败或无法处理时，这些消息将被发送到死信队列中，以便进一步分析和处理



**需求：**手动ack时，如果消息消费失败，尝试重试3次，再次失败，将消息发送到死信队列避免消息丢失。

**注意：**需要配合之前的手动提交offset才可以



#### 7.3.7.1 消费者创建测试主题

KafkaInitConfig配置类添加：

```java
//消息重试和死信队列
@Bean
public NewTopic springTestRetryTopic(){
    return TopicBuilder.name("spring_test_retry_topic") //主题名称
            .partitions(3) //分区数量
            .replicas(3) //副本数量
            .build();
}
```



#### 7.3.7.2 消费者代码

```java
//消息重试和死信队列
//attempts:重试的最大次数
//autoCreateTopics:指定是否自动创建重试主题和 DLT（死信主题）
//backoff: value 重试的时间间隔
//合理设置重试的延迟时间，可以平衡消息的处理速度和系统资源的消耗。
@RetryableTopic(
        attempts = "3",
        backoff =@Backoff(value = 2_000L),
        autoCreateTopics ="true"
)
@KafkaListener(topics = "spring_test_retry_topic", concurrency = "3")
public void consumeByRetry(ConsumerRecord<String, String> record, Acknowledgment ack) {
    System.out.println("consumeByRetry");
    System.out.printf(
            "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
            record.topic(),
            record.partition(),
            record.offset(),
            record.key(),
            record.value(),
            record.timestamp()
    );
    int i = 1/0;
    //手动ack
    ack.acknowledge();
}

//死信队列默认名称在原队列后拼接'-dlt'
@KafkaListener(topics = "spring_test_retry_topic-dlt", concurrency = "1")
public void consumeByDLT(ConsumerRecord<String, String> record, Acknowledgment ack) {
    System.out.println("consumeByDLT");
    System.out.printf(
            "主题 = %s,分区 = %d, 偏移量 = %d, key = %s, 内容 = %s,时间戳 = %d%n",
            record.topic(),
            record.partition(),
            record.offset(),
            record.key(),
            record.value(),
            record.timestamp()
    );
    //手动ack
    ack.acknowledge();
}
```



重启消费者，启动后可以在Eagle中看到自动创建的重试和死信队列：
**![image-20230702211127738](assets/image-20230702211127738-170017876718438.png)**



#### 7.3.7.3 生产者发送消息

```java
//消息重试和死信队列
@Test
void sendRertyMsg(){
    kafkaTemplate.send("spring_test_retry_topic",0,"","重试机制和死信队列"+"_"+ LocalDateTime.now());
}
```



执行测试，在消费者控制台可以看到以下日志：消息消费重试失败后，最终到达死信队列

```verilog
consumeByRetry
主题 = spring_test_retry_topic,分区 = 0, 偏移量 = 6, key = , 内容 = 重试机制和死信队列_2023-09-26T19:39:37.178288700,时间戳 = 1695728377224

consumeByRetry
主题 = spring_test_retry_topic-retry-0,分区 = 0, 偏移量 = 6, key = , 内容 = 重试机制和死信队列_2023-09-26T19:39:37.178288700,时间戳 = 1695728377865

consumeByRetry
主题 = spring_test_retry_topic-retry-1,分区 = 0, 偏移量 = 6, key = , 内容 = 重试机制和死信队列_2023-09-26T19:39:37.178288700,时间戳 = 1695728380769

2023-09-26T19:39:42.269+08:00 ERROR 19964 --- [0-retry-1-0-C-1] k.r.DeadLetterPublishingRecovererFactory : Record: topic = spring_test_retry_topic-retry-1, partition = 0, offset = 6, main topic = spring_test_retry_topic threw an error at topic spring_test_retry_topic-retry-1 and won't be retried. Sending to DLT with name spring_test_retry_topic-dlt.
```



# 8. Kafka图形化监控Eagle

## 8.1 安装

1、搜索镜像

```shell
docker search efak
```

**![image-20230625192719254](assets/image-20230625192719254-17000023851568-17053554943821.png)**



2、下载镜像运行容器

```shell
#注意：配置zookeeper服务的地址,需要较大内存，如果启动后不能访问一般是内存不足，需要关闭不相关的进程腾出内存
docker run -d --name Kafka-eagle -p 8048:8048 -e EFAK_CLUSTER_ZK_LIST="192.168.200.10:2181" nickzurich/efak:latest
```



3、访问测试（注意防火墙互ping通过，自己本机真实IP地址）

eagle地址：

http://192.168.100.111:8048/account/signin

![image-20230625194330933](assets/image-20230625194330933-17053554943822.png)

## 8.2 使用

### 8.2.1 首页

登录成功进入首页可以查看Kafka实例、主题、消费者等信息：

**![image-20230625194537473](assets/image-20230625194537473-17053554943823.png)**



### 8.2.2 查看Kafka列表

**![image-20230625195715792](assets/image-20230625195715792-17053554943824.png)**



### 8.2.3 新建主题

**![image-20230625195938075](assets/image-20230625195938075-17053554943825.png)**



### 8.2.4 查看主题列表

此页面可以修改或者删除主题，鉴权token默认是`keadmin`

**![image-20230625201515206](assets/image-20230625201515206-17053554943826.png)**



### 8.2.5 查看主题详情

**![image-20230625201742134](assets/image-20230625201742134-17053554943827.png)**

执行命令向主题atguigu中发送消息：

```
[root@atguigu ~]# kafka-console-producer.sh --bootstrap-server 192.168.100.111:9095 --topic atguigu 
>hello,atguigu
```

查看分区中的消息：

**![image-20230625202302790](assets/image-20230625202302790-17053554943828.png)**

**注意：**加载数据速度有点慢，遇到查询失败时重新查询即可

**![image-20230625202356808](assets/image-20230625202356808-17053554943829.png)**

