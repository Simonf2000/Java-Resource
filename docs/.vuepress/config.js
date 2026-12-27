module.exports = {                      //./deploy.sh  
    title: 'Java学习资料',       //所有图片都得传上去，不然会报错.有些空格得去掉，字体变灰也加载不出来，类似\<clinit\>要加转义字符
    description: "JavaSE,MySQL,Spring,MyBatis",
    dest: 'E:/Java/Java-Learning-Resource/VuePress-markdown-master/docs/.vuepress/dist',
    port: 8884,
    base: '/Java-Resource/',
    markdown: {
      // ......
      extendMarkdown: md => {
        md.use(require("markdown-it-disable-url-encode"));
      }
    },
    chainWebpack: config => {
      config.module
        .rule('images')
        .test(/\.(png|jpe?g|gif|webp)(\?.*)?$/);
    },
    themeConfig: {
      nav: [
        { text: '首页', link: '/' },
        { 
            text: 'simonf 博客', 
            items: [
                { text: 'blog', link: 'https://simonf.cn/' }
            ]
        }
    ],
    sidebar: [
      {
          title: 'JavaSE',
          path: '/JavaSE/安装笔记',
          collapsable: true, // 不折叠
          children: [
            //图片地址换成能显示的
              { title: "安装笔记", path: "/JavaSE/安装笔记.md" },
              { title: "JDK的下载、安装与配置", path: "/JavaSE/JDK的下载、安装与配置.md" },
              { title: "Java程序编译运行常见问题", path: "/JavaSE/Java程序编译运行常见问题.md" },
              { title: "Java概述", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第1章 Java概述.md" },
              { title: "Java基础语法", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第2章 Java基础语法.md" },
              { title: "流程控制", path: "/JavaSE/流程控制.md" },
              { title: "数组", path: "/JavaSE/尚硅谷_李金辉_第四章 数组.md" },
              { title: "方法", path: "/JavaSE/尚硅谷_李金辉_第五章 方法.md" },
              { title: "面向对象基础（上）", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第6章 面向对象基础（上）.md" },
              { title: "面向对象基础（中）", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第7章 面向对象基础（中）.md" },
              { title: "面向对象基础（下）", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第8章 面向对象基础（下）.md" },
              { title: "异常", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第8章 异常.md" },
              { title: "集合", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第11章 集合.md" },
              { title: "泛型", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第12章 泛型.md" },
              { title: "File类与IO流", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第13章 File类与IO流.md" },
              { title: "多线程", path: "/JavaSE/尚硅谷_李金辉_JavaSE_第14章 多线程.md" },
              { title: "网络编程", path: "/JavaSE/尚硅谷-李金辉-JavaSE-第15章 网络编程.md" },
              { title: "反射", path: "/JavaSE/尚硅谷-李金辉-JavaSE-第16章 反射（Reflect）.md" },
              { title: "类的加载器", path: "/JavaSE/类的加载器.md" },
              { title: "JDK新特性", path: "/JavaSE/尚硅谷-李金辉-JavaSE-第17章 JDK新特性.md" },
              { title: "JavaSE复习", path: "/JavaSE/JavaSE复习笔记.md" }
          ]
      },
      {
        title: "MySQL",
        path: '/MySQL/尚硅谷_柴林燕_MySQL8_可视化工具Navicat的使用',
        collapsable: true, // 不折叠
        children: [
          { title: "可视化工具Navicat的使用", path: "/MySQL/尚硅谷_柴林燕_MySQL8_可视化工具Navicat的使用.md" },
          { title: "MySQL8.0_安装和使用文档", path: "/MySQL/尚硅谷_柴林燕_MySQL8.0_安装和使用文档.md" },
          { title: "SQL笔记", path: "/MySQL/尚硅谷_柴林燕_MySQL8.0_SQL笔记.md" },
          { title: "JDBC笔记", path: "/MySQL/尚硅谷_柴林燕_MySQL8.0_JDBC笔记.md" }
        ],
      },
      {
        title: "JavaEE",
        path: '/JavaEE/day01_jdbc',
        collapsable: true, // 不折叠
        children: [
          { title: "JDBC的介绍", path: "/JavaEE/day01_jdbc.md" },
          { title: "JDBC的HelloWorld", path: "/JavaEE/day02_jdbc.md" },
          { title: "HTML", path: "/JavaEE/day03_HTML.md" },
          { title: "HTML笔记", path: "/JavaEE/day03_HTML.md" },
          { title: "JS", path: "/JavaEE/day04_JS.md" },
          { title: "TOMCAT", path: "/JavaEE/day05_XML_TOMCAT.md" },
          { title: "Servlet知识1", path: "/JavaEE/day06_Servlet.md" },
          { title: "Servlet知识2", path: "/JavaEE/day07_Servlet.md" },
          { title: "会话", path: "/JavaEE/day08_会话.md" },
          { title: "前端工程化1", path: "/JavaEE/day09_前端工程化.md" },
          { title: "前端工程化2", path: "/JavaEE/day10_前端工程化.md" },
          { title: "前端工程化3", path: "/JavaEE/day12_前端工程化.md" },
          { title: "前端工程化4", path: "/JavaEE/day13_前端工程化.md" },
          { title: "前端工程化5", path: "/JavaEE/day14_前端工程化.md" },
          { title: "前端工程化6", path: "/JavaEE/day15_前端工程化.md" },
          { title: "JAVAWEB", path: "/JavaEE/01_第一章概述.md" },
          { title: "HTML&CSS", path: "/JavaEE/02_第二章 HTML&CSS.md" },
          { title: "JavaScript", path: "/JavaEE/03_第三章 JavaScript.md" },
          { title: "Tomcat", path: "/JavaEE/04_第四章 XML_Tomcat_HTTP.md" },
          { title: "Servlet", path: "/JavaEE/05_第五章 Servlet.md" },
          { title: "Ajax", path: "/JavaEE/06_第六章 会话_过滤器_监听器_Ajax.md" },
          { title: "前端工程化", path: "/JavaEE/07_第七章 前端工程化.md" },
          { title: "微头条项目开发", path: "/JavaEE/08_第八章 微头条项目开发.md" }
        ],
      },
      {
        title: "BackendEngineering",
        path: '/BackendEngineering/一、Maven依赖管理项目构建工具',
        collapsable: true, // 不折叠
        children: [
          { title: "Maven", path: "/BackendEngineering/一、Maven依赖管理项目构建工具.md" },
          { title: "Spring", path: "/BackendEngineering/二、Spring企业开发核心框架.md" },
          { title: "Spring MVC", path: "/BackendEngineering/三、Spring MVC控制层框架.md" },
          { title: "MyBatis", path: "/BackendEngineering/四、MyBatis持久层框架.md" },
          { title: "SSM整合实战", path: "/BackendEngineering/五、SSM整合实战.md" },
          {
            title: "Linux",
            collapsable: true,
            children: [
              { title: "Linux入门", path: "/BackendEngineering/1 第一章 Linux 入门.md" },
              { title: "VMware的使用", path: "/BackendEngineering/2 第二章 VMware的使用.md" },
              { title: "Linux的目录结构", path: "/BackendEngineering/3 第三章 Linux的目录结构.md" },
              { title: "VI和VIM编辑器", path: "/BackendEngineering/4 第四章 VI和VIM编辑器.md" },
              { title: "虚拟机网络配置", path: "/BackendEngineering/5 第五章 虚拟机网络配置.md" },
              { title: "虚拟机管理操作", path: "/BackendEngineering/6 第六章 虚拟机管理操作.md" },
              { title: "远程工具的使用", path: "/BackendEngineering/7 第七章 远程工具的使用.md" },
              { title: "常见Linux命令", path: "/BackendEngineering/8 第八章 常见Linux命令.md" },
              { title: "软件包管理", path: "/BackendEngineering/9 第九章 软件包管理.md" },
              { title: "服务环境搭建", path: "/BackendEngineering/10 第十章 服务环境搭建.md" }
            ]
          },
          { title: "Redis", path: "/BackendEngineering/Redis.md" },
          { title: "Git", path: "/BackendEngineering/Git.md" },
          { title: "禅道", path: "/BackendEngineering/禅道.md" },
          { title: "前端复习", path: "/BackendEngineering/前端复习.md" },
          {
            title: "微博客",
            collapsable: true,
            children: [
              { title: "admin-api", path: "/BackendEngineering/admin-api.md" },
              { title: "微博客-day01", path: "/BackendEngineering/微博客-day01.md" },
              { title: "微博客-day02", path: "/BackendEngineering/微博客-day02.md" },
              { title: "微博客-day03", path: "/BackendEngineering/微博客-day03.md" }
            ]
          },
          {
            title: "尚庭公寓",
            collapsable: true,
            children: [
              { title: "01-公寓租赁项目-介绍篇", path: "/BackendEngineering/01-公寓租赁项目-介绍篇.md" },
              { title: "02-公寓租赁项目-数据库设计篇", path: "/BackendEngineering/02-公寓租赁项目-数据库设计篇.md" },
              { title: "03-公寓租赁项目-接口定义篇", path: "/BackendEngineering/03-公寓租赁项目-接口定义篇.md" },
              { title: "04-公寓租赁项目-开发准备篇", path: "/BackendEngineering/04-公寓租赁项目-开发准备篇.md" },
              { title: "05-公寓租赁项目-项目搭建篇", path: "/BackendEngineering/05-公寓租赁项目-项目搭建篇.md" },
              { title: "06-公寓租赁项目-后台管理开发篇", path: "/BackendEngineering/06-公寓租赁项目-后台管理开发篇.md" },
              { title: "07-公寓租赁项目-移动APP实战篇", path: "/BackendEngineering/07-公寓租赁项目-移动APP实战篇.md" }
            ]
          }
        ]},
      {
        title: "SpringCloud",
        path: '/SpringCloud/day01课件',
        collapsable: true, // 不折叠
        children: [
          { title: "Docker", path: "/SpringCloud/day01课件.md" },
          { title: "软件开发介绍", path: "/SpringCloud/软件开发介绍.md" },
          { title: "跨域请求", path: "/SpringCloud/跨域请求.md" },
          { title: "权限管理", path: "/SpringCloud/权限管理.md" },
          { title: "Minio", path: "/SpringCloud/Minio.md" },
          { title: "菜单管理", path: "/SpringCloud/菜单管理.md" },
          { title: "分类管理", path: "/SpringCloud/分类管理.md" },
          { title: "分类品牌管理", path: "/SpringCloud/分类品牌管理.md" },
          { title: "Spring Task and Echarts", path: "/SpringCloud/Spring Task and Echarts.md" },
          { title: "事务失效", path: "/SpringCloud/事务失效.md" },
          { title: "Spring Cloud Alibaba（一）", path: "/SpringCloud/day11课件.md" },
          { title: "Spring Cloud Alibaba（二）", path: "/SpringCloud/day12课件.md" },
          { title: "Spring Cloud Alibaba（三）", path: "/SpringCloud/day13课件.md" },
          { title: "Spring Cache", path: "/SpringCloud/day14课件.md" },
          { title: "商品详情", path: "/SpringCloud/day15-1课件【详情】.md" },
          { title: "缓存穿透、雪崩、击穿", path: "/SpringCloud/day15-2课件【详情优化】.md" },
          { title: "网关", path: "/SpringCloud/day15-3课件【注册登录】.md" },
          { title: "openFeign拦截器", path: "/SpringCloud/day16课件.md" },
          { title: "订单模块", path: "/SpringCloud/day17课件.md" },
          { title: "项目部署", path: "/SpringCloud/day18课件.md" }
        ],
      },
       {
        title: "Architect Core Knowledge",
        path: '/Architect Core Knowledge/day01-MySQL课件',
        collapsable: true, // 不折叠
        children: [
          { title: "MySQL1", path: "/Architect Core Knowledge/day01-MySQL课件.md" },
          { title: "MySQL2", path: "/Architect Core Knowledge/day02-MySQL课件.md" },
          { title: "MySQL3", path: "/Architect Core Knowledge/day03-MySQL课件.md" },
          { title: "ShardingSphere5入门到实战", path: "/Architect Core Knowledge/ShardingSphere5入门到实战.md" },
          { title: "AbstractQueuedSynchronizer源码扩展", path: "/Architect Core Knowledge/AbstractQueuedSynchronizer源码扩展.md" },
          { title: "JVM", path: "/Architect Core Knowledge/jvm.md" },
          { title: "JUC", path: "/Architect Core Knowledge/JUC.md" },
          { title: "Java VisualVM", path: "/Architect Core Knowledge/Java VisualVM.md" },
          { title: "JVM面试题", path: "/Architect Core Knowledge/JVM大厂面试真题.md" },
          { title: "JVM指令手册", path: "/Architect Core Knowledge/尚硅谷_JVM指令手册.md" },
          { title: "kafka1", path: "/Architect Core Knowledge/1、kafka-day01.md" },
          { title: "kafka2", path: "/Architect Core Knowledge/2、kafka-day02.md" }
        ],
      }
    ], // 侧边栏配置

    },
    theme: 'reco',
    locales: {
      '/': {
        lang: 'zh-CN'
      }
    },
  };
