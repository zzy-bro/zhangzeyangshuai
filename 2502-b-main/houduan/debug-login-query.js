/**
 * 调试登录查询问题
 */

require('dotenv').config();
const mongoose = require('mongoose');

// 导入User模型
require('./models/User');

async function debugLoginQuery() {
  try {
    console.log('🔍 开始调试登录查询问题...\n');
    
    // 连接数据库
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 数据库连接成功\n');
    
    const User = mongoose.model('User');
    const testUsername = 'qmp';
    
    console.log(`📋 测试用户名: "${testUsername}"\n`);
    
    // 1. 查看所有用户
    console.log('1️⃣ 查看所有用户:');
    const allUsers = await User.find({}).select('username').lean();
    allUsers.forEach((u, i) => {
      console.log(`   ${i + 1}. "${u.username}"`);
    });
    console.log('');
    
    // 2. 精确匹配查询
    console.log('2️⃣ 精确匹配查询:');
    const exactUser = await User.findOne({ username: testUsername }).select('+password');
    console.log(`   结果: ${exactUser ? `找到用户 "${exactUser.username}"` : '未找到用户'}`);
    console.log('');
    
    // 3. 测试当前登录代码的查询方式
    console.log('3️⃣ 测试当前登录代码的查询方式:');
    const trimmedUsername = testUsername.trim();
    const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escapedUsername}$`, 'i');
    const query = { username: { $regex: regex } };
    
    console.log(`   转义后的用户名: "${escapedUsername}"`);
    console.log(`   正则表达式: ${regex}`);
    console.log(`   查询条件:`, query);
    console.log(`   JSON序列化:`, JSON.stringify(query)); // 这里会显示空对象，但实际查询应该能工作
    
    const regexUser = await User.findOne(query).select('+password');
    console.log(`   查询结果: ${regexUser ? `找到用户 "${regexUser.username}"` : '未找到用户'}`);
    console.log('');
    
    // 4. 测试不同的查询方式
    console.log('4️⃣ 测试其他查询方式:');
    
    // 方式1: 直接使用字符串（区分大小写）
    const query1 = { username: testUsername };
    const user1 = await User.findOne(query1).select('+password');
    console.log(`   方式1 (精确匹配): ${user1 ? `找到 "${user1.username}"` : '未找到'}`);
    
    // 方式2: 使用 $regex（不区分大小写）
    const query2 = { username: { $regex: new RegExp(`^${testUsername}$`, 'i') } };
    const user2 = await User.findOne(query2).select('+password');
    console.log(`   方式2 ($regex不区分大小写): ${user2 ? `找到 "${user2.username}"` : '未找到'}`);
    
    // 方式3: 使用 $options
    const query3 = { username: { $regex: `^${testUsername}$`, $options: 'i' } };
    const user3 = await User.findOne(query3).select('+password');
    console.log(`   方式3 ($options): ${user3 ? `找到 "${user3.username}"` : '未找到'}`);
    
    // 方式4: 使用 collation（推荐用于不区分大小写）
    const query4 = { username: testUsername };
    const user4 = await User.findOne(query4).collation({ locale: 'en', strength: 2 }).select('+password');
    console.log(`   方式4 (collation): ${user4 ? `找到 "${user4.username}"` : '未找到'}`);
    
    console.log('');
    
    // 5. 如果找到用户，测试密码验证
    if (exactUser) {
      console.log('5️⃣ 测试密码验证:');
      const testPasswords = ['123456', 'qmp123', 'password'];
      for (const pwd of testPasswords) {
        try {
          const match = await exactUser.comparePassword(pwd);
          if (match) {
            console.log(`   ✅ 密码匹配: "${pwd}"`);
            break;
          }
        } catch (e) {
          // 忽略错误
        }
      }
    }
    
    await mongoose.disconnect();
    console.log('\n✅ 调试完成');
  } catch (error) {
    console.error('❌ 错误:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

debugLoginQuery();

