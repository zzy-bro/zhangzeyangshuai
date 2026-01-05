/**
 * 测试登录功能
 * 用于诊断登录问题
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// 导入User模型
require('./models/User');

async function testLogin() {
  try {
    console.log('🧪 开始测试登录功能...\n');
    
    // 1. 检查环境变量
    console.log('1️⃣ 检查环境变量配置...');
    if (!process.env.MONGODB_URI) {
      console.error('❌ MONGODB_URI 未配置');
      process.exit(1);
    }
    console.log('✅ MONGODB_URI 已配置');
    console.log(`   数据库地址: ${process.env.MONGODB_URI.replace(/\/\/.*@/, '//***:***@')}\n`);
    
    // 2. 连接数据库
    console.log('2️⃣ 连接数据库...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 数据库连接成功\n');
    
    // 3. 获取User模型
    const User = mongoose.model('User');
    
    // 4. 查看所有用户
    console.log('3️⃣ 查看数据库中的所有用户...');
    const allUsers = await User.find({}).select('username email status createdAt').lean();
    console.log(`   用户总数: ${allUsers.length}`);
    if (allUsers.length > 0) {
      console.log('   用户列表:');
      allUsers.forEach((user, index) => {
        console.log(`   ${index + 1}. 用户名: "${user.username}" (长度: ${user.username.length}), 邮箱: ${user.email || '未设置'}, 状态: ${user.status}`);
      });
    } else {
      console.log('   ⚠️ 数据库中没有用户，请先注册一个用户');
    }
    console.log('');
    
    // 5. 测试登录查询逻辑
    if (allUsers.length > 0) {
      const testUsername = allUsers[0].username;
      console.log(`4️⃣ 测试登录查询逻辑（使用用户名: "${testUsername}"）...`);
      
      // 测试不同的查询方式
      console.log('   a) 精确匹配（区分大小写）:');
      const exactMatch = await User.findOne({ username: testUsername }).select('+password');
      console.log(`      结果: ${exactMatch ? '找到用户' : '未找到用户'}`);
      
      console.log('   b) 不区分大小写查询:');
      const trimmedUsername = testUsername.trim();
      const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const caseInsensitiveQuery = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
      const caseInsensitiveMatch = await User.findOne(caseInsensitiveQuery).select('+password');
      console.log(`      结果: ${caseInsensitiveMatch ? '找到用户' : '未找到用户'}`);
      console.log(`      查询条件: ${JSON.stringify(caseInsensitiveQuery)}`);
      
      if (caseInsensitiveMatch) {
        console.log('   c) 测试密码验证:');
        // 尝试几个常见密码
        const testPasswords = ['123456', 'password', 'admin', 'test123', '12345678'];
        for (const testPwd of testPasswords) {
          try {
            const isMatch = await caseInsensitiveMatch.comparePassword(testPwd);
            if (isMatch) {
              console.log(`      ✅ 密码匹配: "${testPwd}"`);
              console.log(`\n📝 登录信息:`);
              console.log(`   用户名: "${testUsername}"`);
              console.log(`   密码: "${testPwd}"`);
              break;
            }
          } catch (err) {
            // 忽略密码不匹配的错误
          }
        }
      }
    }
    
    // 6. 创建测试用户（如果数据库为空）
    if (allUsers.length === 0) {
      console.log('4️⃣ 数据库为空，创建测试用户...');
      const testUser = new User({
        username: 'testuser',
        password: '123456',
        status: 'active'
      });
      
      await testUser.save();
      console.log('✅ 测试用户创建成功');
      console.log('   用户名: testuser');
      console.log('   密码: 123456');
      console.log('   用户ID:', testUser._id);
      
      // 验证密码
      const savedUser = await User.findById(testUser._id).select('+password');
      const pwdMatch = await savedUser.comparePassword('123456');
      console.log(`   密码验证: ${pwdMatch ? '✅ 通过' : '❌ 失败'}`);
    }
    
    console.log('\n✅ 测试完成');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ 测试失败:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

testLogin();

