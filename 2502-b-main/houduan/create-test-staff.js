// 创建测试员工数据脚本
require('dotenv').config();
const mongoose = require('mongoose');

// 导入员工模型
require('./models/Staff');
const Staff = mongoose.model('Staff');

async function createTestStaff() {
  try {
    console.log('🚀 开始创建测试员工数据...\n');

    // 连接数据库
    if (!process.env.MONGODB_URI) {
      console.error('❌ 请先配置 MONGODB_URI 环境变量');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 数据库连接成功\n');

    // 检查是否已有数据
    const existingCount = await Staff.countDocuments();
    console.log(`📊 当前数据库中的员工数量: ${existingCount}\n`);

    const mode = process.argv[2]; // 模式：--force（覆盖）、--append（追加）、无参数（追加）

    if (existingCount > 0 && mode === '--force') {
      console.log('🗑️  删除现有数据...');
      await Staff.deleteMany({});
      console.log('✅ 现有数据已删除\n');
    } else if (existingCount > 0 && !mode) {
      console.log('ℹ️  数据库中存在员工数据，将在现有数据基础上追加新数据');
      console.log('💡 提示：');
      console.log('   - 默认模式：追加数据（跳过已存在的工号）');
      console.log('   - 覆盖模式：node create-test-staff.js --force');
      console.log('   - 追加模式：node create-test-staff.js --append（显式指定）\n');
    }

    // 创建测试员工数据
    const testStaffs = [
      {
        name: '张医生',
        employeeId: 'EMP001',
        phone: '13800138001',
        email: 'zhang.doctor@hospital.com',
        gender: '男',
        department: '内科',
        position: '主治医师',
        jobTitle: '主任医师',
        workStatus: '在职',
        hireDate: new Date('2020-01-15'),
        birthday: new Date('1985-05-20'),
        address: '北京市朝阳区XX街道XX号',
        idCard: '110101198505201234',
        emergencyContact: {
          name: '张夫人',
          phone: '13800138002',
          relationship: '配偶'
        },
        remarks: '擅长心血管疾病诊治'
      },
      {
        name: '李护士',
        employeeId: 'EMP002',
        phone: '13800138003',
        email: 'li.nurse@hospital.com',
        gender: '女',
        department: '护理部',
        position: '护士长',
        jobTitle: '主管护师',
        workStatus: '在职',
        hireDate: new Date('2018-06-01'),
        birthday: new Date('1990-08-15'),
        address: '北京市海淀区XX路XX号',
        idCard: '110101199008151234',
        emergencyContact: {
          name: '李先生',
          phone: '13800138004',
          relationship: '配偶'
        },
        remarks: '负责护理部日常管理工作'
      },
      {
        name: '王医生',
        employeeId: 'EMP003',
        phone: '13800138005',
        email: 'wang.doctor@hospital.com',
        gender: '男',
        department: '外科',
        position: '副主任医师',
        jobTitle: '副主任医师',
        workStatus: '在职',
        hireDate: new Date('2019-03-10'),
        birthday: new Date('1988-11-25'),
        address: '北京市西城区XX街XX号',
        idCard: '110101198811251234',
        emergencyContact: {
          name: '王父',
          phone: '13800138006',
          relationship: '父亲'
        },
        remarks: '外科手术经验丰富'
      },
      {
        name: '刘护士',
        employeeId: 'EMP004',
        phone: '13800138007',
        email: 'liu.nurse@hospital.com',
        gender: '女',
        department: '急诊科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2021-07-01'),
        birthday: new Date('1995-02-10'),
        address: '北京市东城区XX巷XX号',
        idCard: '110101199502101234',
        emergencyContact: {
          name: '刘母',
          phone: '13800138008',
          relationship: '母亲'
        },
        remarks: '急诊科护理工作'
      },
      {
        name: '陈医生',
        employeeId: 'EMP005',
        phone: '13800138009',
        email: 'chen.doctor@hospital.com',
        gender: '男',
        department: '儿科',
        position: '主治医师',
        jobTitle: '主治医师',
        workStatus: '休假',
        hireDate: new Date('2017-09-01'),
        birthday: new Date('1986-07-18'),
        address: '北京市丰台区XX路XX号',
        idCard: '110101198607181234',
        emergencyContact: {
          name: '陈夫人',
          phone: '13800138010',
          relationship: '配偶'
        },
        remarks: '儿科疾病诊治专家'
      },
      {
        name: '赵技师',
        employeeId: 'EMP006',
        phone: '13800138011',
        email: 'zhao.tech@hospital.com',
        gender: '男',
        department: '检验科',
        position: '检验技师',
        jobTitle: '主管技师',
        workStatus: '在职',
        hireDate: new Date('2020-04-15'),
        birthday: new Date('1992-03-22'),
        address: '北京市石景山区XX街XX号',
        idCard: '110101199203221234',
        emergencyContact: {
          name: '赵兄',
          phone: '13800138012',
          relationship: '兄弟'
        },
        remarks: '负责检验科日常工作'
      },
      {
        name: '孙医生',
        employeeId: 'EMP007',
        phone: '13800138013',
        email: 'sun.doctor@hospital.com',
        gender: '女',
        department: '妇科',
        position: '主任医师',
        jobTitle: '主任医师',
        workStatus: '在职',
        hireDate: new Date('2015-01-10'),
        birthday: new Date('1980-12-05'),
        address: '北京市昌平区XX镇XX号',
        idCard: '110101198012051234',
        emergencyContact: {
          name: '孙夫',
          phone: '13800138014',
          relationship: '配偶'
        },
        remarks: '妇科疾病专家，经验丰富'
      },
      {
        name: '周护士',
        employeeId: 'EMP008',
        phone: '13800138015',
        email: 'zhou.nurse@hospital.com',
        gender: '女',
        department: 'ICU',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2022-01-20'),
        birthday: new Date('1996-09-30'),
        address: '北京市大兴区XX路XX号',
        idCard: '110101199609301234',
        emergencyContact: {
          name: '周父',
          phone: '13800138016',
          relationship: '父亲'
        },
        remarks: 'ICU护理工作'
      },
      {
        name: '吴医生',
        employeeId: 'EMP009',
        phone: '13800138017',
        email: 'wu.doctor@hospital.com',
        gender: '男',
        department: '骨科',
        position: '主治医师',
        jobTitle: '主治医师',
        workStatus: '在职',
        hireDate: new Date('2018-05-12'),
        birthday: new Date('1987-04-08'),
        address: '北京市通州区XX街道XX号',
        idCard: '110101198704081234',
        emergencyContact: {
          name: '吴夫人',
          phone: '13800138018',
          relationship: '配偶'
        },
        remarks: '骨科手术专家'
      },
      {
        name: '郑护士',
        employeeId: 'EMP010',
        phone: '13800138019',
        email: 'zheng.nurse@hospital.com',
        gender: '女',
        department: '手术室',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2020-08-25'),
        birthday: new Date('1993-06-14'),
        address: '北京市顺义区XX镇XX号',
        idCard: '110101199306141234',
        emergencyContact: {
          name: '郑母',
          phone: '13800138020',
          relationship: '母亲'
        },
        remarks: '手术室护理工作'
      },
      {
        name: '钱医生',
        employeeId: 'EMP011',
        phone: '13800138021',
        email: 'qian.doctor@hospital.com',
        gender: '男',
        department: '心内科',
        position: '主任医师',
        jobTitle: '主任医师',
        workStatus: '在职',
        hireDate: new Date('2010-03-20'),
        birthday: new Date('1978-09-22'),
        address: '北京市房山区XX路XX号',
        idCard: '110101197809221234',
        emergencyContact: {
          name: '钱夫人',
          phone: '13800138022',
          relationship: '配偶'
        },
        remarks: '心血管疾病专家'
      },
      {
        name: '孙技师',
        employeeId: 'EMP012',
        phone: '13800138023',
        email: 'sun.tech@hospital.com',
        gender: '男',
        department: '放射科',
        position: '放射技师',
        jobTitle: '主管技师',
        workStatus: '在职',
        hireDate: new Date('2019-11-08'),
        birthday: new Date('1991-01-30'),
        address: '北京市怀柔区XX街XX号',
        idCard: '110101199101301234',
        emergencyContact: {
          name: '孙兄',
          phone: '13800138024',
          relationship: '兄弟'
        },
        remarks: '放射科影像诊断'
      },
      {
        name: '李护士',
        employeeId: 'EMP013',
        phone: '13800138025',
        email: 'li.nurse2@hospital.com',
        gender: '女',
        department: '产科',
        position: '护士长',
        jobTitle: '主管护师',
        workStatus: '在职',
        hireDate: new Date('2016-07-18'),
        birthday: new Date('1989-03-15'),
        address: '北京市平谷区XX镇XX号',
        idCard: '110101198903151234',
        emergencyContact: {
          name: '李夫',
          phone: '13800138026',
          relationship: '配偶'
        },
        remarks: '产科护理管理工作'
      },
      {
        name: '周医生',
        employeeId: 'EMP014',
        phone: '13800138027',
        email: 'zhou.doctor@hospital.com',
        gender: '男',
        department: '神经内科',
        position: '副主任医师',
        jobTitle: '副主任医师',
        workStatus: '在职',
        hireDate: new Date('2017-02-14'),
        birthday: new Date('1984-11-28'),
        address: '北京市密云区XX路XX号',
        idCard: '110101198411281234',
        emergencyContact: {
          name: '周夫人',
          phone: '13800138028',
          relationship: '配偶'
        },
        remarks: '神经内科疾病诊治'
      },
      {
        name: '吴护士',
        employeeId: 'EMP015',
        phone: '13800138029',
        email: 'wu.nurse@hospital.com',
        gender: '女',
        department: '呼吸科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2021-04-30'),
        birthday: new Date('1994-07-20'),
        address: '北京市延庆区XX街XX号',
        idCard: '110101199407201234',
        emergencyContact: {
          name: '吴父',
          phone: '13800138030',
          relationship: '父亲'
        },
        remarks: '呼吸科护理工作'
      },
      {
        name: '郑医生',
        employeeId: 'EMP016',
        phone: '13800138031',
        email: 'zheng.doctor@hospital.com',
        gender: '男',
        department: '消化内科',
        position: '主治医师',
        jobTitle: '主治医师',
        workStatus: '在职',
        hireDate: new Date('2019-09-10'),
        birthday: new Date('1986-12-05'),
        address: '北京市门头沟区XX路XX号',
        idCard: '110101198612051234',
        emergencyContact: {
          name: '郑夫人',
          phone: '13800138032',
          relationship: '配偶'
        },
        remarks: '消化系统疾病诊治'
      },
      {
        name: '王护士',
        employeeId: 'EMP017',
        phone: '13800138033',
        email: 'wang.nurse2@hospital.com',
        gender: '女',
        department: '康复科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2020-12-05'),
        birthday: new Date('1995-05-18'),
        address: '北京市昌平区XX镇XX号',
        idCard: '110101199505181234',
        emergencyContact: {
          name: '王母',
          phone: '13800138034',
          relationship: '母亲'
        },
        remarks: '康复科护理工作'
      },
      {
        name: '冯医生',
        employeeId: 'EMP018',
        phone: '13800138035',
        email: 'feng.doctor@hospital.com',
        gender: '男',
        department: '皮肤科',
        position: '主治医师',
        jobTitle: '主治医师',
        workStatus: '在职',
        hireDate: new Date('2018-08-22'),
        birthday: new Date('1987-10-12'),
        address: '北京市朝阳区XX小区XX号',
        idCard: '110101198710121234',
        emergencyContact: {
          name: '冯夫人',
          phone: '13800138036',
          relationship: '配偶'
        },
        remarks: '皮肤疾病诊治'
      },
      {
        name: '陈技师',
        employeeId: 'EMP019',
        phone: '13800138037',
        email: 'chen.tech@hospital.com',
        gender: '男',
        department: '超声科',
        position: '超声技师',
        jobTitle: '主管技师',
        workStatus: '在职',
        hireDate: new Date('2021-06-15'),
        birthday: new Date('1992-08-25'),
        address: '北京市海淀区XX路XX号',
        idCard: '110101199208251234',
        emergencyContact: {
          name: '陈兄',
          phone: '13800138038',
          relationship: '兄弟'
        },
        remarks: '超声检查工作'
      },
      {
        name: '褚护士',
        employeeId: 'EMP020',
        phone: '13800138039',
        email: 'chu.nurse@hospital.com',
        gender: '女',
        department: '眼科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2022-03-10'),
        birthday: new Date('1996-02-14'),
        address: '北京市西城区XX街XX号',
        idCard: '110101199602141234',
        emergencyContact: {
          name: '褚父',
          phone: '13800138040',
          relationship: '父亲'
        },
        remarks: '眼科护理工作'
      },
      {
        name: '卫医生',
        employeeId: 'EMP021',
        phone: '13800138041',
        email: 'wei.doctor@hospital.com',
        gender: '男',
        department: '耳鼻喉科',
        position: '副主任医师',
        jobTitle: '副主任医师',
        workStatus: '在职',
        hireDate: new Date('2016-05-18'),
        birthday: new Date('1983-06-30'),
        address: '北京市东城区XX巷XX号',
        idCard: '110101198306301234',
        emergencyContact: {
          name: '卫夫人',
          phone: '13800138042',
          relationship: '配偶'
        },
        remarks: '耳鼻喉科疾病诊治'
      },
      {
        name: '蒋护士',
        employeeId: 'EMP022',
        phone: '13800138043',
        email: 'jiang.nurse@hospital.com',
        gender: '女',
        department: '血液科',
        position: '护士长',
        jobTitle: '主管护师',
        workStatus: '在职',
        hireDate: new Date('2015-11-25'),
        birthday: new Date('1988-04-20'),
        address: '北京市丰台区XX路XX号',
        idCard: '110101198804201234',
        emergencyContact: {
          name: '蒋夫',
          phone: '13800138044',
          relationship: '配偶'
        },
        remarks: '血液科护理管理工作'
      },
      {
        name: '沈医生',
        employeeId: 'EMP023',
        phone: '13800138045',
        email: 'shen.doctor@hospital.com',
        gender: '男',
        department: '内分泌科',
        position: '主任医师',
        jobTitle: '主任医师',
        workStatus: '在职',
        hireDate: new Date('2012-09-12'),
        birthday: new Date('1977-08-15'),
        address: '北京市石景山区XX街XX号',
        idCard: '110101197708151234',
        emergencyContact: {
          name: '沈夫人',
          phone: '13800138046',
          relationship: '配偶'
        },
        remarks: '内分泌疾病专家'
      },
      {
        name: '韩技师',
        employeeId: 'EMP024',
        phone: '13800138047',
        email: 'han.tech@hospital.com',
        gender: '男',
        department: '核医学科',
        position: '核医学技师',
        jobTitle: '主管技师',
        workStatus: '在职',
        hireDate: new Date('2020-02-28'),
        birthday: new Date('1990-11-08'),
        address: '北京市大兴区XX路XX号',
        idCard: '110101199011081234',
        emergencyContact: {
          name: '韩兄',
          phone: '13800138048',
          relationship: '兄弟'
        },
        remarks: '核医学检查工作'
      },
      {
        name: '杨护士',
        employeeId: 'EMP025',
        phone: '13800138049',
        email: 'yang.nurse2@hospital.com',
        gender: '女',
        department: '肿瘤科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2021-10-15'),
        birthday: new Date('1997-01-22'),
        address: '北京市昌平区XX镇XX号',
        idCard: '110101199701221234',
        emergencyContact: {
          name: '杨母',
          phone: '13800138050',
          relationship: '母亲'
        },
        remarks: '肿瘤科护理工作'
      },
      {
        name: '朱医生',
        employeeId: 'EMP026',
        phone: '13800138051',
        email: 'zhu.doctor@hospital.com',
        gender: '男',
        department: '中医科',
        position: '主治医师',
        jobTitle: '主治医师',
        workStatus: '在职',
        hireDate: new Date('2018-12-20'),
        birthday: new Date('1985-07-10'),
        address: '北京市通州区XX街道XX号',
        idCard: '110101198507101234',
        emergencyContact: {
          name: '朱夫人',
          phone: '13800138052',
          relationship: '配偶'
        },
        remarks: '中医诊疗专家'
      },
      {
        name: '秦护士',
        employeeId: 'EMP027',
        phone: '13800138053',
        email: 'qin.nurse@hospital.com',
        gender: '女',
        department: '精神科',
        position: '护士',
        jobTitle: '护师',
        workStatus: '在职',
        hireDate: new Date('2022-05-08'),
        birthday: new Date('1996-09-05'),
        address: '北京市顺义区XX镇XX号',
        idCard: '110101199609051234',
        emergencyContact: {
          name: '秦父',
          phone: '13800138054',
          relationship: '父亲'
        },
        remarks: '精神科护理工作'
      },
      {
        name: '尤医生',
        employeeId: 'EMP028',
        phone: '13800138055',
        email: 'you.doctor@hospital.com',
        gender: '男',
        department: '风湿免疫科',
        position: '副主任医师',
        jobTitle: '副主任医师',
        workStatus: '在职',
        hireDate: new Date('2017-07-30'),
        birthday: new Date('1984-03-18'),
        address: '北京市房山区XX路XX号',
        idCard: '110101198403181234',
        emergencyContact: {
          name: '尤夫人',
          phone: '13800138056',
          relationship: '配偶'
        },
        remarks: '风湿免疫疾病诊治'
      }
    ];

    console.log('📝 开始插入测试数据...\n');
    
    // 如果已有数据且不是强制模式，检查并过滤已存在的工号
    let staffsToInsert = testStaffs;
    if (existingCount > 0 && mode !== '--force') {
      console.log('🔍 检查已存在的工号...');
      const existingEmployeeIds = await Staff.distinct('employeeId', { employeeId: { $ne: null } });
      const existingIdsSet = new Set(existingEmployeeIds);
      
      // 过滤掉已存在的工号
      const initialCount = staffsToInsert.length;
      staffsToInsert = staffsToInsert.filter(staff => {
        if (staff.employeeId && existingIdsSet.has(staff.employeeId)) {
          return false; // 跳过已存在的工号
        }
        return true;
      });
      
      const skippedCount = initialCount - staffsToInsert.length;
      if (skippedCount > 0) {
        console.log(`⚠️  跳过 ${skippedCount} 条已存在的员工记录（工号重复）\n`);
      }
    }
    
    if (staffsToInsert.length === 0) {
      console.log('ℹ️  没有新数据需要插入（所有员工记录都已存在）\n');
      await mongoose.disconnect();
      process.exit(0);
    }
    
    const createdStaffs = await Staff.insertMany(staffsToInsert);
    
    console.log('✅ 测试员工数据创建成功！\n');
    console.log(`📊 本次创建 ${createdStaffs.length} 条员工记录\n`);
    
    const finalCount = await Staff.countDocuments();
    console.log(`📈 数据库现有员工总数: ${finalCount} 条\n`);
    
    console.log('📋 本次创建的员工列表：\n');
    createdStaffs.forEach((staff, index) => {
      console.log(`${index + 1}. ${staff.name} (${staff.employeeId}) - ${staff.department} - ${staff.position}`);
    });

    console.log('\n✨ 现在可以在前端员工列表页面查看这些数据了！');
    
    await mongoose.disconnect();
    console.log('\n✅ 数据库连接已关闭');
    process.exit(0);
  } catch (error) {
    console.error('❌ 创建测试数据失败:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// 运行脚本
createTestStaff();

