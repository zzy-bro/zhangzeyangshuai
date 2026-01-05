// 测试注册功能是否能正常保存数据到 MongoDB
require('dotenv').config();
const mongoose = require('mongoose');

// 导入User模型
require('./models/User');

async function testRegisterSave() {
  try {
    console.log('🧪 开始测试注册数据保存功能...\n');
    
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
    
    // 3. 检查User模型
    console.log('3️⃣ 检查User模型...');
    const User = mongoose.model('User');
    console.log('✅ User模型已加载\n');
    
    // 4. 查看当前用户数量
    console.log('4️⃣ 查看当前数据库状态...');
    const beforeCount = await User.countDocuments();
    console.log(`   当前用户数量: ${beforeCount}\n`);
    
    // 5. 测试创建用户
    console.log('5️⃣ 测试创建新用户...');
    const testUsername = `test_${Date.now()}`;
    const testPassword = 'test123456';
    
    const newUser = new User({
      username: testUsername,
      password: testPassword,
      status: 'active'
    });
    
    console.log(`   测试用户名: ${testUsername}`);
    console.log(`   测试密码: ${testPassword}`);
    console.log('   正在保存...');
    
    const savedUser = await newUser.save();
    console.log('✅ 用户保存成功！');
    console.log(`   用户ID: ${savedUser._id}`);
    console.log(`   用户名: ${savedUser.username}`);
    console.log(`   状态: ${savedUser.status}\n`);
    
    // 6. 验证数据是否真的保存了
    console.log('6️⃣ 验证数据是否已保存...');
    const afterCount = await User.countDocuments();
    console.log(`   保存后用户数量: ${afterCount}`);
    
    if (afterCount === beforeCount + 1) {
      console.log('✅ 数据保存验证成功！\n');
    } else {
      console.log('❌ 数据保存验证失败！\n');
    }
    
    // 7. 查询刚保存的用户
    console.log('7️⃣ 查询刚保存的用户...');
    const foundUser = await User.findById(savedUser._id).select('-password');
    if (foundUser) {
      console.log('✅ 用户查询成功！');
      console.log(`   用户信息:`, JSON.stringify(foundUser, null, 2));
    } else {
      console.log('❌ 用户查询失败！');
    }
    console.log('');
    
    // 8. 清理测试数据
    console.log('8️⃣ 清理测试数据...');
    await User.deleteOne({ _id: savedUser._id });
    console.log('✅ 测试数据已清理\n');
    
    // 9. 最终验证
    console.log('9️⃣ 最终验证...');
    const finalCount = await User.countDocuments();
    if (finalCount === beforeCount) {
      console.log('✅ 所有测试通过！注册功能可以正常保存数据到 MongoDB\n');
    } else {
      console.log('⚠️  数据清理可能不完整\n');
    }
    
    // 关闭连接
    await mongoose.connection.close();
    console.log('✅ 已断开数据库连接');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// 执行测试
testRegisterSave();

